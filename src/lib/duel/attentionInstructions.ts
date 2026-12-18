import {
  BOMB_LEVELS,
  MAZE_LEVELS_GATES,
  PAIR_LEVELS,
  SPOT_LEVELS,
  type PairLevel,
  type SpotLevel,
} from "@/lib/levels/attentionLevels.data";
import type { PuzzleInstructions } from "./instructions";
import type { Level } from "@/lib/levels/levels";
import { PAIR_PREVIEW_MS } from "./attentionRedesign";
import { GATE_BEAT_MS, GATE_OPEN_MS } from "./mazeGates";
import { puzzleScoreList } from "./scoreList";
import { MAZE_D3_FULL_BY_S } from "./d3Attention";
import { PAIR_STD, SPOT_STD } from "./standard/attention";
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
    case "pairmatch": {
      const row: PairLevel = PAIR_LEVELS[level];
      const gold = ((row.goldWindowMs ?? PAIR_STD.goldWindowMs) + PAIR_PREVIEW_MS) / 1000;
      return {
        goal: `Find all ${row.pairs} pairs.`,
        how: [
          {
            action: `Look for ${PAIR_PREVIEW_MS / 1000} seconds.`,
            detail: "Then tap two cards at a time.",
          },
          {
            action: "Matches stay up.",
            detail: "Tap another card to turn a missed pair back sooner.",
          },
          { action: "Gold", detail: `counts in the first ${gold} seconds, including the preview.` },
          ...(row.memoryMisses
            ? [
                {
                  action: "Memory misses",
                  detail: `count when you miss a match after seeing the first card’s partner. After ${row.extrasFullAt}, speed and bonuses shrink. At ${row.extrasZeroAt} they’re gone.`,
                },
              ]
            : []),
        ],
        score: puzzleScoreList({
          finish: "match every pair",
          speed: { max: PAIR_STD.speed, fullByS: row.fullByS + PAIR_PREVIEW_MS / 1000 },
          bonuses: [
            { label: "Streak", how: "match pairs in a row", max: PAIR_STD.streak },
            { label: "Gold pair", how: `match it within ${gold} s`, max: PAIR_STD.gold },
          ],
          unfinished: "credit for pairs, more for finding them early",
          penalties: [
            `After ${row.freeMisses} misses, every ${PAIR_STD.missesPerPair} more cost a pair’s points on an unfinished board`,
          ],
          total: 200,
        }),
      };
    }
    case "spotdiff": {
      const row: SpotLevel = SPOT_LEVELS[level];
      return {
        goal: `Find ${row.differences} differences in each picture pair.`,
        how: [
          {
            action: "Tap either picture.",
            detail: row.mirror ? "The lower one is mirrored." : "Compare both scenes.",
          },
          { action: "Next picture", detail: "moves on permanently. Tap Done on the last pair." },
          {
            action: "Keyboard",
            detail: "Focus a picture, move with the arrows and press Space to mark.",
          },
          {
            action: "Misses",
            detail: `Stay within ${row.missLimit ?? 5} per picture pair to finish.`,
          },
        ],
        score: puzzleScoreList({
          finish: "find all required differences within the miss limit",
          speed: { max: SPOT_STD.speed, fullByS: row.fullByS },
          bonuses: [
            {
              label: "No wrong taps",
              how: "finish without a miss",
              max: SPOT_STD.clean + (row.hidden ? 0 : SPOT_STD.hidden),
            },
            ...(row.hidden
              ? [
                  {
                    label: "Hidden difference",
                    how: "find the extra change in one picture pair",
                    max: SPOT_STD.hidden,
                  },
                ]
              : []),
          ],
          unfinished: "credit for finds, more for finding them early",
          penalties: [`Each miss costs ${SPOT_STD.wrongCost} points on an unfinished round`],
          total: 200,
        }),
      };
    }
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
