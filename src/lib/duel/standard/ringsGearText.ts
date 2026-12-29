/**
 * Turntable's words on ringsRev 5 (the gear train, comebacks build 2, 18 Dec 2026; the signed gallery's design.md): the
 * "?" help, its SCORE text from the numbers the server grades with (GEAR_STD), and the round intro's SCORE line. Shared
 * and pure. The concentric rings' words stay in instructions.ts and introScore.ts behind the `ringsPreGears` pin.
 */
import { prePatternDec22Pinned } from "../patternDec22";
import { prePuzzlesBPinned } from "../puzzlesB";
import { GEAR_FULL_BY_MS, GEAR_STD, GEAR_STD_TURNS } from "../ringsGear";
import { roundMaxFor } from "../roundMax";
import { puzzleScoreList } from "../scoreList";
import type { PuzzleInstructionLine } from "../instructions";

export const RINGS_GEAR_GOAL = "Turn the rings until every jewel meets its mark.";

export const RINGS_GEAR_HOW: [PuzzleInstructionLine, PuzzleInstructionLine, ...PuzzleInstructionLine[]] = [
  { action: "Tap a ring,", detail: "then turn it with the two arrows beside it." },
  { action: "Only the rings it touches", detail: "(lit blue) turn, the other way." },
  { action: "A small ring marked ×2", detail: "turns twice as far." },
  { action: "Solved", detail: "when every jewel is on the mark of its colour.", helpOnly: true },
  { action: "Par", detail: "is the fewest turns that line it up; the figure counts your turns against it. Undo and Reset are free, and a turn undone isn’t counted.", helpOnly: true },
  { action: "Rings further along", detail: "slip on their clutches and stay put.", helpOnly: true },
  { action: "Computer:", detail: "1 to 6 pick a ring, ← → turn it, Z undoes, R resets.", helpOnly: true },
  { action: "Levels:", detail: "Easy is 3 big rings, par 3, and the white arrows hint which way to turn; Normal 4 rings with one small one, par 4; Hard 5 rings with two small ones, par 6; Expert 6 rings, two small ones and a locked ring only its neighbour moves, par 8.", helpOnly: true },
];

/** ringsRev 7 (26 Dec 2026): the arrows answer a hold, and a level has several trains. */
export const RINGS_TRAINS_HOW: [PuzzleInstructionLine, PuzzleInstructionLine, ...PuzzleInstructionLine[]] = [
  { action: "Tap a ring,", detail: "then hold one of the two arrows beside it to see where every jewel would land." },
  { action: "Let go to turn it.", detail: "Slide off the arrow to change your mind." },
  { action: "Only the rings it touches", detail: "(lit blue) turn, the other way. A small ring marked ×2 turns twice as far." },
  { action: "A quick tap", detail: "on an arrow turns the ring at once.", helpOnly: true },
  { action: "A held arrow", detail: "shows an empty setting for each jewel it moves, ringed in gold when that jewel would be on its mark.", helpOnly: true },
  { action: "Solved", detail: "when every jewel is on the mark of its colour.", helpOnly: true },
  { action: "Par", detail: "is the fewest turns that line it up; the figure counts your turns against it. Looking, Undo and Reset are free, and a turn undone isn’t counted.", helpOnly: true },
  { action: "Rings further along", detail: "slip on their clutches and stay put.", helpOnly: true },
  { action: "Computer:", detail: "1 to 6 pick a ring; hold ← or → to look, let go to turn; Z undoes, R resets.", helpOnly: true },
  { action: "Levels:", detail: "Easy is 3 rings, par 3, and the white arrows hint which way to turn; Normal 4 rings with one small one, par 4; Hard 5 rings with two small ones, par 6; Expert 6 rings, two small ones and a locked ring only the rings it touches move, par 8. Each level has three or four ways its rings can be joined.", helpOnly: true },
];

/** The How lines for the stamp dealt now. */
export const ringsGearHow = () => (prePuzzlesBPinned() ? RINGS_GEAR_HOW : RINGS_TRAINS_HOW);

/** The "?" help SCORE text: one line a part (scoreList.ts). */
export function ringsGearHelp(): string {
  const before = prePatternDec22Pinned();
  const std = before ? GEAR_STD : GEAR_STD_TURNS;
  return puzzleScoreList({
    finishLabel: "Finish",
    finish: "every jewel on its mark",
    speed: { max: std.speed, fullByS: GEAR_FULL_BY_MS / 1000, what: "finish" },
    bonuses: [{ label: "Par", how: "line it up in the fewest turns (shown) for all of it, nothing at twice that", max: std.par }],
    unfinished: before ? "the share of jewels you put on their marks beyond the deal’s own, more for getting each there early" : "how many fewer turns your rings need than at the start; a jewel on its mark for a moment earns nothing by itself",
    penalties: [],
    total: roundMaxFor("rings"),
  });
}

/** The round intro SCORE line (at most 90 characters, no scoring terms). */
export function ringsGearIntro(): string {
  return `Line every jewel up; bonuses for speed and the fewest turns. Up to ${roundMaxFor("rings")}.`;
}
