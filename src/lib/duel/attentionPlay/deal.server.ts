/**
 * The Attention gameplay build's deal (22 Dec 2026, docs/gameplay/games/): the last step of generatePuzzle, after the
 * level's own deal, moving each Attention game one stamp up at every level. Only over the stamp dealt before it, so
 * checks that deal older eras keep them. Seeded by the room like every deal. Server-only.
 */
import type { Level } from "@/lib/levels/levels";
import { PAIR_CLEAR_COLOURS } from "../attentionOverhaul";
import { PAIR_REV_PREVIEW } from "../attentionRedesign";
import { COMMON_GROUND_REV } from "../commonGround";
import { CUPS_REV } from "../cups";
import { dealPinned } from "../dealEra";
import { SPOT_REV_PAINTED } from "../doubleTakePainted";
import { dealPaintedSpot } from "../doubleTakePainted.server";
import { MAZE_REV_GATES } from "../mazeGates";
import { puzzlesALive } from "../puzzlesA";
import { shuffled } from "../random";
import { PAIR_SHAPES_PLAY, type PairCard, type PairPuzzleData, type PuzzleData, type SpotPuzzleData } from "../types";
import { dealBombPlay } from "./bombDefusal.server";
import { dealCommonGroundPlay } from "./commonGround.server";
import { dealCupsHeats, dealCupsPlay } from "./threeCups.server";
import { SPOT_PLAY_LEVELS, SPOT_REV_PLAY } from "./doubleTake";
import { dealMazePlay } from "./labyrinth.server";
import { PAIR_PLAY_LEVELS, PAIR_REV_PLAY } from "./matchmaker";

function dealSpotPlay(p: SpotPuzzleData, level: Level): SpotPuzzleData {
  const { differences, misses, fullByS, timeLimitMs, lean } = SPOT_PLAY_LEVELS[level];
  return {
    ...dealPaintedSpot(p, { perPicture: differences, hidden: false, lean, mirror: false, timeLimitMs }),
    spotRev: SPOT_REV_PLAY,
    play: { differences, misses, fullByS },
  };
}

/** A shuffled board of the level's pairs, every pair its own picture and colour, no gold pair. */
function dealPairPlay(p: PairPuzzleData, level: Level): PairPuzzleData {
  const { pairs, previewMs, playMs, fullByS, shapes } = PAIR_PLAY_LEVELS[level];
  const faces = shuffled([...PAIR_SHAPES_PLAY])
    .slice(0, shapes)
    .flatMap((shape) => PAIR_CLEAR_COLOURS.map((colour): PairCard => ({ shape, colour })));
  const chosen = shuffled(faces).slice(0, pairs);
  const { gold: _gold, ...rest } = p;
  return { ...rest, pairRev: PAIR_REV_PLAY, cards: shuffled(chosen.flatMap((card) => [card, { ...card }])), timeLimitMs: previewMs + playMs, play: { previewMs, fullByS } };
}

export function dealAttentionPlay(puzzle: PuzzleData, level: Level = "normal"): PuzzleData {
  if (dealPinned("preAttentionPlay")) return puzzle;
  if (puzzle.type === "spotdiff" && puzzle.spotRev === SPOT_REV_PAINTED) return dealSpotPlay(puzzle, level);
  if (puzzle.type === "pairmatch" && puzzle.pairRev === PAIR_REV_PREVIEW) return dealPairPlay(puzzle, level);
  if (puzzle.type === "bomb" && puzzle.bombVersion === 3) return dealBombPlay(puzzle, level);
  if (puzzle.type === "maze" && puzzle.mazeRev === MAZE_REV_GATES) return dealMazePlay(puzzle, level);
  if (puzzle.type === "commonground" && puzzle.commonGroundRev === COMMON_GROUND_REV) return dealCommonGroundPlay(puzzle, level);
  if (puzzle.type === "cups" && puzzle.cupsRev === CUPS_REV) return puzzlesALive() ? dealCupsHeats(puzzle) : dealCupsPlay(puzzle);
  return puzzle;
}
