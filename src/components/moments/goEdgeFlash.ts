/**
 * GO's green edge flash (lane B, 29 Nov 2026; display only), in one small function so it can be swapped.
 *
 * Joe: the flash goes round the SCREEN's own edges (left, right, bottom, and across the top just below the header, so the
 * header and the score bug stay clear), in the timer's first colour (`--jz-timer-1`), edges only, never the middle of the
 * game. Lane C is building one shared screen-edge layer for every edge effect and will expose an API (`edgeFlash(colour,
 * kind)` or similar). UNTIL THEN this draws the flash in lane B's own layer: it adds the one element (`.go-release-edge`,
 * styled in countdown.css, its in / out driven by the GO layer's `data-phase`). When lane C's API exists, this function's
 * body becomes a call to it (colour `--jz-timer-1`, kind "go") and the element, its CSS and the phase rules go.
 */
export function addGoEdgeFlash(layer: HTMLElement): void {
  const edge = document.createElement("span");
  edge.className = "go-release-edge";
  layer.prepend(edge);
}
