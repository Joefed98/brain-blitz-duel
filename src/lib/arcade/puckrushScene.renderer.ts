/**
 * Puck Rush's play-screen scene past the world (ArcadeArenaSlot; display only): the dark arena floor below the table,
 * the colour the world's foot fades to (puckrush.renderer.ts PR_FLOOR). Its own module: arenaFills.renderer reads the
 * effects table, which reads Puck Rush's renderer, so the renderer cannot import it.
 */
import { fillAbove, fillBelow, fillGradient, fillSides } from "./arenaFills.renderer";
import type { ArenaSceneView } from "./arenaScene.renderer";
import { PR_FLOOR } from "./puckrush.renderer";

export function prArenaScene(ctx: CanvasRenderingContext2D, view: ArenaSceneView): void {
  // The whole view first: the world fills its box (fillSlot), which can end above the 390:730 world's own foot, so the
  // floor runs under the world too and no unpainted band is left between the box and the fill below.
  ctx.fillStyle = PR_FLOOR;
  ctx.fillRect(view.left, view.top, view.right - view.left, view.bottom - view.top);
  const above = fillAbove(view);
  if (above) fillGradient(ctx, above, above.y, above.y + above.h, [[0, "#04060F"], [1, PR_FLOOR]]);
  for (const side of fillSides(view)) fillGradient(ctx, side, side.y, side.y + side.h, [[0, PR_FLOOR], [1, PR_FLOOR]]);
  const below = fillBelow(view);
  if (below) fillGradient(ctx, below, below.y, below.y + below.h, [[0, PR_FLOOR], [1, "#03050C"]]);
}
