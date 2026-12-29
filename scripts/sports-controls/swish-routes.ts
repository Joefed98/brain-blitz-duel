/**
 * Swish binRev 12 (natural controls, 23 Dec 2026): which calls a throw may offer when it is flicked, and the oracle that
 * sinks them.
 *
 * A call is offered only when a person can flick it: some flick sinks it, and so do the flicks the level's `room` either
 * side of it in direction and in speed, together and halfway (SW12_LEVELS). On a set-up that moves, the same flick must
 * also hold TIMING ticks early and late, at MOVING_NEEDS of the PHASES timings tried across the moving parts' cycles.
 */
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import {
  BINTOSS_REV_FLICK, SW12_LEVELS, SW_INPUT_FLICK, SW_OUT_IN, SW_READY, SW_RUN_TICKS, SW_THROWS, sw11Candidates, sw12Throw, swInit, swSetup, swStep,
  type SwLevel, type SwSetup, type SwState,
} from "../../src/lib/arcade/swish10";
import { swTry } from "../swish10-oracle";

const PHASES = 5;
const MOVING_NEEDS = 2;
/** Ticks early or late a flick on a moving set-up may be. */
const TIMING = 4;
/** No throw sooner than 0.5 s after the ball is in hand: the tap to call, then the flick. */
export const SW12_WAIT = 30;
/** The flicks tried: a direction every 2 degrees to 64 either side, a speed every 7%, from a slow flick to a hard one. */
const DEG = 65536 / 360;
const DIRS = Array.from({ length: 65 }, (_, i) => Math.round((i - 32) * 2 * DEG)).sort((a, b) => Math.abs(a) - Math.abs(b));
const SPEEDS = Array.from({ length: 38 }, (_, i) => Math.round(1000 * 1.07 ** i));

const inOrder = (want: readonly number[], order: readonly number[]) => {
  let at = 0;
  for (const i of order) if (i === want[at]) at++;
  return at >= want.length;
};

export interface Flick {
  dir: number;
  speed: number;
}

/** For each call wanted, a flick from round tick t0 that sinks it with the level's room (null: none) and how many the grid held. */
export function flicksAt(setup: SwSetup, t0: number, wants: readonly (readonly number[])[], level: SwLevel): { flick: Flick | null; n: number }[] {
  const { angle, speed } = SW12_LEVELS[level].room;
  const da = Math.round((angle / 10) * DEG);
  const still = !setup.per && setup.items.every((it) => !it.mv);
  const out = wants.map(() => ({ flick: null as Flick | null, n: 0 }));
  const sinks = (want: readonly number[], t: number, dir: number, v: number) => {
    const p = sw12Throw(dir, v);
    const r = swTry(setup, t, p.vx, p.vz);
    return r.out === SW_OUT_IN && inOrder(want, r.order);
  };
  for (const dir of DIRS) for (const v of SPEEDS) {
    const p = sw12Throw(dir, v);
    const r = swTry(setup, t0, p.vx, p.vz);
    if (r.out !== SW_OUT_IN || !r.order.length) continue;
    for (const [k, want] of wants.entries()) {
      const o = out[k]!;
      if (!inOrder(want, r.order)) continue;
      o.n++;
      if (o.flick) continue;
      let room = true;
      for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]] as const)
        if (!sinks(want, t0, dir + Math.round(da * x), Math.round(v * (1 + (speed * y) / 100)))) { room = false; break; }
      if (room && !still) for (const late of [-TIMING, TIMING]) if (!sinks(want, t0 + late, dir, v)) room = false;
      if (room) o.flick = { dir, speed: v };
    }
  }
  return out;
}

const memo = new Map<string, number[] | null>();

/** The calls each of a seed's ten throws offers (sw11Candidates' bits), or null when a set-up can't offer what it must. */
export function sw12Calls(seed: number, level: SwLevel): number[] | null {
  const key = `${level} ${seed}`;
  const had = memo.get(key);
  if (had !== undefined) return had;
  const masks: number[] = [];
  let planned = 0;
  let offered = 0;
  for (let n = 0; n < SW_THROWS; n++) {
    const setup = swSetup(seed, n, level, BINTOSS_REV_FLICK);
    const adds = SW12_LEVELS[level].plan[n]!;
    const cands = sw11Candidates(setup.items.length, adds.includes("d"));
    const still = !setup.per && setup.items.every((it) => !it.mv);
    const period = Math.max(setup.per, ...setup.items.map((it) => (it.mv ? it.per : 0)), 1);
    const good = cands.map(() => 0);
    const size = cands.map(() => 0);
    for (let p = 0; p < (still ? 1 : PHASES); p++)
      flicksAt(setup, 600 + Math.floor((p * period) / PHASES), cands, level).forEach((r, k) => {
        if (r.flick) good[k]!++;
        size[k]! += r.n;
      });
    const can = (k: number) => good[k]! >= (still ? 1 : MOVING_NEEDS);
    let mask = 0;
    cands.forEach((c, k) => {
      if (c.length === 1 && can(k)) mask |= 1 << k;
    });
    const doubles = cands.map((c, k) => ({ c, k })).filter(({ c, k }) => c.length === 2 && can(k));
    doubles.sort((a, b) => size[b.k]! - size[a.k]! || a.k - b.k);
    if (doubles.length) mask |= 1 << doubles[0]!.k;
    if (adds.includes("d")) {
      planned++;
      if (doubles.length) offered++;
    }
    if (!mask) {
      memo.set(key, null);
      return null;
    }
    masks.push(mask);
  }
  const out = offered * 2 >= planned ? masks : null;
  memo.set(key, out);
  return out;
}

/** A flawless run: the two-object call where one is offered, else a single, each with the level's room, the timing waited for. */
export function sw12OracleEvents(seed: number, level: SwLevel, calls: readonly number[]): ArcadeInputEvent[] {
  let s: SwState = swInit(seed, level, BINTOSS_REV_FLICK, calls);
  const events: ArcadeInputEvent[] = [];
  let plan: ArcadeInputEvent | null = null;
  while (!s.ended && s.tick < SW_RUN_TICKS) {
    if (!plan && s.phase === SW_READY) {
      const setup = s.setups[s.throwIndex]!;
      const double = setup.calls.findIndex((c) => c.length > 1);
      const still = !setup.per && setup.items.every((it) => !it.mv);
      for (let wait = SW12_WAIT; !plan && wait < 260; wait += 14) {
        const at = s.tick + wait;
        const found = flicksAt(setup, at, setup.calls, level);
        const k = double >= 0 && found[double]!.flick ? double : double >= 0 && wait < 160 ? -1 : found.findIndex((r) => r.flick);
        if (k >= 0) plan = { t: at, k: SW_INPUT_FLICK, a: found[k]!.flick!.dir, b: found[k]!.flick!.speed, c: k + 1, d: 0 };
        if (still && !plan && double < 0) break;
      }
      plan ??= { t: s.tick + SW12_WAIT, k: SW_INPUT_FLICK, a: 0, b: 4000, c: 0, d: 0 };
    }
    const now = plan && plan.t === s.tick + 1 ? plan : null;
    if (now) {
      events.push(now);
      plan = null;
    }
    s = swStep(s, now);
  }
  return events;
}
