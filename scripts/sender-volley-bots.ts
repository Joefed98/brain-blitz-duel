/**
 * Return to Sender's computer players on senderRev 3 (1 Jan 2027; docs/arcade-standard/sender.md, "Rev 3"), on the shared Human
 * with its limits (scripts/arcade-skill-bands/human.ts: nobody reacts faster than a quarter of a second).
 *
 * A player watches the sky, puts the well where the volley comes down, and decides when to blink. Beginner (weak), good player
 * (good) and master (elite) differ in the Human's own timing, aim, notice and slips, and in the choices below: whether they wait
 * for the whole volley, trust the blink or throw the lot, lead a moving ship, swing three laps for steel, and keep the colours apart.
 *
 *   bun scripts/sender-volley-bots.ts [seeds=24] [level…]        the three strengths on every level
 *   bun scripts/sender-volley-bots.ts [seeds] [level…] --why     what a choice is worth, and what a faster thumb is
 */
import { inputRange, recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { SENDER_INPUT_HOLD, SENDER_INPUT_LIFT } from "../src/lib/arcade/sender";
import {
  SENDER_BLINK, SENDER_LIFT_GONE, SENDER_LIFT_OFF, VOLLEY_HEAVY, VOLLEY_LANES, VOLLEY_READY, VOLLEY_TURN, volleyFront, volleyInit, volleyPace, volleyScore, volleyShipAt, volleyShipOf, volleyStdParts, volleyStep, volleyThrow,
  type VolleyMissile, type VolleyShip, type VolleyState,
} from "../src/lib/arcade/senderVolley";
import { VOLLEY_LEVELS } from "../src/lib/arcade/senderVolleyLevels";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { Human, HUMAN_LIMITS, type SkillLevel } from "./arcade-skill-bands/human";

const U = 256;
const TAU = Math.PI * 2;
const RANGES = [inputRange(1, [0, 390], [0, 780]), inputRange(2, [0, 1], [0, 0])];

export interface VolleyHand {
  /** How often they blink rather than lift, and wait for the volley before sending the first. */
  blink: number;
  gather: number;
  /** How much of a ship's own movement they allow for. */
  lead: number;
  /** How often they swing three laps when a ship is steel. */
  power: number;
  /** How often they send a missile at some other ship. */
  mix: number;
  /** Their timing error on a swinging missile, over the Human's own; and their error placing the well. */
  timing: number;
  place: number;
  /** Ticks to see which missile is next, over the Human's reaction. */
  notice: number;
  /** How long the thumb is off in a blink, ticks, and its spread. */
  off: number;
  offSd: number;
}
export const VOLLEY_HANDS = {
  weak: { blink: 0.45, gather: 0.4, lead: 0.2, power: 0.25, mix: 0.2, timing: 1.5, place: 2.4, notice: 1, off: 8, offSd: 1.8 },
  good: { blink: 0.9, gather: 0.8, lead: 0.7, power: 0.7, mix: 0.05, timing: 1.3, place: 2, notice: 1, off: 7, offSd: 1.5 },
  elite: { blink: 0.99, gather: 0.96, lead: 0.96, power: 0.97, mix: 0.01, timing: 1.1, place: 2, notice: 0.85, off: 6, offSd: 1.1 },
} as const satisfies Partial<Record<SkillLevel, VolleyHand>>;
export type VolleySkill = keyof typeof VOLLEY_HANDS;

const wrap = (a: number): number => {
  const v = (a + Math.PI) % TAU;
  return (v < 0 ? v + TAU : v) - Math.PI;
};
const rad = (a: number): number => (a / 65536) * TAU;

/** Where the well should wait for what is falling: the place that reaches the most of it, none of it there in the next four ticks. */
function placeFor(s: VolleyState): { x: number; y: number; n: number; when: number } | null {
  let best: { x: number; y: number; n: number; when: number; v: number } | null = null;
  const sky = s.falling.filter((m) => !m.loose).map((m) => ({ x: m.x / U, y: m.y / U, vx: (Math.cos(rad(m.angle)) * m.speed) / U, vy: (Math.sin(rad(m.angle)) * m.speed) / U }));
  for (let y = 380; y <= 620; y += 30)
    for (let x = 70; x <= 320; x += 20) {
      const times: number[] = [];
      for (const m of sky) {
        const t = (y - m.y) / m.vy;
        if (t >= 4 && Math.abs(m.x + m.vx * t - x) < 84) times.push(t);
      }
      if (!times.length) continue;
      const when = Math.min(...times);
      const v = times.length * 100 - Math.abs(y - 470) * 0.15 - Math.abs(x - 195) * 0.05 - when * 0.05;
      if (!best || v > best.v) best = { v, x, y, n: times.length, when };
    }
  return best;
}

/** Ticks until the front missile's line meets the ship it is meant for, from `from` on and after `laps`; null when it never does in time. */
function whenFor(s: VolleyState, m: VolleyMissile, q: VolleyShip, lead: number, from: number, laps: number, last = 9999): number | null {
  const w = s.well!;
  let { th, om, swept, r } = m;
  let was: number | null = null;
  const left = Math.min(last, VOLLEY_LEVELS[s.level].hold - w.strain / U);
  for (let t = 1; t < left; t++) {
    om += (w.dir * volleyPace(swept) - om) * 0.14;
    th += om;
    if (om * w.dir > 0) swept += Math.abs(om);
    r += (VOLLEY_LANES[0] * U - r) * 0.1;
    if (t < from - 1) continue;
    const a = (th / VOLLEY_TURN) * TAU;
    const x = w.x + Math.cos(a) * r;
    const y = w.y + Math.sin(a) * r;
    const v = volleyThrow(swept);
    const now = volleyShipAt(q.plan, s.clock + t * U);
    let to = now;
    for (let i = 0; i < 2; i++) to = volleyShipAt(q.plan, s.clock + Math.trunc((t + Math.hypot(to.x - x, to.y - y) / v) * U));
    const off = wrap(Math.atan2(now.y + (to.y - now.y) * lead - y, now.x + (to.x - now.x) * lead - x) - (a + (w.dir * Math.PI) / 2));
    if (t >= from && swept > VOLLEY_READY && swept >= laps && was !== null && Math.abs(off) < 0.6 && was * off <= 0) return t;
    was = off;
  }
  return null;
}

export interface VolleyRun {
  events: ArcadeInputEvent[];
  state: VolleyState;
}
/** One run by a player. `hand` changes their choices, `as` the Human under them (a good player with a master's thumb). */
export function senderVolleyBot(seed: number, level: Level, skill: VolleySkill, hand: Partial<VolleyHand> = {}, as: SkillLevel = skill): VolleyRun {
  return volleyPlayFrom(volleyInit(seed, level), { ...VOLLEY_HANDS[skill], ...hand }, new Human("sender-volley", seed, as, HUMAN_LIMITS), skill === "weak" ? 0.4 : 1);
}
/** Plays on from a state, to the end of the run or until `stop` says so (the oracle plays one wave at a time). */
export function volleyPlayFrom(from: VolleyState, p: VolleyHand, human: Human, drag = 1, stop?: (s: VolleyState) => boolean): VolleyRun {
  const o = VOLLEY_LEVELS[from.level];
  let s = from;
  const events: ArcadeInputEvent[] = [];
  let down = from.press !== null;
  let pos = { x: (from.press?.x ?? 0) / U, y: (from.press?.y ?? 0) / U };
  let front = -1;
  let plan: { at: number; blink: boolean } | null = null;
  let back = 0;
  let sees = 0;
  let idle = 0;
  let placeAt = 0;
  let gather = true;
  let well = -1;
  const clamp = (v: number, hi: number): number => Math.round(Math.max(0, Math.min(hi, v)));
  while (!s.ended && !stop?.(s)) {
    let ev: ArcadeInputEvent | null = null;
    const hold = (x: number, y: number): void => {
      pos = { x, y };
      ev = recordInput(events, { t: s.tick + 1, k: SENDER_INPUT_HOLD, a: clamp(x, 390), b: clamp(y, 780), c: 0, d: 0 }, RANGES);
      down = true;
    };
    const lift = (): void => {
      ev = recordInput(events, { t: s.tick + 1, k: SENDER_INPUT_LIFT, a: SENDER_LIFT_OFF, b: 0, c: 0, d: 0 }, RANGES);
      down = false;
      plan = null;
    };
    const w = s.well;
    if (w?.off && s.tick - w.off >= SENDER_BLINK) {
      // What the phone says once the thumb has been off too long (senderThumb.ts): that was a lift.
      ev = recordInput(events, { t: s.tick + 1, k: SENDER_INPUT_LIFT, a: SENDER_LIFT_GONE, b: 0, c: 0, d: 0 }, RANGES);
    } else if (back && s.tick >= back) {
      hold(pos.x + human.normal() * 8, pos.y + human.normal() * 8);
      back = 0;
    } else if (!down && !back && s.tick >= idle && !w) {
      const at = placeFor(s);
      if (at && at.when < 70) {
        if (!placeAt) placeAt = s.tick + human.reactTicks();
        else if (s.tick >= placeAt) {
          hold(at.x + human.aim(1, p.place), at.y + human.aim(1, p.place));
          placeAt = 0;
          gather = human.chance(p.gather);
        }
      }
    } else if (down && w && !w.off) {
      if (w.id !== well) [well, front, plan] = [w.id, -1, null];
      const wy = w.y / U;
      const coming = s.falling.filter((m) => !m.loose && m.y / U < wy + 40 && wy - m.y / U < 170);
      if ((!s.held.length || coming.length) && s.tick % 6 === 0) {
        // Drag to sweep up what is about to go by.
        const m = [...coming].sort((a, b) => b.y - a.y)[0];
        if (m) {
          const t = Math.max(0, (w.y - m.y) / (Math.sin(rad(m.angle)) * m.speed));
          const need = (m.x + Math.cos(rad(m.angle)) * m.speed * t - w.x) / U;
          if (Math.abs(need) > 62) hold(pos.x + Math.sign(need) * Math.min(26, Math.abs(need) - 55) * drag, pos.y);
        }
      }
      if (!ev && !s.held.length && !s.falling.some((m) => m.y / U < wy + 80)) {
        lift();
        idle = s.tick + 6;
      }
      const f = volleyFront(s) ?? s.held[0];
      if (f && f.id !== front) {
        front = f.id;
        sees = s.tick + Math.round(human.reactTicks() * p.notice);
        plan = null;
      }
      const wait = gather && coming.length > 0 && w.strain < o.hold * U * 0.45;
      if (down && f && !plan && f.swept >= VOLLEY_READY && s.tick >= sees && !wait) {
        let q = volleyShipOf(s.ships, f.colour);
        if (!q || human.chance(p.mix)) q = s.ships.find((z) => !z.armour && z !== q) ?? q ?? s.ships[0];
        if (q) {
          const steel = q.armour > 0 && human.chance(p.power) ? VOLLEY_HEAVY : 0;
          const lead = Math.max(0, Math.min(1.1, p.lead + human.normal() * (1 - p.lead) * 0.25));
          const t = whenFor(s, f, q, lead, 5, steel) ?? whenFor(s, f, q, lead, 5, 0);
          plan = t === null ? { at: s.tick + Math.max(1, Math.round(o.hold - w.strain / U - 12)), blink: false } : { at: s.tick + Math.max(1, t - 1 + human.timingTicks(p.timing)), blink: human.chance(p.blink) };
        } else if (!s.ships.length) plan = { at: s.tick + 20, blink: false };
      }
      if (down && plan && s.tick >= plan.at) {
        const blink = plan.blink && (s.held.length > 1 || coming.length > 0);
        lift();
        if (blink) back = s.tick + Math.max(3, Math.round(p.off + human.normal() * p.offSd));
        else idle = s.tick + 15;
      }
    } else if (down && !w && s.press?.used) {
      // It snapped.
      lift();
      idle = s.tick + human.reactTicks();
    }
    s = volleyStep(s, ev);
  }
  return { events, state: s };
}

const sorted = (v: readonly number[]): number[] => [...v].sort((a, b) => a - b);
export const quantile = (v: readonly number[], q: number): number => sorted(v)[Math.min(v.length - 1, Math.floor(v.length * q))]!;
const mean = (v: readonly number[]): number => v.reduce((a, b) => a + b, 0) / v.length;

if (import.meta.main) {
  const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const n = Number(args[0] ?? 24);
  const levels = args.length > 1 ? (args.slice(1) as Level[]) : LEVELS;
  const seeds = Array.from({ length: n }, (_, i) => 1000 + i * 37);
  const row = (level: Level, name: string, run: (seed: number) => VolleyState): void => {
    const a = seeds.map(run);
    const sc = a.map(volleyScore);
    const parts = a.map((s) => volleyStdParts(s).map((q) => q.points));
    console.log(
      `${level.padEnd(6)} | ${name.padEnd(34)} | ${String(quantile(sc, 0.5)).padStart(3)} | ${quantile(sc, 0.25)} to ${quantile(sc, 0.75)} | ${[0, 1, 2, 3].map((k) => mean(parts.map((q) => q[k]!)).toFixed(0)).join("+")} | home ${mean(a.map((s) => s.returned)).toFixed(1)}, sunk ${mean(a.map((s) => s.sunk)).toFixed(1)} of ${a[0]!.plan.ships} | full ${mean(a.map((s) => s.full)).toFixed(1)} | cleared ${a.filter((s) => s.ended === 1).length}, lost ${a.filter((s) => s.ended === 2).length} | ${Math.round(mean(a.map((s) => s.tick)) / 60)}s | blinks ${mean(a.map((s) => s.blinks)).toFixed(0)}`,
    );
  };
  for (const level of levels) {
    for (const skill of ["weak", "good", "elite"] as const) row(level, { weak: "Beginner", good: "Good", elite: "Master" }[skill], (q) => senderVolleyBot(q, level, skill).state);
    if (!process.argv.includes("--why")) continue;
    row(level, "Master, never blinks", (q) => senderVolleyBot(q, level, "elite", { blink: 0 }).state);
    row(level, "Master, any missile at any ship", (q) => senderVolleyBot(q, level, "elite", { mix: 1 }).state);
    row(level, "Master, never swings for steel", (q) => senderVolleyBot(q, level, "elite", { power: 0 }).state);
    row(level, "Master, slower taps", (q) => senderVolleyBot(q, level, "elite", { notice: 1.4, off: 9 }).state);
    row(level, "Good, quicker taps", (q) => senderVolleyBot(q, level, "good", { notice: 0.5, off: 4, offSd: 1 }).state);
    row(level, "Good, a master's choices", (q) => senderVolleyBot(q, level, "good", { blink: 0.99, gather: 0.96, lead: 0.96, power: 0.97, mix: 0.01 }).state);
  }
}
