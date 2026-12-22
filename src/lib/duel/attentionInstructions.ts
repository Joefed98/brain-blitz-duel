import type { PuzzleInstructions } from "./instructions";
import type { Level } from "@/lib/levels/levels";
import { bombPlayHelp } from "./attentionPlay/bombDefusal";
import { commonGroundPlayHelp } from "./attentionPlay/commonGround";
import { spotPlayHelp } from "./attentionPlay/doubleTake";
import { mazePlayHelp } from "./attentionPlay/labyrinth";
import { pairPlayHelp } from "./attentionPlay/matchmaker";
import { cupsPlayHelp } from "./attentionPlay/threeCups";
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
    case "bomb":
      return bombPlayHelp(level, 200, false) as PuzzleInstructions;
    case "commonground":
      return commonGroundPlayHelp(level, 200, false) as PuzzleInstructions;
    case "cups":
      return cupsPlayHelp(level, 200, false) as PuzzleInstructions;
    default:
      return null;
  }
}
