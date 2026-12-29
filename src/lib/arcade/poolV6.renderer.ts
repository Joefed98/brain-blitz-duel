/**
 * Cue Ball poolRev 6's presentation (the signed Sports redesign, gallery #715 round 3, Dec 2026; display only, never
 * read by the sim or the server). Shared by the 2D view (drawPoolV6, the fallback) and the 3D view
 * (src/lib/three/games/pool3d.ts), which draw the same HUD over the world:
 *
 *  - the set chip top left (SPOTS or STRIPES and your seven mini balls, the potted ones faded) and the SHOT chip top
 *    right, in place of poolRev 4's banner and rack pill;
 *  - small juice words only: POT! (n IN A ROW!), POSITION! when a pot leaves the cue ball in its zone, a red
 *    "FOUL · … −n" chip under the top row (a scratch "SCRATCH −5 S": the clock, not points);
 *  - the win, read as the last shot: the play view as it is struck, then the shot again (in 3D from a camera behind the
 *    last ball's line) with the cue ball's faint path and the last ball's gold path, the drop in slow motion (a small
 *    SLOW-MO tag), CLEARED!, RACK 7 OF 7 and the small RUN BANKED pill (never the score);
 *  - the loss (time): the balls you still had to pot dim, the rest of the table a little, "TIME · n LEFT", RUN BANKED.
 *
 * The last shot is replayed from what the view saw while it played (POOL_PRESENT's track: every ball's place on each
 * frame of the shot in play), so nothing is simulated again here. The power bar (drawPoolPowerBarV6) is the footer's.
 */
import { reducedMotion } from "./art.renderer";
import { noteHud } from "./hudPlacement";
import { POOL_FX_FOUL_TICKS } from "./poolFx";
import {
  POOL_AIM,
  poolBallRFor,
  POOL_BLACK,
  POOL_CUE,
  POOL_H,
  POOL_POCKETS,
  POOL_ROLL,
  POOL_SET_SPOTS,
  POOL_SPOTS,
  POOL_W,
  poolFoulPts,
  poolIsSpot,
  poolIsStripe,
  poolSetName,
  poolShownId,
  type PoolBall,
  type PoolState,
  POOL_REV_AGREED,
  POOL_REV_CUE,
  poolNeedFor,
} from "./pool";
import { drawPool, drawPoolBallShadowed, drawPoolCueStick, type PoolAim } from "./pool.renderer";
import { PoolCamera } from "./poolCue";
import { POOL_TURNS } from "./poolTurn";
import { notePoolEnd, POOL_FINISH_MS, poolEndReset, poolEndView } from "./poolEnd";
import { drawPoolEnd, drawPoolTrail, poolTrails } from "./poolEnd.renderer";
import type { GameLook } from "./skins/look";

const FONT = (size: number, weight = 800) => `${weight} ${size}px Archivo, system-ui, sans-serif`;
const HUD_BG = "rgba(4,6,12,0.74)";
const HUD_EDGE = "rgba(255,255,255,0.16)";
const HUD_INK = "#F3F1EC";
const HUD_INK_2 = "#BDBDCC";
const BAD = "#D8314C";
const GOLD = "#F2C75C";

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const px = (u: number) => u / 256;

/* ============================== The track ============================== */

/** One frame of the shot in play: the tick and each ball's place (units) and whether it is down. */
interface TrackFrame {
  tick: number;
  balls: { id: number; x: number; y: number; down: number; downAt?: number }[];
}

/**
 * What the views share (display only). `toView` (set by the 3D view each frame) takes a world point of the table (world
 * px) to the HUD layer's world px; identity in 2D. `toSim` (3D only) takes a HUD-layer world point back to the table's,
 * through the camera, for the finger. `aim` is the cue the player is lining up (the stage writes it; the 3D view reads).
 */
export const POOL_PRESENT: {
  three: boolean;
  toView: ((x: number, y: number) => { x: number; y: number }) | null;
  toSim: ((x: number, y: number) => { x: number; y: number } | null) | null;
  aim: PoolAim | null;
  /** The stage's: the aim for a state (and the stage notes the state it saw), for the 3D view, which draws without it. */
  aimFor: ((s: PoolState) => PoolAim | null) | null;
  /** poolRev 9 (poolCue.ts): the camera between the white and the table's plan; the way it faces (radians, the aim's own). */
  cam: PoolCamera;
  facing: ((nowMs: number) => number | null) | null;
  /** poolRev 9: the stage's own paint, once a drawn frame (the corner map, the tray and the gauge). */
  painted: ((s: PoolState, nowMs: number) => void) | null;
  seed: number;
  lastTick: number;
  shot: number;
  still: TrackFrame | null;
  start: TrackFrame | null;
  track: TrackFrame[];
  endAt: number;
} = { three: false, toView: null, toSim: null, aim: null, aimFor: null, cam: new PoolCamera(), facing: null, painted: null, seed: -1, lastTick: -1, shot: -1, still: null, start: null, track: [], endAt: 0 };

