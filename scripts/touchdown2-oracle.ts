/**
 * Touchdown's oracle for touchdownRev 2 (docs/arcade-standard/touchdown.md "touchdownRev 2"): a flight for every pad of a
 * seed's run, found by a search over a feedback pilot's settings, each candidate flown through the real sim from the
 * pad's start. A pad's flight counts only when all four of its grades are perfect; of those the search keeps the one
 * that burns least for its time (TD2_TIME_WEIGHT). The whole log is then replayed by the server (replayTouchdownRun)
 * and must score exactly 200, unflagged.
 *
 * The pilot reads only what a player sees (position, speeds, lean, the wind where the craft is, the pad, the ground) and
 * sends the player's own inputs: turn left, hold or turn right, and the thrust bit, one event a tick, only on a change,
 * and never two within TD2_PILOT_HOLD ticks. Deterministic: the same seed and level always give the same log.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  touchdownCheckpoint, touchdownCraftGrid, touchdownGrade, touchdownGroundTop, touchdownInit, touchdownScore, touchdownStep, TD_CHECKPOINT_INTERVAL, TD_COL_PX, TD_FP,
  TD_INPUT, TD_RUN_TICKS, TD_SLIDER_LEVEL, type TouchdownState,
} from "../src/lib/arcade/touchdown";
import { encodeTouchdownRun, replayTouchdownRun, type TouchdownResult } from "../src/lib/duel/touchdown";
import type { Level } from "../src/lib/levels/levels";

/** Ticks between the pilot's inputs at least (a tenth of a second). */
export const TD2_PILOT_HOLD = 6;
/** How many ticks of flight are worth one tick of fuel when the search picks between perfect landings. */
const TD2_TIME_WEIGHT = 0.35;

interface Pilot {
  /** Top speed across and down (px a tick), the braking share of the spare thrust, the landing speed (px a tick). */
  vxMax: number;
  vyMax: number;
  brake: number;
  land: number;
  /** Aim this many px off the pad's middle, upwind; level off below this height over the pad (px). */
  aim: number;
  flare: number;
}
export const PILOTS: Pilot[] = [];
for (const vyMax of [1.6, 1.1])
  for (const brake of [0.75, 0.55, 0.4])
    for (const vxMax of [0.9, 0.6])
      for (const flare of [7, 12])
        for (const aim of [0, 5, -5])
          for (const land of [0.13, 0.18]) PILOTS.push({ vxMax, vyMax, brake, land, aim, flare });

/** The lowest cell bottom of the craft below its centre (px), level. */
const FEET = Math.max(...touchdownCraftGrid(0).map((c) => (c.j - 11) * 3 + 1.5));

export function decide(s: TouchdownState, p: Pilot): { a: number; b: number } {
  const g = s.lv.grav / 4096;
  const T = s.lv.thrust / 4096;
  const x = s.x / TD_FP;
  const vx = s.vx / 4096;
  const vy = s.vy / 4096;
  const feet = s.y / TD_FP + FEET;
  const d = s.deal;
  const alt = d.padY - feet;
  const mid = (d.padL + d.padR) / 2;
  const tx = mid - Math.sign(d.wind) * p.aim;
  const dx = tx - x;
  const over = x > d.padL + 20 && x < d.padR - 20;
  const room = (T - g) * p.brake;
  let vdes = Math.min(p.vyMax, p.land + Math.sqrt(2 * room * Math.max(0, alt - 3)));
  // Ground between here and the pad: stay above it until past it.
  let wall = Infinity;
  const lo = over ? x - 27 : Math.min(x, tx) - 27;
  const hi = over ? x + 27 : Math.max(x, tx) + 27;
  for (let c = Math.floor(lo / TD_COL_PX); c <= Math.floor(hi / TD_COL_PX); c++) {
    if (c * TD_COL_PX >= d.padL && (c + 1) * TD_COL_PX <= d.padR) continue;
    const top = touchdownGroundTop(d, c);
    if (top < d.padY - 6 || !over) wall = Math.min(wall, top);
  }
  if (!over) wall = Math.min(wall, d.padY);
  if (wall < Infinity) {
    const above = wall - (over ? 6 : 16) - feet;
    if (!over || above > 0) vdes = Math.min(vdes, above > 0 ? Math.sqrt(2 * room * above) : -0.35);
  }
  const vxCap = alt < 40 ? Math.min(p.vxMax, 0.3) : p.vxMax;
  const vxDes = Math.max(-vxCap, Math.min(vxCap, dx / 70));
  const drag = (s.wind / 4096 - vx) / 128;
  const want = (vxDes - vx) / 60 - drag;
  // On the braking curve the engine carries the weight and the braking; hovering, the weight alone.
  const push = vy > vdes - 0.15 && vdes > p.land + 0.05 && alt > 0 ? g + room : g;
  const deg = alt < p.flare && over ? 0 : Math.max(-28, Math.min(28, (Math.atan(want / push) * 180) / Math.PI));
  const err = deg - s.ang / 4;
  const a = Math.abs(err) < 1.6 ? TD_SLIDER_LEVEL : err > 0 ? 8 : 0;
  let b = vy > vdes ? 1 : 0;
  if (!b && Math.abs(vxDes - vx) > 0.2 && Math.sign(s.ang) === Math.sign(vxDes - vx) && Math.abs(s.ang) > 40 && vy > -0.05 && alt > 45) b = 1;
  return { a, b };
}

