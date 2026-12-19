/**
 * Touchdown's oracle (touchdownRev 1; docs/arcade-standard/touchdown.md "How it reaches 200"): a flight for every pad
 * of a seed's run, found by a search over a feedback pilot's settings (top speed across, braking margin, landing
 * speed, steering gain), each candidate flown through the real sim from the pad's start. A pad is accepted only when
 * it lands soft (half the speed limit or slower), in the gold band, with at least the level's par fuel left. The whole
 * log is then replayed by the server (replayTouchdownRun) and must score exactly 200, unflagged.
 *
 * The pilot reads only what a player sees (position, speeds, lean, the wind where the craft is, the pad, the ground);
 * the inputs are the player's own: the slider's step and the thrust bit, one event a tick, only on a change.
 * Deterministic: the same seed and level always give the same log.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  touchdownCheckpoint, touchdownCraftGrid, touchdownGroundTop, touchdownScore, TD_CHECKPOINT_INTERVAL, touchdownInit, touchdownPadSpan, touchdownStep, TD_COL_PX, TD_FP, TD_INPUT, TD_LEAN_STEP,
  TD_RUN_TICKS, TD_SLIDER_LEVEL, TOUCHDOWN_LEVELS, type TouchdownState,
} from "../src/lib/arcade/touchdown";
import { encodeTouchdownRun, replayTouchdownRun, type TouchdownResult } from "../src/lib/duel/touchdown";
import type { Level } from "../src/lib/levels/levels";

interface Pilot {
  /** Top speed across (px a tick), braking share of the spare thrust, landing speed (share of the limit). */
  vxMax: number;
  brake: number;
  land: number;
  /** Aim this many px off the pad's middle, downwind of the steady wind (the drift on the last level metres). */
  aim: number;
  /** Feet clearance kept over the ground between here and the pad (px). */
  clear: number;
  /** Further than this off the pad with ground in the way: cross first (Infinity: never). */
  cross: number;
}

export const PILOTS: Pilot[] = [];
for (const cross of [Infinity, 30])
  for (const aim of [0, 6, -6, 12, -12, 18, -18])
    for (const vxMax of [0.5, 0.75, 0.35])
      for (const brake of [0.5, 0.35])
        for (const land of [0.3, 0.2]) PILOTS.push({ vxMax, brake, land, aim, clear: 30, cross });

/** The lowest cell bottom of the craft below its centre (px), level. */
const FEET = (() => {
  let low = 0;
  for (const c of touchdownCraftGrid(0)) low = Math.max(low, (c.j - 11) * 3 + 1.5);
  return low;
})();

export function decide(s: TouchdownState, p: Pilot): { a: number; b: number } {
  const lv = s.lv;
  const g = lv.grav / 4096;
  const T = lv.thrust / 4096;
  const x = s.x / TD_FP;
  const y = s.y / TD_FP;
  const vx = s.vx / 4096;
  const vy = s.vy / 4096;
  const pt = s.tick - s.padStart;
  const feet = y + FEET;
  const alt = s.deal.padY - feet;
  const limit = lv.safeTenths / 30;
  const vLand = limit * p.land;
  const room = Math.max(0, T - g) * p.brake;
  // Where the pad will be when the craft gets down (Expert's deck slides).
  const eta = alt > 0 ? alt / Math.max(0.3, Math.min(1.6, vy > 0 ? vy : 0.3)) : 0;
  const span = touchdownPadSpan(s.deal, pt + Math.min(400, Math.round(eta)));
  const windSign = s.deal.wind > 0 ? 1 : s.deal.wind < 0 ? -1 : 0;
  const tx = (span.l + span.r) / 2 - windSign * p.aim;
  const dx = tx - x;
  const overPad = x > span.l + 18 && x < span.r - 18;
  // The ground in the way: the highest top between here and the pad, a craft's half width either side, the pad's own
  // columns left out.
  let wall = Infinity;
  const lo = overPad ? x - 27 : Math.min(x, tx) - 27;
  const hi = overPad ? x + 27 : Math.max(x, tx) + 27;
  for (let c = Math.floor(lo / TD_COL_PX); c <= Math.floor(hi / TD_COL_PX); c++) {
    const colL = c * TD_COL_PX;
    const colR = colL + TD_COL_PX;
    if (!s.deal.deck && colL >= span.l && colR <= span.r) continue;
    // Expert: the floor under the deck is far below; only the spires matter there.
    wall = Math.min(wall, touchdownGroundTop(s.deal, c));
  }
  if (s.deal.deck && !overPad) wall = Math.min(wall, s.deal.padY - 4);
  if (s.deal.deck && overPad && wall > s.deal.padY) wall = Infinity;
  let vdes = Math.min(1.6, vLand + Math.sqrt(2 * room * Math.max(0, alt - 1)));
  if (!overPad && Math.abs(dx) > p.cross && wall < Infinity) vdes = Math.min(vdes, 0.4);
  if (wall < Infinity) {
    const above = wall - p.clear - feet;
    vdes = Math.min(vdes, above > 0 ? Math.min(1.2, Math.sqrt(2 * room * above)) : -0.3);
  }
  // Across: a speed towards the aim point, then the lean that gives the push, the wind's drag allowed for.
  const vxCap = alt < 50 ? Math.min(p.vxMax, 0.25) : p.vxMax;
  const vxDes = Math.max(-vxCap, Math.min(vxCap, dx / 40));
  const drag = (s.wind / 4096 - vx) / 128;
  const want = (vxDes - vx) / 45 - drag;
  const maxDeg = alt < 9 ? 0 : alt < 45 ? 7.5 : 30;
  const deg = Math.max(-maxDeg, Math.min(maxDeg, (Math.atan(want / g) * 180) / Math.PI));
  const stepDeg = TD_LEAN_STEP / 4;
  const step = Math.round(deg / stepDeg);
  const a = TD_SLIDER_LEVEL + step;
  let b = vy > vdes ? 1 : 0;
  // Burn for the sideways push too, while that does not climb.
  if (!b && step !== 0 && Math.abs(vxDes - vx) > 0.15 && vy > 0.15 && vy > vdes - 0.35 && alt > 45) b = 1;
  // Far off the pad with ground in the way: cross first, burning at the lean (a climb is fine high up).
  if (!overPad && Math.abs(dx) > p.cross && wall < Infinity && step !== 0 && y > 70) b = 1;
  return { a, b };
}

