/**
 * The Reactor's two-thumb player (reactorRev 2, 22 Dec 2026; docs/arcade-standard/reactor.md): what every dealt seed is
 * proved with. It plays under a phone player's limits, not the witness's:
 *
 *  - two thumbs and no third finger: a step tile is only ever tapped by a thumb that holds no key;
 *  - a thumb does one thing (press, lift or tap) at most every THUMB_GAP ticks, and no two actions fall within ACTION_GAP;
 *  - an alarm's first step comes ALARM_READ ticks after it shows, the next steps STEP_GAP apart (HIDDEN_GAP on Expert,
 *    where each step is read as it appears), never a wrong one;
 *  - Start is let go near the middle of its green window, a good five ticks from either edge.
 *
 * It reads only what is on screen: the gauges, their bands, the demand's heading once the dial shows it, the alarm and the
 * Peak Demand warning. `provedRun` shifts its temperament (when to act on each gauge) until a run reaches 200.
 *
 *   bun scripts/reactor2-lib.ts --level=expert [--n=40] [--tries=400]   (how many random seeds it proves, a tool)
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  RC_CHECKPOINT_INTERVAL, RC_DEM_WARN, RC_GEN, RC_HEAT, RC_INPUT_HOLD, RC_INPUT_TAP, RC_KEY_COOL, RC_KEY_REFILL, RC_KEY_RODS, RC_KEY_START, RC_KEY_STEAM, RC_KEY_VENT, RC_POWER,
  RC_PRESS, RC_REV_BET, RC_REV_PEAK, RC_TANK, RC_TURB, rcBand, rcBit, rcCheckpoint, rcInit, rcOutFull, rcPeak, rcRules, rcStep, rcTune, reactorGameFor, reactorScore, type RcState,
} from "../src/lib/arcade/reactor";
import { encodeReactorRun, replayReactorRun, type ReactorResult } from "../src/lib/duel/reactor";
import { LEVELS, type Level } from "../src/lib/levels/levels";

export const THUMB_GAP = 9;
export const ACTION_GAP = 3;
export const ALARM_READ = 24;
export const STEP_GAP = 12;
export const HIDDEN_GAP = 18;

/** When the player acts: where in its band (0 the bottom, 1 the top) each gauge starts and stops being worked. */
export interface Temper {
  heat: number;
  heatStop: number;
  power: number;
  powerStop: number;
  press: number;
  pressStop: number;
  turb: number;
  turbStop: number;
  tank: number;
  tankStop: number;
  /** How much an alarm outranks the gauges, and how much a held key is favoured over a fresh one. */
  alarm: number;
  stick: number;
  /** reactorRev 3: where in the gold stripe Rods start and stop in Peak Demand (0 its foot, 1 the top), and the height in the range power is taken down from. */
  ride: number;
  rideStop: number;
  guard: number;
}
const KEYS = ["heat", "heatStop", "power", "powerStop", "press", "pressStop", "turb", "turbStop", "tank", "tankStop", "alarm", "stick", "ride", "rideStop", "guard"] as const satisfies readonly (keyof Temper)[];
/** What a reactorRev 2 proof, twelve figures long, leaves out. */
const LATER = [35, 75, 96];
/** A temperament from whole percents in KEYS' order (how the proofs are stored). */
export const temper = (pc: readonly number[]): Temper => Object.fromEntries(KEYS.map((k, i) => [k, (pc[i] ?? LATER[i - 12]!) / 100])) as unknown as Temper;
/** The plain temperament at each level (Expert's bands need the gauges worked earlier). */
const PLAIN = [55, 30, 60, 85, 60, 35, 50, 80, 45, 85, 75, 15];
export const TEMPERS: Readonly<Record<Level, readonly number[]>> = { easy: PLAIN, normal: PLAIN, hard: PLAIN, expert: [41, 11, 50, 98, 50, 35, 55, 97, 100, 88, 105, 41] };

/** reactorRev 3's: power sits in the gold stripe all minute. */
const BET = [55, 30, 78, 90, 60, 35, 50, 80, 45, 85, 75, 15, 35, 70, 96];
export const TEMPERS_BET: Readonly<Record<Level, readonly number[]>> = { easy: [55, 30, 84, 93, 60, 35, 50, 80, 45, 85, 75, 15, 35, 70, 96], normal: BET, hard: BET, expert: [41, 11, 72, 90, 50, 35, 55, 97, 100, 88, 105, 41, 35, 70, 96] };

interface Thumb {
  key: number;
  at: number;
}

