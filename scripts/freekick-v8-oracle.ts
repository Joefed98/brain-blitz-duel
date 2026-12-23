/**
 * Top Bins freekickRev 8's oracle (comebacks build 2, 18 Dec 2026): the best run a flawless player can make on a
 * seed, found exactly. Each kick's reachable goals (by the side they go in, and whether they go through the hoop,
 * under a jumping wall or off the short pass) come from a search of every drawn line on a fine grid through the sim's
 * own decision (fk8Resolve); the keeper's read only depends on the last two goal sides, so a dynamic programme over
 * the kicks (last two sides, the feature counts, the streak) finds the best score and its shots. The run is then played
 * through the sim to an input log (events on the ticks the sim applies them).
 */
import { recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  FK8_AIM,
  FK8_INPUT_MODE,
  FK8_INPUT_SHOT,
  FK8_KICKS,
  FK8_LEVEL_SETTINGS,
  FK8_OUT_GOAL,
  FK8_SQUARE,
  FREEKICK_INPUT_RANGES_V8,
  fk8Init,
  fk8IsOver,
  fk8Plan,
  fk8Resolve,
  fk8Score,
  fk8Shot,
  fk8Step,
  type Fk8Kick,
  type Fk8Level,
  type Fk8State,
} from "../src/lib/arcade/freekickV8";

/** One shot: mode (0 direct, 1 pass) and the line's four numbers. */
export interface Fk8Line {
  mode: number;
  a: number;
  b: number;
  c: number;
  d: number;
}

export interface Fk8Option {
  side: number;
  hoop: boolean;
  under: boolean;
  pass: boolean;
  line: Fk8Line;
}

const DRIVE_C = [0, -10, 10, -20, 20, -30, 30];
const CURL_C = [-60, 60, -100, 100, -150, 150, -200, 200, -250, 250];

/** Every distinct goal kind a kick allows after a history of goal sides (cached by the last two sides). */
export function fk8KickOptions(k: Fk8Kick, level: Fk8Level, sides: readonly number[]): Fk8Option[] {
  const best = new Map<string, Fk8Option>();
  for (const mode of [0, 1]) {
    const sx = mode ? k.px : k.bx;
    const sz = mode ? k.pz : k.bz;
    const tryLine = (a: number, b: number, c: number) => {
      const shot = fk8Shot(k, level, sx, sz, a, b, c, 1000, mode === 1);
      const r = fk8Resolve(k, level, shot, sides);
      if (r.out !== FK8_OUT_GOAL) return;
      const opt: Fk8Option = { side: shot.cx >= 0 ? 1 : -1, hoop: r.hoop, under: r.under, pass: mode === 1, line: { mode, a, b, c, d: 1000 } };
      const key = `${opt.side}:${opt.hoop ? 1 : 0}${opt.under ? 1 : 0}${opt.pass ? 1 : 0}`;
      if (!best.has(key)) best.set(key, opt);
    };
    for (let a = -340; a <= 340; a += 10) {
      for (const c of DRIVE_C) for (let b = 15; b <= 60; b += 5) tryLine(a, b, c);
      for (const c of CURL_C) for (let b = 120; b <= 225; b += 7) tryLine(a, b, c);
    }
  }
  return [...best.values()];
}

/** The score a run's tallies make (fk8Parts' sum, acted). */
function tally(goals: number, hoops: number, under: number, pass: number, five: boolean): number {
  return Math.floor((100 * Math.min(goals, 8)) / 8) + 10 * Math.min(hoops, 4) + 5 * Math.min(under, 4) + 5 * Math.min(pass, 5) + (five ? 15 : 0);
}