const frameOf = (s: PoolState): TrackFrame => ({ tick: s.tick, balls: s.balls.map((b) => ({ id: b.id, x: b.x, y: b.y, down: b.down, ...(b.downAt !== undefined ? { downAt: b.downAt } : {}) })) });

/** A new run (or a stage remount) starts the record afresh. */
export function poolV6Reset(): void {
  const p = POOL_PRESENT;
  p.seed = -1;
  p.lastTick = -1;
  p.shot = -1;
  p.still = null;
  p.start = null;
  p.track = [];
  p.endAt = 0;
  p.aim = null;
  p.cam.reset();
  poolEndReset();
  POOL_TURNS.reset();
}

/** Notes a drawn frame (both views call it once a frame, before drawing): the shot's track and the finish's start. */
export function notePoolFrame(s: PoolState, nowMs: number): void {
  const p = POOL_PRESENT;
  if (s.seed !== p.seed || s.tick < p.lastTick) {
    poolV6Reset();
    p.seed = s.seed;
  }
  if (s.tick !== p.lastTick) {
    if (s.phase === POOL_AIM && !s.over) p.still = frameOf(s);
    if (s.phase === POOL_ROLL || (s.over && s.shots === p.shot)) {
      if (s.shots !== p.shot) {
        p.shot = s.shots;
        // The table at the strike: the last still frame (a warped start has none: this frame, the cue ball walked back).
        p.start = p.still && p.still.tick < s.tick ? p.still : frameOf(s);
        p.track = [];
      }
      if (p.track.length < 2400) p.track.push(frameOf(s));
    }
    p.lastTick = s.tick;
  }
  if (s.over && !p.endAt) p.endAt = nowMs;
  notePoolEnd(s, nowMs);
}

/* ============================== The replay ============================== */

/** The win's timing (ms from the run's end). */
export const POOL_V6_STRIKE_MS = 900;
/**
 * The hold at the contact (the balls still, SLOW-MO up) while the 3D camera moves from the play view to behind the
 * last ball's line, so the slow-motion roll and drop play with the camera already there (the mockup's strip: the play
 * view to the contact, then the close camera for the whole drop; Joe's #764 review: frame what the mockup frames).
 */
export const POOL_V6_MOVE_MS = 1200;
const AFTER_MS = 2400;
const LOSS_HOLD_MS = 3400;
/** The slow motion's speed (a share of real time) and its longest stretch. */
const SLOW = 0.35;
const SLOW_MAX_MS = 3400;

export interface PoolReplay {
  /** The table to draw (a display copy) and its tick. */
  balls: PoolBall[];
  tick: number;
  /** "strike" (the play view as struck), "roll" (to the contact), "slow" (the drop), "after" (the words). */
  stage: "strike" | "roll" | "slow" | "after";
  /** 0…1 through the whole replay (the camera's move reads it), and how far into the after part (ms). */
  k: number;
  afterMs: number;
  /** The last ball (the black on a clear), the pocket it dropped into (world px) and the paths so far (world px). */
  last: number;
  pocket: { x: number; y: number };
  lastFrom: { x: number; y: number };
  cueFrom: { x: number; y: number };
  ghost: { x: number; y: number };
  cuePath: { x: number; y: number }[];
  lastPath: { x: number; y: number }[];
  /** The cue's direction at the strike (unit, world px) and its pull (0…1) while it strikes. */
  dir: { x: number; y: number };
  pull: number;
  /** ms since the run's end, when the roll to the contact ends, the slow motion starts (after the hold) and ends. */
  t: number;
  rollEnd: number;
  slowStart: number;
  slowEnd: number;
}

interface ReplayPlan {
  ts: number;
  tc: number;
  te: number;
  speed: number;
  d1: number;
  d2: number;
  last: number;
}

let planCache: { key: string; plan: ReplayPlan | null } | null = null;

