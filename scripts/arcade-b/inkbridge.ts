/**
 * Rainbow Bridge inkRev 20 (six anchor puzzles in 75 s; docs/arcade-standard/inkbridge.md "inkRev 20"): what the shared
 * Arcade B tools need. The proved deal is the course file's own (scripts/ink-anchor-courses.ts): seeds 1 to 80 a level,
 * each with a stored run at a finger's pace. ink-anchor-check proves the courses and their questions.
 */
import { inkAnchorCourse, inkAnchorDeal, inkAnchorGame, inkAnchorParts, INK_ANCHOR_DEALS, INK_ANCHOR_LEVELS, INK_ANCHOR_LEVELS_N, INK_ANCHOR_RUN_S, INK_V21_STD } from "../../src/lib/arcade/inkAnchors";
import { inkCheckpoint, INK_CHECKPOINT_INTERVAL, INK_CHECKPOINT_KEYS, INK_REV_AIM, type InkState } from "../../src/lib/arcade/inkBridge";
import { INKBRIDGE_ANCHORS_TIME_MS, type InkBridgePuzzleData, type PuzzleData } from "../../src/lib/duel/types";
import { puzzleTimeLimitMs } from "../../src/lib/duel/catalogue";
import { LEVELS, type GameplayProof, type Level } from "../sports-gameplay/proof";
import { anchorWitnessEvents, seedOf } from "../ink-anchor-courses";

const SEEDS = Array.from({ length: INK_ANCHOR_DEALS }, (_, deal) => seedOf(deal));
const puzzle = (level: Level, seed: number) =>
  ({ type: "inkbridge", seed, inkRev: INK_REV_AIM, timeLimitMs: INKBRIDGE_ANCHORS_TIME_MS, ...(level === "normal" ? {} : { level }) }) satisfies InkBridgePuzzleData & { level?: Level } as PuzzleData;

export const proof: GameplayProof = {
  type: "inkbridge",
  field: "inkRev",
  rev: INK_REV_AIM,
  // inkRev 22 (1 Jan 2027, the pluck) deals on from it: ink-pluck-check is its own.
  laterPin: "inkPrePluck",
  laterLevels: true,
  spec: INK_V21_STD,
  game: (level) => inkAnchorGame(level, INK_REV_AIM),
  checkpoint: inkCheckpoint,
  keys: INK_CHECKPOINT_KEYS as readonly string[],
  interval: INK_CHECKPOINT_INTERVAL,
  parts: (state: InkState) => inkAnchorParts(state),
  puzzle,
  oracle: (level, seed) => anchorWitnessEvents(level, inkAnchorDeal(seed)),
  seeds: () => SEEDS,
  levels: INK_ANCHOR_LEVELS,
  rules: (ok) => {
    for (const level of LEVELS) {
      ok(inkAnchorGame(level).runTicks === INK_ANCHOR_RUN_S * 60 && puzzleTimeLimitMs(puzzle(level, 1)) === (INK_ANCHOR_RUN_S + 3) * 1000, `${level}: a ${INK_ANCHOR_RUN_S} s run, three seconds of slack on the round's clock`);
      const list = inkAnchorCourse(level, 0);
      ok(list.length === INK_ANCHOR_LEVELS_N && list.every((l) => l.anchors!.length > 0), `${level}: six levels, every one with an anchor`);
    }
    ok(new Set(SEEDS.map(inkAnchorDeal)).size === INK_ANCHOR_DEALS, "the dealt seeds are the deals, one each");
  },
};
