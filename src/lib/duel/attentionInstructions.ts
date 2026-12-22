import { BOMB_LEVELS } from "@/lib/levels/attentionLevels.data";
import type { PuzzleInstructions } from "./instructions";
import type { Level } from "@/lib/levels/levels";
import { spotPlayHelp } from "./attentionPlay/doubleTake";
import { mazePlayHelp } from "./attentionPlay/labyrinth";
import { pairPlayHelp } from "./attentionPlay/matchmaker";
import { puzzleScoreList } from "./scoreList";
import type { PuzzleType } from "./types";

/** Current Attention games. The intro takes the first line, help includes the rest. */
export function attentionInstructions(type: PuzzleType, level: Level): PuzzleInstructions | null {
  switch (type) {
    case "maze":
      return mazePlayHelp(level, 200, false) as PuzzleInstructions;
    case "pairmatch":
      return pairPlayHelp(level, 200, false) as PuzzleInstructions;
    case "spotdiff":
      return spotPlayHelp(level, 200, false) as PuzzleInstructions;
    case "bomb": {
      const row = BOMB_LEVELS[level];
      return {
        goal: `Defuse the bomb in ${row.steps} steps.`,
        how: [
          {
            action: "Read every clue.",
            detail: row.instant ? "One wrong step ends the round." : "Work out the order.",
          },
          {
            action: "Wires",
            detail: "are numbered from the top. Follow the clues for wires and buttons.",
          },
          {
            action: "Before",
            detail:
              "means any earlier step. Immediately before means the very next step follows it.",
          },
          {
            action: "Defuse",
            detail: row.instant
              ? "after the last step. There’s no reset."
              : "checks your order. Reset clears all steps.",
          },
        ],
        score: puzzleScoreList({
          finishLabel: "Defuse it",
          finish: "do every step in order",
          speed: { max: 50, fullByS: row.fullByS },
          unfinished: "correct steps before the first mistake",
          total: 200,
        }),
      };
    }
    default:
      return null;
  }
}