export function thumbRun(seed: number, level: Level, T: Temper = temper(TEMPERS[level]), rev: number = RC_REV_PEAK): { events: ArcadeInputEvent[]; state: RcState } {
  const rules = rcRules(level, rev);
  const K = rcTune(rev);
  let s = rcInit(seed, level, undefined, rev);
  const events: ArcadeInputEvent[] = [];
  const thumbs: Thumb[] = [{ key: -1, at: -99 }, { key: -1, at: -99 }];
  let lastAction = -99;
  let alarmSeen = -1;
  let alarmAt = 0;
  let lastTap = -99;
  while (!s.ended) {
    const t = s.tick + 1;
    const v = s.v;
    const holding = (k: number) => thumbs.some((h) => h.key === k);
    const norm = (i: number) => {
      const [lo, hi] = rcBand(s, i);
      return (v[i]! - lo) / (hi - lo);
    };
    const jobs = new Map<number, number>();
    const TAP = 9;
    const want = (k: number, u: number) => jobs.set(k, Math.max(jobs.get(k) ?? -9, u + (holding(k) ? T.stick : 0)));
    const peak = rcPeak(s);
    const ready = peak !== null && (peak.on || peak.left < 150);
    if (rules.sys > RC_GEN && !s.gen) {
      if (!holding(RC_KEY_START) || s.sweep < (K.winLo + K.winHi) / 2) want(RC_KEY_START, 3);
    }
    const heat = norm(RC_HEAT);
    if (heat > (holding(RC_KEY_COOL) ? T.heatStop : T.heat) && (rules.sys <= RC_TANK || v[RC_TANK]! > 0)) want(RC_KEY_COOL, heat);
    const p = norm(RC_POWER);
    const stripe = (rules.gold ?? K.od) / rules.span;
    const pStart = ready ? 1 - stripe * (1 - T.ride) : T.power;
    const pStop = ready ? 1 - stripe * (1 - T.rideStop) : T.powerStop;
    if (p < (holding(RC_KEY_RODS) ? pStop : pStart)) want(RC_KEY_RODS, ready ? Math.max(0.75, 1 - p) : 1 - p);
    const q = norm(RC_PRESS);
    if (q > (holding(RC_KEY_VENT) ? T.pressStop : T.press)) want(RC_KEY_VENT, q);
    // Power about to leave the top of its band: Vent or Coolant takes a little, whichever gauge has more to give.
    if (p > T.guard && !rules.one) want(q > heat ? RC_KEY_VENT : RC_KEY_COOL, 0.9);
    if (heat < 0.06 && !rules.one && p < 0.9) want(RC_KEY_RODS, 0.95);
    if (rules.sys > RC_TURB) {
      const next = s.deal.demand[s.demIdx];
      const aim = next && next[0]! - s.tick <= RC_DEM_WARN && next[1]! > s.demand ? next[1]! : s.demand;
      const spin = (v[RC_TURB]! - (aim - rules.window / 2)) / rules.window;
      if (spin < (holding(RC_KEY_STEAM) ? T.turbStop : T.turb) && q > 0.08) want(RC_KEY_STEAM, Math.min(1.2, 1 - spin));
    }
    if (rules.sys > RC_TANK) {
      const k = (v[RC_TANK]! - K.low) / (10_000 - K.low);
      if (k < (holding(RC_KEY_REFILL) ? T.tankStop : T.tank)) want(RC_KEY_REFILL, Math.min(1.1, 1.05 - k));
    }
    if (s.alarm >= 0) {
      if (alarmSeen !== s.alarm) {
        alarmSeen = s.alarm;
        alarmAt = t;
      }
      if (t - alarmAt >= ALARM_READ - THUMB_GAP) jobs.set(TAP, T.alarm + (1 - s.left / rules.alarmTicks) * 0.8);
    }
    const top = [...jobs.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 2).map(([k]) => k);
    let ev: ArcadeInputEvent | null = null;
    if (t - lastAction >= ACTION_GAP) {
      const mask = () => thumbs.reduce((m, h) => (h.key >= 0 ? m | rcBit(h.key) : m), 0);
      // Let go first: Start on its moment, then a key no longer wanted.
      for (const h of [...thumbs].sort((a) => (a.key === RC_KEY_START ? -1 : 1))) {
        if (h.key >= 0 && !top.includes(h.key) && t - h.at >= THUMB_GAP) {
          h.key = -1;
          h.at = t;
          ev = { t, k: RC_INPUT_HOLD, a: mask(), b: 0, c: 0, d: 0 };
          break;
        }
      }
      if (!ev) {
        const free = thumbs.find((h) => h.key < 0 && t - h.at >= THUMB_GAP);
        const next = top.find((k) => !holding(k));
        if (free && next === TAP) {
          if (t - alarmAt >= ALARM_READ && (s.done === 0 || t - lastTap >= (rules.hidden ? HIDDEN_GAP : STEP_GAP))) {
            free.at = t;
            lastTap = t;
            ev = { t, k: RC_INPUT_TAP, a: s.done, b: 0, c: 0, d: 0 };
          }
        } else if (free && next !== undefined) {
          free.key = next;
          free.at = t;
          ev = { t, k: RC_INPUT_HOLD, a: mask(), b: 0, c: 0, d: 0 };
        }
      }
    }
    if (ev) {
      lastAction = t;
      events.push(ev);
    }
    s = rcStep(s, ev);
  }
  return { events, state: s };
}

