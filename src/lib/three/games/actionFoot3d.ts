/**
 * The strip under the stage on a phone with a home bar (components/puzzles/ActionEdge.tsx), when the world above it is a 3D
 * picture: the last of that picture turned over, with the light and dark the 2D layer has laid on it, so the world runs on to
 * the screen's end with no seam. Called in the same breath as the render, while the 3D canvas still holds it.
 */
import type { CanvasSize } from "@/lib/arcade/engine";
import { actionEdges } from "@/lib/arcade/action.renderer";

export function foot3d(ctx: CanvasRenderingContext2D, scene: HTMLCanvasElement | undefined, size: CanvasSize): void {
  const strip = ctx.canvas ? actionEdges.get(ctx.canvas) : undefined;
  if (!strip || !scene) return;
  const { width, height } = strip.canvas;
  /** The strip's height as a share of the stage's. */
  const k = Math.min(1, (height * size.width) / width / size.height);
  strip.save();
  strip.setTransform(1, 0, 0, -1, 0, height);
  strip.globalCompositeOperation = "source-over";
  strip.globalAlpha = 1;
  strip.clearRect(0, 0, width, height);
  for (const from of [scene, ctx.canvas]) strip.drawImage(from, 0, from.height * (1 - k), from.width, from.height * k, 0, 0, width, height);
  strip.restore();
}