/** The win's replay plan from the record (null: nothing to replay, e.g. no record of the last shot). */
function replayPlan(s: PoolState): ReplayPlan | null {
  const p = POOL_PRESENT;
  const key = `${s.seed}:${s.shots}:${p.track.length}:${p.endAt}`;
  if (planCache?.key === key) return planCache.plan;
  let plan: ReplayPlan | null = null;
  if (s.black === 1 && p.start && p.track.length > 1 && p.shot === s.shots) {
    const last = POOL_BLACK;
    const ts = p.start.tick;
    const startOf = (id: number) => p.start!.balls.find((b) => b.id === id);
    // The contact: the first frame any ball but the cue ball has moved.
    let tc = p.track[p.track.length - 1]!.tick;
    for (const f of p.track) {
      const moved = f.balls.some((b) => {
        const o = startOf(b.id);
        return b.id !== POOL_CUE && o && (o.x !== b.x || o.y !== b.y || o.down !== b.down);
      });
      if (moved) {
        tc = f.tick;
        break;
      }
    }
    const black = s.balls.find((b) => b.id === last);
    const drop = black?.downAt ?? p.track[p.track.length - 1]!.tick;
    const te = Math.min(p.track[p.track.length - 1]!.tick, drop + 22);
    const d1 = Math.max(0, (tc - ts) * (1000 / 60));
    let speed = SLOW;
    let d2 = Math.max(0, ((te - tc) * (1000 / 60)) / speed);
    if (d2 > SLOW_MAX_MS) {
      speed = ((te - tc) * (1000 / 60)) / SLOW_MAX_MS;
      d2 = SLOW_MAX_MS;
    }
    plan = { ts, tc, te, speed, d1, d2, last };
  }
  planCache = { key, plan };
  return plan;
}

/** How long the stage holds a finished poolRev 6 run on screen (the win's replay, or the loss) before it submits. */
export function poolV6HoldMs(s: PoolState): number {
  // poolRev 9 ends on the play view (poolEnd.ts); its registered finish holds the stage itself.
  if (s.rev >= POOL_REV_CUE) return s.black === 1 ? POOL_FINISH_MS.win : POOL_FINISH_MS.loss.clock;
  if (s.black === 1) {
    const plan = replayPlan(s);
    if (reducedMotion() || !plan) return 3400;
    return Math.round(POOL_V6_STRIKE_MS + plan.d1 + POOL_V6_MOVE_MS + plan.d2 + AFTER_MS);
  }
  return LOSS_HOLD_MS;
}

/** The frame of the record at (or just before) a tick, its balls with ids. */
function frameAt(tick: number): TrackFrame | null {
  const tr = POOL_PRESENT.track;
  if (!tr.length) return null;
  let lo = 0;
  let hi = tr.length - 1;
  if (tick <= tr[0]!.tick) return tr[0]!;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (tr[mid]!.tick <= tick) lo = mid;
    else hi = mid - 1;
  }
  return tr[lo]!;
}

const nearestPocket = (x: number, y: number) => {
  let best = POOL_POCKETS[0]!;
  for (const q of POOL_POCKETS) if (Math.hypot(q.x - x, q.y - y) < Math.hypot(best.x - x, best.y - y)) best = q;
  return { x: px(best.x), y: px(best.y) };
};

