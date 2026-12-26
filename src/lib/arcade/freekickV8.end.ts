/**
 * Top Bins' round end as its drawings read it (looks build, December 2026; display only: nothing here is stored, scored
 * or replayed). The win and loss reading is Joe's (24 Dec 2026): a kicks game with no finish line is won at 150 or
 * more; a loss shows the clock if a kick was left untaken, else whatever last kept the ball out.
 */
import { roundEndNow, roundEndProgress } from "@/lib/roundEnd/moment";
import { scoreOutcome, type RoundOutcome } from "@/lib/roundEnd/types";
import { FK10_KEEPER_Z } from "./freekickV10";
import { FK8_GOAL_HALF_W, FK8_KICKS, FK8_OUT_GOAL, FK8_OUT_SAVED, FK8_OUT_UNTAKEN, FK8_OVER, FK8_SETTLE, FREEKICK_REV_10, fk8Score, fk8StrikePoint, type Fk8State } from "./freekickV8";

export type Fk8LossCause = "clock" | "save" | "woodwork";

function lossCause(s: Readonly<Fk8State>): Fk8LossCause {
  let cause: Fk8LossCause = "clock";
  for (const o of s.outs) {
    if (o < 0 || o === FK8_OUT_UNTAKEN) return "clock";
    if (o !== FK8_OUT_GOAL) cause = o === FK8_OUT_SAVED ? "save" : "woodwork";
  }
  return cause;
}
/** Null on a deal older than the signed look: it keeps the end it was played with. */
export const fk8Outcome = (s: Readonly<Fk8State>): RoundOutcome | null => ((s.freekickRev ?? 0) < FREEKICK_REV_10 ? null : scoreOutcome(fk8Score(s as Fk8State), lossCause(s)));

export interface Fk8End {
  win: boolean;
  cause: Fk8LossCause;
  /** How far the finish has run, 0…1; 1 holds its last frame (the box over it, or reduced motion). */
  p: number;
  still: boolean;
}

/** The finish as it stands, or null while the round is played (and where nothing has asked for one). */
export function fk8End(nowMs: number): Fk8End | null {
  const m = roundEndNow("freekick");
  if (!m) return null;
  return {
    win: m.outcome.result === "win",
    cause: m.outcome.result === "loss" ? (m.outcome.cause as Fk8LossCause) : "clock",
    p: m.phase === "finish" ? roundEndProgress(m, nowMs) : 1,
    still: m.still,
  };
}

const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));
const ease = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;

/**
 * Where the ball is drawn once a kick is dealt with (m; both views, scenery only): dropped in the net, pushed down in
 * front of the keeper, gathered by him, back to the kicker off the frame, or on its spot with the clock gone. `at` is the
 * sim's own place for it and `r` its drawn radius.
 */
export function fk10BallPlace(
  s: Readonly<Fk8State>, end: Fk8End | null, at: { x: number; y: number; z: number }, r: number, claim: { x: number; y: number; z: number; k: number } | null,
): { x: number; y: number; z: number; back: number; turn: number } {
  const kk = Math.min(s.k, FK8_KICKS - 1), out = s.outs[kk] ?? -1, settled = s.phase === FK8_SETTLE || s.phase === FK8_OVER, W = FK8_GOAL_HALF_W / 1000;
  const since = settled && s.fly ? Math.max(0, s.fly.t - (s.fly.outT || s.fly.t)) : 0, t = since / 60;
  let { x, y, z } = at;
  if (settled && out === FK8_OUT_GOAL && s.fly) {
    const drop = Math.max(0, t - 0.28);
    z = Math.max(-1.55 + 0.35 * ease(drop / 0.5), z);
    x = clamp(x, -W + 0.2, W - 0.2);
    y = Math.max(r, (s.at[kk * 2 + 1] ?? 0) / 1000 - 4.9 * drop * drop);
  } else y = Math.max(y, r);
  if (settled && out === FK8_OUT_SAVED && s.fly) {
    // Off his gloves and down in front of him, where he can gather it.
    const u = Math.min(t, 0.9);
    x = (s.at[kk * 2] ?? 0) / 1000;
    y = Math.max(r, (s.at[kk * 2 + 1] ?? 0) / 1000 - 4.9 * u * u);
    z = FK10_KEEPER_Z / 1000 + r + 0.9 * u;
  }
  if (claim) (x = lerp(x, claim.x, claim.k)), (y = lerp(y, claim.y, claim.k)), (z = lerp(z, claim.z, claim.k));
  const p = fk8StrikePoint(s as Fk8State), back = end && !end.win && end.cause === "woodwork" && out !== FK8_OUT_GOAL && out !== FK8_OUT_SAVED ? end.p : 0;
  if (back > 0) {
    // Off the frame, the wall or the board and back to the kicker, three bounces and a roll.
    const u = 1 - (1 - Math.min(1, back / 0.8)) ** 1.8, high = back >= 0.8 ? 0 : Math.abs(Math.cos(u * Math.PI * 2.5)) * (1 - u) * Math.max(1.2, y);
    x = lerp(clamp(x, -W, W), p.x / 1000 + 0.35, u);
    z = lerp(Math.max(z, 0.2), p.z / 1000 - 0.15, u);
    y = r + high;
  }
  if (end && !end.win && end.cause === "clock" && s.fly == null) (x = p.x / 1000), (z = p.z / 1000), (y = r);
  const flown = s.fly ? Math.min(s.fly.t, (s.fly.outT || 999) + 20) : 0;
  return { x, y, z, back, turn: -flown * 0.24 + back * 26 };
}
