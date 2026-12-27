/**
 * Where One Match's board stands on the screen, both ways round: board to screen for the drawing, screen to board for the
 * thumb. The camera is the pictures' own (scripts/onematch-art/render.py): 16 m off and 77 degrees up, one square a metre.
 * Display and input mapping only; the sim knows squares and board units, never pixels.
 */
import { OM_UNIT } from "./onematch";

export const OM_W = 390;
export const OM_H = 640;
const DIST = 16;
const SIN = Math.sin((77 * Math.PI) / 180);
const COS = Math.cos((77 * Math.PI) / 180);
/** The match's head stands this far over the thumb. */
export const OM_LEAD = 62;
/** The thumb touches bombs, not the floor: points are read at this height (m). */
const TOUCH_Z = 0.3;

export interface OneMatchView {
  /** CSS px a world px, and the world's corner. */
  k: number;
  ox: number;
  oy: number;
  left: number;
  top: number;
  right: number;
  bottom: number;
  /** The board's middle, and the px a metre there. */
  cx: number;
  cy: number;
  s: number;
  /** The Match bar and the five boards' line. */
  bar: number;
  pips: number;
}

/** The metres across the picture of a board (the mockup's own rule). */
export const omSpan = (w: number, h: number): number => Math.max(w + 0.62, (h + 0.5) * 0.78);

/** The world in a play area of `width` by `height` CSS px, with a `w` by `h` board. */
export function oneMatchView(width: number, height: number, w: number, h: number): OneMatchView {
  const k = Math.min(width / OM_W, height / OM_H) || 1;
  const ox = (width - OM_W * k) / 2;
  const oy = (height - OM_H * k) / 2;
  const top = -oy / k;
  const bottom = (height - oy) / k;
  // 0 on the shortest screens, 1 on the mockup's (792 tall), a little more past it.
  const room = Math.max(0, Math.min(2, (bottom - top - OM_H) / 152));
  return { k, ox, oy, left: -ox / k, top, right: (width - ox) / k, bottom, cx: OM_W / 2, cy: top + 247 + room * 127, s: OM_W / omSpan(w, h), bar: bottom - 66 - 16 * Math.min(1, room), pips: bottom - 28 - 14 * Math.min(1, room) };
}

/** A place in metres (x right, y away, z up, from the board's middle) on the screen, and the px a metre there. */
export function omProject(v: OneMatchView, x: number, y: number, z = 0): { x: number; y: number; s: number } {
  const s = (v.s * DIST) / (DIST + y * COS - z * SIN);
  return { x: v.cx + x * s, y: v.cy - (y * SIN + z * COS) * s, s };
}
/** The middle of a square, in metres. */
export const omSquare = (w: number, h: number, i: number): { x: number; y: number } => ({ x: (i % w) - (w - 1) / 2, y: (h - 1) / 2 - Math.trunc(i / w) });

/** A place on the screen as board units (whole, from the board's top left corner; off the board too). */
export function omBoardPoint(v: OneMatchView, w: number, h: number, px: number, py: number): { a: number; b: number } {
  const u = (px - v.cx) / (DIST * v.s);
  const up = (v.cy - py) / (DIST * v.s);
  const y = (up * (DIST - TOUCH_Z * SIN) - TOUCH_Z * COS) / (SIN - up * COS);
  const x = u * (DIST + y * COS - TOUCH_Z * SIN);
  const held = (n: number, low: number, high: number) => Math.max(low, Math.min(high, Math.round(n)));
  return { a: held((x + w / 2) * OM_UNIT, -4 * OM_UNIT, 9 * OM_UNIT), b: held((h / 2 - y) * OM_UNIT, -4 * OM_UNIT, 12 * OM_UNIT) };
}
/** Board units back to the screen, at the height the thumb touches. */
export function omScreenPoint(v: OneMatchView, w: number, h: number, a: number, b: number): { x: number; y: number; s: number } {
  return omProject(v, a / OM_UNIT - w / 2, h / 2 - b / OM_UNIT, TOUCH_Z);
}