/** The win's replay at a time after the run's end (display only), or null (no replay: a loss, reduced motion, no record). */
export function poolReplay(s: PoolState, nowMs: number): PoolReplay | null {
  if (!s.over || s.black !== 1 || s.rev >= POOL_REV_CUE || reducedMotion()) return null;
  const p = POOL_PRESENT;
  const plan = replayPlan(s);
  if (!plan || !p.start || !p.endAt) return null;
  const t = Math.max(0, nowMs - p.endAt);
  let tick: number;
  let stage: PoolReplay["stage"];
  let afterMs = 0;
  if (t < POOL_V6_STRIKE_MS) {
    tick = plan.ts;
    stage = "strike";
  } else if (t < POOL_V6_STRIKE_MS + plan.d1) {
    tick = plan.ts + (t - POOL_V6_STRIKE_MS) / (1000 / 60);
    stage = "roll";
  } else if (t < POOL_V6_STRIKE_MS + plan.d1 + POOL_V6_MOVE_MS) {
    tick = plan.tc;
    stage = "slow";
  } else if (t < POOL_V6_STRIKE_MS + plan.d1 + POOL_V6_MOVE_MS + plan.d2) {
    tick = plan.tc + ((t - POOL_V6_STRIKE_MS - plan.d1 - POOL_V6_MOVE_MS) * plan.speed) / (1000 / 60);
    stage = "slow";
  } else {
    tick = plan.te;
    stage = "after";
    afterMs = t - POOL_V6_STRIKE_MS - plan.d1 - POOL_V6_MOVE_MS - plan.d2;
  }
  const total = POOL_V6_STRIKE_MS + plan.d1 + POOL_V6_MOVE_MS + plan.d2;
  const it = Math.floor(tick);
  const f = stage === "strike" ? p.start : frameAt(it);
  if (!f) return null;
  const balls: PoolBall[] = f.balls.map((b) => ({ id: b.id, x: b.x, y: b.y, vx: 0, vy: 0, down: b.down && (b.downAt ?? 0) <= it ? 1 : b.down && stage === "after" ? 1 : 0, ...(b.downAt !== undefined ? { downAt: b.downAt } : {}) }));
  const from = p.start.balls.find((b) => b.id === plan.last)!;
  const cue0 = p.start.balls.find((b) => b.id === POOL_CUE)!;
  // The paths so far (world px): the cue ball's to the contact, the last ball's from its spot.
  const cuePath: { x: number; y: number }[] = [];
  const lastPath: { x: number; y: number }[] = [];
  let prevC: { x: number; y: number } | null = null;
  let prevL: { x: number; y: number } | null = null;
  let contact = { x: px(cue0.x), y: px(cue0.y) };
  for (const fr of p.track) {
    if (fr.tick > it) break;
    const c = fr.balls.find((b) => b.id === POOL_CUE);
    if (c && !c.down && fr.tick <= plan.tc) {
      const q = { x: px(c.x), y: px(c.y) };
      contact = q;
      if (!prevC || Math.hypot(q.x - prevC.x, q.y - prevC.y) >= 7) {
        cuePath.push(q);
        prevC = q;
      }
    }
    const l = fr.balls.find((b) => b.id === plan.last);
    if (l && !l.down) {
      const q = { x: px(l.x), y: px(l.y) };
      if (!prevL || Math.hypot(q.x - prevL.x, q.y - prevL.y) >= 7) {
        lastPath.push(q);
        prevL = q;
      }
    }
  }
  // Where the black went down: the pocket nearest its last place on the table.
  const lastSeen = [...p.track].reverse().find((fr) => fr.balls.some((b) => b.id === plan.last && !b.down));
  const lb = lastSeen?.balls.find((b) => b.id === plan.last) ?? from;
  const pocket = nearestPocket(lb.x, lb.y);
  // The cue's line at the strike: from the cue ball towards where it was a few frames on.
  const early = p.track.find((fr) => fr.tick >= plan.ts + 3) ?? p.track[0]!;
  const ce = early.balls.find((b) => b.id === POOL_CUE)!;
  let dx = ce.x - cue0.x;
  let dy = ce.y - cue0.y;
  const dl = Math.hypot(dx, dy) || 1;
  dx /= dl;
  dy /= dl;
  const pull = stage === "strike" ? (t < POOL_V6_STRIKE_MS * 0.75 ? 0.55 * clamp01(t / (POOL_V6_STRIKE_MS * 0.55)) : 0.55 * (1 - clamp01((t - POOL_V6_STRIKE_MS * 0.75) / (POOL_V6_STRIKE_MS * 0.2)))) : 0;
  return {
    balls,
    tick: it,
    stage,
    k: clamp01(t / Math.max(1, total)),
    afterMs,
    last: plan.last,
    pocket,
    lastFrom: { x: px(from.x), y: px(from.y) },
    cueFrom: { x: px(cue0.x), y: px(cue0.y) },
    ghost: contact,
    cuePath,
    lastPath,
    dir: { x: dx, y: dy },
    pull,
    t,
    rollEnd: POOL_V6_STRIKE_MS + plan.d1,
    slowStart: POOL_V6_STRIKE_MS + plan.d1 + POOL_V6_MOVE_MS,
    slowEnd: total,
  };
}

/** The loss's dimming (0 → 1 over its first 1.1 s), or 0. */
export function poolLossDim(s: PoolState, nowMs: number): number {
  if (!s.over || s.black === 1 || s.rev >= POOL_REV_CUE) return 0;
  if (reducedMotion()) return 1;
  return clamp01((nowMs - POOL_PRESENT.endAt - 300) / 1100);
}

/** Whether a ball is one the player still had to pot at a loss (theirs up; the black when it was all that was left). */
export function poolLeftToPot(s: PoolState, id: number): boolean {
  const mineUp = s.balls.some((b) => !b.down && poolIsSpot(b.id));
  return poolIsSpot(id) || (!mineUp && id === POOL_BLACK);
}

/* ============================== The HUD ============================== */

/** A pill's width (as pill draws it). */
function pillW(ctx: CanvasRenderingContext2D, text: string, small: string | undefined, size = 14, smallSize = 11): number {
  ctx.save();
  ctx.font = FONT(smallSize, 800);
  const sw = small ? ctx.measureText(small).width + 1.2 * small.length + 6 : 0;
  ctx.font = FONT(size, 900);
  const tw = ctx.measureText(text).width;
  ctx.restore();
  return Math.ceil(sw + tw + 24);
}

/** The foul chip's small word, world px: 10 px on a 375 x 667 phone, where the table is drawn at 0.74 of its size. */
const CHIP_SMALL = 14;

/**
 * Where a centred chip under the top row goes: its place (y 44, over the far rail as the mockup has it) unless a ball
 * on the table would sit under it there; then the first band lower down the table that no ball touches (Joe, Dec 2026:
 * a ball never sits under a HUD chip). Display only.
 */