/** A reactorRev 2 input list played as the phone would (checkpoints included) and encoded for the server's replay. */
export function reactorRaw2(seed: number, level: Level, events: readonly ArcadeInputEvent[], rev: number = RC_REV_PEAK): string {
  const game = reactorGameFor(level, rev);
  const at = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  const cps = [];
  while (!game.isOver(s)) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % RC_CHECKPOINT_INTERVAL === 0) cps.push(rcCheckpoint(s));
  }
  return encodeReactorRun({ seed, claimedScore: game.score(s), events: [...events], endTick: s.tick, checkpoints: cps });
}

export interface Proof {
  /** The temperament that got there, whole percents. */
  pc: number[];
  events: ArcadeInputEvent[];
  raw: string;
  result: ReactorResult;
}
/** One run of a temperament, sent through the server's replay. */
export function proofOf(seed: number, level: Level, pc: readonly number[], rev: number = RC_REV_PEAK): Proof {
  const { events } = thumbRun(seed, level, temper(pc), rev);
  const raw = reactorRaw2(seed, level, events, rev);
  return { pc: [...pc], events, raw, result: replayReactorRun(seed, raw, rev, level) };
}
/** Shifts the plain temperament a little at a time, keeping what helps, until a run reaches 200 (or the tries run out). */
export function provedRun(seed: number, level: Level, tries = 400, rev: number = RC_REV_PEAK): Proof {
  let r = (seed ^ 0x6d2b79f5) >>> 0;
  const below = (n: number) => {
    r = (Math.imul(r ^ (r >>> 15), 0x2c1b3c6d) + 0x9e3779b1) >>> 0;
    return (r >>> 8) % n;
  };
  const worth = (pc: readonly number[]) => {
    const { state } = thumbRun(seed, level, temper(pc), rev);
    const K = rcTune(rev);
    const n = rcRules(level, rev).sys;
    const score = reactorScore(state);
    // Below 200 the shortfalls themselves break ties, so a step in the right direction is kept.
    return score === 200 ? 1000 : score + Math.min(1, state.out / rcOutFull(state)) + state.inBand.slice(0, n).reduce((a, x) => a + Math.min(1, x / K.sysFull), 0) / n;
  };
  let best = [...(rev === RC_REV_BET ? TEMPERS_BET : TEMPERS)[level]];
  let bestWorth = worth(best);
  for (let i = 1; i < tries && bestWorth < 1000; i++) {
    const pc = [...best];
    for (let n = 1 + below(3); n > 0; n--) {
      const k = below(pc.length);
      pc[k] = pc[k]! + below(41) - 20;
    }
    const w = worth(pc);
    if (w >= bestWorth) {
      best = pc;
      bestWorth = w;
    }
  }
  return proofOf(seed, level, best, rev);
}

if (import.meta.main) {
  const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
  const n = Number(arg("n", "40"));
  const tries = Number(arg("tries", "400"));
  const rev = Number(arg("rev", "2"));
  for (const level of LEVELS.filter((l) => arg("level", l) === l)) {
    const t0 = Date.now();
    const rows = Array.from({ length: n }, (_, i) => provedRun(1000 + i * 7919, level, tries, rev));
    const at200 = rows.filter((r) => r.result.score === 200 && !r.result.flagged).length;
    const first = rows.filter((r) => r.result.score === 200 && r.pc.join() === (rev === RC_REV_BET ? TEMPERS_BET : TEMPERS)[level].join()).length;
    const mean = (f: (r: ReactorResult) => number) => (rows.reduce((a, r) => a + f(r.result), 0) / n).toFixed(1);
    console.log(`${level}: ${at200} of ${n} at 200 (${first} on the plain temperament); best runs' mean score ${mean((r) => r.score)}, output ${mean((r) => r.out / 60)} s, doubled ${mean((r) => r.od / 60)} s, weakest system ${mean((r) => Math.min(...r.inBand) / 60)} s, clean ${mean((r) => r.cleanAlarms)}, meltdowns ${rows.filter((r) => r.result.meltdown).length}; ${Date.now() - t0} ms`);
  }
}
