/**
 * Flightpath bullRev 10's oracle (the comeback, 18 Dec 2026): an archer who reads every arrow. For each arrow it waits a
 * moment after the arrow is nocked (FP_ORACLE_WAIT ticks), then looks for the first release tick at which a full draw,
 * aimed off for the wind, the gusts in flight and the boss's place when the arrow arrives (less the sway at release),
 * lands in the X and, on a hoop arrow, threads the hoop. It moves to its aim on the tick before it lets go. Used by the
 * deal builder (flight10-deal.ts), the checks and the arcade-standard entry; the score it reaches is the server's.
 */
import {
  flightGame, fpBossAt, fpFlightTicks, fpGustAt, fpInit, fpLevelName, fpSway, fpStep, FP_ARROWS, FP_AIM_MAX, FP_DRAW_MAX,
  FP_INPUT_HOLD, FP_INPUT_RELEASE, FP_READY, FP_RUN_TICKS, FP_SHOW, FP_WIND_ACC, type FpLevel, type FpState,
} from "../src/lib/arcade/flight10";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";

export const FP_ORACLE_WAIT = 15;
/** How far ahead it looks for a release (ticks after the wait). */
export const FP_ORACLE_LOOK = 420;

/** The aim (quarter cm) that puts a full-draw release at tick tr in the X, or null when it is out of reach. */
export function fpOracleAim(s: FpState, tr: number): { b: number; c: number } | null {
  const plan = s.setup.arrows[s.arrowIndex]!;
  const level = fpLevelName(s);
  const T = fpFlightTicks(FP_DRAW_MAX, plan.d);
  let vx = 0;
  let dx = 0;
  for (let t = 1; t <= T; t++) {
    vx += plan.wind * FP_WIND_ACC + fpGustAt(s.rng, level, tr + t);
    dx += vx;
  }
  const boss = fpBossAt(plan, tr + T);
  const sway = fpSway({ drawV: FP_DRAW_MAX, breath: 0, breathUsed: 0, level: s.level, setup: s.setup, tick: tr });
  const b = Math.round((boss.x - dx - sway.x) / 64);
  const c = Math.round((boss.y - sway.y) / 64);
  if (Math.abs(b) > FP_AIM_MAX || Math.abs(c) > FP_AIM_MAX) return null;
  return { b, c };
}

/** Try a release at tr from a READY state (tick < tr - 1): the arrow it shoots, or null. */
function tryShot(s0: FpState, tr: number): { ok: boolean; hoopOn: boolean } {
  const aim = fpOracleAim(s0, tr);
  if (!aim) return { ok: false, hoopOn: false };
  let s = s0;
  while (s.tick < tr - 2) s = fpStep(s, null);
  s = fpStep(s, { t: tr - 1, k: FP_INPUT_HOLD, a: FP_DRAW_MAX, b: aim.b, c: aim.c, d: 0 });
  s = fpStep(s, { t: tr, k: FP_INPUT_RELEASE, a: FP_DRAW_MAX, b: aim.b, c: aim.c, d: 0 });
  const n = s.arrows.length;
  while (s.arrows.length === n && !s.ended) s = fpStep(s, null);
  const a = s.arrows[n];
  if (!a) return { ok: false, hoopOn: false };
  return { ok: a.x10 === 1 && (a.hoopOn === 0 || a.hoop === 1), hoopOn: a.hoopOn === 1 };
}

/** The oracle's whole run: two events an arrow. */
export function flight10OracleRun(seed: number, level: FpLevel): { events: ArcadeInputEvent[]; state: FpState; score: number } {
  let s = fpInit(seed, level);
  const events: ArcadeInputEvent[] = [];
  while (!s.ended && s.tick < FP_RUN_TICKS && s.arrowIndex < FP_ARROWS) {
    if (s.phase !== FP_READY) {
      s = fpStep(s, null);
      continue;
    }
    // Ready: find the first good release tick, then play the two events.
    const ready = s.tick;
    let tr = -1;
    let fallback = -1;
    for (let t = ready + FP_ORACLE_WAIT; t < ready + FP_ORACLE_WAIT + FP_ORACLE_LOOK && t < FP_RUN_TICKS - 80; t++) {
      if (fallback < 0 && fpOracleAim(s, t)) fallback = t;
      if (tryShot(s, t).ok) {
        tr = t;
        break;
      }
    }
    if (tr < 0) tr = fallback >= 0 ? fallback : ready + FP_ORACLE_WAIT;
    const aim = fpOracleAim(s, tr) ?? { b: 0, c: 0 };
    const hold: ArcadeInputEvent = { t: tr - 1, k: FP_INPUT_HOLD, a: FP_DRAW_MAX, b: aim.b, c: aim.c, d: 0 };
    const rel: ArcadeInputEvent = { t: tr, k: FP_INPUT_RELEASE, a: FP_DRAW_MAX, b: aim.b, c: aim.c, d: 0 };
    while (s.tick < tr - 2) s = fpStep(s, null);
    s = fpStep(s, hold);
    s = fpStep(s, rel);
    events.push(hold, rel);
    while (s.phase !== FP_SHOW && !s.ended) s = fpStep(s, null);
  }
  while (!s.ended && s.tick < FP_RUN_TICKS) s = fpStep(s, null);
  return { events, state: s, score: flightGame(level).score(s) };
}