/** Fly one pad from `s` (its first tick) with a pilot; the events it sent and the state after (landed or ended). */
function flyPad(s0: TouchdownState, p: Pilot): { events: ArcadeInputEvent[]; s: TouchdownState } {
  let s = s0;
  const events: ArcadeInputEvent[] = [];
  const pad = s.pad;
  while (!s.ended && s.pad === pad && s.phase === 0) {
    const d = decide(s, p);
    let ev: ArcadeInputEvent | null = null;
    if (d.a !== s.slider || d.b !== s.thrust) {
      ev = { t: s.tick + 1, k: TD_INPUT, a: d.a, b: d.b, c: 0, d: 0 };
      events.push(ev);
    }
    s = touchdownStep(s, ev);
  }
  return { events, s };
}

/** A run string as the phone sends it: the events, the end tick and a checkpoint every TD_CHECKPOINT_INTERVAL ticks. */
export function touchdownRawFor(seed: number, level: Level, events: readonly ArcadeInputEvent[]): string {
  let s = touchdownInit(seed, level);
  const checkpoints = [];
  let i = 0;
  while (!s.ended && s.tick < TD_RUN_TICKS) {
    const ev = events[i] && events[i]!.t === s.tick + 1 ? events[i++]! : null;
    s = touchdownStep(s, ev);
    if (s.tick % TD_CHECKPOINT_INTERVAL === 0) checkpoints.push(touchdownCheckpoint(s));
  }
  return encodeTouchdownRun({ seed, claimedScore: touchdownScore(s), events: [...events], endTick: s.tick, checkpoints });
}

export interface TouchdownOracle {
  events: ArcadeInputEvent[];
  raw: string;
  result: TouchdownResult;
  /** The pilot index each pad used (-1 none found). */
  pilots: number[];
}

/** The oracle's run for a seed at a level, replayed by the server. */
export function touchdownOracleRun(seed: number, level: Level): TouchdownOracle {
  const lv = TOUCHDOWN_LEVELS[level];
  let s = touchdownInit(seed, level);
  const events: ArcadeInputEvent[] = [];
  const pilots: number[] = [];
  for (let k = 0; k < lv.pads && !s.ended; k++) {
    // The pad's time budget: an even share of what is left, so later pads keep theirs.
    const left = TD_RUN_TICKS - s.tick;
    const budget = Math.floor(left / (lv.pads - k)) - 62;
    let best: { events: ArcadeInputEvent[]; s: TouchdownState; i: number } | null = null;
    for (let i = 0; i < PILOTS.length; i++) {
      const r = flyPad(s, PILOTS[i]!);
      const l = r.s.landings[k];
      if (typeof process !== "undefined" && process.env.TD_DEBUG) console.log(`  pad ${k} pilot ${i}:`, l ? `soft ${l.soft} centre ${l.centre} fuel ${l.fuel} off ${(l.off / 256).toFixed(1)}` : `ended ${r.s.ended} why ${r.s.why} vy ${(r.s.crashVy * 3 / 4096).toFixed(2)} ang ${r.s.crashAng / 4} at ${r.s.crashX >> 8},${r.s.crashY >> 8}`, `t ${r.s.tick - s.tick}`);
      if (!l || r.s.landings.length !== k + 1) continue;
      const used = r.s.tick - s.tick;
      if (l.soft === 1000 && l.centre === 1000 && l.fuel >= lv.parFuel && used <= budget && !(r.s.ended === 2)) {
        best = { ...r, i };
        break;
      }
    }
    if (!best) {
      pilots.push(-1);
      break;
    }
    pilots.push(best.i);
    events.push(...best.events);
    s = best.s;
    // Through the hold to the next pad's first tick (no input).
    while (!s.ended && s.phase === 1) s = touchdownStep(s, null);
  }
  const raw = touchdownRawFor(seed, level, events);
  const result = replayTouchdownRun(seed, raw, level);
  return { events, raw, result, pilots };
}

if (import.meta.main) {
  const level = (process.argv[2] ?? "normal") as Level;
  const n = Number(process.argv[3] ?? 20);
  let ok = 0;
  const t0 = performance.now();
  for (let i = 0; i < n; i++) {
    const o = touchdownOracleRun(1000 + i * 7919, level);
    if (o.result.score === 200) ok += 1;
    console.log(1000 + i * 7919, o.result.score, o.pilots.join(","), o.result.parts.map((p) => `${p.key}:${p.points}`).join(" "), `t=${o.result.state.tick}`);
  }
  console.log(`${level}: ${ok}/${n} at 200 in ${Math.round(performance.now() - t0)} ms`);
}
