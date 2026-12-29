/**
 * Top Bins freekickRev 10's oracle: ten goals out of ten with flicks a person can make, at least four into a top corner.
 * Every flick on a grid flies through the sim's own flight (freekickV10.ts); one is kept only where flicks the level's
 * `room` either side of it in direction and speed (and a little in where and how the ball is struck) do the same. The
 * keeper reads the last two sides only, so a walk over (last two sides, corners so far) finds the run.
 */
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import {
  FK10_LEVEL_SETTINGS, FK8_AIM, FK8_BALL_R, FK8_INPUT_FLICK, FK8_INPUT_MODE, FK8_INPUT_RUN, FK8_KICKS, FK8_OUT_GOAL, FK8_SQUARE, FK9_CORNERS, FREEKICK_REV_10,
  fk10Corner, fk10Kick, fk10Pitch, fk8Init, fk8IsOver, fk8KeeperStart, fk8Plan, fk8Step, type Fk8Kick, type Fk8Level, type Fk8State,
} from "../../src/lib/arcade/freekickV8";
import { FK10_KEEPER_Z, fk10FlyTick, fk10Keeper, fk10Launch, fk10Pack, fk10Saves, fk10Strike, type Fk10Fly } from "../../src/lib/arcade/freekickV10";

export interface Fk10Flick {
  mode: 0 | 1;
  /** Direction, speed, strike point (low, side) and curve, as the log keeps them. */
  a: number;
  b: number;
  low: number;
  side: number;
  d: number;
}
interface Option {
  side: number;
  corner: boolean;
  flick: Fk10Flick;
}

/** The margin either side of every flick used: degrees × 10 and percent of the speed. */
export const FK10_ROOM: Readonly<Record<Fk8Level, { angle: number; speed: number }>> = {
  easy: { angle: 18, speed: 7 },
  normal: { angle: 14, speed: 6 },
  hard: { angle: 11, speed: 5 },
  expert: { angle: 9, speed: 4 },
};
/** The run-up before a flick lands (ticks): the finger is on the glass about this long. */
export const FK10_RUN = 9;

/** A flick's path with nobody in goal: its end, and where and when it crosses the keeper's plane. */
interface Path {
  goal: boolean;
  corner: boolean;
  side: number;
  t: number;
  x: number;
  y: number;
}
function pathOf(k: Fk8Kick, level: Fk8Level, f: Fk10Flick): Path {
  const L = FK10_LEVEL_SETTINGS[level];
  const p = fk10Pitch(k);
  const sx = f.mode ? k.px : k.bx;
  const sz = f.mode ? k.pz : k.bz;
  const fly: Fk10Fly = { ...fk10Launch({ ...k }, L, p, sx, sz, fk10Strike(L, sx, sz, f.a, f.b, fk10Pack(f.low, f.side), f.d), 0, true), out: 0 };
  let at = { t: 0, x: 0, y: 0 };
  while (!fly.out) {
    const { x, y, z } = fly;
    fk10FlyTick(fly, k, L, p.late, p.wallHalf, p.wallH, true);
    const plane = FK10_KEEPER_Z * 256;
    if (z > plane && (fly.z <= plane || fly.out)) {
      const part = Math.min(1024, Math.trunc(((z - plane) * 1024) / Math.max(1, z - fly.z)));
      at = { t: fly.t, x: Math.trunc((x + Math.trunc(((fly.x - x) * part) / 1024)) / 256), y: Math.max(FK8_BALL_R, Math.trunc((y + Math.trunc(((fly.y - y) * part) / 1024)) / 256)) };
    }
  }
  return { goal: fly.out === FK8_OUT_GOAL && !fly.frame, corner: fk10Corner(k, fly), side: fly.cx >= 0 ? 1 : -1, ...at };
}

const LOWS = [100, 60, 20, -30];
const CURVES = [0, -80, 80, -140, 140, -200, 200];
const SPEEDS = [2000, 2400, 2850, 3400, 4000, 4700, 5500, 6500, 7700, 9000];

