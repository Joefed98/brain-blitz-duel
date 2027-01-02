/**
 * Crazy Golf's signed redesign (gallery #715 round 3, Dec 2026; golfRev 5; display only, never read by the sim or the
 * server): the HUD, the aim preview, the map, the score card, the juice words and the finishes, shared by the 3D view
 * (src/lib/three/games/minigolf3d.ts, which draws the world) and the 2D renderer (which draws golfRev 3's course art
 * from above with the landing pads, when the 3D view is off). Everything here is in world px of the 390 × 720 play view.
 *
 * What the 2D view writes on the canvas: "HOLE n OF 5 PAR p" top left, "STROKE n of N" top right, the 44 px map button
 * under it (tapped, the overhead plan opens the width of the screen over the dimmed view, a cross in the button), the
 * signed power ring round the ball while a putt is drawn back (a tick at the last putt's power) and the score card
 * between holes. The 3D view writes none of the pills: the signed screen has only the scorecard button and the two
 * Putt / Chip bulb signs, the stage's own DOM controls (src/puzzles/minigolfSigns.tsx). A run opens with a sweep down
 * the first hole, before the clock (mg5Sweep); its finish (mg5Finish) plays on the hole itself with nothing written.
 */
import {
  MG7_STRIKE_TICKS,
  MINIGOLF_REV_CLUB,
  MG_AIM,
  MG_BALL_R,
  MG_DONE,
  MG_END_HOLED,
  MG_END_NONE,
  MG_HOLE_PAUSE,
  MG_PAD_ABSORB,
  MG_PAD_DEFLECT,
  MG_PAD_SPRING,
  MG_PAUSE,
  MG_POWER_MAX,
  MG_ROLL,
  MINIGOLF_HOLES,
  MINIGOLF_W,
  mgChipLaunch,
  mgPuttVelocity,
  mgRollTickV3,
  mgStrokeLimit,
  type MgHole,
  type MinigolfState,
} from "./minigolf";
import { golfClubPose, type GolfClubPose } from "./golfClub";
import { px } from "./engine";
import { reducedMotion } from "./art.renderer";
import { roundEndNow } from "@/lib/roundEnd/moment";
import { pierWin } from "./minigolfPier.renderer";
import { drawMinigolfCourse, withMinigolfHoleScale, type MinigolfCamera } from "./minigolf.renderer";
import { type GameLook, NO_LOOK } from "./skins/look";

/** The play view's height (world px) on golfRev 5 (the same as golfRev 3's). */
export const MG5_VIEW_H = 720;

const FONT = (size: number, weight = 800) => `${weight} ${size}px Archivo, system-ui, sans-serif`;
const HUD_BG = "rgba(4,6,12,0.72)";
const HUD_EDGE = "rgba(255,255,255,0.14)";
const HUD_INK = "#F3F1EC";
const HUD_INK_2 = "#B9C0CE";
const GOLD = "#F2C75C";
const BAD = "#D8314C";

/** A rect in world px. */
export interface MgRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The MAP button (44 px, top right, under the stroke chip) and the open plan's panel (the width of the view). */
export const MG5_MAP_BTN: MgRect = { x: MINIGOLF_W - 12 - 44, y: 66, w: 44, h: 44 };
/**
 * The aim's foot (Joe's review of #764: the ball is never hidden): the tip "DRAG BACK · LET GO TO PUTT" stands
 * MG5_TIP_FOOT world px above the view's foot, MG5_TIP_H tall, over the full width it may take; the Putt / Chip switch
 * (minigolf.tsx, the stage's overlay, css px) sits MG5_SHOT_CSS.bottom above the world box's foot, MG5_SHOT_CSS.h tall.
 * Both views keep the ball above them while aiming: the 2D camera fits the hole above MG5_AIM_FOOT, the 3D aim camera
 * pitches so the ball's foot clears the tip (minigolf3dLayout.ts mg3dPose). three-minigolf-check proves it.
 */
export const MG5_TIP_FOOT = 106;
export const MG5_TIP_H = 28;
export const MG5_SHOT_CSS = { bottom: 16, h: 52 };
/** The signed Putt and Chip signs (minigolfSigns.tsx, css px): one in each bottom corner of the play area. */
export const MG5_SIGN_CSS = { w: 80, h: 54, side: 10, bottom: 1 };
/** The clear strip under the arena slot at the screen's foot (css px; the shared bottom clearance), which the 3D picture fills. */
export const MG5_FOOT_CSS = 16;
/** The signed round map button in its top right corner (css px); shown with the 3D view. */
export const MG5_MAP_CSS = { size: 44, top: 12, right: 12 };
/** World px kept clear above the tip (the ball's foot never comes lower than the tip's top less this). */
export const MG5_TIP_GAP = 8;
/** The band at the view's foot the 2D hole is fitted above (world px). */
export const MG5_AIM_FOOT = MG5_TIP_FOOT + MG5_TIP_GAP;
/** The tip's rect (world px): the full width, so the check holds wherever the ball lies across the view. */
export function mg5TipRect(viewH = MG5_VIEW_H): MgRect {
  return { x: 0, y: viewH - MG5_TIP_FOOT, w: MINIGOLF_W, h: MG5_TIP_H };
}
/**
 * golfRev 5's 2D camera: the hole's box fitted (10 px margin, at most ×1.3) into the view above the aim's foot band, so
 * the ball anywhere on the fairway sits clear above the tip and the switch (display only; the pointer reads a pull, not a
 * point on the course).
 */
export function mg5Camera2D(s: Pick<MinigolfState, "course" | "hole">, viewH = MG5_VIEW_H): MinigolfCamera {
  const h = s.course[Math.min(s.hole, MINIGOLF_HOLES - 1)]!;
  const b = h.box;
  const room = viewH - MG5_AIM_FOOT;
  const k = Math.min(MINIGOLF_W / (b.w + 20), room / (b.h + 20), 1.3);
  return { k, x: MINIGOLF_W / 2 - (b.x + b.w / 2) * k, y: room / 2 - (b.y + b.h / 2) * k };
}

export function mg5MapPanel(viewH = MG5_VIEW_H): MgRect {
  return { x: 8, y: 118, w: MINIGOLF_W - 16, h: viewH - 118 - 120 };
}

/** The aim the stage holds (world direction, after the 3D view's turn), display only. */
export interface MgAimV5 {
  dx: number;
  dy: number;
  power: number;
  chip: boolean;
}

interface Juice {
  word: string;
  at: number;
  x: number;
  y: number;
  tone: "white" | "gold" | "bad";
}

/**
 * What the stage and the views share each frame (display only): the aim, the last putt's power, the map's state, where
 * the ball is on screen (world px), the juice words and the finish's clock. Never read by the sim.
 */
