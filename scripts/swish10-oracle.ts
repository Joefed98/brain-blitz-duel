/**
 * Swish binRev 10's oracle (the comeback, 18 Dec 2026): a player who reads every set-up. For each throw it waits a
 * moment (SW_ORACLE_WAIT ticks after the ball is in hand, more on a moving set-up while it searches the timing), then
 * searches the drag (pace across and away) through the sim's own flight for a basket meeting a call, keeping the one
 * with the most bank points. It calls on every throw. Used by the deal builder (swish10-deal.ts), the checks and the
 * arcade-standard entry; the score it reaches is the server's, as the run goes through the stored grade.
 */
import {
  SW_INPUT_THROW, SW_OUT_FLYING, SW_OUT_IN, SW_OUT_MISS, SW_OUT_RIM, SW_RUN_TICKS, SW_THROWS, SW_V_MAX, SW_VZ_MIN,
  swBankPoints, swCallMet, swFlyTick, swInit, swLaunch, swStep, swScore, type SwLevel, type SwSetup, type SwState,
} from "../src/lib/arcade/swish10";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";

export const SW_ORACLE_WAIT = 15;
/** On a moving set-up, a shot paying this many bank points ends the search for a better timing. */
export const SW_ORACLE_ENOUGH = 20;

export interface SwShot {
  vx: number;
  vz: number;
  call: number;
  bank: number;
  delay: number;
}

/** Fly one throw from round tick `tick0` (the throw event's tick): its outcome and banks. */
export function swTry(setup: SwSetup, tick0: number, vx: number, vz: number): { out: number; order: number[] } {
  const b = swLaunch(vx, vz);
  const dropped = { v: 0 };
  for (let t = tick0; t < tick0 + 240; t++) {
    let o = swFlyTick(b, setup, t, dropped);
    if (o === SW_OUT_RIM) o = SW_OUT_FLYING;
    if (o !== SW_OUT_FLYING) return { out: dropped.v && o === SW_OUT_MISS ? SW_OUT_MISS : o, order: b.order };
  }
  return { out: SW_OUT_MISS, order: b.order };
}

function score(setup: SwSetup, order: number[], call: number, expert: boolean): number {
  if (!swCallMet(setup, call, order)) return -1;
  void expert;
  return swBankPoints(setup, order);
}

/** The best shot for a set-up from round tick `ready` (the tick the ball is in hand). */
export function swBestShot(setup: SwSetup, ready: number, expert: boolean, moving: boolean): SwShot | null {
  const delays = moving ? [0, 12, 24, 36, 48, 60, 72, 90, 110, 130] : [0];
  let best: SwShot | null = null;
  for (const extra of delays) {
    const delay = SW_ORACLE_WAIT + extra;
    const t0 = ready + delay;
    // The first fly tick is the throw's own tick (the event applies then flies the same tick).
    const hits: { vx: number; vz: number }[] = [];
    for (let vz = 400; vz <= SW_V_MAX; vz += 40) {
      for (let vx = -SW_V_MAX; vx <= SW_V_MAX; vx += 40) {
        const r = swTry(setup, t0, vx, vz);
        if (r.out === SW_OUT_IN && r.order.length > 0) hits.push({ vx, vz });
      }
    }
    // Refine round each coarse hit and score every call.
    const seen = new Set<number>();
    for (const h of hits) {
      for (let dz = -32; dz <= 32; dz += 8) {
        for (let dx = -32; dx <= 32; dx += 8) {
          const vx = h.vx + dx;
          const vz = h.vz + dz;
          if (vz < SW_VZ_MIN || vz > SW_V_MAX || Math.abs(vx) > SW_V_MAX) continue;
          const key = vx * 4096 + vz;
          if (seen.has(key)) continue;
          seen.add(key);
          const r = swTry(setup, t0, vx, vz);
          if (r.out !== SW_OUT_IN) continue;
          for (let call = 1; call <= setup.calls.length; call++) {
            const v = score(setup, r.order, call, expert);
            if (v < 0) continue;
            // Prefer the most bank points, then the shot at the middle of a wide window (fewer near-misses), then a
            // combo call (it is the longest).
            if (!best || v > best.bank || (v === best.bank && call > best.call && extra === best.delay - SW_ORACLE_WAIT)) best = { vx, vz, call, bank: v, delay };
          }
        }
      }
    }
    // A still set-up needs one timing; a moving one stops at the first timing that pays well.
    if (best && (!moving || best.bank >= SW_ORACLE_ENOUGH)) break;
  }
  return best;
}

/** The oracle's whole run: one event per throw. */
export function swOracleRun(seed: number, level: SwLevel): { events: ArcadeInputEvent[]; state: SwState; score: number } {
  let s = swInit(seed, level);
  const events: ArcadeInputEvent[] = [];
  const expert = level === "expert";
  const moving = level === "hard" || level === "expert";
  let plan: { t: number; ev: ArcadeInputEvent } | null = null;
  while (!s.ended && s.tick < SW_RUN_TICKS) {
    const t = s.tick + 1;
    if (!plan && s.phase === 0 && s.throwIndex < SW_THROWS) {
      const shot = swBestShot(s.setups[s.throwIndex]!, s.tick, expert, moving);
      const at = s.tick + (shot?.delay ?? SW_ORACLE_WAIT);
      const ev: ArcadeInputEvent = shot
        ? { t: at, k: SW_INPUT_THROW, a: shot.vx, b: shot.vz, c: shot.call, d: 0 }
        : { t: at, k: SW_INPUT_THROW, a: 0, b: 900, c: 0, d: 0 };
      plan = { t: at, ev };
    }
    let input: ArcadeInputEvent | null = null;
    if (plan && plan.t === t) {
      input = plan.ev;
      events.push(plan.ev);
      plan = null;
    }
    s = swStep(s, input);
  }
  return { events, state: s, score: swScore(s) };
}
