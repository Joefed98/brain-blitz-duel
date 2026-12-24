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
  shot?: "easy" | "expert" | "win" | "loss-clock";
  /** An arcade run ("win", the proof run on the intro's own deal) stopped at this sim tick. */
  at?: number;
  /** The screen, when not the 390 × 844 phone. */
  size?: [number, number];
  /** A selector hidden before the photograph (a hint line, a toast). */
  hide?: string;
  /** A pattern of the words or labels hidden before the photograph (a control that would sit in the square). */
  hideText?: string;
  /** The wait after the last input. */
  settleMs?: number;
  /** Plays at this canvas ratio all through: for a stage that cannot redraw itself whole on a new one. */
  live?: number;
  /** The grade (a CSS filter); PHOTO_GRADE when left out. */
  grade?: string;
}

/** A small lift for a small picture: the photograph is the game's own colours. */
export const PHOTO_GRADE = "saturate(1.12) contrast(1.05) brightness(1.06)";

export const PHOTO_SPECS: Partial<Record<PuzzleType, PhotoSpec>> = {
  // Word
  wordsearch: { cut: [6, 198, 216] },
  strikeout: { cut: [4, 288, 218] },
  swapword: { cut: [193, 418, 200] },
  wordslide: { cut: [2, 280, 345] },
  wordhunt: { cut: [195, 354, 195] },
  letterwheel: { cut: [34, 520, 320] },
  // Number
  balance: { cut: [0, 140, 390] },
  target: { shot: "expert", cut: [0, 62, 390] },
  numpyramid: { cut: [25, 56, 340] },
  checkout: { cut: [0, 262, 390] },
  numline: { cut: [66, 432, 316] },
  kakuro: { cut: [8, 205, 300] },
  // Speed
  tendrop: { shot: "expert", hideText: "Clear", cut: [98, 540, 292] },
  sprint: { cut: [40, 440, 340] },
  truecolours: { shot: "expert", cut: [20, 120, 350] },
  numhunt: { cut: [82, 226, 280] },
  chain: { cut: [5, 170, 266] },
  // Attention
  maze: { cut: [65, 450, 225] },
  bomb: { cut: [14, 178, 362] },
  pairmatch: { cut: [5, 186, 228] },
  cups: { cut: [5, 330, 380] },
  landing: { cut: [110, 580, 230] },
  // Pattern
  unblock: { shot: "expert", cut: [70, 320, 320] },
  blockparty: { shot: "expert", cut: [0, 88, 390] },
  pipes: { cut: [3, 243, 232] },
  flow: { cut: [3, 245, 258] },
  iceslide: { shot: "expert", cut: [15, 222, 190] },
  push: { cut: [65, 430, 230] },
  laser: { shot: "expert", cut: [30, 160, 240] },
  gravity: { shot: "expert", cut: [210, 350, 180] },
  rings: { cut: [100, 295, 270] },
  trio: { cut: [0, 90, 390] },
  blueprint: { cut: [15, 360, 350] },
  untangle: { shot: "expert", cut: [50, 130, 290] },
  // Logic
  sudoku: { cut: [9, 218, 248] },
  tower: { hideText: "(Undo|Reset)[^]*", cut: [0, 555, 290] },
  tubes: { cut: [0, 95, 390] },
  safe: { hideText: "Try|Need another clue", cut: [0, 440, 390] },
  nonogram: { cut: [40, 271, 348] },
  flood: { cut: [5, 278, 385] },
  minesweeper: { shot: "expert", cut: [194, 258, 195] },
  tents: { cut: [124, 302, 176] },
  shikaku: { cut: [113, 268, 270] },
  lightup: { cut: [46, 302, 212] },
  balltrack: { cut: [85, 94, 235] },
  trail: { cut: [155, 243, 235] },
  fences: { cut: [218, 385, 172] },
  fillomino: { cut: [5, 213, 260] },
  bridges: { cut: [5, 92, 330] },
  queens: { cut: [81, 242, 302] },
  roundtrip: { cut: [35, 108, 335] },
  // Retro
  breaker: { cut: [50, 120, 230] },
  snake: { cut: [225, 318, 165] },
  // Action
  swerve: { cut: [65, 530, 265] },
  skyline: { shot: "win", at: 900, cut: [48, 338, 290] },
  swing: { shot: "win", at: 900, cut: [35, 370, 150] },
  nightshift: { shot: "win", at: 400, cut: [150, 500, 240] },
  ricochet: { shot: "win", at: 3200, cut: [52, 318, 255] },
  // Cards and Board
  mahjong: { cut: [60, 325, 260] },
  freecell: { cut: [186, 162, 200] },
  tripeaks: { cut: [0, 94, 265] },
  fivehands: { cut: [0, 186, 235] },
  rummy: { cut: [0, 345, 390] },
  // Strategy
  matchup: { cut: [8, 176, 212] },
  bubble: { cut: [0, 80, 215] },
  tilt: { cut: [105, 242, 200] },
  outpost: { shot: "win", at: 2000, cut: [115, 440, 275] },
  inkbridge: { shot: "win", at: 2000, cut: [35, 365, 255] },
  whack: { shot: "win", at: 3215, cut: [80, 680, 230] },
  clayshoot: { shot: "win", at: 3215, cut: [145, 335, 235] },
  hover: { shot: "win", at: 2000, cut: [10, 430, 215] },
  wordsmith: { size: [390, 620], cut: [5, 108, 375] },
  snap: { size: [390, 600], settleMs: 3600, cut: [5, 112, 380] },
  spotdiff: { size: [390, 500], cut: [52, 82, 290] },
  commonground: { size: [390, 620], cut: [55, 52, 290] },
  tilegrid: { shot: "expert", cut: [72, 68, 222] },
  touchdown: { shot: "win", at: 1600, cut: [60, 505, 190] },
  blockfall: { shot: "win", at: 2000, cut: [5, 520, 300] },
  wordthief: { shot: "loss-clock", cut: [22, 98, 205] },
  goldrush: { shot: "win", at: 700, cut: [105, 380, 200] },
  homerun: { cut: [0, 362, 270] },
  pool: { size: [390, 560], cut: [172, 130, 150] },
  minigolf: { shot: "win", at: 500, cut: [75, 205, 260] },
  curling: { shot: "win", at: 1500, cut: [70, 245, 250] },
  pinball: { shot: "win", at: 2000, cut: [45, 688, 230] },
  rally: { shot: "win", at: 1000, cut: [10, 630, 240] },
  beat: { shot: "win", at: 2000, cut: [70, 262, 320] },
  cross: { shot: "win", at: 500, cut: [12, 130, 195] },
  wavefront: { shot: "win", at: 1000, cut: [125, 160, 235] },
  storm: { shot: "win", at: 3000, cut: [72, 452, 150] },
  chargebank: { shot: "win", at: 1000, live: 3, cut: [35, 240, 320] },
  circuit: { shot: "win", at: 2000, cut: [105, 78, 215] },
  divide: { shot: "win", at: 362, cut: [70, 545, 200] },
  reactor: { shot: "win", at: 2000, cut: [173, 74, 185] },
  codebreaker: { cut: [55, 110, 250] },
  burst: { shot: "expert", live: 3, cut: [240, 245, 150] },
};