export const MG_PRESENT = {
  aim: null as MgAimV5 | null,
  /** The pull a finger on the glass holds now, as this frame's view turns it (set by the stage; null: no finger down). */
  pull: null as (() => MgAimV5 | null) | null,
  lastPower: null as number | null,
  mapOpen: false,
  /** The 3D view drew this frame (the stage turns drags through its camera). */
  three: false,
  /** The view's direction of play (world px unit vector) while aiming in 3D: up the screen is this way. */
  forward: { x: 0, y: -1 },
  /** Where the ball and the cup are drawn (world px of the view), from the last frame. */
  ballAt: null as { x: number; y: number } | null,
  cupAt: null as { x: number; y: number } | null,
  juice: [] as Juice[],
  /** The counters last seen (juice words fire on a change) and the hole's trail of ball points (world units). */
  seen: { run: "", hole: -1, bounces: 0, tunnels: 0, pads: 0, loops: 0, waters: 0, holedTick: -1, strokes: 0, banked: false },
  trail: [] as { x: number; y: number }[],
  /** The state last drawn (the stage's map taps read it). */
  state: null as MinigolfState | null,
  /** The run's end: when it was first drawn over (ms, performance.now). */
  endAt: 0,
  endKey: "",
  /** The stage's Putt / Chip switch (a DOM node), shown only while a stroke can be played (set by the stage). */
  shotEl: null as HTMLElement | null,
  /** The stage's signed map button (a DOM node), for both views on golfRev 7; without it the 2D view draws its own. */
  mapEl: null as HTMLElement | null,
  /** The opening sweep over a hole (3D view): the first hole's start (ms) and the hole whose sweep is over. */
  sweep: { at: 0, over: -1 },
  /** How far the light has gone at a loss in the 2D view, 0 to 12 (the scene beside the world follows it). */
  dusk: 0,
};

/** Whether a shot can be aimed now: the ball lies still on a hole in play, and the 3D view's sweep over the hole is done. */
export const mg5Aims = (s: MinigolfState, nowMs: number): boolean => s.phase === MG_AIM && !s.over && !(MG_PRESENT.three && mg5Sweep(s, nowMs) >= 0);

/**
 * The aim to draw this frame, the one a lift would play: null while the ball rolls, and then the pull of a finger already
 * down, from where it went down, as soon as the ball lies still.
 */
export function mg5Aim(s: MinigolfState, nowMs: number): MgAimV5 | null {
  if (!mg5Aims(s, nowMs)) return null;
  if (MG_PRESENT.pull) MG_PRESENT.aim = MG_PRESENT.pull();
  return MG_PRESENT.aim;
}

/** Shows the stage's signs only while the player can aim, and the 3D view's map button while the hole is played. */
function showShot(s: MinigolfState, nowMs: number): void {
  const three = MG_PRESENT.three;
  const ready = three ? mg5Sweep(s, nowMs) < 0 : mg5StartShrink(s) >= 1 && mg5CardAge(s) < 0;
  const set = (el: HTMLElement | null, on: boolean) => {
    const v = on ? "visible" : "hidden";
    if (el && el.style.visibility !== v) el.style.visibility = v;
  };
  set(MG_PRESENT.shotEl, s.phase === MG_AIM && !s.over && ready && !(three && MG_PRESENT.mapOpen));
  set(MG_PRESENT.mapEl, (three || s.rev >= MINIGOLF_REV_CLUB) && !s.over && ready && s.phase !== MG_PAUSE);
}

/** The signed look in 2D (golfRev 7): no words over the hole, the stage's own round map button. */
const plain = (s: Pick<MinigolfState, "rev">): boolean => s.rev >= MINIGOLF_REV_CLUB && MG_PRESENT.mapEl !== null;
/** Where that button stands (world px), for the plan that shrinks into it. */
const CORNER: MgRect = { x: MINIGOLF_W - 12 - 44, y: 12, w: 44, h: 44 };

