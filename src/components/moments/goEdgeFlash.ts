import { edgeFlash } from "@/lib/feel/edge";

/**
 * GO's green edge flash (lane B, 29 Nov 2026; display only): lane C's shared screen-edge layer (src/lib/feel/edge.ts), the
 * same fine glow round the WHOLE window on every device (the top edge and the header included) that the combo and the last ten
 * seconds use. GO's own kind, `edgeFlash("green", "go")` (Joe, 30 Nov 2026): in at once, then a gentle fade, 1.2 s in all
 * (`EDGE_GO_MS`, FEEL_TIMINGS.goFlashMs, tuned in lib/feel/timings.ts), so GO follows any change to it. Nothing in an intro
 * demo or a replay (the edge's own rule). Reduced motion: the edge's soft tint.
 *
 * The edge layer lives in the screen's FxLayer, outside GO's own body layer, so it needs no phase rules or CSS here.
 */
export function goEdgeFlash(): void {
  edgeFlash("green", "go");
}
