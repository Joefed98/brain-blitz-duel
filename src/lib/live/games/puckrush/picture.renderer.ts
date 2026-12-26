/**
 * Puck Rush live's picture (display only). The arena, the table, the puck and the player's gold stick are Puck Rush's own
 * (puckrush.renderer.ts drawPuckRushWorld, read only) through its own camera (puckrushView.ts), so a touch maps back onto
 * the table exactly as it does there. Added here: the other player's stick where the keeper stood, a goal at both ends,
 * and the score. Every piece is drawn at the size the sim collides it at.
 */
import type { CanvasSize } from "@/lib/arcade/engine";
import { PR_LIVE, PR_OUT_GOAL, PR_PR, PR_SERVE, PR_SERVE_TICKS, PR_U, prInit, PUCKRUSH_REV_STICK, type PrState } from "@/lib/arcade/puckrush";
import { drawPuckRushWorld, PR_TABLE, withPrRevealCamera } from "@/lib/arcade/puckrush.renderer";
import { prAt, prCamera, prRing, prScaleAt, prTableAt, PR_STICK_AHEAD } from "@/lib/arcade/puckrushView";
import type { CameraMatrices } from "@/lib/three/projection";
import { PUCK_RUSH_LIVE_GOAL, PUCK_RUSH_LIVE_SERVE, puckRushLiveMouth, puckRushLiveReach } from "./game";
import { PUCK_RUSH_LIVE_DRAWING as D, PUCK_RUSH_LIVE_TUNING, type PuckRushLiveTuning } from "./tuning";
import type { PuckRushLiveView } from "./view";

type Ctx = CanvasRenderingContext2D;
type Pt = { x: number; y: number };
const FONT = "'Archivo', system-ui, sans-serif";
const INK = "#F3F1EC";
const GOLD = "#FFD98A";
const CYAN = "#5EE6FF";
const GREEN = "#8BF0A8";
const RED = "#FF5A6E";

/** Solo's table with nothing on it: Easy has no pillars or bar, and its keeper is put out of sight. */
const TABLE: PrState = { ...prInit(1, "easy", PUCKRUSH_REV_STICK), kx: 60 * PR_U, hits: 1 };

const camera = (size: CanvasSize): CameraMatrices => prCamera(size.width, size.height, D.wholeTable ? "reveal" : "stick");
function world(ctx: Ctx, s: PrState, size: CanvasSize): void {
  const draw = (): void => drawPuckRushWorld(ctx, s, size, null);
  if (D.wholeTable) withPrRevealCamera(draw);
  else draw();
}

/** Where a finger or a mouse at a screen point asks for the stick (the input's a and b), or null off the table's plane.
 *  A thumb holds it from just behind, so it never covers it, as in solo (puckrushView.ts prStickTarget). */
export function puckRushLiveTouch(size: CanvasSize, x: number, y: number, mouse: boolean, T: PuckRushLiveTuning = PUCK_RUSH_LIVE_TUNING): { a: number; b: number } | null {
  const p = prTableAt(camera(size), x, y);
  if (!p) return null;
  const S = puckRushLiveReach(T);
  const hold = (v: number, low: number, high: number): number => Math.max(low, Math.min(high, Math.round(v * PR_U)));
  return { a: hold(p.tx, -S.x, S.x), b: hold(p.ty + (mouse ? 0 : PR_STICK_AHEAD), S.low, S.high) };
}

/** The solo state whose picture is this view. */
function solo(v: PuckRushLiveView, T: PuckRushLiveTuning): PrState {
  const s = v.state;
  const tick = 1000;
  const drop = PR_SERVE_TICKS - Math.round((Math.min(T.serveTicks, Math.max(0, s.until - s.tick)) * PR_SERVE_TICKS) / T.serveTicks);
  const serving = s.phase === PUCK_RUSH_LIVE_SERVE;
  return {
    ...TABLE, tick, phase: serving ? PR_SERVE : PR_LIVE, phaseTick: serving ? tick - drop : tick, x: v.puck.x * PR_U, y: v.puck.y * PR_U, mx: v.mine.x * PR_U, my: v.mine.y * PR_U,
    // The rails glow gold for this player's goal, as they do in solo.
    ...(s.phase === PUCK_RUSH_LIVE_GOAL && s.serveTo === 1 ? { out: PR_OUT_GOAL, outTick: tick } : {}),
  };
}

function shape(ctx: Ctx, pts: readonly Pt[]): void {
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
}
function fill(ctx: Ctx, colour: string, ...shapes: (readonly Pt[])[]): void {
  ctx.fillStyle = colour;
  ctx.beginPath();
  for (const s of shapes) shape(ctx, s);
  ctx.fill();
}
/** An upright round piece's outline: its foot, its top and the band between them. */
function upright(cam: CameraMatrices, x: number, y: number, r: number, low: number, high: number): Pt[][] {
  const foot = prRing(cam, x, y, r, low, 32);
  const top = prRing(cam, x, y, r, high, 32);
  const ends = (ring: Pt[]): [Pt, Pt] => [ring.reduce((a, b) => (b.x < a.x ? b : a)), ring.reduce((a, b) => (b.x > a.x ? b : a))];
  const [[a, b], [c, d]] = [ends(foot), ends(top)];
  return [foot, [a, b, d, c], top];
}

