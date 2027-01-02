/**
 * How a poolRev 9 run of Cue Ball ends on the table (December 2026's signed finish; display only, it reads states and
 * writes none). Both views draw from this one timing: the black's drop lights its pocket as it happens, so the finish
 * grows out of the last shot with no cut, and a loss is told at the pocket it was lost in before the room dims.
 *
 * Time can run out with a shot in play. The sim then settles that shot at once; here it is rolled out on the table with
 * the sim's own poolRollTick from the last state seen, so no ball jumps to its place.
 */
import { reducedMotion } from "./art.renderer";
import { poolJawHit } from "./poolFx";
import {
  POOL_BLACK,
  POOL_CUE,
  POOL_POCKETS,
  POOL_REV_CUE,
  POOL_ROLL,
  POOL_SHOT_CAP,
  poolBallRUnits,
  poolIsSpot,
  poolIsStripe,
  poolNeedFor,
  poolRollTick,
  type PoolBall,
  type PoolSpin,
  type PoolState,
} from "./pool";

const TICK = 1000 / 60;
/** The finish's length by outcome (ms; the registration's). */
export const POOL_FINISH_MS = { win: 3400, loss: { clock: 3000, jaw: 3000, scratch: 3000 } };
/** The longest a shot cut off by the clock takes to roll out (ms): a longer one runs faster. */
const ROLL_MS = 1400;
/** How long a pocket's warm flash lasts at a loss (ms). */
export const POOL_FLASH_MS = 900;

export interface PoolSpot {
  x: number;
  y: number;
  /** Which of POOL_POCKETS. */
  i: number;
}

/** What set the player back last: the white down a pocket, or a ball of theirs left up by a pocket's jaws. */
interface Setback {
  cause: "scratch" | "jaw";
  tick: number;
  shot: number;
  ball: number;
  pocket: PoolSpot;
}

interface Rollout {
  frames: { x: number; y: number; down: number; downAt?: number }[][];
  ids: number[];
  /** Frame numbers of what happened, −1 when it did not. */
  black: number;
  cue: number;
  jaw: { at: number; ball: number; pocket: PoolSpot } | null;
}

/** What the views have seen of this run. */
const seen: {
  seed: number;
  tick: number;
  roll: PoolState | null;
  back: Setback | null;
  /** A ball off the jaws in the shot in play, a setback only if the shot ends with it still up. */
  jaw: Setback | null;
  /** The white's last fall: its shot, tick and place (units). */
  gone: { shot: number; tick: number; x: number; y: number } | null;
  out: { for: PoolState; roll: Rollout | null } | null;
  endAt: number;
} = { seed: -1, tick: -1, roll: null, back: null, jaw: null, gone: null, out: null, endAt: 0 };

export function poolEndReset(): void {
  ahead = null;
  Object.assign(seen, { seed: -1, tick: -1, roll: null, back: null, jaw: null, gone: null, out: null, endAt: 0 });
}

const pocketBy = (x: number, y: number): PoolSpot => {
  let i = 0;
  POOL_POCKETS.forEach((p, k) => {
    const q = POOL_POCKETS[i]!;
    if (Math.hypot(p.x - x, p.y - y) < Math.hypot(q.x - x, q.y - y)) i = k;
  });
  return { x: POOL_POCKETS[i]!.x / 256, y: POOL_POCKETS[i]!.y / 256, i };
};

/** The player's to pot: their own, and the black once enough are down. */
const wanted = (s: PoolState, id: number) => poolIsSpot(id) || (id === POOL_BLACK && s.spotsDown >= poolNeedFor(s.rev, s.level));

