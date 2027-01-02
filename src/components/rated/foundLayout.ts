/**
 * Where the match found page's pieces stand (MatchFound.tsx), by the signed rule (wave-1-galleries round 3, LAYOUT_JS): both
 * cards the same size, yours under the header at the left and theirs over the buttons at the right; one gold line between
 * them through the whole page; the cards shrink until every part of both is at least `CLEAR` px from it and the VS on it has
 * `VS_CLEAR` px of its own. Pure.
 */
export interface FoundLayout {
  W: number;
  H: number;
  /** The cards' width and height, and how near either comes to the line. */
  w: number;
  h: number;
  clear: number;
  me: [number, number];
  them: [number, number];
  line: [number, number, number, number];
  vs: [number, number];
  vsSize: number;
  vsClear: number;
  ring: [number, number];
  ringScale: number;
  statusTop: number;
  statusW: number;
}

/** The signed card, its margin, and the ring. */
const CARD_W = 156;
const CARD_H = 234;
const MARGIN = 16;
const RING = 112;
const CLEAR = 32;
const VS_CLEAR = 14;
/** The cards give way a little more for a VS of this size (the signed 375 page's); where they can't, it goes down to 20. */
const VS_GOOD = 27;
const VS_LEAST_SCALE = 0.8;
/** The line leans this much of the page's width for its whole height. */
const LEAN = -0.55;

export function foundLayout({ W, H, top, bottom, vsW, vsH }: { W: number; H: number; top: number; bottom: number; vsW: number; vsH: number }): FoundLayout {
  const y0 = top + 14;
  const y1 = bottom - 14;
  const len = Math.hypot(LEAN * W, H);
  const [dx, dy] = [(LEAN * W) / len, H / len];
  // Points to the lower right: the opponent's side.
  const [nx, ny] = [dy, -dx];
  let best!: FoundLayout;
  let first: FoundLayout | null = null;
  for (let s = 1; s >= 0.5; s -= 0.01) {
    const [w, h] = [CARD_W * s, CARD_H * s];
    const me: [number, number] = [MARGIN, y0];
    const them: [number, number] = [W - MARGIN - w, y1 - h];
    const [mx, my] = [(me[0] + w + them[0]) / 2, (me[1] + h + them[1]) / 2];
    const off = (x: number, y: number) => (x - mx) * nx + (y - my) * ny;
    const corners = ([x, y]: [number, number]) => [off(x, y), off(x + w, y), off(x, y + h), off(x + w, y + h)];
    const clear = Math.min(...corners(me).map((d) => -d), ...corners(them));
    const gapTo = ([x, y]: [number, number], half: [number, number]) =>
      Math.hypot(Math.max(x - (mx + half[0]), mx - half[0] - (x + w), 0), Math.max(y - (my + half[1]), my - half[1] - (y + h), 0));
    let vsSize = 32;
    let vsClear = 0;
    for (; vsSize >= 20; vsSize--) {
      const half: [number, number] = [(vsW * vsSize) / 2, (vsH * vsSize) / 2];
      vsClear = Math.min(gapTo(me, half), gapTo(them, half));
      if (vsClear >= VS_CLEAR || vsSize === 20) break;
    }
    const lineX = (y: number) => mx + (dx * (y - my)) / dy;
    // The ring: top right, over the opponent's card and on their side of the line.
    let ringScale = Math.max(0.6, Math.min(1, (them[1] - y0 - 16) / RING));
    while (ringScale > 0.6 && W - MARGIN - RING * ringScale - lineX(y0 + 2 + RING * ringScale) < 16) ringScale -= 0.01;
    best = {
      W, H, w, h, clear, me, them, vsSize, vsClear, ringScale,
      line: [lineX(0), 0, lineX(H), H],
      vs: [mx, my],
      ring: [W - MARGIN - RING * ringScale, y0 + 2],
      statusTop: me[1] + h + 14,
      // Clear of the line, and of the VS where that reaches down beside it.
      statusW: Math.max(110, Math.min(lineX(me[1] + h + 110), mx - (vsW * vsSize) / 2) - 28),
    };
    if (clear < CLEAR || vsClear < VS_CLEAR) continue;
    first ??= best;
    if (vsSize >= VS_GOOD) return best;
    if (s < VS_LEAST_SCALE) break;
  }
  return first ?? best;
}
