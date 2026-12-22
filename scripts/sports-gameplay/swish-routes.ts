/**
 * Swish binRev 11 (the agreed gameplay, 22 Dec 2026): which calls a throw may offer, and the oracle that sinks them.
 *
 * A call is offered only when it can be sunk off that set-up with room to spare: a throw sinks it, and so do the throws
 * SLACK either side of it in both the drag's directions, at STILL_NEEDS / MOVING_NEEDS of the PHASES timings tried across the
 * moving parts' cycles. A throw the level's plan gives a two-item call offers it only where one is possible. A seed is
 * dropped when a set-up can offer no call at all, or when fewer than half of those throws can offer their two-item call.
 */
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import {
  BINTOSS_REV_ROUTE, SW11_LEVELS, SW_INPUT_THROW, SW_OUT_IN, SW_READY, SW_RUN_TICKS, SW_THROWS, SW_V_MAX, sw11Candidates, swInit, swSetup, swStep,
  type SwLevel, type SwSetup, type SwState,
} from "../../src/lib/arcade/swish10";
import { swTry } from "../swish10-oracle";

/** Slack a throw must have, sim units of pace each way (the drag's own step is about 6). */
const SLACK = 10;
const PHASES = 5;
const MOVING_NEEDS = 2;
const STEP = 56;
/** No throw sooner than 0.25 s after the ball is in hand. */
const WAIT = 15;

const inOrder = (want: readonly number[], order: readonly number[]) => {
  let at = 0;
  for (const i of order) if (i === want[at]) at++;
  return at >= want.length;
};

/** For each call wanted, a throw that sinks it with slack at round tick t0 (null: none found) and how many the grid held. */
function routesAt(setup: SwSetup, t0: number, wants: readonly (readonly number[])[]): { shot: { vx: number; vz: number } | null; n: number }[] {
  const out = wants.map(() => ({ shot: null as { vx: number; vz: number } | null, n: 0 }));
  for (let vz = 420; vz <= SW_V_MAX; vz += STEP) {
    for (let vx = -SW_V_MAX; vx <= SW_V_MAX; vx += STEP) {
      const r = swTry(setup, t0, vx, vz);
      if (r.out !== SW_OUT_IN || !r.order.length) continue;
      for (const [k, want] of wants.entries()) {
        if (!inOrder(want, r.order)) continue;
        out[k]!.n++;
        if (out[k]!.shot) continue;
        // Room to spare: somewhere within the grid's cell, a throw whose neighbours sink it too.
        const sinks = (x: number, z: number) => {
          const q = swTry(setup, t0, x, z);
          return q.out === SW_OUT_IN && inOrder(want, q.order);
        };
        for (const [dx, dz] of [[0, 0], [20, 0], [-20, 0], [0, 20], [0, -20]] as const) {
          const x = vx + dx;
          const z = Math.min(SW_V_MAX - SLACK, vz + dz);
          if (Math.abs(x) + SLACK > SW_V_MAX) continue;
          if (sinks(x, z) && sinks(x - SLACK, z) && sinks(x + SLACK, z) && sinks(x, z - SLACK) && sinks(x, z + SLACK)) {
            out[k]!.shot = { vx: x, vz: z };
            break;
          }
        }
      }
    }
  }
  return out;
}

const memo = new Map<string, number[] | null>();

/** The calls each of a seed's ten throws offers (sw11Candidates' bits), or null when a set-up can't offer what it must. */
export function sw11Calls(seed: number, level: SwLevel): number[] | null {
  const key = `${level} ${seed}`;
  const had = memo.get(key);
  if (had !== undefined) return had;
  const masks: number[] = [];
  let planned = 0;
  let offered = 0;
  for (let n = 0; n < SW_THROWS; n++) {
    const setup = swSetup(seed, n, level, BINTOSS_REV_ROUTE);
    const adds = SW11_LEVELS[level].plan[n]!;
    const cands = sw11Candidates(setup.items.length, adds.includes("d"));
    const still = !setup.per && setup.items.every((it) => !it.mv);
    const period = Math.max(setup.per, ...setup.items.map((it) => (it.mv ? it.per : 0)), 1);
    const good = cands.map(() => 0);
    const size = cands.map(() => 0);
    for (let p = 0; p < (still ? 1 : PHASES); p++)
      routesAt(setup, 600 + Math.floor((p * period) / PHASES), cands).forEach((r, k) => {
        if (r.shot) good[k]!++;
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

/** A flawless run: the two-item call where one is offered, else a single, each with slack, the timing waited for. */
export function sw11OracleEvents(seed: number, level: SwLevel, calls: readonly number[]): ArcadeInputEvent[] {
  let s: SwState = swInit(seed, level, BINTOSS_REV_ROUTE, calls);
  const events: ArcadeInputEvent[] = [];
  let plan: ArcadeInputEvent | null = null;
  while (!s.ended && s.tick < SW_RUN_TICKS) {
    if (!plan && s.phase === SW_READY) {
      const setup = s.setups[s.throwIndex]!;
      const double = setup.calls.findIndex((c) => c.length > 1);
      const still = !setup.per && setup.items.every((it) => !it.mv);
      for (let wait = WAIT; !plan && wait < 260; wait += 14) {
        const at = s.tick + wait;
        const found = routesAt(setup, at, setup.calls);
        const k = double >= 0 && found[double]!.shot ? double : double >= 0 && wait < 200 ? -1 : found.findIndex((r) => r.shot);
        if (k >= 0) plan = { t: at, k: SW_INPUT_THROW, a: found[k]!.shot!.vx, b: found[k]!.shot!.vz, c: k + 1, d: 0 };
        if (still && !plan && double < 0) break;
      }
      plan ??= { t: s.tick + WAIT, k: SW_INPUT_THROW, a: 0, b: 900, c: 0, d: 0 };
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
