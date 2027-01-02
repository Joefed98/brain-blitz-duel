/**
 * The strip under the stage on a phone with a home bar (components/puzzles/ActionEdge.tsx), when the world above it is a 3D
 * picture: the last of that picture turned over, with the light and dark the 2D layer has laid on it, so the world runs on to
 * the screen's end with no seam. Called in the same breath as the render, while the 3D canvas still holds it.
 */
import type { CanvasSize } from "@/lib/arcade/engine";
import { foldFoot } from "@/lib/arcade/actionFoot.renderer";

export function foot3d(ctx: CanvasRenderingContext2D, scene: HTMLCanvasElement | undefined, size: CanvasSize, hold = false): void {
  if (scene) foldFoot(ctx, size, [scene, ctx.canvas], hold);
}