/** The other player's stick: solo's stick shape in steel and cyan. */
function theirStick(ctx: Ctx, cam: CameraMatrices, { x, y }: Pt, away: boolean): void {
  const { malletR: r, malletH: h } = PR_TABLE;
  ctx.save();
  ctx.globalAlpha = away ? 0.45 : 1;
  fill(ctx, "rgba(0,8,24,0.45)", prRing(cam, x + 0.02, y - 0.02, r * 1.12, 0, 24));
  const tier = (k: number, low: number, high: number, side: string, top: string): void => {
    const [foot, band, lid] = upright(cam, x, y, r * k, low, high) as [Pt[], Pt[], Pt[]];
    fill(ctx, side, foot);
    fill(ctx, side, band);
    fill(ctx, top, lid);
  };
  tier(1, 0, h, "#26536B", "#4FA9C9");
  ctx.strokeStyle = CYAN;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  shape(ctx, prRing(cam, x, y, r, h, 32));
  ctx.stroke();
  tier(0.28, h, h + 0.13, "#1F475C", "#8FD8EE");
  const knob = prAt(cam, x, y, h + 0.17);
  ctx.fillStyle = "#9FE6FA";
  ctx.beginPath();
  ctx.arc(knob.x, knob.y, prScaleAt(cam, x, y) * r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A goal in the end rail, its gap exactly the sim's: the far one in the other player's colour, the near one in yours. */
function goal(ctx: Ctx, cam: CameraMatrices, end: 1 | -1, half: number, colour: string, lit: boolean): void {
  const { hw, hl, rail, railH } = PR_TABLE;
  const at = (x: number, y: number, h = railH * 0.6): Pt => prAt(cam, x, end * y, h);
  fill(ctx, "#1B2233", [at(-hw, hl), at(hw, hl), at(hw, hl + rail, railH), at(-hw, hl + rail, railH)]);
  fill(ctx, lit ? "rgba(255,217,138,0.75)" : "#04060C", [at(-half, hl - 0.004), at(half, hl - 0.004), at(half, hl + rail, railH), at(-half, hl + rail, railH)]);
  ctx.save();
  ctx.lineCap = "round";
  ctx.shadowBlur = 10;
  for (const [from, to, tint] of [[-hw, -half, GREEN], [half, hw, GREEN], [-half, half, colour]] as const) {
    ctx.strokeStyle = ctx.shadowColor = tint;
    ctx.lineWidth = tint === GREEN ? 2.5 : 4;
    ctx.beginPath();
    const [a, b] = [at(from, hl), at(to, hl)];
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();
}

function words(ctx: Ctx, text: string, x: number, y: number, size: number, colour: string): void {
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(0,0,0,0.7)";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
}

export function drawPuckRushLive(ctx: Ctx, v: PuckRushLiveView, size: CanvasSize, T: PuckRushLiveTuning = PUCK_RUSH_LIVE_TUNING): void {
  const { width: W, height: H } = size;
  const cam = camera(size);
  const state = solo(v, T);
  const half = puckRushLiveMouth(T) / PR_U;
  const over = v.state.phase === PUCK_RUSH_LIVE_GOAL;
  const conceded = over && v.state.serveTo === 0;
  const scored = over && !conceded;
  const { malletR, malletH, puckH } = PR_TABLE;
  /** Solo's picture again, over one piece only: it stands in front of what was added since. */
  const again = (outline: readonly Pt[][], knob?: Pt, r = 0): void => {
    ctx.save();
    ctx.beginPath();
    for (const s of outline) shape(ctx, s);
    if (knob) {
      ctx.moveTo(knob.x + r, knob.y);
      ctx.arc(knob.x, knob.y, r, 0, Math.PI * 2);
    }
    ctx.clip();
    world(ctx, state, size);
    ctx.restore();
  };
  const puck = (): void => again(upright(cam, v.puck.x, v.puck.y, PR_PR / PR_U, 0, puckH));
  world(ctx, state, size);
  goal(ctx, cam, 1, half, CYAN, scored);
  goal(ctx, cam, -1, half, GOLD, conceded);
  // Only where two of them share the screen, so a frame is hardly ever painted twice.
  if (over) puck();
  theirStick(ctx, cam, v.theirs, v.away);
  const dy = v.theirs.y - v.puck.y;
  if (state.phase === PR_LIVE && dy > 0 && dy < 0.6 && Math.abs(v.theirs.x - v.puck.x) < 0.4) puck();
  if (v.mine.y < -1.4 || (v.theirs.y - v.mine.y < 1 && Math.abs(v.theirs.x - v.mine.x) < 0.5)) {
    const { x, y } = v.mine;
    again([...upright(cam, x, y, malletR, 0, malletH), ...upright(cam, x, y, malletR * 0.28, malletH, malletH + 0.13)], prAt(cam, x, y, malletH + 0.17), prScaleAt(cam, x, y) * malletR * 0.42);
  }

  const [mine, theirs] = v.points;
  words(ctx, String(mine), W / 2 - 58, 34, 30, GOLD);
  words(ctx, String(theirs), W / 2 + 58, 34, 30, CYAN);
  words(ctx, `${Math.floor(v.seconds / 60)}:${String(v.seconds % 60).padStart(2, "0")}`, W / 2, 34, 20, v.seconds <= 10 ? RED : INK);
  const mid = prAt(cam, 0, 0.7).y;
  if (scored) words(ctx, "Goal", W / 2, mid, 34, GOLD);
  else if (conceded) words(ctx, "They scored", W / 2, mid, 28, CYAN);
  // Under the clock, clear of the puck.
  else if (v.hold !== null) words(ctx, v.holding ? `Shoot in ${v.hold}` : `Yours in ${v.hold}`, W / 2, 70, 20, v.holding ? RED : INK);
}
