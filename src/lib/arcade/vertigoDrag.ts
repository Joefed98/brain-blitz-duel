/**
 * Vertigo's drag from anywhere on the play area (vertigoRev 3, 23 Dec 2026; docs/arcade-standard/vertigo.md "vertigoRev 3").
 * Reads touches into the one input the sim takes: a steering change, a hop, a boost. Phone only, never the sim; no browser
 * types, so the deal's proof (scripts/vertigo-drag-deal.ts) and vertigo-drag-check play through the very same reader.
 *
 *  - The thumb down longest steers: the ball moves as far as it slides, whatever else it does.
 *  - A quick tap by any thumb hops, as the thumb lifts.
 *  - A quick flick up by any thumb boosts, as it happens; a thumb still down can flick again once it has stopped going up.
 *
 * The numbers are VG_DRAG (vertigoSteer.ts, with tilt's).
 */
import { VG_DRAG } from "./vertigoSteer";

/** What the player has asked for since the last tick: steering (sim units), a hop, a boost. */
export interface VgAsked {
  a: number;
  hop: boolean;
  boost: boolean;
}

interface Thumb {
  id: number;
  x0: number;
  y0: number;
  x: number;
  at: number;
  moved: number;
  /** Its recent places (px, ms), the first of them where it was when the flick's time began. */
  path: { x: number; y: number; t: number }[];
  /** Whether an upward slide now would count as a new flick, and whether one has (then its lift is no tap). */
  ready: boolean;
  flicked: boolean;
}

/** The sim units a slide of one px steers on a play area this wide (px): the old strip's own rate (the area less its margins). */
export const vgDragRate = (areaPx: number): number =>
  VG_DRAG.slide / Math.max(1, areaPx - VG_DRAG.margins);

export class VgThumbs {
  private readonly thumbs: Thumb[] = [];

  constructor(private readonly asked: VgAsked) {}

  /** A touch lands (px, ms). Returns whether it is followed (two thumbs at most). */
  down(id: number, x: number, y: number, t: number): boolean {
    if (this.thumbs.length >= VG_DRAG.thumbs || this.thumbs.some((q) => q.id === id)) return false;
    this.thumbs.push({
      id,
      x0: x,
      y0: y,
      x,
      at: t,
      moved: 0,
      path: [{ x, y, t }],
      ready: true,
      flicked: false,
    });
    return true;
  }

  move(id: number, x: number, y: number, t: number, areaPx: number): void {
    const q = this.thumbs.find((p) => p.id === id);
    if (!q) return;
    if (q === this.thumbs[0]) this.asked.a += (x - q.x) * vgDragRate(areaPx);
    q.x = x;
    q.moved = Math.max(q.moved, Math.hypot(x - q.x0, y - q.y0));
    // Where the thumb was when the flick's time began: its last place before then (a resting thumb sends nothing).
    const from = t - VG_DRAG.flickMs;
    while (q.path.length > 1 && q.path[1]!.t <= from) q.path.shift();
    // Up to this move it had stopped going up (or gone back down): the next flick is a new one.
    if (Math.max(...q.path.map((p) => p.y)) - q.path[q.path.length - 1]!.y < VG_DRAG.flickRestPx)
      q.ready = true;
    if (q.ready && q.path.some((p) => p.y - y >= VG_DRAG.flickPx && p.y - y > Math.abs(x - p.x))) {
      q.ready = false;
      q.flicked = true;
      this.asked.boost = true;
    }
    q.path.push({ x, y, t });
  }

  /** A touch ends; `cancelled` when the phone took it (never a tap). */
  up(id: number, t: number, cancelled = false): void {
    const i = this.thumbs.findIndex((p) => p.id === id);
    if (i < 0) return;
    const [q] = this.thumbs.splice(i, 1);
    if (!cancelled && !q!.flicked && q!.moved < VG_DRAG.tapPx && t - q!.at < VG_DRAG.tapMs)
      this.asked.hop = true;
  }

  /** Every touch let go, with nothing asked (the run is over). */
  clear(): void {
    this.thumbs.length = 0;
  }
}
