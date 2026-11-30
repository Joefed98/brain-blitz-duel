import { edgeFlash } from "@/lib/feel/edge";

/**
 * GO's green edge flash (lane B, 29 Nov 2026; display only): lane C's shared screen-edge layer (src/lib/feel/edge.ts,
 * #518), the same fine glow round the WHOLE window on every device (the top edge and the header included) that the combo
 * and the last ten seconds use. Its length is lane C's `EDGE_FLASH_MS`, tuned there (Joe, 30 Nov 2026), so GO follows any
 * change to it. Nothing in an intro demo or a replay (the edge's own rule). Reduced motion: the edge's soft tint.
 *
 * The edge layer lives in the screen's FxLayer, outside GO's own body layer, so it needs no phase rules or CSS here.
 */
export function goEdgeFlash(): void {
  edgeFlash("green");
}
