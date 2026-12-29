/**
 * The scene behind the signed Cards & Board table (display only). Its own file, imported by the stages alone: the arena
 * fills load many games' renderers, which the deck's own module must not.
 */
import { fillGradient } from "../arenaFills.renderer";
import type { ArenaSceneView } from "../arenaScene.renderer";

/** The baize beyond the table (a computer's wide screen, a home bar's strip): its edge colours carried on. */
export function signedFill(ctx: CanvasRenderingContext2D, view: ArenaSceneView): void {
  const box = { x: view.left, y: view.top, w: view.right - view.left, h: view.bottom - view.top };
  fillGradient(ctx, box, 0, view.worldH, [
    [0, "#04130F"],
    [0.05, "#061D18"],
    [0.46, "#0B2E23"],
    [1, "#051814"],
  ]);
}
