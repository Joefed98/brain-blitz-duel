/**
 * Which Attention intro demos may play (the Attention overhaul's stage 3, 15 Nov 2026): only one recorded on the stamp
 * rooms deal today (Eagle Eye scanRev 5, Double Take spotRev 4, Tally countRev 7, Matchmaker pairRev 4; Labyrinth and
 * Bomb Defusal on today's deal) and on Normal (no `level`), so a demo recorded before the overhaul, or on a level's
 * board, stops (the intro shows its still) until one is recorded on today's deal. introDemo.functions.ts asks this; the
 * phone's presentation tag (wordInput.ts ATTENTION_OVERHAUL_DEMOS) stops older touch layouts the same way.
 */
import { NORMAL, puzzleLevel } from "@/lib/levels/levels";
import { COUNT_REV_MARKS, SCAN_REV_MINUTE } from "./attentionOverhaul";
import { bombPlay } from "./attentionPlay/bombDefusal";
import { attentionPlayDealt } from "./attentionPlay/pin";
import { mazePlay } from "./attentionPlay/labyrinth";
import { PAIR_REV_PLAY } from "./attentionPlay/matchmaker";
import { SPOT_REV_PLAY } from "./attentionPlay/doubleTake";
import { MAZE_REV_GATES } from "./mazeGates";
import type { PuzzleData } from "./types";

export const ATTENTION_DEMO_GAMES = ["symscan", "spotdiff", "countup", "maze", "bomb", "pairmatch"] as const;

export function attentionDemoPlays(type: string, puzzle: PuzzleData | null | undefined): boolean {
  if (!(ATTENTION_DEMO_GAMES as readonly string[]).includes(type)) return true;
  if (!puzzle || puzzle.type !== type || puzzleLevel(puzzle) !== NORMAL) return false;
  if (puzzle.type === "symscan") return puzzle.scanRev === SCAN_REV_MINUTE;
  // The Attention redesign (14 Dec 2026): demos recorded on the stamps rooms deal now.
  if (puzzle.type === "spotdiff") return puzzle.spotRev === SPOT_REV_PLAY;
  if (puzzle.type === "countup") return puzzle.countRev === COUNT_REV_MARKS;
  if (puzzle.type === "pairmatch") return puzzle.pairRev === PAIR_REV_PLAY;
  if (puzzle.type === "maze") return attentionPlayDealt() ? mazePlay(puzzle) !== null : puzzle.mazeRev === MAZE_REV_GATES;
  if (puzzle.type === "bomb") return attentionPlayDealt() ? bombPlay(puzzle) !== null : puzzle.bombVersion === 3 && !puzzle.bombInstant;
  return true;
}
