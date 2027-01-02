/**
 * Return to Sender's skill-band bots (senderRev 1; docs/arcade-standard/sender.md), on the shared Human
 * (scripts/arcade-skill-bands/human.ts): weak, average, good, great, near-perfect, elite and flawless.
 *
 * A player plays through the real sim but only as a person can: they notice a missile after a reaction, put the well beside its
 * path with aim error, and let go when a missile they hold will be pointing at a ship a tracking lag from now, with timing
 * error. Weak players hold in the way and let go at any ship or none; the better they are the more they wait for the ship
 * that fired it, lead its sway, hold two missiles at once and mind the domes. Flawless is the oracle.
 *
 *   bun scripts/sender-bots.ts [seeds=30] [level…] [--rev=1]   the medians
 */
import { recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { angleTo, SENDER_INPUT_HOLD, SENDER_INPUT_LIFT, SENDER_LEVELS, SENDER_REV_FIRST, SENDER_SHIP_R, SENDER_WELL_TOP, SENDER_YOURS, senderGameFor, senderLevelOf, senderRevOf, senderShipX, senderStdParts, type SenderMissile, type SenderRev, type SenderShip, type SenderState } from "../src/lib/arcade/sender";
import { iatan2 } from "../src/lib/arcade/trig";
import type { Level } from "../src/lib/levels/levels";
import { ALL_LEVELS, Human, type SkillLevel } from "./arcade-skill-bands/human";
import { median } from "./pastlives-bots";
import { hintsOf, senderOracleEvents } from "./sender-oracle";

const U = 256;
interface Shape {
  /** Holds for its own ship until this share of the hold is spent, then any ship. */
  patient: number;
  /** How true the line must look before they let go, as a share of the ship's half width. */
  slack: number;
  /** Leads a swaying ship. */
  lead: boolean;
  /** Offset of the well beside the path is judged this well: px of error over the hand's own. */
  aimScale: number;
  thinkMs: number;
  /** Where on its way down a missile is worth catching, px from the top. */
  from: number;
}
const SHAPES: Record<Exclude<SkillLevel, "perfect">, Shape> = {
  weak: { patient: 0, slack: 1.7, lead: false, aimScale: 2.4, thinkMs: 420, from: 300 },
  average: { patient: 0.25, slack: 1.3, lead: false, aimScale: 1.8, thinkMs: 330, from: 260 },
  good: { patient: 0.5, slack: 1, lead: false, aimScale: 1.5, thinkMs: 260, from: 230 },
  great: { patient: 0.75, slack: 0.85, lead: true, aimScale: 1.3, thinkMs: 200, from: 210 },
  near: { patient: 0.9, slack: 0.75, lead: true, aimScale: 1.1, thinkMs: 160, from: 200 },
  elite: { patient: 0.92, slack: 0.7, lead: true, aimScale: 1, thinkMs: 130, from: 200 },
};

/** How far off the middle of ship `q` missile `m` would pass if it left in `ahead` ticks, in half ship widths. */
function off(m: SenderMissile, q: SenderShip, lead: boolean, ahead: number): number {
  const turn = (m.speed / m.ring) * 10430 * ahead * m.side;
  const a = (m.angle + Math.round(turn)) & 65535;
  const T = Math.hypot(q.x - m.x, q.y - m.y) / m.speed + ahead;
  const ex = lead ? senderShipX(q.plan, (q.angle + Math.round(125 * T)) & 65535) : q.x;
  const miss = Math.abs(angleTo(a, iatan2(q.y - m.y, Math.round(ex - m.x)))) / 10430;
  return miss > 1.3 ? 99 : (Math.tan(miss) * Math.hypot(ex - m.x, q.y - m.y)) / (SENDER_SHIP_R[q.kind] * U);
}

export function senderBotEvents(seed: number, levelName: Level | null, skill: SkillLevel, human: Human = new Human("sender", seed, skill), rev: SenderRev = SENDER_REV_FIRST): { events: ArcadeInputEvent[]; state: SenderState } {
  const level = senderLevelOf(levelName);
  if (skill === "perfect") return senderOracleEvents(seed, level, 60, 1, 260, rev, rev === SENDER_REV_FIRST ? [] : hintsOf(seed, level));
  const shape = SHAPES[skill];
  const o = SENDER_LEVELS[level];
  const game = senderGameFor(level, rev);
  let s = game.init(seed);
  const events: ArcadeInputEvent[] = [];
  const send = (k: number, a: number, b: number) => recordInput(events, { t: s.tick + 1, k, a, b, c: 0, d: 0 }, game.inputRanges);
  let next = 0;
  let press: { at: number; x: number; y: number } | null = null;
  let release = 0;
  const seen = new Map<number, number>();
  while (!game.isOver(s)) {
    let ev: ArcadeInputEvent | null = null;
    for (const m of s.missiles) if (!seen.has(m.id)) seen.set(m.id, s.tick + human.reactTicks());
    if (s.well) {
      press = null;
      if (release) {
        if (s.tick >= release) {
          ev = send(SENDER_INPUT_LIFT, 0, 0);
          release = 0;
          next = s.tick + human.thinkTicks(shape.thinkMs);
        }
      } else {
        const lag = human.lagTicks();
        const spent = s.well.t / o.hold;
        const mine = s.missiles.filter((m) => m.caught && m.swept > SENDER_YOURS * 0.8);
        let go = false;
        for (const m of mine) {
          for (const q of s.ships) {
            const its = q.id === m.from;
            if (!its && (spent < shape.patient || o.other[q.kind] === 0)) continue;
            if (off(m, q, shape.lead, lag) < shape.slack) go = true;
          }
        }
        // Out of time: away from the city if they can tell.
        if (!go && spent > 0.9 && (skill === "weak" || mine.every((m) => Math.sin((m.angle / 65536) * Math.PI * 2) < 0))) go = true;
        if (!go && !s.missiles.some((m) => m.caught) && s.well.t > 55) go = true;
        if (go) release = s.tick + Math.max(1, lag + human.timingTicks(0.7));
      }
    } else if (press) {
      release = 0;
      if (s.tick >= press.at && !s.cool) {
        ev = send(SENDER_INPUT_HOLD, press.x, press.y);
        press = null;
      }
    } else if (s.tick >= next && s.cool < 8) {
      release = 0;
      let m: SenderMissile | null = null;
      for (const c of s.missiles) if (!c.yours && (seen.get(c.id) ?? 0) <= s.tick && c.y > shape.from * U && c.y < 640 * U && (!m || c.y > m.y)) m = c;
      if (m) {
        const lag = human.lagTicks() + 3;
        const a = (m.angle / 65536) * Math.PI * 2;
        const ahead = 48 + ((lag + 6) * m.speed) / U;
        const cx = m.x / U + Math.cos(a) * ahead;
        const side = (cx < 195 ? 1 : -1) * 46;
        const x = Math.round(Math.max(30, Math.min(360, cx - Math.sin(a) * side + human.aim(1, shape.aimScale))));
        const y = Math.round(Math.max(SENDER_WELL_TOP, Math.min(680, m.y / U + Math.sin(a) * ahead + Math.cos(a) * side + human.aim(1, shape.aimScale))));
        press = { at: s.tick + lag, x, y };
      }
    }
    s = game.step(s, ev);
  }
  return { events, state: s };
}

if (import.meta.main) {
  const rev = senderRevOf(Number(process.argv.find((a) => a.startsWith("--rev="))?.slice(6) ?? 2)) ?? SENDER_REV_FIRST;
  const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const n = Number(args[0] ?? 30);
  const levels = args.length > 1 ? (args.slice(1) as Level[]) : (["easy", "normal", "hard", "expert"] as Level[]);
  for (const level of levels) {
    const row = ALL_LEVELS.filter((k) => k !== "perfect" || n <= 10).map((skill) => {
      const runs = Array.from({ length: n }, (_, i) => senderBotEvents(5000 + i * 131, level, skill, undefined, rev).state);
      const p = runs.map((s) => senderStdParts(s)!.map((q) => q.points));
      const ends = [1, 2, 3].map((e) => runs.filter((s) => s.ended === e).length).join("/");
      return `${skill} ${median(runs.map((s) => senderGameFor(level).score(s)))} (${[0, 1, 2].map((i) => median(p.map((q) => q[i]!))).join("+")}, ${ends}, ${(median(runs.map((s) => s.tick)) / 60).toFixed(0)}s)`;
    });
    console.log(level, row.join(" · "));
  }
}