/** Every kind of goal (side, corner or not) a steady hand can score from here, keeper starting at `k0`. */
function options(k: Fk8Kick, level: Fk8Level, k0: number, cache: Map<string, Path>): Option[] {
  const L = FK10_LEVEL_SETTINGS[level];
  const room = FK10_ROOM[level];
  const turn = Math.round((room.angle * 65536) / 3600);
  const beats = (f: Fk10Flick): Path | null => {
    const key = `${f.mode},${f.a},${f.b},${f.low},${f.d}`;
    let p = cache.get(key);
    if (!p) cache.set(key, (p = pathOf(k, level, f)));
    return p.goal && !fk10Saves(fk10Keeper(L, k0, p.x, p.y, p.t), p.x, p.y) ? p : null;
  };
  const best = new Map<string, Option>();
  for (const mode of [0, 1] as const) {
    for (const low of LOWS) for (const d of CURVES) for (const b of SPEEDS) for (let a = -4200; a <= 4200; a += 200) {
      const f: Fk10Flick = { mode, a, b, low, side: 0, d };
      const p = beats(f);
      if (!p) continue;
      const key = `${p.side}:${p.corner}`;
      if (best.has(key)) continue;
      const near: Fk10Flick[] = [
        { ...f, a: a - turn }, { ...f, a: a + turn }, { ...f, b: Math.round((b * (100 - room.speed)) / 100) }, { ...f, b: Math.round((b * (100 + room.speed)) / 100) },
        { ...f, low: Math.max(-100, low - 6) }, { ...f, low: Math.min(100, low + 6) }, { ...f, d: d - 15 }, { ...f, d: d + 15 },
      ];
      if (near.every((n) => { const q = beats(n); return q && q.side === p.side && (!p.corner || q.corner); })) best.set(key, { side: p.side, corner: p.corner, flick: f });
    }
    if (best.size === 4 || (best.has("1:true") && best.has("-1:true"))) break;
  }
  return [...best.values()];
}

/** A flick for each kick that makes 200, or null when this deal has none. */
export function fk10Plan(seed: number, level: Fk8Level): Fk10Flick[] | null {
  const kicks = fk8Plan(seed, level, FREEKICK_REV_10).kicks;
  const seen = new Map<string, Fk10Flick[] | null>();
  const opts = new Map<string, Option[]>();
  const paths = kicks.map(() => new Map<string, Path>());
  const go = (i: number, sides: readonly number[], corners: number): Fk10Flick[] | null => {
    if (i === FK8_KICKS) return corners >= FK9_CORNERS ? [] : null;
    if (corners + (FK8_KICKS - i) < FK9_CORNERS) return null;
    const key = `${i}:${sides.join()}:${corners}`;
    if (seen.has(key)) return seen.get(key)!;
    const k0 = fk8KeeperStart(level, sides, FREEKICK_REV_10);
    const at = `${i}:${k0}`;
    let list = opts.get(at);
    if (!list) opts.set(at, (list = options(kicks[i]!, level, k0, paths[i]!).sort((x, y) => Number(y.corner) - Number(x.corner))));
    let found: Fk10Flick[] | null = null;
    for (const o of list) {
      const rest = go(i + 1, [...sides, o.side].slice(-2), Math.min(FK9_CORNERS, corners + (o.corner ? 1 : 0)));
      if (rest) {
        found = [o.flick, ...rest];
        break;
      }
    }
    seen.set(key, found);
    return found;
  };
  return go(0, [], 0);
}

/** Plays a flick a kick through the sim: the pass a beat after the kick opens, the strike on the runner's meeting tick. */
export function fk10Play(seed: number, level: Fk8Level, flicks: readonly (Fk10Flick | null)[], wait = 0): { events: ArcadeInputEvent[]; state: Fk8State } {
  const events: ArcadeInputEvent[] = [];
  const at = new Map<number, ArcadeInputEvent>();
  const put = (e: ArcadeInputEvent) => (events.push(e), at.set(e.t, e));
  let s = fk8Init(seed, level, FREEKICK_REV_10);
  let planned = -1;
  while (!fk8IsOver(s)) {
    if (s.phase === FK8_AIM && planned !== s.k) {
      planned = s.k;
      const f = flicks[s.k];
      const t0 = s.tick + 1 + wait;
      if (f) {
        if (f.mode === 1) put({ t: t0, k: FK8_INPUT_MODE, a: 1, b: 0, c: 0, d: 0 });
        const t = f.mode === 1 ? t0 + FK8_SQUARE + FK10_LEVEL_SETTINGS[level].ring : t0 + FK10_RUN;
        put({ t: t - FK10_RUN, k: FK8_INPUT_RUN, a: 1, b: 0, c: 0, d: 0 });
        put({ t, k: FK8_INPUT_FLICK, a: f.a, b: f.b, c: fk10Pack(f.low, f.side), d: f.d });
      }
    }
    s = fk8Step(s, at.get(s.tick + 1) ?? null);
  }
  return { events, state: s };
}

/** How many goals and corners a hand with this much error (degrees × 10, percent) makes of a plan (a measure, not a check). */
export function fk10Try(k: Fk8Kick, level: Fk8Level, f: Fk10Flick, k0: number): number {
  const sx = f.mode ? k.px : k.bx;
  const sz = f.mode ? k.pz : k.bz;
  const fly = fk10Kick(k, level, sx, sz, { a: f.a, b: f.b, c: fk10Pack(f.low, f.side), d: f.d }, k0).fly;
  const p = fk10Pitch(k);
  while (!fly.out) fk10FlyTick(fly, k, FK10_LEVEL_SETTINGS[level], p.late, p.wallHalf, p.wallH);
  return fly.out === FK8_OUT_GOAL ? (fk10Corner(k, fly) ? 2 : 1) : 0;
}
