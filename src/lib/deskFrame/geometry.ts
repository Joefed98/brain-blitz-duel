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

export interface DeskGeometry {
  /** px per u. */
  u: number;
  /** px per u on the side boards, which grow by up to 1.2 in a short window. */
  ub: number;
  /** The smallest text on the side boards, px. */
  floor: number;
  board: { x: number; y: number; w: number; h: number };
  /** Each side board's picture: its offset from the window's edge (mirrored on the right), top and size. */
  side: { x: number; y: number; w: number; h: number };
  /** Each side board's clear face, from the same edges. */
  face: { x: number; y: number; w: number; h: number };
}

/**
 * The screen for a window and a board shape (width / height), or null where the side boards don't fit beside the board. A board
 * with a `widest` (a puzzle's column, which lays itself out) is as wide as that where the window has the room, never narrower
 * than `ratio`.
 */
export function deskGeometry(winW: number, winH: number, ratio: number, widest = ratio): DeskGeometry | null {
  if (!(winW > 0 && winH > 0 && ratio > 0)) return null;
  const u = winH / 1080;
  const h = Math.round(DESK_BOARD * winH);
  const { face, lip, side, upright } = DESK_KIT;
  const framed = face.w + 2 * lip;
  const room = winW - 2 * u * (framed + 14 + upright + 8);
  // An even width in a window of even width, so the board's edges (and a canvas in it) sit on whole pixels.
  const even = (n: number, to: (n: number) => number) => to((n - (winW % 2)) / 2) * 2 + (winW % 2);
  const w = Math.max(even(ratio * h, Math.round), even(Math.min(widest * h, room), Math.floor));
  const x = (winW - w) / 2;
  const y = Math.round((winH - h) / 2);
  const free = x / u - upright - 8;
  if (free < framed + 14) return null;
  const k = Math.max(1, Math.min(1.2, 275 / (face.w * u), (free - 14) / framed));
  const drop = -540 * (k - 1) + Math.min(60, 300 * (k - 1));
  const gap = Math.max(14, Math.min(46, (free - framed * k) * 0.36));
  const faceRight = x - (upright + 8 + gap + lip * k) * u;
  const ub = u * k;
  return {
    u,
    ub,
    floor: winH <= 900 ? 20 : 18,
    board: { x, y, w, h },
    side: { x: faceRight - (face.x + face.w) * ub, y: drop * u, w: side * ub, h: 1080 * ub },
    face: { x: faceRight - face.w * ub, y: drop * u + face.y * ub, w: face.w * ub, h: face.h * ub },
  };
}
