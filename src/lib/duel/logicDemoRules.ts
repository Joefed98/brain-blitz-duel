/**
 * Which saved intro demos still play for the Logic overhaul's seven games (session 1, 15 Nov 2026). Shared and pure;
 * getIntroDemoFn (introDemo.functions.ts) asks it before serving a demo, so an old demo stops where the game changed.
 *
 *  - Minefield (an engine game): only a run recorded on minesRev 3, today's Normal, plays. The Hard level is minesRev 2,
 *    but intros are Normal's, so a minesRev 2 demo (the old 20-mine Normal) shows the still until one is recorded.
 *  - The six puzzle games (coordinate demos): their boards moved with the new look and levels, so their demos are held
 *    to the new presentation (wordInput.ts LOGIC_OVERHAUL1_PRESENTATION); a demo of a level other than Normal never plays.
 *  - Colour Flood's 10-wide boards (floodWideRev 1, 14 Dec 2026, floodWide.ts): while they are dealt, a demo recorded on
 *    the older board (the bundled one included) stops, and the intro shows its still until one is recorded on the new board.
 */
import { MINES_REV_NORMAL, MINES_REV_NORMAL_ACC } from "@/lib/arcade/minesweeper";
import { puzzleLevel } from "@/lib/levels/levels";

import { floodWideDealt, isFloodWide } from "./floodWide";
import { logicDec22DemoPlays } from "./logicDec22/live";
import { isKillerSudoku, preKillerPinned } from "./killerSudoku";
import { TOWER_REV_AGREED } from "./agreed/tower";
import { perfectPuzzlesBLive } from "./perfectPuzzlesB";
import { towerScatter, towerScatterDealt } from "./towerScatter";
import type { PuzzleData } from "./types";

export const LOGIC_OVERHAUL1_GAMES = ["sudoku", "tubes", "tower", "safe", "nonogram", "flood", "minesweeper"] as const;

export function logicDemoPlays(type: string, puzzle: PuzzleData | null | undefined): boolean {
  // The Logic gameplay build (22 Dec 2026): a demo on a game's older rules stops while the new ones are dealt.
  if (!logicDec22DemoPlays(type, puzzle)) return false;
  if (!(LOGIC_OVERHAUL1_GAMES as readonly string[]).includes(type)) return true;
  if (!puzzle || puzzle.type !== type || puzzleLevel(puzzle) !== "normal") return false;
  if (type === "minesweeper") return puzzle.type === "minesweeper" && (puzzle.minesRev === MINES_REV_NORMAL || puzzle.minesRev === MINES_REV_NORMAL_ACC);
  if (type === "tower" && perfectPuzzlesBLive() && (puzzle.type !== "tower" || puzzle.towerRev !== TOWER_REV_AGREED)) return false;
  if (type === "tower" && towerScatterDealt() && !towerScatter(puzzle)) return false;
  if (type === "sudoku" && !preKillerPinned() && !isKillerSudoku(puzzle)) return false;
  if (type === "flood" && floodWideDealt() && !isFloodWide(puzzle)) return false;
  return true;
}
