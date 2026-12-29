/**
 * One finger on a field drawn at an even scale inside the play area (Fragile, Bring It Down): turns the stage's touches into
 * the sim's drag inputs through the same fit the picture was drawn with.
 */
import type { PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import type { CanvasSize } from "@/lib/arcade/engine";

export interface ThumbField {
  /** The play area as last drawn (CSS px). */
  area: CanvasSize;
  down: boolean;
  /** The finish's light on the scene past the play area, in quarter seconds up to one and a half (it is painted once a step). */
  light?: { result: "win" | "loss"; t: number } | null;
}

/** The finish's light for the scene, stepped so the scene is painted a few times and not every frame. */
export function finishStep(result: "win" | "loss", t: number): { result: "win" | "loss"; t: number } {
  return { result, t: Math.min(6, Math.floor(t * 4)) / 4 };
}

export function thumbPointer(
  field: ThumbField,
  o: { w: number; h: number; input: number; past: number; fit: (w: number, h: number) => { k: number; ox: number; oy: number } },
): (kind: "down" | "move" | "up", x: number, y: number) => PointerPayload | null {
  return (kind, x, y) => {
    const { width, height } = field.area;
    const f = o.fit(width, height);
    // A touch beyond the field counts at its nearest edge.
    const a = Math.round(Math.max(0, Math.min(o.w, ((x / o.w) * width - f.ox) / f.k)));
    const b = Math.round(Math.max(0, Math.min(o.h + o.past, ((y / o.h) * height - f.oy) / f.k)));
    if (kind === "down") {
      if (x < 0 || y < 0 || x > o.w || y > o.h) return null;
      field.down = true;
      return { k: o.input, a, b, c: 1 };
    }
    if (!field.down) return null;
    if (kind === "up") field.down = false;
    return { k: o.input, a, b, c: kind === "up" ? 0 : 1 };
  };
}