/** Fly one pad from `s` with a pilot; null as soon as it crashes, rests off the pad or runs out of time. */
function flyPad(s0: TouchdownState, p: Pilot, endBy: number): { events: ArcadeInputEvent[]; s: TouchdownState } | null {
  let s = s0;
  const events: ArcadeInputEvent[] = [];
  let sent = -99;
  while (!s.ended && s.phase === 0 && s.tick < endBy) {
    const d = decide(s, p);
    let ev: ArcadeInputEvent | null = null;
    if ((d.a !== s.slider || d.b !== s.thrust) && s.tick + 1 - sent >= TD2_PILOT_HOLD) {
      ev = { t: s.tick + 1, k: TD_INPUT, a: d.a, b: d.b, c: 0, d: 0 };
      sent = ev.t;
      events.push(ev);
    }
    s = touchdownStep(s, ev);
  }
  return s.landings.length > s0.landings.length ? { events, s } : null;
}

/** A run string as the phone sends it: the events, the end tick and a checkpoint every TD_CHECKPOINT_INTERVAL ticks. */
export function touchdown2RawFor(seed: number, level: Level, events: readonly ArcadeInputEvent[]): string {
  let s = touchdownInit(seed, level, 2);
  const checkpoints = [];
  let i = 0;
  while (!s.ended && s.tick < TD_RUN_TICKS) {
    const ev = events[i] && events[i]!.t === s.tick + 1 ? events[i++]! : null;
    s = touchdownStep(s, ev);
    if (s.tick % TD_CHECKPOINT_INTERVAL === 0) checkpoints.push(touchdownCheckpoint(s));
  }
  return encodeTouchdownRun({ seed, claimedScore: touchdownScore(s), events: [...events], endTick: s.tick, checkpoints });
}

export interface Touchdown2Oracle {
  events: ArcadeInputEvent[];
  raw: string;
  result: TouchdownResult;
  /** The pilot (its index in PILOTS) each pad's flight used. */
  pilots: number[];
}

/**
 * The oracle's run for a seed at a level, replayed by the server. `known` flies the pilots an earlier search picked
 * (scripts/fixtures/touchdown2-pilots.json, written by touchdown2-deal.ts) and skips the search: the same run.
 */
export function touchdown2OracleRun(seed: number, level: Level, known?: readonly number[]): Touchdown2Oracle {
  let s = touchdownInit(seed, level, 2);
  const events: ArcadeInputEvent[] = [];
  const pilots: number[] = [];
  for (let k = 0; k < s.lv.pads && !s.ended; k++) {
    let best: { events: ArcadeInputEvent[]; s: TouchdownState; cost: number; i: number } | null = null;
    const debug: string[] = [];
    for (const i of known ? [known[k]!] : PILOTS.keys()) {
      const r = flyPad(s, PILOTS[i]!, TD_RUN_TICKS);
      if (!r) continue;
      if (process.env["TD_DEBUG"]) debug.push(r.s.landings[k]!.grades!.join(""));
      if (touchdownGrade(r.s.landings[k]!) !== 2) continue;
      const cost = r.s.used - s.used + (r.s.tick - s.tick) * TD2_TIME_WEIGHT;
      if (!best || cost < best.cost) best = { ...r, cost, i };
    }
    if (!best) {
      if (process.env["TD_DEBUG"]) console.log(`  pad ${k + 1}: none perfect (${debug.join(" ")})`);
      break;
    }
    events.push(...best.events);
    pilots.push(best.i);
    s = best.s;
    while (!s.ended && s.phase === 1) s = touchdownStep(s, null);
  }
  const raw = touchdown2RawFor(seed, level, events);
  return { events, raw, pilots, result: replayTouchdownRun(seed, raw, level, undefined, 2) };
}

/**
 * The run's recovery proof: the first approach thrown away (no thrust, the craft falls and crashes), then the oracle's own
 * flights. The approach starts again exactly as it was, so the same inputs, later by the crash and the wait, land it.
 */
export function touchdown2RecoveryRun(seed: number, level: Level, o: Touchdown2Oracle): TouchdownResult {
  let s = touchdownInit(seed, level, 2);
  while (!s.ended && s.crashes === 0) s = touchdownStep(s, null);
  while (!s.ended && s.phase === 3) s = touchdownStep(s, null);
  const late = s.tick;
  return replayTouchdownRun(seed, touchdown2RawFor(seed, level, o.events.map((e) => ({ ...e, t: e.t + late }))), level, undefined, 2);
}

if (import.meta.main) {
  const n = Number(process.argv[2] ?? 20);
  for (const level of (process.argv[3]?.split(",") ?? ["easy", "normal", "hard", "expert"]) as Level[]) {
    const t0 = performance.now();
    const used: number[] = [];
    const end: number[] = [];
    let all = 0;
    let full = 0;
    let low = Infinity;
    for (let i = 0; i < n; i++) {
      const r = touchdown2OracleRun(1000 + i * 7919, level).result;
      if (r.score === 200) full++;
      if (!r.landedAll) continue;
      all++;
      used.push(r.state.used);
      end.push(r.state.endTick);
      low = Math.min(low, ...r.state.landings.map((l) => l.fuel));
    }
    const q = (l: number[], f: number) => l.sort((a, b) => a - b)[Math.floor((l.length - 1) * f)];
    console.log(`${level}: ${all}/${n} five perfect, ${full} at 200; burnt ${q(used, 0)}/${q(used, 0.5)}/${q(used, 0.9)}/${q(used, 1)}; ends ${q(end, 0)}/${q(end, 0.5)}/${q(end, 0.9)}/${q(end, 1)}; least fuel at a landing ${low}; ${Math.round(performance.now() - t0)} ms`);
  }
}
