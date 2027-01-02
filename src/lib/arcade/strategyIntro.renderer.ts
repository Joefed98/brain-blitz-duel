/** Demo-only presentation. Events inform visual cues, never the replay state. */
import type { PuzzleData } from "../duel/types";
import { BUB_REV_LAGOON, BUB_REV_ROOTS, BUB_REV_SHOTS, BUB_INPUT_SHOT, BUB_LAGOON_H, type BubState } from "./bubble";
import { drawBubbleAimTrail, drawBubbleArt } from "./bubble.renderer";
import {
  INK_INPUT_RELEASE,
  INK_INPUT_STROKE,
  inkFlexRev,
  INK_REV_RIBBON,
  INK_SKY_H,
  INK_WORLD_W,
  type InkState,
} from "./inkBridge";
import { drawInkBridgeArt } from "./inkBridge.renderer";
import { decodeBubbleRun } from "../duel/bubble";
import { decodeInkBridgeRun } from "../duel/inkBridge";
import type { CanvasSize } from "./engine";

/** Both HUDs fill the upper right corner. Put the existing badge in open water or sky. */
export function strategyDemoBadge(puzzle: PuzzleData) {
  if (puzzle.type === "bubble" && (puzzle.bubbleRev === BUB_REV_LAGOON || puzzle.bubbleRev === BUB_REV_ROOTS || puzzle.bubbleRev === BUB_REV_SHOTS))
    return { top: "auto", bottom: "var(--jz-space-8)" };
  if (puzzle.type === "inkbridge" && (puzzle.inkRev === INK_REV_RIBBON || inkFlexRev(puzzle.inkRev))) return { top: "6%" };
  return undefined;
}

export function coralIntro(
  ctx: CanvasRenderingContext2D,
  state: BubState,
  size: CanvasSize,
  answer: string,
) {
  if (state.worldH !== BUB_LAGOON_H) return drawBubbleArt(ctx, state, size);
  drawBubbleArt(ctx, state, size, true);
  // The client logs release vectors, not pointer paths. Preview just the
  // upcoming direction and power using the same guide as a held drag.
  const next = decodeBubbleRun(answer).events.find(
    (e) => e.t > state.tick && e.k === BUB_INPUT_SHOT,
  );
  if (next && next.t - state.tick <= 54 && !state.dead && !state.cleared)
    drawBubbleAimTrail(ctx, size, { vx: next.a, vy: next.b, fast: next.c }, state);
}

export function rainbowIntro(
  ctx: CanvasRenderingContext2D,
  state: InkState,
  size: CanvasSize,
  answer: string,
) {
  if (state.rev !== INK_REV_RIBBON && !inkFlexRev(state.rev)) return drawInkBridgeArt(ctx, state, size);
  const dockH = 68;
  const k = Math.min(size.width / INK_WORLD_W, size.height / (INK_SKY_H + dockH));
  const width = size.width / k;
  ctx.save();
  ctx.scale(k, k);
  drawInkBridgeArt(ctx, state, { width, height: INK_SKY_H }, dockH);
  // inkRev 22 (the pluck): the line, the cord and the thumb's dial are its own art, and its round buttons are the stage's.
  if (state.pluck) {
    ctx.restore();
    return;
  }
  const events = decodeInkBridgeRun(answer).events;
  const next = events.findIndex((e) => e.t > state.tick);
  const last = events[next < 0 ? events.length - 1 : next - 1];
  const release = events[next];
  // Show the moving tip only while recorded points are arriving.
  if (last?.k === INK_INPUT_STROKE && state.tick - last.t < 4) {
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc((width - INK_WORLD_W) / 2 + last.a, last.b, 12, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (!state.ended) {
    const labels = state.dropping
      ? ["UNDO", "RESET", "RELEASE", "DROP AGAIN"]
      : ["UNDO", "RESET", "RELEASE"];
    const gap = 6,
      w = (width - 24 - (labels.length - 1) * gap) / labels.length;
    const y = INK_SKY_H + 9;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    function panel(x: number, y: number, w: number, h: number, top: string, base: string) {
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, top);
      g.addColorStop(1, base);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 12);
      ctx.fill();
    }
    panel(8, y - 4, width - 16, 56, "#fff5da", "#686573");
    labels.forEach((text, i) => {
      const x = 12 + i * (w + gap),
        gold = i === 2;
      const pressed = gold && last?.k === INK_INPUT_RELEASE && state.tick - last.t < 16;
      panel(x, y, w, 48, gold ? "#ffe68e" : "#575962", gold ? "#d4931a" : "#202430");
      if (pressed) {
        ctx.lineWidth = 4;
        ctx.strokeStyle = "#fff";
        ctx.stroke();
      }
      if (gold && release?.k === INK_INPUT_RELEASE && release.t - state.tick <= 18) {
        // Locate Release before the fourth control appears and the row reflows.
        const centre = x + w / 2;
        const tip = y - 4 - (release.t - state.tick);
        ctx.beginPath();
        ctx.moveTo(centre, tip);
        ctx.lineTo(centre - 14, tip - 19);
        ctx.lineTo(centre + 14, tip - 19);
        ctx.closePath();
        ctx.fillStyle = "#ffcf50";
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#52350b";
        ctx.stroke();
      }
      ctx.font = "bold 16px Archivo, sans-serif";
      ctx.fillStyle = gold ? "#2b1a00" : "white";
      ctx.fillText(text, x + w / 2, y + 25, w - 7);
    });
  }
  ctx.restore();
}
