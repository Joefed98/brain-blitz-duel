/**
 * The Attention gameplay build's deal (22 Dec 2026, docs/gameplay/games/): the last step of generatePuzzle, after the
 * level's own deal, moving each Attention game one stamp up at every level. Only over the stamp dealt before it, so
 * checks that deal older eras keep them. Seeded by the room like every deal. Server-only.
 */
import type { Level } from "@/lib/levels/levels";
import { dealPinned } from "../dealEra";
import { SPOT_REV_PAINTED } from "../doubleTakePainted";
import { dealPaintedSpot } from "../doubleTakePainted.server";
import type { PuzzleData, SpotPuzzleData } from "../types";
import { SPOT_PLAY_LEVELS, SPOT_REV_PLAY } from "./doubleTake";

function dealSpotPlay(p: SpotPuzzleData, level: Level): SpotPuzzleData {
  const { differences, misses, fullByS, timeLimitMs, lean } = SPOT_PLAY_LEVELS[level];
  return {
    ...dealPaintedSpot(p, { perPicture: differences, hidden: false, lean, mirror: false, timeLimitMs }),
    spotRev: SPOT_REV_PLAY,
    play: { differences, misses, fullByS },
  };
}

export function dealAttentionPlay(puzzle: PuzzleData, level: Level = "normal"): PuzzleData {
  if (dealPinned("preAttentionPlay")) return puzzle;
  if (puzzle.type === "spotdiff" && puzzle.spotRev === SPOT_REV_PAINTED) return dealSpotPlay(puzzle, level);
  return puzzle;
}