/** Once a drawn frame, before anything is drawn (poolV6.renderer.ts notePoolFrame). */
export function notePoolEnd(s: PoolState, nowMs: number): void {
  if (s.rev < POOL_REV_CUE) return;
  if (s.seed !== seen.seed || s.tick < seen.tick) {
    poolEndReset();
    seen.seed = s.seed;
  }
  if (s.over && !seen.endAt) seen.endAt = nowMs;
  if (s.tick === seen.tick) return;
  seen.tick = s.tick;
  if (s.phase === POOL_ROLL) {
    seen.roll = s;
    const white = s.balls.find((b) => b.id === POOL_CUE)!;
    if (white.down && seen.gone?.shot !== s.shots) {
      seen.gone = { shot: s.shots, tick: white.downAt ?? s.tick, x: white.x, y: white.y };
      seen.back = { cause: "scratch", tick: s.tick, shot: s.shots, ball: POOL_CUE, pocket: pocketBy(white.x, white.y) };
    }
    const hit = poolJawHit(s);
    if (hit && wanted(s, hit.id)) seen.jaw = { cause: "jaw", tick: s.tick, shot: s.shots, ball: hit.id, pocket: pocketBy(hit.x * 256, hit.y * 256) };
    return;
  }
  settleJaw(s);
}

/** The shot is over: a ball off the jaws that stayed up is a setback, and a pot since clears an older one. */
function settleJaw(s: PoolState): void {
  const j = seen.jaw;
  seen.jaw = null;
  if (seen.back?.cause === "jaw" && s.shotSpots > 0 && seen.back.shot < s.shots) seen.back = null;
  if (!j || j.shot !== s.shots || s.balls.find((b) => b.id === j.ball)?.down) return;
  if (seen.back?.cause !== "scratch" || seen.back.shot !== s.shots) seen.back = j;
}

/** The shot the clock cut off, rolled out from the last state seen (null: the shot had come to rest by itself). */
function rollout(s: PoolState): Rollout | null {
  if (seen.out?.for === s) return seen.out.roll;
  const from = seen.roll;
  let roll: Rollout | null = null;
  if (s.over && from && from.seed === s.seed && from.shots === s.shots && from.tick < s.tick) {
    const balls: PoolBall[] = from.balls.map((b) => ({ ...b }));
    const spin: PoolSpin = { firstHit: from.firstHit, topBack: from.topBack, side: from.side, sideLeft: from.sideLeft, fine: 1, strong: 1 };
    const r: Rollout = { frames: [], ids: balls.map((b) => b.id), black: -1, cue: -1, jaw: null };
    for (let n = 0; n < POOL_SHOT_CAP; n++) {
      const tick = from.tick + n + 1;
      const ev = poolRollTick(balls, spin, from.shotTicks + n + 1, poolBallRUnits(s.rev));
      for (const id of ev.dropped) {
        balls.find((b) => b.id === id)!.downAt = tick;
        if (id === POOL_BLACK) r.black = n;
        if (id === POOL_CUE) r.cue = n;
      }
      if (ev.cushionHits > 0) {
        const hit = poolJawHit({ ...from, balls, tick, cushionTick: tick });
        if (hit && wanted(s, hit.id)) r.jaw = { at: n, ball: hit.id, pocket: pocketBy(hit.x * 256, hit.y * 256) };
      }
      r.frames.push(balls.map((b) => ({ x: b.x, y: b.y, down: b.down, ...(b.downAt !== undefined ? { downAt: b.downAt } : {}) })));
      if (ev.still) break;
    }
    if (r.jaw && r.frames[r.frames.length - 1]![r.ids.indexOf(r.jaw.ball)]!.down) r.jaw = null;
    if (r.frames.length > 3) roll = r;
  }
  seen.out = { for: s, roll };
  return roll;
}

