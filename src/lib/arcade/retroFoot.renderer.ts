/**
 * The strip under a filling arena (the December 2026 looks build): the play column ends 16 px above the bottom of the
 * screen, and the signed Retro pictures run to the screen's edge. The game draws its picture that much taller, its own
 * canvas shows all but the last 16 px, and the same picture goes on in the backdrop behind it. Display only: the backdrop
 * takes no touches and the world's own box, and so its input mapping, is unchanged.
 */
import type { ArenaSceneView } from "./arenaScene.renderer";
import type { CanvasSize } from "./engine";
import { hudInWorld, noteHud } from "./hudPlacement";
import type { Ctx } from "./retroGlow.renderer";

export interface FootSize extends CanvasSize {
  /** Px the picture goes on below the canvas. */
  foot?: number;
  /** Set for the strip's own draw: what stands higher up can be left out. */
  strip?: boolean;
}
/**
 * The run's counts for a computer's side panel (hudPlacement.ts). The signed pictures draw none of them on the play screen, so
 * they are only noted, and only while that panel lists them.
 */
export function sidePanel(size: FootSize, items: () => readonly (readonly [label: string, value: string | number, main?: "main"] | null)[]): void {
  if (size.strip || hudInWorld()) return;
  for (const item of items()) if (item) noteHud({ label: item[0], value: String(item[1]), ...(item[2] ? { main: true } : {}) });
}

/** The deepest strip drawn (px); anything beyond it is the game's own still fill. */
const DEEPEST = 24;

export function retroFoot<S>(draw: (ctx: Ctx, state: S, size: FootSize) => void) {
  let layer: { ctx: Ctx; matrix: DOMMatrix; bottom: number; worldW: number } | null = null;
  return {
    /** From the arena's `scene`, after its still fill. */
    attach(ctx: Ctx, view: ArenaSceneView): void {
      layer = typeof ctx.getTransform === "function" ? { ctx, matrix: ctx.getTransform(), bottom: view.bottom, worldW: view.worldW } : null;
    },
    draw(ctx: Ctx, state: S, size: CanvasSize): void {
      const k = layer ? size.width / layer.worldW : 1;
      const foot = layer ? Math.max(0, Math.min(DEEPEST, layer.bottom * k - size.height)) : 0;
      if (!layer || foot < 1) return draw(ctx, state, size);
      draw(ctx, state, { ...size, foot });
      const c = layer.ctx;
      c.save();
      c.setTransform(layer.matrix);
      c.scale(1 / k, 1 / k);
      c.beginPath();
      c.rect(0, size.height - 0.5, size.width, foot + 0.5);
      c.clip();
      draw(c, state, { ...size, foot, strip: true });
      c.restore();
    },
  };
}