/** Resets the shared state for a new stage (a new run). */
export function mg5Reset(): void {
  MG_PRESENT.aim = null;
  MG_PRESENT.pull = null;
  MG_PRESENT.lastPower = null;
  MG_PRESENT.mapOpen = false;
  MG_PRESENT.three = false;
  MG_PRESENT.ballAt = null;
  MG_PRESENT.cupAt = null;
  MG_PRESENT.juice = [];
  MG_PRESENT.seen = { run: "", hole: -1, bounces: 0, tunnels: 0, pads: 0, loops: 0, waters: 0, holedTick: -1, strokes: 0, banked: false };
  MG_PRESENT.trail = [];
  MG_PRESENT.state = null;
  MG_PRESENT.endAt = 0;
  MG_PRESENT.endKey = "";
  MG_PRESENT.sweep = { at: 0, over: -1 };
  MG_PRESENT.dusk = 0;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (k: number) => {
  const t = clamp01(k);
  return t * t * (3 - 2 * t);
};

/** The hole in play. */
export function mg5Hole(s: MinigolfState): MgHole {
  return s.course[Math.min(s.hole, MINIGOLF_HOLES - 1)]!;
}

/* ============================== Timing (from the sim's ticks) ============================== */

/** Seconds since the hole in play began (its tee), from the sim's ticks. */
export function mg5HoleSeconds(s: MinigolfState): number {
  return (s.tick - (s.hole === 0 ? 0 : s.pauseUntil)) / 60;
}

/** The score card between holes shows through the pause and this long into the next hole (before its first stroke). */
const CARD_ON_S = 1.4;
/** The card's age (s) while it shows, else −1. */
export function mg5CardAge(s: MinigolfState): number {
  if (s.over) return -1;
  if (s.phase === MG_PAUSE) return (s.tick - (s.pauseUntil - MG_HOLE_PAUSE)) / 60;
  if (s.hole > 0 && s.phase === MG_AIM && s.strokes === 0) {
    const t = mg5HoleSeconds(s);
    if (t < CARD_ON_S) return MG_HOLE_PAUSE / 60 + t;
  }
  return -1;
}

/**
 * The hole start's plan (0 → 1, 1 done): shown alone 2 s (after the card on holes 2 to 5), then shrinking into the map
 * button over 0.7 s; only before the hole's first stroke.
 */
export function mg5StartShrink(s: MinigolfState): number {
  if (s.over || s.phase !== MG_AIM || s.strokes > 0) return 1;
  const t = mg5HoleSeconds(s) - (s.hole > 0 ? CARD_ON_S : 0);
  return smooth((t - 2.0) / 0.7);
}

/** The map rect the plan is drawn in this frame (the whole view, shrinking to the button; the open panel; the button). */
export function mg5PlanRect(s: MinigolfState, viewH = MG5_VIEW_H): { rect: MgRect; mode: "start" | "open" | "button" } | null {
  if (s.over) return null;
  const k = mg5StartShrink(s);
  if (k < 1 && mg5CardAge(s) < 0) {
    const full = { x: 0, y: 0, w: MINIGOLF_W, h: viewH };
    const b = plain(s) ? CORNER : MG5_MAP_BTN;
    return { rect: { x: full.x + (b.x - full.x) * k, y: full.y + (b.y - full.y) * k, w: full.w + (b.w - full.w) * k, h: full.h + (b.h - full.h) * k }, mode: "start" };
  }
  if (MG_PRESENT.mapOpen) return { rect: mg5MapPanel(viewH), mode: "open" };
  return { rect: plain(s) ? CORNER : MG5_MAP_BTN, mode: "button" };
}

/** The opening sweep over a hole (s): a second above it, 0.6 s down behind the ball. */
export const MG5_SWEEP_S = 1.6;
/** The first hole's second above it is drawn out to this (s): the Captain makes his stroke at the tee. */
export const MG5_OPENING_S = 1.9;
/**
 * How far into its opening sweep a hole is (s), or -1 once it is settled (the 3D view only; display only). The first
 * hole's plays before the run's first tick, on the screen's own clock, while the stage waits (`mg5SweepHolds`); every
 * later hole's plays on its own first ticks, and the ball can be played at any moment of it.
 */
export function mg5Sweep(s: MinigolfState, nowMs: number): number {
  const w = MG_PRESENT.sweep;
  if (s.over || s.phase !== MG_AIM || s.strokes > 0 || w.over === s.hole || reducedMotion()) return -1;
  let t: number;
  if (s.hole === 0) {
    // A run picked up part way through has had its sweep.
    if (!w.at && s.tick > 0) return -1;
    w.at ||= nowMs;
    t = (nowMs - w.at) / 1000;
    t = t < MG5_OPENING_S ? t / MG5_OPENING_S : t - MG5_OPENING_S + 1;
  } else t = mg5HoleSeconds(s);
  if (t < MG5_SWEEP_S) return Math.max(0, t);
  w.over = s.hole;
  return -1;
}
/** Ends the sweep at once (a touch on the hole). */
export function mg5SkipSweep(s: MinigolfState): void {
  MG_PRESENT.sweep.over = s.hole;
}
/** Whether the run waits for its first tick: the first hole's sweep is playing. */
export function mg5SweepHolds(s: MinigolfState, nowMs: number): boolean {
  return s.tick === 0 && MG_PRESENT.three && mg5Sweep(s, nowMs) >= 0;
}

/* ============================== The finish's clock ============================== */

/** How long the finish plays (ms): the last ball holed, the strokes run out, the clock. */
export const MG5_FINISH_MS = { win: 3400, loss: { clock: 3000, strokes: 3000 } };
/** The finish's state for either view: which way it went and how far in it is (s); settled at once under reduced motion. */
export function mg5Finish(s: MinigolfState, nowMs: number): { win: boolean; t: number; still: boolean } | null {
  if (!s.over) return null;
  const end = roundEndNow("minigolf");
  const still = end?.still || reducedMotion();
  const from = end?.phase === "finish" ? end.startedAt : MG_PRESENT.endAt;
  const t = still || (end && end.phase !== "finish") ? 9 : from ? Math.max(0, nowMs - from) / 1000 : 0;
  return { win: mg5Outcome(s).win, t, still };
}

/* ============================== The aim preview ============================== */

export interface MgPreview {
  kind: "putt" | "chip";
  /** Ground points (world px) the dots sit on; a chip's carry its height (px) too. */
  pts: { x: number; y: number; z: number }[];
  /** The gold ring: a putt's first bounce, a chip's landing (Easy and Normal only). */
  ring: { x: number; y: number } | null;
}

/** The share of the preview each level shows (Easy and Normal all of it, to the first bounce or the landing). */
const PREVIEW_SHARE: Record<string, number> = { easy: 1, normal: 1, hard: 0.45, expert: 0.25 };

/**
 * golfRev 5's aim preview (the signed mockup): a putt's dots on the felt to its FIRST bounce (rolled on a copy of the
 * sim), a gold ring there; a chip's arc in the air to where it lands, a gold ring there. Hard and Expert show a share
 * of it and no ring. Display only.
 */
export function mg5Preview(s: MinigolfState, aim: MgAimV5): MgPreview {
  const h = mg5Hole(s);
  const share = PREVIEW_SHARE[s.level] ?? 1;
  const c = Math.max(1, Math.round(aim.power * MG_POWER_MAX));
  const a = Math.round(aim.dx * 4000);
  const b = Math.round(aim.dy * 4000);
  const bx = px(s.x);
  const by = px(s.y);
  if (aim.chip) {
    const launch = mgChipLaunch(a, b, c);
    const carry = (Math.hypot(launch.vx, launch.vy) * launch.air) / 256;
    const l = Math.hypot(aim.dx, aim.dy) || 1;
    const ux = aim.dx / l;
    const uy = aim.dy / l;
    const pts: MgPreview["pts"] = [];
    for (let d = 10; d < carry * share; d += 9) {
      const u = d / carry;
      pts.push({ x: bx + ux * d, y: by + uy * d, z: 4 * 26 * u * (1 - u) });
    }
    return { kind: "chip", pts, ring: share >= 1 ? { x: bx + ux * carry, y: by + uy * carry } : null };
  }
  const v = mgPuttVelocity(a, b, c, 2);
  const ball = { x: s.x, y: s.y, vx: v.vx, vy: v.vy, air: 0 };
  // golfRev 7: let go now, the club meets the ball a moment later, so the sails are read from there.
  const lead = s.rev >= MINIGOLF_REV_CLUB ? 1 + MG7_STRIKE_TICKS : 0;
  const path: { x: number; y: number }[] = [{ x: bx, y: by }];
  let ring: { x: number; y: number } | null = null;
  for (let k = 1; k <= 300; k++) {
    const r = mgRollTickV3(h, ball, k, s.tick + lead + k);
    path.push({ x: px(ball.x), y: px(ball.y) });
    if (r.hits > 0) {
      ring = { x: px(ball.x), y: px(ball.y) };
      break;
    }
    if (r.end !== MG_END_NONE) {
      if (r.end === MG_END_HOLED) ring = { x: px(h.cup.x), y: px(h.cup.y) };
      break;
    }
  }
  let total = 0;
  for (let i = 1; i < path.length; i++) total += Math.hypot(path[i]!.x - path[i - 1]!.x, path[i]!.y - path[i - 1]!.y);
  const shown = total * share;
  const pts: MgPreview["pts"] = [];
  let run = 0;
  let next = 12;
  for (let i = 1; i < path.length; i++) {
    run += Math.hypot(path[i]!.x - path[i - 1]!.x, path[i]!.y - path[i - 1]!.y);
    if (run > shown) break;
    if (run < next) continue;
    next = run + 11;
    pts.push({ x: path[i]!.x, y: path[i]!.y, z: 0 });
  }
  return { kind: "putt", pts, ring: share >= 1 ? ring ?? path[path.length - 1]! : null };
}

/* ============================== Juice words and the trail ============================== */

/**
 * Follows the sim's display counters (never the sim itself): a word where the ball is when it banks off a wall (the
 * stroke's first), rides a tunnel or a loop, lands on a pad, finds water or drops in; and the hole's trail of points
 * for the plan. Call once a frame with where the ball is drawn (world px of the view).
 */
export function mg5Track(s: MinigolfState, ball: { x: number; y: number } | null, nowMs: number): void {
  const run = `${s.seed}:${s.level}:${s.course.map((h) => h.holeId ?? 0).join(",")}`;
  if (MG_PRESENT.seen.run !== run) {
    mg5Reset();
    MG_PRESENT.seen.run = run;
  }
  MG_PRESENT.state = s;
  showShot(s, nowMs);
  const seen = MG_PRESENT.seen;
  if (seen.hole !== s.hole) {
    seen.hole = s.hole;
    MG_PRESENT.trail = [];
    seen.banked = false;
    seen.strokes = s.strokes;
  }
  if (s.strokes !== seen.strokes) {
    seen.strokes = s.strokes;
    seen.banked = false;
  }
  const at = ball ?? { x: px(s.x), y: px(s.y) };
  const push = (word: string, tone: Juice["tone"] = "white") => {
    MG_PRESENT.juice.push({ word, at: nowMs, x: at.x, y: at.y, tone });
    if (MG_PRESENT.juice.length > 4) MG_PRESENT.juice.shift();
  };
  if (s.bounces > seen.bounces && s.phase === MG_ROLL && !seen.banked) {
    seen.banked = true;
    push("BANK!");
  }
  if (s.tunnels > seen.tunnels) push("THROUGH!");
  if (s.loops > seen.loops) push("LOOP!");
  if ((s.pads ?? 0) > seen.pads) push(s.padKind === MG_PAD_SPRING ? "SHORTCUT!" : s.padKind === MG_PAD_ABSORB ? "STUCK!" : s.padKind === MG_PAD_DEFLECT ? "KICK!" : "BOUNCE!", "gold");
  if (s.waters > seen.waters) push("SPLASH", "bad");
  if (s.holedTick !== seen.holedTick && s.holedTick > 0 && s.holed[s.hole] === 1) push("IN!", "gold");
  seen.bounces = s.bounces;
  seen.tunnels = s.tunnels;
  seen.loops = s.loops;
  seen.pads = s.pads ?? 0;
  seen.waters = s.waters;
  seen.holedTick = s.holedTick;
  const tr = MG_PRESENT.trail;
  const last = tr[tr.length - 1];
  if (!s.over && (s.phase === MG_ROLL || tr.length === 0) && (!last || Math.hypot(last.x - s.x, last.y - s.y) > 4 * 256)) tr.push({ x: s.x, y: s.y });
  if (s.over && !MG_PRESENT.endAt) MG_PRESENT.endAt = nowMs;
}

/* ============================== The HUD ============================== */

function pill(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, opts: { small?: string; tone?: "dark" | "gold" | "bad"; align?: "left" | "center" | "right"; alpha?: number; size?: number } = {}): MgRect {
  const tone = opts.tone ?? "dark";
  const size = opts.size ?? 14;
  ctx.save();
  ctx.globalAlpha = opts.alpha ?? 1;
  ctx.font = FONT(11, 800);
  const sw = opts.small ? ctx.measureText(opts.small).width + 6 : 0;
  ctx.font = FONT(size, 900);
  const tw = ctx.measureText(text).width;
  const w = Math.ceil(sw + tw + 24);
  const h = 28;
  const left = opts.align === "center" ? x - w / 2 : opts.align === "right" ? x - w : x;
  ctx.beginPath();
  ctx.roundRect(left, y, w, h, h / 2);
  if (tone === "gold") {
    const g = ctx.createLinearGradient(left, y, left, y + h);
    g.addColorStop(0, "#F6DB8C");
    g.addColorStop(1, "#D9A93E");
    ctx.fillStyle = g;
  } else ctx.fillStyle = tone === "bad" ? BAD : HUD_BG;
  ctx.fill();
  if (tone === "dark") {
    ctx.strokeStyle = HUD_EDGE;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  if (opts.small) {
    ctx.font = FONT(11, 800);
    ctx.fillStyle = tone === "dark" ? HUD_INK_2 : tone === "bad" ? "rgba(255,255,255,0.78)" : "rgba(26,18,5,0.72)";
    ctx.fillText(opts.small, left + 12, y + h / 2 + 0.5);
  }
  ctx.font = FONT(size, 900);
  ctx.fillStyle = tone === "gold" ? "#1A1205" : tone === "bad" ? "#FFFFFF" : HUD_INK;
  ctx.fillText(text, left + 12 + sw, y + h / 2 + 0.5);
  ctx.restore();
  return { x: left, y, w, h };
}

/** The finish's outcome. */
export function mg5Outcome(s: MinigolfState): { win: boolean; limit: boolean; hole: number; strokes: number; par: number } {
  const hole = Math.min(s.hole, MINIGOLF_HOLES - 1);
  const par = s.pars[hole]!;
  const strokes = s.taken[hole] ?? s.strokes;
  // Every hole holed is the round won. A course played right through with a hole missed was lost on its strokes; else on the clock.
  const win = s.holed.every((v) => v === 1);
  const limit = !win && (s.holed[MINIGOLF_HOLES - 1] === 1 || (hole === MINIGOLF_HOLES - 1 && s.strokes >= mgStrokeLimit(s.rev, par, s.level)));
  return { win, limit, hole, strokes, par };
}

/** A hole's name for its strokes against par. */
export function mg5ScoreName(strokes: number, par: number): string {
  if (strokes === 1) return "ACE";
  const d = strokes - par;
  return d <= -3 ? "ALBATROSS" : d === -2 ? "EAGLE" : d === -1 ? "BIRDIE" : d === 0 ? "PAR" : d === 1 ? "BOGEY" : d === 2 ? "DOUBLE BOGEY" : `+${d}`;
}

function toParText(s: MinigolfState, upTo: number): string {
  let d = 0;
  let any = false;
  for (let i = 0; i <= upTo && i < MINIGOLF_HOLES; i++) {
    if (s.holed[i] !== 1) continue;
    any = true;
    d += s.taken[i]! - s.pars[i]!;
  }
  if (!any) return "–";
  return d === 0 ? "E" : d > 0 ? `+${d}` : `−${-d}`;
}

/** The stroke chip's count and limit. */
function strokeOf(s: MinigolfState): { n: number; limit: number } {
  const hole = Math.min(s.hole, MINIGOLF_HOLES - 1);
  const par = s.pars[hole]!;
  const limit = mgStrokeLimit(s.rev, par, s.level);
  const holedNow = s.holed[s.hole] === 1 && (s.phase === MG_PAUSE || s.phase === MG_DONE);
  const strokes = holedNow || s.over ? (s.taken[hole] ?? s.strokes) : s.strokes;
  return { n: Math.max(1, Math.min(strokes + (s.phase === MG_AIM && !s.over ? 1 : 0), limit)), limit };
}

/**
 * The signed power ring round the ball (the 3D view's PowerRing from above): it fills from behind the ball both ways,
 * pale, then amber, then red, a white arrowhead on the line and, for a putt, the last putt's power as two small ticks.
 */
function drawPower(ctx: CanvasRenderingContext2D, aim: { dx: number; dy: number; power: number }, last: number | null): void {
  const at = MG_PRESENT.ballAt;
  if (!at) return;
  const r = 21;
  const all = 2.7;
  const p = clamp01(aim.power);
  ctx.save();
  ctx.translate(at.x, at.y);
  // 0 is straight behind the ball.
  ctx.rotate(Math.atan2(aim.dy, aim.dx) + Math.PI);
  const arc = (to: number, w: number, colour: string) => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.arc(0, 0, r, -to, to);
    ctx.stroke();
  };
  arc(Math.PI, 7, "rgba(2,8,4,0.4)");
  arc(all, 4.6, "rgba(255,255,255,0.3)");
  if (p > 0.002) arc(all * p, 4.6, p > 0.85 ? "#FF4A2E" : p > 0.55 ? "#FFC04A" : "#FFFFFF");
  if (last !== null) {
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 1.6;
    for (const k of [-1, 1]) {
      const a = k * all * clamp01(last);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (r - 4), Math.sin(a) * (r - 4));
      ctx.lineTo(Math.cos(a) * (r + 4), Math.sin(a) * (r + 4));
      ctx.stroke();
    }
  }
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.moveTo(-r - 13, 0);
  ctx.lineTo(-r - 1, -6.5);
  ctx.lineTo(-r - 1, 6.5);
  ctx.fill();
  ctx.restore();
}

