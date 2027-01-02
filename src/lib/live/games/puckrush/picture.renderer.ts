/**
 * Puck Rush live's picture (display only). The hall, the table and every piece are Puck Rush's own signed look
 * (puckrushLook.renderer.ts; in 3D puckhall3d.ts), with the other player's stick where the keeper stood and a goal at each end,
 * through its own camera (puckrushView.ts), so a touch maps back onto the table exactly as it does there. Every piece is drawn
 * at the size the sim collides it at.
 */
import type { CanvasSize } from "@/lib/arcade/engine";
import { PR_U } from "@/lib/arcade/puckrush";
import { drawPuckLook, type PlState } from "@/lib/arcade/puckrushLook.renderer";
import { prAt, prCamera, prTableAt, PR_STICK_AHEAD } from "@/lib/arcade/puckrushView";
import type { Spot } from "./action";
import { puckRushLiveReach } from "./game";
import { PUCK_RUSH_LIVE_TUNING, type PuckRushLiveTuning } from "./tuning";

type Ctx = CanvasRenderingContext2D;

/** Where a finger or a mouse at a screen point asks for the stick (the input's a and b), or null off the table's plane.
 *  A thumb holds it from just behind, so it never covers it, as in solo (puckrushView.ts prStickTarget). */
export function puckRushLiveTouch(size: CanvasSize, x: number, y: number, mouse: boolean, T: PuckRushLiveTuning = PUCK_RUSH_LIVE_TUNING): { a: number; b: number } | null {
  const p = prTableAt(prCamera(size.width, size.height, "stick"), x, y);
  if (!p) return null;
  const S = puckRushLiveReach(T);
  const hold = (v: number, low: number, high: number): number => Math.max(low, Math.min(high, Math.round(v * PR_U)));
  return { a: hold(p.tx, -S.x, S.x), b: hold(p.ty + (mouse ? 0 : PR_STICK_AHEAD), S.low, S.high) };
}

/** The whole picture in 2D: where there is no 3D, and the replay. `view` holds the picture's memory between frames. */
export const drawPuckRushLive = (ctx: Ctx, s: PlState, size: CanvasSize, view: object | null): void => drawPuckLook(ctx, s, size, view);

/** The seven-second rule at the puck itself: a ring that runs out round it, and the seconds over it, kept on the screen. */
export function drawPuckHold(ctx: Ctx, puck: Spot, seconds: number, size: CanvasSize, T: PuckRushLiveTuning = PUCK_RUSH_LIVE_TUNING): void {
  const p = prAt(prCamera(size.width, size.height, "stick"), puck.x, puck.y, 0);
  const r = 34.5;
  ctx.save();
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(5,6,20,0.5)";
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "#FF4A4F";
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * seconds * 60) / T.holdTicks);
  ctx.stroke();
  ctx.font = "900 40px Archivo, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "#000";
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillText(String(seconds), Math.max(20, Math.min(size.width - 20, p.x)), p.y - 65);
  ctx.restore();
}

/** Where a replay's table goes in its box: as wide as it can be with the goal nearest you still in the picture. */
export function replayTable({ width, height }: CanvasSize): { x: number; size: CanvasSize } {
  const w = Math.round(Math.min(width, height * 0.64));
  return { x: Math.round((width - w) / 2), size: { width: w, height } };
}