/** The best plan for a seed at a level: one line per kick (null: a deliberate miss). */
export function fk8OraclePlan(seed: number, level: Fk8Level): { score: number; lines: (Fk8Line | null)[] } {
  const plan = fk8Plan(seed, level);
  const memoOpts = new Map<string, Fk8Option[]>();
  const opts = (k: number, sides: number[]) => {
    const key = `${k}:${sides.slice(-2).join(",")}`;
    let o = memoOpts.get(key);
    if (!o) {
      o = fk8KickOptions(plan.kicks[k]!, level, sides.slice(-2));
      memoOpts.set(key, o);
    }
    return o;
  };
  const memo = new Map<string, { score: number; lines: (Fk8Line | null)[] }>();
  const go = (k: number, sides: number[], goals: number, hoops: number, under: number, pass: number, streak: number, five: boolean): { score: number; lines: (Fk8Line | null)[] } => {
    if (k === FK8_KICKS) return { score: tally(goals, hoops, under, pass, five), lines: [] };
    const key = `${k}|${sides.slice(-2).join(",")}|${Math.min(goals, 8)}|${Math.min(hoops, 4)}|${Math.min(under, 4)}|${Math.min(pass, 5)}|${Math.min(streak, 5)}|${five ? 1 : 0}`;
    const hit = memo.get(key);
    if (hit) return hit;
    // A miss: the streak breaks, the sides stay.
    const missed = go(k + 1, sides, goals, hoops, under, pass, 0, five);
    let bestRun = { score: missed.score, lines: [null as Fk8Line | null, ...missed.lines] };
    for (const o of opts(k, sides)) {
      const s = streak + 1;
      const r = go(k + 1, [...sides.slice(-1), o.side], goals + 1, hoops + (o.hoop ? 1 : 0), under + (o.under ? 1 : 0), pass + (o.pass ? 1 : 0), s, five || s >= 5);
      if (r.score > bestRun.score) bestRun = { score: r.score, lines: [o.line, ...r.lines] };
      if (bestRun.score === 200) break;
    }
    memo.set(key, bestRun);
    return bestRun;
  };
  return go(0, [], 0, 0, 0, 0, 0, false);
}

/** Plays a plan through the sim into an input log (events on the tick the sim applies them). */
export function fk8RunEvents(seed: number, level: Fk8Level, lines: readonly (Fk8Line | null)[]): { events: ArcadeInputEvent[]; state: Fk8State } {
  const events: ArcadeInputEvent[] = [];
  let s = fk8Init(seed, level);
  const at = new Map<number, ArcadeInputEvent>();
  let planned = -1;
  while (!fk8IsOver(s)) {
    if (s.phase === FK8_AIM && planned !== s.k) {
      planned = s.k;
      const line = lines[s.k] ?? { mode: 0, a: 450, b: 20, c: 0, d: 1000 };
      const t0 = s.tick + 1;
      if (line.mode === 1) {
        const mode = { t: t0, k: FK8_INPUT_MODE, a: 1, b: 0, c: 0, d: 0 };
        const meet = t0 + FK8_SQUARE + FK8_LEVEL_SETTINGS[level].ring;
        const shot = { t: meet, k: FK8_INPUT_SHOT, a: line.a, b: line.b, c: line.c, d: line.d };
        recordInput(events, mode, FREEKICK_INPUT_RANGES_V8);
        recordInput(events, shot, FREEKICK_INPUT_RANGES_V8);
        at.set(mode.t, mode);
        at.set(shot.t, shot);
      } else {
        const shot = { t: t0, k: FK8_INPUT_SHOT, a: line.a, b: line.b, c: line.c, d: line.d };
        recordInput(events, shot, FREEKICK_INPUT_RANGES_V8);
        at.set(shot.t, shot);
      }
    }
    s = fk8Step(s, at.get(s.tick + 1) ?? null);
  }
  return { events, state: s };
}

/** The oracle's run on a seed: its input log and the sim's own score of it. */
export function fk8OracleRun(seed: number, level: Fk8Level): { events: ArcadeInputEvent[]; planned: number; score: number } {
  const p = fk8OraclePlan(seed, level);
  const { events, state } = fk8RunEvents(seed, level, p.lines);
  return { events, planned: p.score, score: fk8Score(state) };
}

if (import.meta.main) {
  const level = (process.argv[2] ?? "normal") as Fk8Level;
  for (let n = 1; n <= 12; n++) {
    const seed = (n * 2654435761) >>> 1;
    const t = Date.now();
    const r = fk8OracleRun(seed, level);
    console.log(seed, r.planned, r.score, `${Date.now() - t} ms`);
  }
}