/** The map button's frame (its picture is drawn under it: the 3D view's plan, or `drawPlan2D`), or its cross when open. */
function drawMapButton(ctx: CanvasRenderingContext2D, open: boolean, alpha: number): void {
  const b = MG5_MAP_BTN;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, 8);
  if (open) {
    ctx.fillStyle = "rgba(9,13,26,0.92)";
    ctx.fill();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(b.x + 13, b.y + 13);
    ctx.lineTo(b.x + b.w - 13, b.y + b.h - 13);
    ctx.moveTo(b.x + b.w - 13, b.y + 13);
    ctx.lineTo(b.x + 13, b.y + b.h - 13);
    ctx.stroke();
  } else {
    ctx.shadowColor = "rgba(0,0,0,0.55)";
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 2;
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.shadowColor = "transparent";
    ctx.font = FONT(10, 800);
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#FFFFFF";
    ctx.shadowColor = "rgba(0,0,0,0.9)";
    ctx.shadowBlur = 3;
    let cx = b.x + b.w / 2 - (ctx.measureText("MAP").width + 1.6) / 2;
    ctx.textAlign = "left";
    for (const ch of "MAP") {
      ctx.fillText(ch, cx, b.y + b.h + 3);
      cx += ctx.measureText(ch).width + 0.8;
    }
  }
  ctx.restore();
}