/** Where the shot in play drops the black and the white (display only; null: it stays up), rolled out once a shot. */
let ahead: { key: string; black: PoolSpot | null; white: PoolSpot | null; jaw: PoolSpot | null } | null = null;
function fate(s: Readonly<PoolState>): { black: PoolSpot | null; white: PoolSpot | null; jaw: PoolSpot | null } {
  const key = `${s.seed}:${s.shots}:${s.cueSpots[0]?.x}`;
  if (ahead?.key === key) return ahead;
  const at = (id: number): PoolSpot | null => {
    const b = balls.find((q) => q.id === id);
    return b?.down ? pocketBy(b.x, b.y) : null;
  };
  const balls: PoolBall[] = s.balls.map((b) => ({ ...b }));
  const spin: PoolSpin = { firstHit: s.firstHit, topBack: s.topBack, side: s.side, sideLeft: s.sideLeft, fine: 1, strong: 1 };
  let jaw: PoolSpot | null = null;
  for (let n = s.shotTicks; n < POOL_SHOT_CAP; n++) {
    const ev = poolRollTick(balls, spin, n + 1, poolBallRUnits(s.rev));
    if (ev.cushionHits > 0) {
      const tick = s.tick + n;
      const hit = poolJawHit({ ...s, balls, tick, cushionTick: tick } as PoolState);
      if (hit?.id === POOL_BLACK) jaw = pocketBy(hit.x * 256, hit.y * 256);
    }
    if (ev.still) break;
  }
  ahead = { key, black: at(POOL_BLACK), white: at(POOL_CUE), jaw };
  return ahead;
}
/** Whether the shot in play was struck with only the black left to pot. */
export const poolForBlack = (s: Readonly<PoolState>): boolean => s.spotsDown - s.shotSpots >= poolNeedFor(s.rev, s.level);
/** The pocket the shot for the black is about, for the camera: where the white or the black drops, or the jaws the black rattles in. */
export function poolShotPocket(s: Readonly<PoolState>): PoolSpot | null {
  const f = fate(s);
  return f.white ?? f.black ?? f.jaw;
}

export type PoolEndCause = "win" | "clock" | "jaw" | "scratch" | "soon";

/** What the run came to. The black potted too soon has no signed picture of its own: the room dims at its pocket. */
export function poolEndCause(s: Readonly<PoolState>): PoolEndCause {
  if (s.black === 1) return "win";
  if (s.black === 2) return s.shotCue ? "scratch" : "soon";
  const st = s as PoolState;
  if (seen.seed === s.seed) {
    const r = rollout(st);
    if (r?.jaw && r.cue < 0) return "jaw";
    if (!r) {
      // The shot came to rest on the clock's last tick, before any frame of its end was drawn.
      if (seen.jaw) settleJaw(st);
    } else if (r.cue < 0 && seen.back?.cause === "jaw" && s.shotSpots > 0 && seen.back.shot < s.shots) return s.scratches > 0 ? "scratch" : "clock";
    if (seen.back?.cause === "jaw") return "jaw";
  }
  return s.scratches > 0 ? "scratch" : "clock";
}

/** The light at a pocket: ms since its ball got there (negative: still on its way), and whether it is the win's. */
export interface PoolLight {
  win: boolean;
  pocket: PoolSpot;
  since: number;
  /** ms since every ball came to rest: the win's light holds till then, and settles over the finish. */
  rest: number;
}

export interface PoolEndView {
  /** The state to draw: the run's own, or the cut-off shot still rolling, the white gone where it fell. */
  s: PoolState;
  cause: PoolEndCause | null;
  light: PoolLight | null;
  /** 0 to 1: how far the room has dimmed. */
  dusk: number;
  still: boolean;
  /** Ms since the run ended (0 while it runs). */
  ended: number;
}

const at01 = (v: number) => Math.max(0, Math.min(1, v));