function chipY(ctx: CanvasRenderingContext2D, s: PoolState, text: string, small: string | undefined, h = 28): number {
  return clearBand(s, pillW(ctx, text, small, 14, CHIP_SMALL), h, 44, 12, POOL_H - 120);
}

/** The first y from `from` (stepping by `step` towards `to`) where a centred box w × h covers no ball on the table. */
function clearBand(s: PoolState, w: number, h: number, from: number, step: number, to: number): number {
  const x0 = POOL_W / 2 - w / 2 - 3;
  const x1 = POOL_W / 2 + w / 2 + 3;
  const balls = s.balls
    .filter((b) => !b.down)
    .map((b) => {
      const c = viewOf(px(b.x), px(b.y));
      const e = viewOf(px(b.x) + poolBallRFor(s.rev) * 1.15 + 2, px(b.y));
      const f = viewOf(px(b.x), px(b.y) + poolBallRFor(s.rev) * 1.15 + 2);
      return { x: c.x, y: c.y, r: Math.max(Math.abs(e.x - c.x), Math.abs(f.y - c.y)) };
    });
  const free = (y: number) => balls.every((b) => b.x + b.r < x0 || b.x - b.r > x1 || b.y + b.r < y - 3 || b.y - b.r > y + h + 3);
  for (let y = from; step > 0 ? y <= to : y >= to; y += step) if (free(y)) return y;
  return from;
}

function pill(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, opts: { small?: string; tone?: "dark" | "bad" | "gold"; align?: "left" | "center" | "right"; alpha?: number; size?: number; smallSize?: number; h?: number } = {}): { x: number; y: number; w: number; h: number } {
  const tone = opts.tone ?? "dark";
  const size = opts.size ?? 14;
  const smallSize = opts.smallSize ?? 11;
  ctx.save();
  ctx.globalAlpha = opts.alpha ?? 1;
  ctx.font = FONT(smallSize, 800);
  const sw = opts.small ? ctx.measureText(opts.small).width + 1.2 * opts.small.length + 6 : 0;
  ctx.font = FONT(size, 900);
  const tw = ctx.measureText(text).width;
  const w = Math.ceil(sw + tw + 24);
  const h = opts.h ?? 28;
  const left = opts.align === "center" ? x - w / 2 : opts.align === "right" ? x - w : x;
  ctx.beginPath();
  ctx.roundRect(left, y, w, h, h / 2);
  ctx.fillStyle = tone === "bad" ? BAD : tone === "gold" ? "rgba(20,14,4,0.86)" : HUD_BG;
  ctx.fill();
  ctx.strokeStyle = tone === "gold" ? "rgba(242,199,92,0.8)" : tone === "bad" ? "rgba(255,170,170,0.5)" : HUD_EDGE;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  if (opts.small) {
    ctx.font = FONT(smallSize, 800);
    ctx.fillStyle = tone === "bad" ? "rgba(255,255,255,0.8)" : HUD_INK_2;
    let cx = left + 12;
    for (const ch of opts.small) {
      ctx.fillText(ch, cx, y + h / 2 + 0.5);
      cx += ctx.measureText(ch).width + 1.2;
    }
  }
  ctx.font = FONT(size, 900);
  ctx.fillStyle = tone === "gold" ? GOLD : HUD_INK;
  ctx.fillText(text, left + 12 + sw, y + h / 2 + 0.5);
  ctx.restore();
  return { x: left, y, w, h };
}

/** The set chip: SPOTS or STRIPES and your seven mini balls, the potted ones faded. */
function drawSetChip(ctx: CanvasRenderingContext2D, s: PoolState): void {
  const set = s.set ?? POOL_SET_SPOTS;
  const label = poolSetName(set).toUpperCase();
  const h = 28;
  const y = 8;
  const x = 10;
  ctx.save();
  ctx.font = FONT(11, 800);
  let lw = 0;
  for (const ch of label) lw += ctx.measureText(ch).width + 1.2;
  const step = 16;
  const w = Math.ceil(12 + lw + 8 + step * POOL_SPOTS + 6);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fillStyle = HUD_BG;
  ctx.fill();
  ctx.strokeStyle = HUD_EDGE;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = HUD_INK;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  let cx = x + 12;
  for (const ch of label) {
    ctx.fillText(ch, cx, y + h / 2 + 0.5);
    cx += ctx.measureText(ch).width + 1.2;
  }
  for (let id = 1; id <= POOL_SPOTS; id++) {
    const b = s.balls.find((q) => q.id === id);
    ctx.globalAlpha = b?.down ? 0.25 : 1;
    drawPoolBallShadowed(ctx, poolShownId(id, set), x + 12 + lw + 8 + step / 2 + (id - 1) * step, y + h / 2, 6.2);
  }
  ctx.restore();
}

