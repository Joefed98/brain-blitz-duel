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
  /** Letters, numbers or cards run on below the hero: a deeper fade, so none shows behind the stars and the name. */
  deep?: true;
  /** The grade (a CSS filter); PHOTO_GRADE when left out. */
  grade?: string;
}

/** A small lift for a small picture: the photograph is the game's own colours. */
export const PHOTO_GRADE = "saturate(1.12) contrast(1.05) brightness(1.06)";

export const PHOTO_SPECS: Partial<Record<PuzzleType, PhotoSpec>> = {
  // Word
  wordsmith: { size: [390, 620], deep: true, cut: [5, 108, 375] },
  tilegrid: { shot: "expert", deep: true, cut: [72, 130, 222] },
  wordslide: { deep: true, cut: [2, 360, 345] },
  wordhunt: { deep: true, cut: [128, 416, 192] },
  wordsearch: { deep: true, cut: [6, 198, 216] },
  letterwheel: { hideText: "Shuffle.*", deep: true, cut: [34, 520, 320] },
  strikeout: { deep: true, cut: [4, 288, 218] },
  swapword: { deep: true, cut: [193, 418, 200] },
  wordthief: { shot: "loss-clock", cut: [22, 98, 205] },
  // Number
  balance: { deep: true, cut: [0, 140, 390] },
  target: { shot: "expert", cut: [112, 78, 165] },
  numpyramid: { deep: true, cut: [25, 56, 340] },
  checkout: { deep: true, cut: [0, 262, 390] },
  numline: { deep: true, cut: [80, 483, 298] },
  kakuro: { deep: true, cut: [8, 205, 300] },
  // Speed
  numhunt: { deep: true, cut: [82, 226, 280] },
  chain: { cut: [5, 170, 266] },
  whack: { shot: "win", at: 2900, cut: [105, 140, 180] },
  tendrop: { shot: "expert", hideText: "Clear", deep: true, cut: [0, 185, 290] },
  clayshoot: { shot: "win", at: 3215, cut: [145, 335, 235] },
  snap: { size: [390, 600], settleMs: 3600, cut: [5, 112, 380] },
  sprint: { cut: [0, 455, 310] },
  truecolours: { cut: [8, 152, 285] },
  // Attention
  spotdiff: { size: [390, 500], cut: [52, 82, 290] },
  maze: { cut: [65, 450, 225] },
  bomb: { cut: [14, 178, 362] },
  pairmatch: { cut: [5, 186, 228] },
  commonground: { size: [390, 620], cut: [55, 52, 290] },
  cups: { cut: [5, 330, 380] },
  landing: { cut: [112, 568, 252] },
  // Pattern
  unblock: { shot: "expert", cut: [58, 318, 325] },
  blockparty: { shot: "expert", cut: [4, 86, 196] },
  pipes: { cut: [3, 243, 232] },
  flow: { cut: [3, 245, 258] },
  iceslide: { shot: "expert", cut: [5, 235, 205] },
  push: { cut: [195, 325, 192] },
  laser: { shot: "expert", cut: [30, 160, 240] },
  gravity: { shot: "expert", cut: [178, 275, 205] },
  rings: { cut: [100, 295, 270] },
  trio: { cut: [0, 90, 390] },
  blueprint: { hideText: "Turn the platform (left|right)", cut: [22, 325, 335] },
  untangle: { shot: "expert", cut: [50, 130, 290] },
  // Logic
  sudoku: { deep: true, cut: [9, 218, 248] },
  tower: { hideText: "(Undo|Reset)[^]*", cut: [0, 555, 290] },
  tubes: { cut: [0, 95, 390] },
  safe: { hide: ".sf-say", hideText: "Try", cut: [0, 440, 390] },
  nonogram: { cut: [61, 277, 328] },
  flood: { cut: [5, 278, 385] },
  minesweeper: { shot: "expert", deep: true, cut: [78, 428, 195] },
  tents: { cut: [225, 347, 163] },
  shikaku: { deep: true, cut: [130, 332, 255] },
  lightup: { deep: true, cut: [168, 305, 207] },
  balltrack: { cut: [85, 94, 235] },
  trail: { deep: true, cut: [155, 243, 235] },
  fences: { deep: true, cut: [142, 312, 185] },
  fillomino: { deep: true, cut: [5, 213, 260] },
  bridges: { shot: "expert", deep: true, cut: [3, 250, 240] },
  queens: { cut: [5, 238, 240] },
  roundtrip: { cut: [15, 415, 370] },
  codebreaker: { cut: [55, 110, 250] },
  // Retro
  hover: { shot: "win", at: 2000, cut: [12, 440, 180] },
  breaker: { cut: [50, 120, 230] },
  pinball: { shot: "win", at: 2000, cut: [45, 688, 230] },
  blockfall: { shot: "win", at: 2000, cut: [5, 520, 300] },
  touchdown: { shot: "win", at: 1600, cut: [68, 520, 160] },
  rally: { shot: "win", at: 1000, cut: [10, 630, 240] },
  beat: { shot: "win", at: 2000, cut: [70, 262, 320] },
  snake: { cut: [188, 64, 185] },
  cross: { shot: "win", at: 500, cut: [12, 130, 195] },
  wavefront: { shot: "win", at: 1000, cut: [125, 160, 235] },
  burst: { shot: "expert", live: 3, cut: [24, 307, 98] },
  goldrush: { shot: "win", at: 700, cut: [105, 380, 200] },
  // Action
  swerve: { cut: [65, 530, 265] },
  skyline: { shot: "win", at: 900, cut: [48, 338, 290] },
  vertigo: { shot: "win", at: 700, cut: [48, 440, 230] },
  reactor: { shot: "win", at: 2000, cut: [173, 74, 185] },
  ricochet: { shot: "win", at: 3200, cut: [55, 365, 205] },
  bastion: {
    shot: "win",
    at: 1100,
    grade: "brightness(1.3) contrast(1.12) saturate(1.45)",
    cut: [72, 262, 126],
  },
  flip: { shot: "win", at: 300, cut: [78, 540, 215] },
  orbit: { shot: "win", at: 1500, cut: [118, 592, 165] },
  swing: { shot: "win", at: 900, cut: [35, 370, 150] },
  nightshift: { shot: "win", at: 400, cut: [150, 500, 240] },
  storm: { shot: "win", at: 3000, cut: [72, 452, 150] },
  chargebank: { shot: "win", at: 1000, live: 3, deep: true, cut: [35, 240, 320] },
  divide: { shot: "win", at: 362, cut: [70, 545, 200] },
  // Sports
  bintoss: { shot: "win", at: 460, cut: [40, 388, 270] },
  bullseye: { shot: "win", at: 200, cut: [46, 295, 250] },
  homerun: { cut: [0, 370, 262] },
  minigolf: { shot: "win", at: 500, cut: [55, 180, 310] },
  pool: { size: [390, 560], cut: [130, 234, 185] },
  curling: { shot: "win", at: 1500, cut: [70, 245, 250] },
  alleyroll: { shot: "win", at: 140, cut: [50, 145, 285] },
  puckrush: { shot: "win", at: 520, cut: [150, 402, 220] },
  // Strategy
  matchup: { cut: [8, 176, 212] },
  outpost: { shot: "win", at: 2000, cut: [115, 440, 275] },
  bubble: { cut: [0, 80, 215] },
  inkbridge: { shot: "win", at: 2000, cut: [35, 365, 255] },
  tilt: { cut: [108, 262, 165] },
  circuit: { shot: "win", at: 2000, cut: [105, 78, 215] },
  // Cards
  mahjong: { deep: true, cut: [36, 150, 250] },
  freecell: { deep: true, cut: [184, 150, 205] },
  tripeaks: { cut: [152, 308, 232] },
  fivehands: { deep: true, cut: [0, 494, 235] },
  rummy: { deep: true, cut: [0, 345, 390] },
};