/** What the table shows now, in play and at the end (poolRev 9; older rounds never ask). */
export function poolEndView(s: PoolState, nowMs: number): PoolEndView {
  if (!s.over) {
    if (s.phase !== POOL_ROLL) return { s, cause: null, light: null, dusk: 0, still: false, ended: 0 };
    const white = s.balls.find((b) => b.id === POOL_CUE)!;
    const black = s.balls.find((b) => b.id === POOL_BLACK)!;
    let light: PoolLight | null = null;
    if (white.down) light = { win: false, pocket: pocketBy(white.x, white.y), since: (s.tick - (white.downAt ?? s.tick)) * TICK, rest: -1 };
    else if (black.down && s.shotBlack && legalSoFar(s) && !fate(s).white) light = { win: true, pocket: pocketBy(black.x, black.y), since: (s.tick - (black.downAt ?? s.tick)) * TICK, rest: -1 };
    else if (seen.jaw?.ball === POOL_BLACK && seen.jaw.shot === s.shots) light = { win: false, pocket: seen.jaw.pocket, since: (s.tick - seen.jaw.tick) * TICK, rest: -1 };
    return { s, cause: null, light: light && !light.win && light.since > POOL_FLASH_MS ? null : light, dusk: 0, still: false, ended: 0 };
  }
  const still = reducedMotion();
  const cause = poolEndCause(s);
  const r = rollout(s);
  const n = r?.frames.length ?? 0;
  const rollMs = Math.min(ROLL_MS, n * TICK);
  const t = still ? 1e6 : Math.max(0, nowMs - (seen.endAt || nowMs));
  const later = (ms: number) => (still ? 99 : Math.min(99, Math.round(Math.max(0, ms) / TICK)));
  let shown: PoolState;
  if (r) {
    // The shot rolls out frame by frame, then rests as it fell (the settled state has a potted white back on its spot).
    const f = Math.min(n - 1, Math.floor((t / rollMs) * n));
    const q = r.frames[f]!;
    shown = { ...s, tick: seen.roll!.tick + f + 1 + later(t - rollMs), potTick: 0, balls: s.balls.map((b, i) => ({ id: b.id, vx: 0, vy: 0, ...q[i]! })) };
  } else {
    // A ball dropping on the run's last tick still falls.
    shown = { ...s, tick: s.tick + later(t) };
    const g = seen.gone;
    if (s.shotCue && g?.shot === s.shots) shown.balls = s.balls.map((b) => (b.id === POOL_CUE ? { ...b, x: g.x, y: g.y, down: 1, downAt: g.tick } : b));
  }
  const frameMs = (k: number) => ((k + 1) / n) * rollMs;
  let light: PoolLight | null = null;
  if (cause === "win" || cause === "soon") {
    const b = s.balls.find((q) => q.id === POOL_BLACK)!;
    light = { win: cause === "win", pocket: pocketBy(b.x, b.y), since: r && r.black >= 0 ? t - frameMs(r.black) : t + (s.tick - (b.downAt ?? s.tick)) * TICK, rest: t - rollMs };
  } else if (cause === "scratch" || cause === "jaw") {
    if (r && cause === "scratch" && r.cue >= 0) {
      const w = r.frames[r.cue]![r.ids.indexOf(POOL_CUE)]!;
      light = { win: false, pocket: pocketBy(w.x, w.y), since: t - frameMs(r.cue), rest: t - rollMs };
    } else if (r?.jaw && cause === "jaw") light = { win: false, pocket: r.jaw.pocket, since: t - frameMs(r.jaw.at), rest: t - rollMs };
    else if (seen.back) light = { win: false, pocket: seen.back.pocket, since: seen.back.shot === s.shots && !r ? t + (s.tick - seen.back.tick) * TICK : t - rollMs - 120, rest: t - rollMs };
  }
  // The room dims once the balls have stopped (at a pocket, as the light there goes).
  const from = Math.max(rollMs, light && !light.win ? Math.min(t - light.since, 900) : 0) + 200;
  return { s: shown, cause, light: light && !light.win && (light.since > POOL_FLASH_MS || still) ? null : light, dusk: cause === "win" ? 0 : at01((t - from) / (cause === "jaw" && !still ? 1540 : 1000)), still, ended: t };
}

/** While the shot still rolls: the black is down and nothing has yet made it a foul. */
function legalSoFar(s: PoolState): boolean {
  const need = poolNeedFor(s.rev, s.level);
  return s.spotsDown - s.shotSpots >= need && s.shotStripes === 0 && !(s.firstHit >= 0 && poolIsStripe(s.firstHit));
}
