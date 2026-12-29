/**
 * The framed game screen's measurements (24 Dec 2026, signed by Joe: docs/desktop-layout.md "The framed game screen").
 * One pure function: the window and the board's shape in, every place on the screen out, so the layout, its checks and its
 * review shots share the same numbers. Presentation only: the board is a box the game is drawn into, evenly scaled; nothing
 * here reaches a sim, an input or a score.
 *
 * Lengths named "u" are in window units (1 u = the window's height / 1080); everything else is CSS px.
 */

/** The board's share of the window's height. */
export const DESK_BOARD = 0.96;

/** The frame's pictures, in u (one render at 1080 tall; every kit is cut to the same sizes). */
export const DESK_KIT = {
  /** A side board's picture: its width, and its clear face (left, top, width, height) in it. */
  side: 540,
  face: { x: 85, y: 197, w: 330, h: 710 },
  /** An upright: the picture's width, and how much of it is solid beside the board (the rest is its shadow side). */
  jamb: 120,
  upright: 62,
  /** The side board's own frame round its face. */
  lip: 26,
} as const;

/** The grooves between the board and the upright (the signed gap): where each starts from the board's edge, and its width, in u. */
export const DESK_GROOVE = { timer: 17.5, race: 7.5, w: 10 } as const;

/** The narrowest a side board's clear face may be, px: with two of them, and with the one. */
const FACE_MIN = { two: 260, one: 250 } as const;

export interface DeskGeometry {
  /** Two side boards, or in a squarer window the one on the right (figures above, standings below). */
  sides: "two" | "one";
  /** px per u. */
  u: number;
  /** px per u on the side boards, which grow against the frame in a short window. */
  ub: number;
  /** The smallest text on the side boards, px. */
  floor: number;
  /** The frame's own height and top: the window's, or in a window too square for one side board, less, with the world above and below. */
  frame: { y: number; h: number };
  board: { x: number; y: number; w: number; h: number };
  /** From the board's right edge to the window's, px. */
  right: number;
  /** A side board's picture: its offset from the window's edge (the right one's; two are mirrored), top and size. */
  side: { x: number; y: number; w: number; h: number };
  /** A side board's clear face, from the same edges. */
  face: { x: number; y: number; w: number; h: number };
  /** With one side board, the world's width and left edge: centred on the board, just large enough to cover the far side. */
  world: { x: number; w: number } | null;
}

/** The layout for a window of this width with the frame `h` tall, or null where its side boards don't keep a readable width. */
function layoutAt(winW: number, winH: number, h: number, ratio: number, sides: "two" | "one"): DeskGeometry | null {
  const u = h / 1080;
  const { face, lip, side, upright } = DESK_KIT;
  const beside = upright + 8;
  const framed = face.w + 2 * lip;
  const bh = Math.round(DESK_BOARD * h);
  // An even width in a window of even width, so the board's edges (and a canvas in it) sit on whole pixels.
  const bw = Math.round((ratio * bh - (winW % 2)) / 2) * 2 + (winW % 2);
  const one = sides === "one";
  const x = one ? Math.round((winW - bw - (beside + 14 + face.w * 1.2 + upright) * u) / 2) : (winW - bw) / 2;
  const right = winW - x - bw;
  const free = right / u - beside;
  const k = Math.max(1, Math.min(h < 700 ? 1.38 : 1.2, 275 / (face.w * u), (free - 14) / framed));
  if (free - 14 < framed * k - 0.01 || face.w * k * u < FACE_MIN[sides] || x < beside * u) return null;
  const top = (winH - h) / 2;
  const drop = Math.min(-540 * (k - 1) + Math.min(60, 300 * (k - 1)), 1072 - 933 * k);
  const gap = Math.max(14, Math.min(46, (free - framed * k) * 0.36));
  const faceEdge = right - (beside + gap + lip * k) * u;
  const ub = u * k;
  const worldW = Math.max(winH * 1.7778, 2 * (winW - x - bw / 2), 2 * (x + bw / 2));
  return {
    sides,
    u,
    ub,
    floor: h <= 900 ? 20 : 18,
    frame: { y: top, h },
    board: { x, y: Math.round(top + (h - bh) / 2), w: bw, h: bh },
    right,
    side: { x: faceEdge - (face.x + face.w) * ub, y: top + drop * u, w: side * ub, h: 1080 * ub },
    face: { x: faceEdge - face.w * ub, y: top + drop * u + face.y * ub, w: face.w * ub, h: face.h * ub },
    world: one ? { x: x + bw / 2 - worldW / 2, w: worldW } : null,
  };
}

/**
 * The screen for a window and a board shape (width / height). Two side boards where each keeps a clear face of 260 px; otherwise
 * one, on the right; in a window too square even for that the whole arrangement is scaled down until it fits. Null where nothing
 * readable fits (a computer window under about 595 px tall, which keeps the plain arena).
 */
export function deskGeometry(winW: number, winH: number, ratio: number): DeskGeometry | null {
  if (!(winW > 0 && winH > 0 && ratio > 0)) return null;
  const two = layoutAt(winW, winH, winH, ratio, "two");
  if (two) return two;
  for (let h = winH; h >= 500; h -= 4) {
    const one = layoutAt(winW, winH, h, ratio, "one");
    if (one) return one;
  }
  return null;
}
