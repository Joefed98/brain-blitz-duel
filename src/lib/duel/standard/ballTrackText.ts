/**
 * Ball Tracker's words on btRev 11 (the Logic puzzle, comebacks build 2, 18 Dec 2026; the signed gallery's design.md):
 * the "?" help, its SCORE text from the numbers the server grades with (BTL_STD), and the round intro's SCORE line.
 * Shared and pure. The arcade stamps' words stay in instructions.ts and introScore.ts behind the `balltrackPreLogic` pin.
 */
import { BTL_FULL_BY_MS, BTL_STD } from "../ballTrackLogic";
import { roundMaxFor } from "../roundMax";
import { puzzleScoreList } from "../scoreList";
import type { PuzzleInstructionLine } from "../instructions";

export const BALLTRACK_LOGIC_GOAL = "Set the switches so every marble finds its cup.";

export const BALLTRACK_LOGIC_HOW: [PuzzleInstructionLine, PuzzleInstructionLine, ...PuzzleInstructionLine[]] = [
  { action: "Tap a paddle", detail: "to change where it starts." },
  { action: "Press Go:", detail: "the marbles drop one at a time, in the order shown." },
  { action: "Each paddle", detail: "sends a marble its way, then flips." },
  { action: "Solved", detail: "when every marble lands in the cup of its colour.", helpOnly: true },
  { action: "Switch changes:", detail: "the figure counts paddles changed from the deal against par, the fewest that solve it. A linked pair counts once; Undo and Reset are free.", helpOnly: true },
  { action: "A Go that misses", detail: "shows where it went wrong: change paddles and Go again. Changes count across Gos.", helpOnly: true },
  { action: "Linked paddles", detail: "(a brass rod) flip together, by a tap or a marble. On Expert one rail crosses another on a bridge.", helpOnly: true },
  { action: "Levels:", detail: "Easy is 3 marbles, 3 paddles and 2 cups, par 1; Normal 5 marbles, 5 paddles and 3 cups, par 2; Hard 7 marbles and a linked pair, par 3; Expert 9 marbles, 4 cups, two linked pairs and a bridge, par 4.", helpOnly: true },
];

/** The "?" help SCORE text: one line a part (scoreList.ts). */
export function ballTrackLogicHelp(): string {
  return puzzleScoreList({
    finishLabel: "Finish",
    finish: "every marble home in its own cup",
    speed: { max: BTL_STD.speed, fullByS: BTL_FULL_BY_MS / 1000, what: "finish" },
    bonuses: [
      { label: "Par", how: "solve it in the fewest switch changes (shown) for all of it, nothing at twice that", max: BTL_STD.par },
      { label: "First Go", how: "solve it on your first Go", max: BTL_STD.firstGo },
    ],
    unfinished: "the share of marbles your best Go sends home beyond the deal’s own, more for getting there early; no Go scores 0",
    penalties: [],
    total: roundMaxFor("balltrack"),
  });
}

/** The round intro SCORE line (at most 90 characters, no scoring terms). */
export function ballTrackLogicIntro(): string {
  return `Get every marble home; bonuses for speed, fewest changes and a first-Go solve. Up to ${roundMaxFor("balltrack")}.`;
}
