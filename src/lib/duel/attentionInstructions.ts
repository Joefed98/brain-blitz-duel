import {
  BOMB_LEVELS,
  MAZE_LEVELS_GATES,
} from "@/lib/levels/attentionLevels.data";
import type { PuzzleInstructions } from "./instructions";
import type { Level } from "@/lib/levels/levels";
import { spotPlayHelp } from "./attentionPlay/doubleTake";
import { pairPlayHelp } from "./attentionPlay/matchmaker";
import { GATE_BEAT_MS, GATE_OPEN_MS } from "./mazeGates";
import { puzzleScoreList } from "./scoreList";
import { MAZE_D3_FULL_BY_S } from "./d3Attention";
import type { PuzzleType } from "./types";

/** Current Attention games. The intro takes the first line, help includes the rest. */
export function attentionInstructions(type: PuzzleType, level: Level): PuzzleInstructions | null {
  switch (type) {
    case "maze": {
      const row = MAZE_LEVELS_GATES[level];
      const keys = "keys" in row ? row.keys : 0;
      return {
        goal: keys ? `Collect all ${keys} keys and reach the exit.` : "Draw a path to the exit.",
        how: [
          { action: "Drag or use the arrows.", detail: "Cross gates while lit." },
          {
            action: "Gates",
            detail: `open for ${GATE_OPEN_MS / 1000} s and shut for ${(GATE_BEAT_MS - GATE_OPEN_MS) / 1000} s. Wait or take a longer route.`,
          },
          { action: "Par", detail: "is the target move count. You can keep playing past it." },
          { action: "Undo", detail: "moves back one step. It counts towards your moves." },
        ],
        score: puzzleScoreList({
          finish: keys ? "reach the exit with every key" : "reach the exit",
          speed: { max: 30, fullByS: level === "normal" ? MAZE_D3_FULL_BY_S : row.fullByS },
          bonuses: [{ label: "Moves", how: "finish close to par", max: 20 }],
          unfinished: "progress towards the exit, more for getting there early",
          total: 200,
        }),
      };
    }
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
