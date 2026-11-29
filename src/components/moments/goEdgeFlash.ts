/**
 * GO's green edge flash (lane B, 29 Nov 2026; display only), in one small function so it can be swapped.
 *
 * Joe (29 Nov 2026): every edge flash goes round the WHOLE window, the top edge included and running over the header
 * (phones and computers), in the timer's first colour (`--jz-timer-1`), a fine band, edges only, never the middle of the
 * game. Lane C's shared screen-edge layer (#518, src/lib/feel/edge.ts) exposes `edgeFlash("green")`, whose ~0.9 s length
 * is fine for GO; until then GO's own flash lasts about 1.2 s (Joe, 29 Nov 2026: in at once, a gentle fade of 0.9 s). UNTIL #518 REACHES MAIN this draws the flash in lane B's own layer: it adds the one element
 * (`.go-release-edge`, styled in countdown.css, its in / out driven by the GO layer's `data-phase`). Then this function's
 * body becomes `edgeFlash("green")` and the element, its CSS and the phase rules go (a follow-up).
 */
export function addGoEdgeFlash(layer: HTMLElement): void {
  const edge = document.createElement("span");
  edge.className = "go-release-edge";
  layer.prepend(edge);
}
