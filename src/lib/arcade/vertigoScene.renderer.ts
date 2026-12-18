/**
 * Vertigo's play-screen scene past the world (ArcadeArenaSlot; display only): the dusk sky above and the sea of cloud
 * below, the colours the world's own sky meets at its edges. Its own module: arenaFills.renderer reads the effects
 * table, which reads Vertigo's renderer, so the renderer cannot import it.
 */
import { fillAbove, fillBelow, fillGradient, fillSides } from "./arenaFills.renderer";
import type { ArenaSceneView } from "./arenaScene.renderer";
import { VG_FLOOR, VG_SKY_TOP } from "./vertigo.renderer";

export function vgArenaScene(ctx: CanvasRenderingContext2D, view: ArenaSceneView): void {
  // The whole view first, so no unpainted band is left between the world's box and the fills.
  ctx.fillStyle = VG_FLOOR;
  ctx.fillRect(view.left, view.top, view.right - view.left, view.bottom - view.top);
  const above = fillAbove(view);
  if (above) fillGradient(ctx, above, above.y, above.y + above.h, [[0, "#0A0A1C"], [1, VG_SKY_TOP]]);
  for (const side of fillSides(view)) fillGradient(ctx, side, side.y, side.y + side.h, [[0, VG_SKY_TOP], [0.5, "#55265D"], [1, VG_FLOOR]]);
  const below = fillBelow(view);
  if (below) fillGradient(ctx, below, below.y, below.y + below.h, [[0, VG_FLOOR], [1, "#0C0820"]]);
}
