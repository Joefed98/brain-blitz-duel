/**
 * Where each game's tile is cut from its own screen (24 Dec 2026; scripts/shots/tile-photos.ts takes and cuts the
 * photograph). `cut` is a square of the 390 × 844 phone screen, in CSS px: [left, top, side]. The tile shows the whole
 * square; its bottom 40 % runs into the dark band that carries the stars and the name, so the hero sits in the top 60 %
 * and nothing that must be read sits lower. Never the header, a count or a control.
 */
import type { PuzzleType } from "@/lib/duel/types";

export interface PhotoSpec {
  cut: [x: number, y: number, side: number];
  /** The recipe's mid-play moment (round-ends/<id>.ts); "easy" when left out. */
  shot?: "easy" | "expert";
  /** The screen, when not the 390 × 844 phone. */
  size?: [number, number];
  /** A selector hidden before the photograph (a hint line, a toast). */
  hide?: string;
  /** The wait after the last input. */
  settleMs?: number;
  /** The grade (a CSS filter); PHOTO_GRADE when left out. */
  grade?: string;
}

/** A small lift for a small picture: the photograph is the game's own colours. */
export const PHOTO_GRADE = "saturate(1.12) contrast(1.05) brightness(1.06)";

export const PHOTO_SPECS: Partial<Record<PuzzleType, PhotoSpec>> = {
  // Word
  wordsearch: { cut: [6, 198, 216] },
  letterwheel: { cut: [34, 520, 320] },
  // Number
  balance: { cut: [0, 140, 390] },
  target: { shot: "expert", cut: [0, 62, 390] },
  numpyramid: { cut: [25, 56, 340] },
  checkout: { cut: [0, 262, 390] },
  numline: { cut: [66, 432, 316] },
  kakuro: { cut: [8, 205, 300] },
  // Speed
  tendrop: { shot: "expert", cut: [98, 540, 292] },
  sprint: { cut: [40, 440, 340] },
  truecolours: { shot: "expert", cut: [35, 145, 330] },
  // Pattern
  unblock: { shot: "expert", cut: [70, 320, 320] },
  blockparty: { shot: "expert", cut: [0, 88, 390] },
  pipes: { cut: [3, 243, 232] },
  flow: { cut: [3, 245, 258] },
  iceslide: { shot: "expert", cut: [195, 455, 195] },
  push: { cut: [45, 350, 250] },
  laser: { shot: "expert", cut: [30, 160, 240] },
  gravity: { cut: [12, 262, 260] },
  rings: { cut: [100, 295, 270] },
  trio: { cut: [0, 90, 390] },
  blueprint: { cut: [15, 360, 350] },
  untangle: { shot: "expert", cut: [50, 150, 310] },
  // Logic
  sudoku: { cut: [9, 218, 248] },
  tower: { cut: [0, 565, 290] },
  tubes: { cut: [0, 95, 390] },
  safe: { cut: [0, 454, 390] },
  nonogram: { cut: [40, 255, 348] },
  flood: { cut: [5, 278, 385] },
  minesweeper: { shot: "expert", cut: [2, 259, 232] },
  tents: { cut: [33, 314, 222] },
  shikaku: { cut: [113, 160, 271] },
  lightup: { cut: [5, 318, 255] },
  balltrack: { cut: [85, 108, 235] },
  trail: { cut: [155, 250, 235] },
  fences: { cut: [8, 240, 230] },
  fillomino: { cut: [5, 213, 260] },
  bridges: { cut: [0, 230, 390] },
  queens: { cut: [5, 243, 303] },
  roundtrip: { cut: [165, 240, 225] },
};