/** Where a table point (world px) shows on the HUD layer (through the 3D camera when it draws). */
function viewOf(x: number, y: number): { x: number; y: number } {
  return POOL_PRESENT.toView ? POOL_PRESENT.toView(x, y) : { x, y };
}

/** A small juice word (italic, white with a soft gold glow), centred at (x, y) on the HUD layer. */
function juice(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, a: number, size = 18, minY = 70): void {
  if (a <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.font = `italic ${FONT(size, 900)}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  // Kept whole on the table (never cut at its edge): the word's half width plus a margin from each side.
  const half = Math.max(60, ctx.measureText(text).width / 2 + 24);
  const cx = Math.max(half, Math.min(POOL_W - half, x));
  const cy = Math.max(minY, Math.min(POOL_H - 60, y));
  ctx.shadowColor = "rgba(255,200,90,0.6)";
  ctx.shadowBlur = 12;
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.fillText(text, cx, cy + 2);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillText(text, cx, cy);
  ctx.restore();
}

/** The foul's words (a scratch alone: the clock): the small label and the line. */
export function poolFoulWords(s: PoolState): { small: string; text: string } | null {
  const fAge = s.fouls > 0 ? s.tick - s.foulTick : Infinity;
  const sAge = s.scratches > 0 ? s.tick - s.scratchTick : Infinity;
  if (fAge < POOL_FX_FOUL_TICKS + 48 && fAge >= 0) {
    const pts = poolFoulPts(s);
    const blackAt = POOL_SPOTS - poolNeedFor(s.rev, s.level);
    const kind =
      s.firstHit < 0
        ? "NO BALL HIT"
        : s.shotStripes > 0
          ? "THEIR BALL DOWN"
          : poolIsStripe(s.firstHit)
            ? "THEIR BALL FIRST"
            : s.firstHit === POOL_BLACK && POOL_SPOTS - (s.spotsDown - s.shotSpots) > blackAt
              ? "BLACK FIRST"
              : "";
    return { small: "FOUL", text: `${kind}${s.shotCue ? (kind ? " · SCRATCH" : "SCRATCH") : ""} −${pts}`.trim() };
  }
  if (sAge < POOL_FX_FOUL_TICKS + 48 && sAge >= 0) return { small: "FOUL", text: "SCRATCH −5 S" };
  return null;
}

/** The signed HUD over the world (world px of the table, POOL_W × POOL_H), both views. */
export function drawPoolHudV6(ctx: CanvasRenderingContext2D, s: PoolState, nowMs: number, replay: PoolReplay | null = poolReplay(s, nowMs)): void {
  // poolRev 9: your set and what is down are in the tray under the table, and nothing sits over the play.
  if (s.rev < POOL_REV_CUE) {
    drawSetChip(ctx, s);
    const shot = s.over ? s.shots : s.phase === POOL_AIM ? s.shots + 1 : s.shots;
    pill(ctx, POOL_W - 10, 8, String(shot), { small: "SHOT", align: "right", size: 15 });
  }
  // The computer's side board (hudPlacement.ts's value channel): the tray's count and the fouls, in numbers.
  noteHud({ label: "Potted", value: String(s.spotsDown), desk: true });
  noteHud({ label: "Fouls", value: String(s.fouls), desk: true });
  const still = reducedMotion();
  if (!s.over) {
    // The foul chip under the top row.
    const fw = poolFoulWords(s);
    if (fw) pill(ctx, POOL_W / 2, chipY(ctx, s, fw.text, fw.small), fw.text, { small: fw.small, smallSize: CHIP_SMALL, tone: "bad", align: "center" });
    // poolRev 9: the ball dropping says the rest; no other word floats over the table.
    if (s.rev >= POOL_REV_CUE) return;
    // POT! (n IN A ROW!) by the pocket the last ball went into; POSITION! by the cue ball.
    const potAge = s.tick - s.potTick;
    if (s.pots > 0 && potAge >= 0 && potAge < 60) {
      let lastDown: PoolBall | null = null;
      for (const b of s.balls) if (b.down && b.id !== POOL_CUE && (b.downAt ?? -1) >= (lastDown?.downAt ?? -1)) lastDown = b;
      if (lastDown && poolIsSpot(lastDown.id)) {
        const q = nearestPocket(lastDown.x, lastDown.y);
        const v = viewOf(q.x, q.y);
        const a = still ? 1 : clamp01(potAge / 6) * (1 - clamp01((potAge - 44) / 16));
        juice(ctx, s.streak >= 2 && s.rev < POOL_REV_AGREED ? `${s.streak} IN A ROW!` : "POT!", v.x, v.y + (q.y < POOL_H / 2 ? 46 : -40), a);
      }
    }
    const posAge = (s.positions ?? 0) > 0 ? s.tick - (s.posTick ?? 0) : -1;
    if (posAge >= 0 && posAge < 80) {
      const cue = s.balls.find((b) => b.id === POOL_CUE);
      if (cue) {
        const v = viewOf(px(cue.x), px(cue.y));
        const a = still ? 1 : clamp01(posAge / 6) * (1 - clamp01((posAge - 60) / 20));
        juice(ctx, "POSITION!", v.x, v.y - 36, a, 16);
      }
    }
    return;
  }
  // poolRev 9 ends with no words over the table (the box says them).
  if (s.rev >= POOL_REV_CUE) return;
  // The finishes.
  const t = nowMs - POOL_PRESENT.endAt;
  const fade = (a: number, b: number) => (still ? 1 : clamp01((t - a) / (b - a)));
  let bankAt = 1300;
  let line = "time up";
  if (s.black === 1) {
    if (replay?.stage === "slow") pill(ctx, POOL_W - 10, 44, "SLOW-MO", { align: "right", size: 11, h: 24 });
    const after = replay ? (replay.stage === "after" ? replay.afterMs : -1) : t;
    if (after >= 0) {
      const a1 = still ? 1 : clamp01(after / 300) * (1 - clamp01((after - 1900) / 400));
      const v = replay ? viewOf(replay.pocket.x, replay.pocket.y) : { x: POOL_W / 2, y: POOL_H / 2 };
      // Under the RACK chip (y 44, 28 high), never behind it.
      juice(ctx, "CLEARED!", v.x, v.y + (replay && replay.pocket.y < POOL_H / 2 ? 52 : -48), a1, 22, 44 + 28 + 20);
      const a2 = still ? 1 : clamp01((after - 300) / 300);
      if (a2 > 0) pill(ctx, POOL_W / 2, 44, `${s.spotsDown} OF ${POOL_SPOTS}`, { small: "RACK", tone: "gold", align: "center", alpha: a2 });
    }
    bankAt = replay ? poolV6HoldMs(s) - AFTER_MS + 600 : 1500;
    line = s.fouls === 0 ? "rack cleared · no fouls" : `rack cleared · ${s.fouls} ${s.fouls === 1 ? "foul" : "fouls"}`;
  } else if (s.black === 2) {
    const k = fade(400, 700);
    if (k > 0) pill(ctx, POOL_W / 2, chipY(ctx, s, "TOO SOON", "BLACK"), "TOO SOON", { small: "BLACK", tone: "bad", align: "center", alpha: k });
    line = "black too soon";
  } else {
    const left = s.balls.filter((b) => !b.down && poolIsSpot(b.id)).length;
    const k = fade(400, 700);
    const words = left > 0 ? `${left} LEFT` : "BLACK LEFT";
    if (k > 0) pill(ctx, POOL_W / 2, chipY(ctx, s, words, "TIME"), words, { small: "TIME", tone: "bad", align: "center", alpha: k });
  }
  const bankA = fade(bankAt, bankAt + 400);
  if (bankA <= 0) return;
  ctx.save();
  ctx.globalAlpha = bankA;
  ctx.font = FONT(13);
  let kw = 0;
  for (const ch of "RUN BANKED") kw += ctx.measureText(ch).width + 1.6;
  ctx.font = FONT(13, 700);
  const lw = ctx.measureText(line).width;
  const w = 32 + kw + 10 + lw;
  const h = 36;
  const x = POOL_W / 2 - w / 2;
  // Over the near rail as the mockup has it, moved up clear of any ball there (on the win through the replay's camera
  // and its balls, on the loss the play view's).
  const y = clearBand(replay ? { ...s, balls: replay.balls } : s, w, h, POOL_H - 28 - h, -12, 120);
  ctx.fillStyle = "rgba(9,13,26,0.88)";
  ctx.strokeStyle = "rgba(226,192,122,0.55)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
  ctx.stroke();
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.font = FONT(13);
  ctx.fillStyle = "#E8B53A";
  let cx = x + 16;
  for (const ch of "RUN BANKED") {
    ctx.fillText(ch, cx, y + h / 2 + 0.5);
    cx += ctx.measureText(ch).width + 1.6;
  }
  ctx.font = FONT(13, 700);
  ctx.fillStyle = HUD_INK_2;
  ctx.fillText(line, x + 16 + kw + 10, y + h / 2 + 0.5);
  ctx.restore();
}

/* ============================== The 2D view ============================== */

/** A display copy of the state for a replay frame: the record's balls at its tick, every effect quiet. */
export function poolReplayState(s: PoolState, r: PoolReplay): PoolState {
  return { ...s, tick: r.tick, balls: r.balls, over: 0, phase: POOL_ROLL, zoneBall: -1, firstHit: 0, shotTicks: 999, foulTick: -9999, scratchTick: -9999, potTick: -9999, hitTick: -9999, cushionTick: -9999 };
}

/** A row of dots along a path (world px). */
function dots(ctx: CanvasRenderingContext2D, pts: readonly { x: number; y: number }[], colour: string, r: number): void {
  ctx.fillStyle = colour;
  for (const q of pts) {
    ctx.beginPath();
    ctx.arc(q.x, q.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * poolRev 6 in 2D (the fallback when the 3D view is off): today's table art from above with the zone, the signed aim
 * line (to the first ball and its ghost ball), the HUD above, and the finishes (the win's replay from above, the
 * loss's dimming).
 */
export function drawPoolV6(ctx: CanvasRenderingContext2D, s: PoolState, aim: PoolAim | null, nowMs: number, look: GameLook, turned = false): void {
  notePoolFrame(s, nowMs);
  if (s.rev >= POOL_REV_CUE) {
    const v = poolEndView(s, nowMs);
    drawPool(ctx, v.s, aim, turned, look, undefined, (c) => {
      for (const t of v.still ? [] : poolTrails(s, POOL_PRESENT.track, v.ended)) drawPoolTrail(c, t, poolBallRFor(s.rev) * 0.9);
    });
    drawPoolEnd(ctx, v);
    if (!turned) drawPoolHudV6(ctx, s, nowMs, null);
    POOL_PRESENT.painted?.(s, nowMs);
    return;
  }
  const replay = poolReplay(s, nowMs);
  if (replay) {
    const shown = poolReplayState(s, replay);
    drawPool(ctx, shown, null, turned, look);
    ctx.save();
    dots(ctx, replay.cuePath, "rgba(255,255,255,0.35)", 1.6);
    dots(ctx, replay.lastPath, "rgba(242,199,92,0.95)", 1.9);
    ctx.restore();
    if (replay.stage === "strike") {
      const cue = shown.balls.find((b) => b.id === POOL_CUE);
      if (cue) drawPoolCueStick(ctx, px(cue.x), px(cue.y), replay.dir.x, replay.dir.y, replay.pull);
    }
  } else {
    const dim = poolLossDim(s, nowMs);
    drawPool(ctx, s, aim, turned, look, dim > 0 ? (id) => 1 - (poolLeftToPot(s, id) ? 0.62 : 0.3) * dim : undefined);
    if (dim > 0) {
      ctx.fillStyle = `rgba(0,0,0,${0.22 * dim})`;
      ctx.fillRect(0, 0, POOL_W, POOL_H);
    }
  }
  if (!turned) drawPoolHudV6(ctx, s, nowMs, replay);
  POOL_PRESENT.painted?.(s, nowMs);
}

/* ============================== The power bar ============================== */

/**
 * The slim POWER bar (CSS px, the footer's own canvas; poolRev 6, the signed mockup): a dark panel with POWER and the %
 * over a thin track that fills green → gold → red with the pull.
 */
export function drawPoolPowerBarV6(ctx: CanvasRenderingContext2D, w: number, h: number, pull: number): void {
  ctx.clearRect(0, 0, w, h);
  const p = clamp01(pull);
  const ph = Math.min(h - 4, 52);
  const y0 = (h - ph) / 2;
  ctx.beginPath();
  ctx.roundRect(1, y0, w - 2, ph, 14);
  ctx.fillStyle = "rgba(4,6,12,0.82)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = 1;
  ctx.stroke();
  const left = 14;
  const right = w - 14;
  ctx.font = FONT(11, 800);
  ctx.textBaseline = "middle";
  ctx.fillStyle = HUD_INK_2;
  ctx.textAlign = "left";
  let cx = left;
  for (const ch of "POWER") {
    ctx.fillText(ch, cx, y0 + 15);
    cx += ctx.measureText(ch).width + 1.2;
  }
  ctx.textAlign = "right";
  ctx.fillStyle = HUD_INK;
  ctx.fillText(`${Math.round(p * 100)}%`, right, y0 + 15);
  const ty = y0 + ph - 22;
  const th = 12;
  ctx.beginPath();
  ctx.roundRect(left, ty, right - left, th, th / 2);
  ctx.fillStyle = "#1A1D28";
  ctx.fill();
  if (p > 0) {
    const g = ctx.createLinearGradient(left, 0, right, 0);
    g.addColorStop(0, "#4CC24A");
    g.addColorStop(0.6, "#F2C75C");
    g.addColorStop(1, "#D8314C");
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(left, ty, right - left, th, th / 2);
    ctx.clip();
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(left, ty, Math.max(th, (right - left) * p), th, th / 2);
    ctx.fill();
    ctx.restore();
  }
}