/** The plan's marks over its picture: stroke 1's line on (the hole's trail) and a pulsing ring on the ball. */
export function mg5PlanMarks(ctx: CanvasRenderingContext2D, s: MinigolfState, toScreen: (x: number, y: number) => { x: number; y: number }, nowMs: number, scale: number): void {
  const tr = MG_PRESENT.trail;
  ctx.save();
  if (tr.length > 1 && s.strokes > 0) {
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    let acc = 0;
    let prev = toScreen(tr[0]!.x / 256, tr[0]!.y / 256);
    for (let i = 1; i < tr.length; i++) {
      const p = toScreen(tr[i]!.x / 256, tr[i]!.y / 256);
      acc += Math.hypot(p.x - prev.x, p.y - prev.y);
      prev = p;
      if (acc < 5 * scale) continue;
      acc = 0;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.4 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const b = toScreen(px(s.x), px(s.y));
  const k = reducedMotion() ? 0.5 : (nowMs % 1200) / 1200;
  ctx.strokeStyle = `rgba(242,199,92,${(0.95 * (1 - k)).toFixed(3)})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(b.x, b.y, (4 + k * 9) * scale, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** The plan in 2D (no 3D view): golfRev 3's course art from above, fitted into the rect. */
export function mg5DrawPlan2D(ctx: CanvasRenderingContext2D, s: MinigolfState, rect: MgRect, nowMs: number): void {
  const h = mg5Hole(s);
  const b = h.box;
  const k = Math.min(rect.w / (b.w + 16), rect.h / (b.h + 16));
  const ox = rect.x + rect.w / 2 - (b.x + b.w / 2) * k;
  const oy = rect.y + rect.h / 2 - (b.y + b.h / 2) * k;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, rect.w < 60 ? 8 : 4);
  ctx.clip();
  ctx.fillStyle = "#1E3A1F";
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(k, k);
  // The picture painted once at a fixed scale (sharp in the open map), not again at each size of the shrink.
  withMinigolfHoleScale(3, () => drawMinigolfCourse(ctx, s, null));
  ctx.restore();
  if (rect.w > 60) mg5PlanMarks(ctx, s, (x, y) => ({ x: ox + x * k, y: oy + y * k }), nowMs, Math.max(1, k));
  ctx.restore();
}

/** The aim preview in 2D under the hole's camera (world px). */
export function mg5DrawPreview2D(ctx: CanvasRenderingContext2D, pv: MgPreview): void {
  ctx.save();
  for (const p of pv.pts) {
    if (pv.kind === "chip") {
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = pv.kind === "chip" ? "rgba(255,241,196,0.95)" : "rgba(255,255,255,0.9)";
    ctx.beginPath();
    ctx.arc(p.x - p.z * 0.3, p.y - p.z * 0.75, 1.9, 0, Math.PI * 2);
    ctx.fill();
  }
  if (pv.ring) {
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(pv.ring.x, pv.ring.y, 7, 5.6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * The signed line of the shot from above (golfRev 7, every level): a white taper off the ring's arrowhead along the start
 * of the shot's own path, fading out. `k` the hole's scale on screen, so it leaves the arrowhead drawn over it.
 */
function drawAimLine2D(ctx: CanvasRenderingContext2D, s: MinigolfState, aim: MgAimV5, pv: MgPreview, k: number): void {
  const l = Math.hypot(aim.dx, aim.dy) || 1;
  const bx = px(s.x);
  const by = px(s.y);
  const from = 33 / k;
  const reach = aim.chip ? 114 : 99;
  const pts: { x: number; y: number }[] = [{ x: bx + (aim.dx / l) * from, y: by + (aim.dy / l) * from }];
  let run = from;
  for (const q of pv.pts) {
    const d = Math.hypot(q.x - bx, q.y - by);
    if (d < from + 2) continue;
    if (d > reach) break;
    run = d;
    pts.push(q);
  }
  // A soft pull still shows its way: a short straight run on.
  if (run < 62 && pts.length < 3) for (let d = run + 6; d <= 62; d += 6) pts.push({ x: bx + (aim.dx / l) * d, y: by + (aim.dy / l) * d });
  for (let i = 1; i < pts.length; i++) {
    const t = i / pts.length;
    ctx.strokeStyle = `rgba(255,255,255,${(0.95 * (1 - smooth((t - 0.35) / 0.65))).toFixed(3)})`;
    ctx.lineWidth = 3.4 - 1.6 * t;
    ctx.beginPath();
    ctx.moveTo(pts[i - 1]!.x, pts[i - 1]!.y);
    ctx.lineTo(pts[i]!.x, pts[i]!.y);
    ctx.stroke();
  }
}

/** The score card between holes (the signed card: par and strokes, birdies gold, bogeys ringed red, to par, HOLE n ›). */
function drawCard(ctx: CanvasRenderingContext2D, s: MinigolfState, age: number, viewH: number): void {
  const done = s.phase === MG_PAUSE ? s.hole : s.hole - 1;
  const still = reducedMotion();
  const a = still ? 1 : smooth(age / 0.4);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = "rgba(6,8,18,0.55)";
  ctx.fillRect(0, 0, MINIGOLF_W, viewH);
  const w = Math.min(340, MINIGOLF_W * 0.86);
  const hgt = 218;
  const x = (MINIGOLF_W - w) / 2;
  const y = viewH * 0.42 - hgt / 2 + (still ? 0 : (1 - smooth(age / 0.5)) * 30);
  ctx.shadowColor = "rgba(0,0,0,0.5)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  const g = ctx.createLinearGradient(0, y, 0, y + hgt);
  g.addColorStop(0, "#FBF6EA");
  g.addColorStop(1, "#EFE5CF");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x, y, w, hgt, 18);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "#1F6F3A";
  ctx.fillRect(x, y, w, 46);
  ctx.restore();
  const name = s.holed[done] === 1 ? mg5ScoreName(s.taken[done]!, s.pars[done]!) : "NOT HOLED";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = "#FFFFFF";
  ctx.font = FONT(18, 900);
  ctx.fillText(`HOLE ${done + 1} · ${name}`, x + 16, y + 24);
  ctx.textAlign = "right";
  ctx.font = FONT(13, 800);
  ctx.globalAlpha = a * 0.85;
  ctx.fillText("Crazy Golf", x + w - 16, y + 25);
  ctx.globalAlpha = a;
  // The table: HOLE 1..5 TOT; PAR; YOU.
  const col0 = 64;
  const cw = (w - col0 - 16) / 6;
  const rows = [y + 64, y + 100, y + 138];
  ctx.strokeStyle = "#D9CCB0";
  ctx.lineWidth = 1;
  for (const ry of [y + 82, y + 118]) {
    ctx.beginPath();
    ctx.moveTo(x, ry);
    ctx.lineTo(x + w, ry);
    ctx.stroke();
  }
  ctx.fillStyle = "#6B5E45";
  ctx.font = FONT(12, 800);
  ctx.textAlign = "left";
  ctx.fillText("HOLE", x + 16, rows[0]!);
  ctx.fillText("PAR", x + 16, rows[1]!);
  ctx.fillText("YOU", x + 16, rows[2]!);
  ctx.textAlign = "center";
  let parT = 0;
  let youT = 0;
  for (let i = 0; i < MINIGOLF_HOLES; i++) {
    const cx = x + col0 + cw * (i + 0.5);
    ctx.fillStyle = "#6B5E45";
    ctx.font = FONT(12, 800);
    ctx.fillText(String(i + 1), cx, rows[0]!);
    ctx.fillStyle = "#1A1408";
    ctx.font = FONT(15, 800);
    ctx.fillText(String(s.pars[i]), cx, rows[1]!);
    parT += s.pars[i]!;
    if (i <= done) {
      const t = s.taken[i]!;
      youT += t;
      const d = t - s.pars[i]!;
      const pop = i === done && !still ? 1 + 0.35 * Math.max(0, 1 - Math.abs(age - 0.9) / 0.3) : 1;
      ctx.save();
      ctx.translate(cx, rows[2]!);
      ctx.scale(pop, pop);
      if (s.holed[i] === 1 && d < 0) {
        ctx.fillStyle = GOLD;
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
      } else if (s.holed[i] !== 1 || d > 0) {
        ctx.strokeStyle = BAD;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-14, -14, 28, 28, 4);
        ctx.stroke();
      }
      ctx.fillStyle = "#1A1408";
      ctx.font = FONT(15, 800);
      ctx.fillText(String(t), 0, 0.5);
      ctx.restore();
    } else {
      ctx.fillStyle = "#1A1408";
      ctx.font = FONT(15, 800);
      ctx.fillText("·", cx, rows[2]!);
    }
  }
  const tx = x + col0 + cw * 5.5;
  ctx.fillStyle = "#6B5E45";
  ctx.font = FONT(12, 800);
  ctx.fillText("TOT", tx, rows[0]!);
  ctx.fillStyle = "#1A1408";
  ctx.font = FONT(15, 800);
  ctx.fillText(String(parT), tx, rows[1]!);
  ctx.fillText(String(youT), tx, rows[2]!);
  ctx.beginPath();
  ctx.moveTo(x, y + 158);
  ctx.lineTo(x + w, y + 158);
  ctx.stroke();
  ctx.textAlign = "left";
  ctx.fillStyle = "#6B5E45";
  ctx.font = FONT(13, 800);
  ctx.fillText("TO PAR", x + 16, y + 188);
  ctx.fillStyle = "#1F6F3A";
  ctx.font = FONT(20, 900);
  ctx.fillText(toParText(s, done), x + 16 + ctx.measureText("TO PAR").width + 8 + 0, y + 188);
  const bw = 96;
  const bx = x + w - 16 - bw;
  const bg = ctx.createLinearGradient(bx, y + 168, bx + bw, y + 208);
  bg.addColorStop(0, "#FBEDC4");
  bg.addColorStop(1, "#D2AC5E");
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(bx, y + 168, bw, 40, 12);
  ctx.fill();
  ctx.fillStyle = "#1A1408";
  ctx.textAlign = "center";
  ctx.font = FONT(15, 800);
  ctx.fillText(`HOLE ${Math.min(done + 2, MINIGOLF_HOLES)} ›`, bx + bw / 2, y + 189);
  ctx.restore();
}

/** The juice words (small, italic, floating up from where they happened). */
function drawJuice(ctx: CanvasRenderingContext2D, nowMs: number): void {
  const still = reducedMotion();
  MG_PRESENT.juice = MG_PRESENT.juice.filter((j) => nowMs - j.at < 1300);
  for (const j of MG_PRESENT.juice) {
    const t = (nowMs - j.at) / 1300;
    const a = still ? 1 : clamp01(t / 0.12) * (1 - clamp01((t - 0.7) / 0.3));
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `italic ${FONT(20, 900)}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const y = Math.max(40, j.y - 30 - (still ? 0 : t * 22));
    const x = Math.max(50, Math.min(MINIGOLF_W - 50, j.x));
    ctx.shadowColor = j.tone === "gold" ? "rgba(255,200,90,0.6)" : "rgba(0,0,0,0.6)";
    ctx.shadowBlur = 12;
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillText(j.word, x, y + 2);
    ctx.shadowBlur = 0;
    ctx.fillStyle = j.tone === "gold" ? "#FFE6A3" : j.tone === "bad" ? "#FF9AA8" : "#FFFFFF";
    ctx.fillText(j.word, x, y);
    ctx.restore();
  }
}

/** How long the stage holds a finished run on screen before it is sent (until the round's end is played by the shared sequence). */
export const MG5_END_HOLD_MS = MG5_FINISH_MS.win;

/**
 * The finish in 2D (the 3D view off), the 3D one's own story from above: a win's ball drops into the last cup and a gold
 * ring runs out across the green; at a loss the evening goes out round a soft light on the cup the ball never reached.
 */
function drawFinish(ctx: CanvasRenderingContext2D, s: MinigolfState, nowMs: number): void {
  const end = mg5Finish(s, nowMs);
  const cup = MG_PRESENT.cupAt;
  if (!end || !cup) return;
  const x0 = -400;
  const y0 = -400;
  const w = MINIGOLF_W + 800;
  const h = MG5_VIEW_H + 800;
  ctx.save();
  if (end.win) {
    // On the felt alone, inside its boards: the ring dies at the hole's own edge, never at the world box's.
    const cam = mg5Camera2D(s);
    const poly = mg5Hole(s).poly;
    ctx.beginPath();
    for (let i = 0; i < poly.length; i += 2) ctx.lineTo(cam.x + px(poly[i]!) * cam.k, cam.y + px(poly[i + 1]!) * cam.k);
    ctx.closePath();
    ctx.clip();
    const k = smooth((end.t - 0.28) / 0.32) * (1 - 0.72 * smooth((end.t - 1.3) / 1.7));
    // The two shafts of light lying down the green from the cup, as the signed finish's.
    for (const [ax, bx, cx2] of [[-12, -46, 2], [12, 8, 66]] as const) {
      const g = ctx.createLinearGradient(0, cup.y - 8, 0, cup.y + 150);
      g.addColorStop(0, `rgba(255,232,160,${(0.42 * k).toFixed(3)})`);
      g.addColorStop(0.6, `rgba(255,226,150,${(0.22 * k).toFixed(3)})`);
      g.addColorStop(1, "rgba(255,220,130,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(cup.x + ax - 2, cup.y - 8);
      ctx.lineTo(cup.x + ax + 2, cup.y - 8);
      ctx.lineTo(cup.x + cx2, cup.y + 150);
      ctx.lineTo(cup.x + bx, cup.y + 150);
      ctx.fill();
    }
    const r = 14 + 150 * (1 - Math.exp(-Math.max(0, end.t - 0.3) * 1.5));
    const pool = ctx.createRadialGradient(cup.x, cup.y, 0, cup.x, cup.y, 130);
    pool.addColorStop(0, `rgba(246,190,84,${(0.4 * k).toFixed(3)})`);
    pool.addColorStop(1, "rgba(246,190,84,0)");
    ctx.fillStyle = pool;
    ctx.fillRect(x0, y0, w, h);
    for (const [dr, a, lw] of [[0, 0.95, 3], [-10, 0.4, 2], [0, 0.22, 12]] as const) {
      if (r + dr < 4) continue;
      ctx.strokeStyle = `rgba(250,206,104,${(a * k).toFixed(3)})`;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.arc(cup.x, cup.y, r + dr, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    const k = smooth((end.t - 0.3) / 1.2);
    MG_PRESENT.dusk = Math.round(k * 12);
    paintDusk(ctx, cup, k, x0, y0, w, h);
  }
  ctx.restore();
}

/** The light going at a loss, round the cup: over the 2D world, and over the scene beside it (`mg5SceneDusk`). */
function paintDusk(ctx: CanvasRenderingContext2D, cup: { x: number; y: number }, k: number, x0: number, y0: number, w: number, h: number): void {
  const dark = ctx.createRadialGradient(cup.x, cup.y, 20, cup.x, cup.y, 330);
  dark.addColorStop(0, `rgba(6,6,16,${(0.06 * k).toFixed(3)})`);
  dark.addColorStop(0.45, `rgba(6,6,16,${(0.4 * k).toFixed(3)})`);
  dark.addColorStop(1, `rgba(6,6,16,${(0.66 * k).toFixed(3)})`);
  ctx.fillStyle = dark;
  ctx.fillRect(x0, y0, w, h);
}

/** The same light on the 2D view's scene, in twelve steps (`MG_PRESENT.dusk`, part of the stage's sceneKey). */
export function mg5SceneDusk(ctx: CanvasRenderingContext2D, left: number, top: number, right: number, bottom: number): void {
  if (MG_PRESENT.dusk > 0 && MG_PRESENT.cupAt) paintDusk(ctx, MG_PRESENT.cupAt, MG_PRESENT.dusk / 12, left, top, right - left, bottom - top);
}

/**
 * The whole signed HUD over the world (world px of the view, `viewH` tall). `plan2D`: draw the plan's picture here
 * (no 3D view); with the 3D view the plan was rendered into the world's canvas under this layer.
 */
export function drawMinigolfHudV5(ctx: CanvasRenderingContext2D, s: MinigolfState, nowMs: number, viewH = MG5_VIEW_H, plan2D = false): void {
  const hole = Math.min(s.hole, MINIGOLF_HOLES - 1);
  const par = s.pars[hole]!;
  const plan = mg5PlanRect(s, viewH);
  const card = mg5CardAge(s);
  // The plan alone at the hole's start (its picture fills the view, shrinking into the button).
  if (plan?.mode === "start") {
    const k = mg5StartShrink(s);
    if (plain(s)) {
      ctx.save();
      ctx.globalAlpha = 1 - smooth((k - 0.75) / 0.25);
      if (plan2D) mg5DrawPlan2D(ctx, s, plan.rect, nowMs);
      ctx.restore();
      return;
    }
    if (plan2D) mg5DrawPlan2D(ctx, s, plan.rect, nowMs);
    if (k > 0.02) drawMapButton(ctx, false, k);
    // The mockup's hole start: only the hole chip over the plan (the stroke chip and the button come as it shrinks).
    pill(ctx, 12, 12, `PAR ${par}`, { small: `HOLE ${hole + 1} OF ${MINIGOLF_HOLES}` });
    return;
  }
  // The finish plays on the hole itself: nothing is written over it.
  if (s.over) {
    drawFinish(ctx, s, nowMs);
    return;
  }
  if (!plain(s)) {
    pill(ctx, 12, 12, `PAR ${par}`, { small: `HOLE ${hole + 1} OF ${MINIGOLF_HOLES}` });
    const st = strokeOf(s);
    pill(ctx, MINIGOLF_W - 12, 12, `${st.n} of ${st.limit}`, { small: "STROKE", align: "right", tone: "dark" });
  }
  if (card >= 0) {
    drawCard(ctx, s, card, viewH);
    return;
  }
  if (plan?.mode === "button" && !plain(s)) {
    if (plan2D) mg5DrawPlan2D(ctx, s, plan.rect, nowMs);
    drawMapButton(ctx, false, 1);
  }
  const aim = mg5Aim(s, nowMs);
  if (aim) drawPower(ctx, aim, aim.chip ? null : MG_PRESENT.lastPower);
  drawJuice(ctx, nowMs);
  if (plan?.mode === "open") {
    const r = plan.rect;
    ctx.save();
    ctx.fillStyle = "rgba(4,6,12,0.55)";
    ctx.beginPath();
    // Past the world's box too (the 3D canvas and the 2D scene run on to the controls and the sides).
    ctx.rect(-400, -400, MINIGOLF_W + 800, viewH + 800);
    ctx.rect(r.x + r.w, r.y, -r.w, r.h);
    ctx.fill("evenodd");
    ctx.restore();
    if (plan2D) mg5DrawPlan2D(ctx, s, r, nowMs);
    ctx.save();
    ctx.strokeStyle = "rgba(242,199,92,0.9)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(r.x, r.y, r.w, r.h, 4);
    ctx.stroke();
    ctx.restore();
    if (!plain(s)) drawMapButton(ctx, true, 1);
  }
}

/**
 * golfRev 7's club from above (display only, golfClub.ts): the steel mallet putter with its navy plate, or a steel wedge for a chip, its face square to
 * the line and on the ball's edge at the strike. The shaft runs to the player's side of the ball; its shadow parts from it
 * as it lifts.
 */
export function drawGolfClub2D(ctx: CanvasRenderingContext2D, c: GolfClubPose, lamps: { left: number; of: number } | null = null): void {
  const shape = (shade: boolean) => {
    ctx.lineCap = "round";
    // The shaft leans back and to the left of the line, foreshortened, to a dark grip.
    ctx.strokeStyle = shade ? "#000" : "#C9CED8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-3.5, -5);
    ctx.lineTo(-15, -40);
    ctx.stroke();
    ctx.strokeStyle = shade ? "#000" : "#15161A";
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(-12.4, -32);
    ctx.lineTo(-17, -46);
    ctx.stroke();
    ctx.fillStyle = shade ? "#000" : "#AEB6C4";
    ctx.beginPath();
    if (c.chip) {
      // The wedge: a wide toe, a curved sole and a lofted face.
      ctx.moveTo(0, -5);
      ctx.lineTo(0, 7);
      ctx.quadraticCurveTo(-8, 8, -7, 1);
      ctx.lineTo(-4.5, -6);
      ctx.closePath();
    } else {
      ctx.moveTo(0, -8.5);
      ctx.lineTo(0, 8.5);
      ctx.bezierCurveTo(-11, 8.5, -11, -8.5, 0, -8.5);
    }
    ctx.fill();
    if (shade) return;
    if (!c.chip) {
      ctx.fillStyle = "#1A2350";
      ctx.fillRect(-3.8, -6.6, 2.8, 13.2);
      // The strokes left to par, as the 3D head's lamps.
      const n = lamps ? Math.min(8, lamps.of) : 0;
      for (let i = 0; i < n; i++) {
        ctx.fillStyle = i < lamps!.left ? "#FFF0C4" : "#050A1C";
        ctx.beginPath();
        ctx.arc(-2.4, (i - (n - 1) / 2) * Math.min(2.7, 12 / n), 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // The face, lit.
    ctx.strokeStyle = "#F4F6FA";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-0.6, c.chip ? -4.4 : -7.6);
    ctx.lineTo(-0.6, c.chip ? 6.2 : 7.6);
    ctx.stroke();
  };
  const at = (dx: number, dy: number, k: number, alpha: number, shade: boolean) => {
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(px(c.x) - c.dx * (MG_BALL_R + c.back) + dx, px(c.y) - c.dy * (MG_BALL_R + c.back) + dy);
    ctx.rotate(Math.atan2(c.dy, c.dx));
    ctx.scale(k, k);
    shape(shade);
    ctx.restore();
  };
  at(1.5 + c.lift * 7, 2 + c.lift * 9, 1, 0.28 * c.alpha, true);
  at(0, 0, 1 + c.lift * 0.12, c.alpha, false);
}

/** The tip's shot kind (the stage's switch; display only). */
export const MG_PRESENT_TIP = { chip: false };

/** Whether a tap (world px) is on the map button (a 6 px margin round it). */
export function mg5OnMapButton(x: number, y: number): boolean {
  const b = MG5_MAP_BTN;
  return x >= b.x - 6 && x <= b.x + b.w + 6 && y >= b.y - 6 && y <= b.y + b.h + 18;
}

/* ============================== The 2D play view (no 3D) ============================== */

/**
 * golfRev 5 in 2D (the 3D view off: reduced motion, Battery saver, a low-end device, no WebGL): golfRev 3's course art
 * under its fixed camera with the landing pads and the signed aim preview, then the signed HUD with the plan drawn
 * from the same art. `look`: the player's own ball and course theme (display only).
 */
export function drawMinigolfV5(ctx: CanvasRenderingContext2D, s: MinigolfState, nowMs: number, drawScene: () => void, viewH = MG5_VIEW_H, look: GameLook = NO_LOOK): void {
  MG_PRESENT.three = false;
  const cam: MinigolfCamera = mg5Camera2D(s, viewH);
  const h = mg5Hole(s);
  drawScene();
  ctx.save();
  ctx.translate(cam.x, cam.y);
  ctx.scale(cam.k, cam.k);
  const end = mg5Finish(s, nowMs);
  const won = end?.win ? end.t : 0;
  // As in 3D: the sails spin up from where they stopped and their bulbs come on.
  pierWin.lit = smooth((won - 0.25) / 0.65) * (1 - 0.3 * smooth((won - 2.2) / 1));
  pierWin.turn = won > 0 ? 5.2 * (won - (1 - Math.exp(-won * 1.6)) / 1.6) : 0;
  drawMinigolfCourse(ctx, s, null, look);
  pierWin.lit = pierWin.turn = 0;
  const aim = mg5Aim(s, nowMs);
  if (aim && s.rev >= MINIGOLF_REV_CLUB) drawAimLine2D(ctx, s, aim, mg5Preview(s, aim), cam.k);
  else if (aim) mg5DrawPreview2D(ctx, mg5Preview(s, aim));
  const club = mg5CardAge(s) < 0 && mg5StartShrink(s) >= 1 ? golfClubPose(s, aim, MG_PRESENT_TIP.chip) : null;
  if (club) drawGolfClub2D(ctx, club, s.rev >= MINIGOLF_REV_CLUB ? { left: Math.max(0, s.pars[Math.min(s.hole, MINIGOLF_HOLES - 1)]! - s.strokes), of: s.pars[Math.min(s.hole, MINIGOLF_HOLES - 1)]! } : null);
  ctx.restore();
  const ball = { x: cam.x + px(s.x) * cam.k, y: cam.y + px(s.y) * cam.k };
  MG_PRESENT.ballAt = ball;
  MG_PRESENT.cupAt = { x: cam.x + px(h.cup.x) * cam.k, y: cam.y + px(h.cup.y) * cam.k };
  mg5Track(s, ball, nowMs);
  drawMinigolfHudV5(ctx, s, nowMs, viewH, true);
}
