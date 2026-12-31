/**
 * The thumb row's table (stage 2a PR 3, 29 Nov 2026; Joe's decision: the frame supplies the row, games keep drawing their own
 * buttons for now). Which games have on-screen buttons:
 *
 *  - `buttons`: DOM buttons under the board or world (an arrow pad, a keypad, Undo / Reset, a mode switch, a turn row...). The frame
 *    draws a thumb row slot for these (ThumbRowHost) and a game can move its buttons into it with `<ThumbRow>` when it is ready.
 *  - `drawn`: buttons drawn in the world's canvas (the card games' Undo / Reset / Hint). No DOM row.
 *  - `none`: the game is played on its board or world alone (a tap, a drag, a swipe), or by dragging pieces from a tray.
 *
 * Every active game has a line (thumb-row-check fails on one without, and on a game whose stage has buttons marked `none`); a
 * new game needs a line. Derived from the stages' source (`data-game-controls` rows, ArrowPad, LetterKeypad, NumberEntry, the
 * card buttons) and confirmed by Joe in the PR; docs/design/thumb-row.md prints the table.
 */
import type { PuzzleType } from "@/lib/duel/types";

export type ThumbRowKind = "buttons" | "drawn" | "none";

export const THUMB_ROW: Readonly<Record<string, ThumbRowKind>> = {
  balance: "none",
  balltrack: "none",
  bastion: "none",
  beat: "none",
  blockfall: "none",
  blockparty: "buttons",
  bomb: "buttons",
  breaker: "none",
  bridges: "buttons",
  roundtrip: "buttons",
  bubble: "none",
  burst: "buttons",
  chain: "none",
  truecolours: "none",
  checkout: "buttons",
  clayshoot: "none",
  cross: "none",
  curling: "buttons",
  fences: "buttons",
  queens: "buttons",
  commonground: "none",
  fillomino: "buttons",
  fivehands: "drawn",
  flip: "none",
  flood: "buttons",
  flow: "buttons",
  freecell: "drawn",
  // retired 31 Dec 2026, kept for its return: freekick: "none",
  gravity: "buttons",
  // retired 31 Dec 2026, kept for its return: homerun: "buttons",
  hover: "none",
  iceslide: "buttons",
  inkbridge: "buttons",
  outpost: "buttons",
  kakuro: "buttons",
  codebreaker: "buttons",
  blueprint: "buttons",
  untangle: "buttons",
  laser: "buttons",
  letterwheel: "buttons",
  lightup: "buttons",
  mahjong: "buttons",
  matchup: "none",
  maze: "buttons",
  minesweeper: "buttons",
  minigolf: "buttons",
  nonogram: "buttons",
  numhunt: "none",
  numline: "buttons",
  numpyramid: "buttons",
  orbit: "buttons",
  nightshift: "none",
  pairmatch: "none",
  cups: "none",
  landing: "none",
  onematch: "none",
  tightfit: "none",
  pinball: "none",
  pipes: "buttons",
  pool: "buttons",
  puckrush: "buttons",
  push: "buttons",
  racing: "none",
  rally: "none",
  // Snap (Dec 2026): the table itself is the tap pad.
  snap: "none",
  blowfirst: "none",
  // Trio (Dec 2026): the table is the input, with its button under it.
  trio: "buttons",
  ricochet: "none",
  // retired 31 Dec 2026, kept for its return: rummy: "none",
  safe: "buttons",
  shikaku: "buttons",
  skyline: "none",
  snake: "none",
  sprint: "buttons",
  spotdiff: "buttons",
  strikeout: "buttons",
  sudoku: "buttons",
  swapword: "none",
  swing: "none",
  target: "none",
  tendrop: "none",
  tents: "buttons",
  tilegrid: "buttons",
  tilt: "none",
  tower: "buttons",
  trail: "buttons",
  tripeaks: "drawn",
  // retired 31 Dec 2026, kept for its return: reactor: "none",
  tubes: "buttons",
  unblock: "buttons",
  vertigo: "buttons",
  wavefront: "none",
  whack: "none",
  wordhunt: "buttons",
  wordsearch: "buttons",
  wordsmith: "buttons",
  // Word Thief (Dec 2026): Clear / Done / Enter under the pool.
  wordthief: "buttons",
  // The December games.
  // retired 31 Dec 2026, kept for its return: alleyroll: "none",
  // retired 31 Dec 2026, kept for its return: bintoss: "buttons",
  bullseye: "none",
  chargebank: "none",
  circuit: "buttons",
  divide: "buttons",
  downhill: "none",
  goldrush: "none",
  rings: "buttons",
  slipstream: "none",
  // retired 31 Dec 2026, kept for its return: stampede: "none",
  storm: "none",
  // retired 31 Dec 2026, kept for its return: onebolt: "none",
  hitme: "none",
  swerve: "none",
  // retired 31 Dec 2026, kept for its return: touchdown: "none",
  fragile: "none",
  // retired 31 Dec 2026, kept for its return: bringdown: "none",
  pastlives: "none",
  sender: "none",
  // Swallow the Sun and Flail (27 Dec 2026): a drag anywhere in the play area.
  // retired 31 Dec 2026, kept for its return: swallow: "none",
  flail: "none",
};

export function thumbRowKindOf(type: PuzzleType | string | undefined): ThumbRowKind {
  return (type ? THUMB_ROW[type] : undefined) ?? "none";
}

/** Whether the frame draws a thumb row slot for this game (it has on-screen DOM buttons). */
export function hasThumbRow(type: PuzzleType | string | undefined): boolean {
  return thumbRowKindOf(type) === "buttons";
}
