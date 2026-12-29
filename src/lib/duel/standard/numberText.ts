/**
 * Score text for the scoring standard's Number games (docs/scoring-standard.md, "Number decisions"): the "?" help and
 * the round intro SCORE line for the rounds rooms deal today. Every figure comes from number.ts (Tenfall: tenDrop.ts);
 * the maximum is the game's own (roundMaxFor).
 */
import { PYRAMID_PAIR_CHECKS, PYRAMID_PAIR_EACH, PYRAMID_ONE_LEVELS, PYRAMID_PAIR_LEVELS, PYRAMID_PAIR_SHARE, PYRAMID_PAIR_SPEED } from "../pyramidPairs";
import { BALANCE_SHARED_EARLY, BALANCE_SHARED_LEVELS, BALANCE_SHARED_PAR, BALANCE_SHARED_SHARE, BALANCE_SHARED_SPEED } from "../balanceShared";
import { CHECKOUT_WEDGES_BUST, CHECKOUT_WEDGES_BUST_COST, CHECKOUT_WEDGES_EARLY, CHECKOUT_WEDGES_FEWEST, CHECKOUT_WEDGES_FEWEST_ZERO, CHECKOUT_WEDGES_FULL_BY_S, CHECKOUT_WEDGES_SPEED, CHECKOUT_WEDGES_TARGET } from "../checkoutWedges";
import { preLogic2Pinned, TRAIL_UNDO_COST } from "../logicOverhaul2";
import { preSpeedOverhaulPinned } from "../speedOverhaul";
import { preD3SpeedPinned } from "../d3Normal";
import { speedPreAgreedPinned } from "../speedGameplay";
import { operatorGapsDealt } from "../operatorGaps";
import { partialCreditDealt } from "../partialCredit";
import { pyramidPartialDealt } from "../pyramidPartial";
import { BALLPARK_V3_BULL_POINTS, ballparkBullseyesDealt } from "../ballparkBullseyes";

/** 2.5 as "2½" (a bullseye's worth on Easy and Normal). */
const halves = (n: number) => (Number.isInteger(n) ? String(n) : `${Math.floor(n)}½`);
import {
  TD_REV3_FREE_RESETS,
  TD_REV3_RESET_COST,
  TD_RUN_TICKS,
  TD_STD_FULL_BY_TICKS,
  TD_STD_GOLD_MAX,
  TD_STD_GOLD_POINTS,
  TD_STD_SPEED_POINTS,
  TD_STD_TARGET_POINTS,
  TD_STD_UNFINISHED_CAP,
  TD_STREAM_POINTS,
  TD_TARGETS,
  TD_V7_FULL_BY_TICKS,
  tdV7GoldFull,
} from "../../arcade/tenDrop";
import { EXACT_ELEGANT_TILES } from "../numberDepth";
import { BALLPARK_WIDE_BULLSEYE, BALLPARK_WIDE_EASY_FULL, BALLPARK_WIDE_EASY_ZERO, BALLPARK_WIDE_FULL, BALLPARK_WIDE_ZERO, EXACT_PAR_BONUS, EXACT_PAR_SPEED, preNumberRedesignPinned } from "../numberRedesign";
import { BALLPARK_NAMES_EXPERT, BALLPARK_NAMES_FULL_BY_S } from "../ballparkNames";
import { puzzlesANumbersLive } from "../puzzlesA";
import { BALLPARK_LINES_BAND, BALLPARK_LINES_FULL_BY_S, BALLPARK_LINES_ITEM, BALLPARK_LINES_LEVELS, BALLPARK_LINES_SPEED } from "../ballparkLines";
import { EXACT_ROUNDS_LEVELS, EXACT_ROUNDS_PAR, EXACT_ROUNDS_SPEED } from "../exactParRounds";
import { numberDec22Dealt } from "../numberGameplay";
import { roundMaxFor } from "../roundMax";
import type { PuzzleType } from "../types";
import {
  BALLPARK_STD_BULL_MAX,
  BALLPARK_STD_BULL_POINTS,
  BALLPARK_STD_BULLSEYE,
  BALLPARK_STD_FULL,
  BALLPARK_STD_ITEM,
  BALLPARK_STD_WILD,
  BALLPARK_STD_ZERO,
  CHECKOUT_STD_BIG,
  CHECKOUT_STD_BIG_TARGET,
  CHECKOUT_STD_BOARD,
  CHECKOUT_STD_FEWEST,
  EXACT_STD_ELEGANCE,
  EXACT_STD_ELEGANCE_PER,
  NUMBER_CLEAN_EACH,
  NUMBER_PART_POINTS,
  NUMBER_STANDARD,
  exactCloseCredit,
} from "./number";
import { STANDARD_FINISH, STANDARD_UNFINISHED_CAP } from "./shape";
import { scoreList, speedLine, type ScoreLine } from "../scoreList";

const pct = (share: number) => `${Math.round(share * 1000) / 10}%`;

/** The speed line (scoreList.ts). */
function speed(type: PuzzleType): ScoreLine {
  const g = NUMBER_STANDARD[type]!;
  return speedLine(g.speed, g.fullByS);
}

/** The speed line with the other levels' times straight after Normal's: "finish within 60 s (75 s on Hard) for all of it, …". */
const speedAt = (max: number, fullByS: number, levels: string): ScoreLine => ({ label: "Speed", how: `finish within ${fullByS} s (${levels}) for all of it, falling to 0 at the buzzer`, max });

/** "Finish: …, 150." */
const finish = (how: string): ScoreLine => ({ label: "Finish", how, fixed: STANDARD_FINISH });
/** A part game's unfinished line: so much a part, more for how early. */
const parts = (each: number, what: string): ScoreLine => ({ label: "Not finished", how: `${each} for each ${what}, more for doing it early`, max: STANDARD_UNFINISHED_CAP });

/** The "?" help SCORE text: one line a part (scoreList.ts). */
export function standardNumberHelp(type: PuzzleType): string {
  const max = roundMaxFor(type);
  const g = NUMBER_STANDARD[type];
  switch (type) {
    case "target":
      return scoreList([
        finish("make the target exactly"),
        // The Number redesign (14 Dec 2026, exactParRev 1): a fewest-steps par bonus in place of elegance.
        ...(preNumberRedesignPinned()
          ? [speed(type), { label: "Elegance", how: `use only ${EXACT_ELEGANT_TILES} of the 6 numbers for all of it; all 6 scores ${EXACT_STD_ELEGANCE - EXACT_STD_ELEGANCE_PER}`, max: EXACT_STD_ELEGANCE }]
          : numberDec22Dealt()
            ? [speedAt(EXACT_ROUNDS_SPEED, EXACT_ROUNDS_LEVELS.normal.fullByS, `${EXACT_ROUNDS_LEVELS.hard.fullByS} s on Hard, ${EXACT_ROUNDS_LEVELS.expert.fullByS} s on Expert`), { label: "Par", how: "use the par number of steps or fewer in all (the fewest it takes) for all of it, nothing at twice par", max: EXACT_ROUNDS_PAR }]
            : [speedLine(EXACT_PAR_SPEED, g!.fullByS), { label: "Par", how: "make it in par steps or fewer (the fewest it can be made in) for all of it, nothing at twice par", max: EXACT_PAR_BONUS }]),
        // Partial-credit fixes (7 Nov 2026, depthRev 4): the solution built so far counts too.
        partialCreditDealt()
          ? { label: "Not exact", how: `the share of a solution you built (each step that joins two numbers it needs; steps that don’t take it down), or how close your best number came (about ${Math.round(exactCloseCredit(1))} one away), whichever is more`, max: STANDARD_UNFINISHED_CAP }
          : { label: "Not exact", how: `the closer your best number, the more (about ${Math.round(exactCloseCredit(1))} one away, ${Math.round(exactCloseCredit(10))} ten away, nothing far off)`, max: STANDARD_UNFINISHED_CAP },
      ], { total: max });
    case "equation":
      return scoreList([
        finish("make all four equations true"),
        speed(type),
        { label: "First try", how: `${NUMBER_CLEAN_EACH} for each equation right on its first ${operatorGapsDealt() ? "full fill" : "full set of signs"}`, max: g!.bonus },
        parts(NUMBER_PART_POINTS, "equation right"),
      ], { total: max });
    case "balance":
      // balanceRev 6 (balanceShared.ts, 22 Dec 2026): shared trays.
      if (numberDec22Dealt())
        return scoreList([
          finish("balance all four scales (two on Easy, three on Hard and Expert)"),
          speedAt(BALANCE_SHARED_SPEED, BALANCE_SHARED_LEVELS.normal.fullByS, `${BALANCE_SHARED_LEVELS.hard.fullByS} s on Hard, ${BALANCE_SHARED_LEVELS.expert.fullByS} s on Expert`),
          { label: "Par hangs", how: "hang each weight you need once (par) for all of it, nothing at twice par", max: BALANCE_SHARED_PAR },
          { label: "Not finished", how: `${BALANCE_SHARED_SHARE} times the share of all the scales standing level, up to ${BALANCE_SHARED_EARLY} more for being early with them`, max: STANDARD_UNFINISHED_CAP },
        ], { total: max });
      return scoreList([
        finish("balance all four scales"),
        speed(type),
        { label: "Hangs", how: "hang every weight once (the fewest hangs) for all of it, nothing at twice that", max: g!.bonus },
        parts(NUMBER_PART_POINTS, "scale balanced"),
      ], { total: max });
    case "numpyramid":
      // depthRev 5 (pyramidPairs.ts, 26 Dec 2026): one linked pair.
      if (puzzlesANumbersLive())
        return scoreList([
          finish("build both pyramids and pass Check"),
          speedAt(PYRAMID_PAIR_SPEED, PYRAMID_ONE_LEVELS.normal.fullByS, `${PYRAMID_ONE_LEVELS.easy.fullByS} s on Easy, ${PYRAMID_ONE_LEVELS.hard.fullByS} s on Hard and Expert`),
          { label: "Clean Checks", how: `${PYRAMID_PAIR_CHECKS}, less ${PYRAMID_PAIR_EACH} for each failed Check; changing stones is free`, max: PYRAMID_PAIR_CHECKS },
          { label: "Not finished", how: "the share of the stones you placed right, a linked stone counted once", max: PYRAMID_PAIR_SHARE },
        ], { total: max });
      // depthRev 4 (pyramidPairs.ts, 22 Dec 2026): two linked pairs.
      if (numberDec22Dealt())
        return scoreList([
          finish("pass both pairs"),
          speedAt(PYRAMID_PAIR_SPEED, PYRAMID_PAIR_LEVELS.normal.fullByS, `${PYRAMID_PAIR_LEVELS.hard.fullByS} s on Hard and Expert`),
          { label: "Clean Checks", how: `${PYRAMID_PAIR_CHECKS}, less ${PYRAMID_PAIR_EACH} for each failed Check; changing stones is free`, max: PYRAMID_PAIR_CHECKS },
          { label: "Not finished", how: "the share of all the stones you placed right, a linked stone counted once", max: PYRAMID_PAIR_SHARE },
        ], { total: max });
      return scoreList([
        finish("complete all four pyramids"),
        speed(type),
        { label: "Clean pyramids", how: `${NUMBER_CLEAN_EACH} for each pyramid done with no wrong number ever placed, finished or not`, max: g!.bonus },
        // depthRev 3 (pyramidPartial.ts, D2): stone by stone.
        pyramidPartialDealt()
          ? { label: "Not finished", how: "the share of all the stones you placed right", max: STANDARD_UNFINISHED_CAP }
          : { label: "Not finished", how: "the pyramids done and the share right of the one you are on, more for doing them early", max: STANDARD_UNFINISHED_CAP },
      ], { total: max });
    case "trail":
      return scoreList([
        finish("complete the whole trail"),
        speed(type),
        // The Logic overhaul (15 Nov 2026, depthRev 3): each undo costs 2.5 of it, not the whole bonus.
        preLogic2Pinned()
          ? { label: "Clean path", how: "never take a placed number back", max: g!.bonus }
          : { label: "Clean path", how: `all of it with no undos; each undo, step back or reset costs ${TRAIL_UNDO_COST}`, max: g!.bonus },
        { label: "Not finished", how: "the share of numbers in their right squares (wrong ones count against them), more for doing it early", max: STANDARD_UNFINISHED_CAP },
      ], { total: max });
    case "measure":
      return scoreList([
        finish("solve all four puzzles"),
        speed(type),
        { label: "Pours", how: "solve each in the fewest pours (par, shown) for all of it, nothing at twice that", max: g!.bonus },
        parts(NUMBER_PART_POINTS, "puzzle solved"),
      ], { total: max });
    case "checkout":
      // checkoutRev 5 (checkoutWedges.ts, 22 Dec 2026): one board, every target in order.
      if (numberDec22Dealt())
        return scoreList([
          finish("check out all five targets (three on Easy)"),
          { label: "Speed", how: `finish within ${CHECKOUT_WEDGES_FULL_BY_S} s for all of it, falling to 0 at the buzzer`, max: CHECKOUT_WEDGES_SPEED },
          { label: "Fewest darts", how: `use the round’s fewest darts for all of it, nothing at ${halves(CHECKOUT_WEDGES_FEWEST_ZERO)} times that`, max: CHECKOUT_WEDGES_FEWEST },
          { label: "No busts", how: `${halves(CHECKOUT_WEDGES_BUST_COST)} less for each bust`, max: CHECKOUT_WEDGES_BUST },
          { label: "Not finished", how: `${CHECKOUT_WEDGES_TARGET} for each target checked out, up to ${CHECKOUT_WEDGES_EARLY} more each for being early`, max: 4 * (CHECKOUT_WEDGES_TARGET + CHECKOUT_WEDGES_EARLY) },
        ], { total: max });
      return scoreList([
        finish("check out all five boards"),
        speed(type),
        { label: "Darts", how: "use the fewest darts in all for all of it, nothing at twice that", max: CHECKOUT_STD_FEWEST },
        { label: "Big finishes", how: `finish a board of ${CHECKOUT_STD_BIG_TARGET} or more on the Bull, or a treble where it asks for a double, finished or not`, max: CHECKOUT_STD_BIG },
        parts(CHECKOUT_STD_BOARD, "board checked out"),
      ], { total: max });
    case "numline": {
      // ballparkRev 2 (ballparkLines.ts, 22 Dec 2026): no bullseyes; the share inside the full-credit band pays 20.
      // ballparkRev 3 (ballparkNames.ts, 26 Dec 2026): eight to place, seven to name.
      if (puzzlesANumbersLive())
        return scoreList([
          { label: "Accuracy", how: `mark all 15 numbers; one you place scores in full within ${pct(BALLPARK_WIDE_FULL)} of the line’s length, nothing at ${pct(BALLPARK_WIDE_ZERO)} away (${pct(BALLPARK_WIDE_EASY_FULL)} and ${pct(BALLPARK_WIDE_EASY_ZERO)} on Easy); a right name scores in full, a wrong one nothing`, max: STANDARD_FINISH },
          { label: "Speed", how: `mark them all within ${BALLPARK_NAMES_FULL_BY_S} s (${BALLPARK_NAMES_EXPERT.fullByS} s on Expert) for all of it, falling to 0 at the buzzer, times your accuracy`, max: BALLPARK_LINES_SPEED },
          { label: "Consistency", how: "the share of the 15 that score in full", max: BALLPARK_LINES_BAND },
          { label: "Not finished", how: `up to ${BALLPARK_LINES_ITEM} for each mark, more for good ones early`, max: STANDARD_UNFINISHED_CAP },
        ], { total: max });
      if (numberDec22Dealt())
        return scoreList([
          { label: "Accuracy", how: `place all 15 numbers; each scores in full within ${pct(BALLPARK_WIDE_FULL)} of the line’s length, nothing at ${pct(BALLPARK_WIDE_ZERO)} away (${pct(BALLPARK_WIDE_EASY_FULL)} and ${pct(BALLPARK_WIDE_EASY_ZERO)} on Easy)`, max: STANDARD_FINISH },
          { label: "Speed", how: `place them all within ${BALLPARK_LINES_FULL_BY_S} s (${BALLPARK_LINES_LEVELS.expert.fullByS} s on Expert) for all of it, falling to 0 at the buzzer, times your accuracy`, max: BALLPARK_LINES_SPEED },
          { label: "Consistency", how: "the share of the 15 numbers placed close enough to score in full", max: BALLPARK_LINES_BAND },
          { label: "Not finished", how: `up to ${BALLPARK_LINES_ITEM} for each number by how close, more for placing close ones early`, max: STANDARD_UNFINISHED_CAP },
        ], { total: max });
      const wide = !preNumberRedesignPinned();
      return scoreList([
        // The Number redesign (ballparkRev 1): the wider bands.
        { label: "Accuracy", how: `place all 15 numbers; each scores in full within ${pct(wide ? BALLPARK_WIDE_FULL : BALLPARK_STD_FULL)} of the line’s length, nothing at ${pct(wide ? BALLPARK_WIDE_ZERO : BALLPARK_STD_ZERO)} away${wide ? ` (${pct(BALLPARK_WIDE_EASY_FULL)} and ${pct(BALLPARK_WIDE_EASY_ZERO)} on Easy)` : ""}`, max: STANDARD_FINISH },
        { label: "Speed", how: `place them all within ${g!.fullByS} s for all of it, falling to 0 at the buzzer, times your accuracy`, max: g!.speed },
        // depthRev 3 (ballparkBullseyes.ts, D2): 2½ a bullseye (3 on Hard and Expert); earlier rounds 2.
        {
          label: "Bullseyes",
          how: ballparkBullseyesDealt()
            ? `${halves(BALLPARK_V3_BULL_POINTS.normal)} for each number within ${pct(wide ? BALLPARK_WIDE_BULLSEYE : BALLPARK_STD_BULLSEYE)} (${halves(BALLPARK_V3_BULL_POINTS.hard)} on Hard and Expert), finished or not`
            : `${BALLPARK_STD_BULL_POINTS} for each number within ${pct(BALLPARK_STD_BULLSEYE)}, finished or not`,
          max: BALLPARK_STD_BULL_MAX,
        },
        { label: "Not finished", how: `up to ${BALLPARK_STD_ITEM} for each number by how close, more for placing close ones early`, max: STANDARD_UNFINISHED_CAP },
      ], { penalties: [`A number ${pct(BALLPARK_STD_WILD)} or more away costs 1`], total: max });
    }
    case "tendrop":
      // tenRev 9 (the agreed gameplay, 22 Dec 2026).
      if (!speedPreAgreedPinned()) {
        const p = TD_STREAM_POINTS;
        return scoreList([
          finish("hit every target"),
          { label: "Speed", how: "the sooner you hit the last one the more you get", max: p.speed },
          { label: "Few tiles", how: "all of it for the fewest the round needs, none at twice as many; a tile that takes you over and a Clear count too", max: p.efficiency },
          { label: "Not finished", how: "the share of the targets hit", max: p.unfinished },
        ], { total: max });
      }
      return scoreList([
        finish("hit all ten targets"),
        // D3's tenRev 7 (d3Normal.ts): full by 70 s, gold in full at 3 gold tens on a finish; the stamps before unless pinned.
        { label: "Speed", how: `clear the last within ${(preD3SpeedPinned() ? TD_STD_FULL_BY_TICKS : TD_V7_FULL_BY_TICKS) / 60} s for all of it, falling to 0 when the ${TD_RUN_TICKS / 60} s run ends`, max: TD_STD_SPEED_POINTS },
        preD3SpeedPinned()
          ? { label: "Gold tiles", how: `${TD_STD_GOLD_POINTS} for each target hit with a gold tile, finished or not`, max: TD_STD_GOLD_MAX }
          : { label: "Gold tiles", how: `all of it for ${tdV7GoldFull(TD_TARGETS)} targets hit with a gold tile when you finish; ${TD_STD_GOLD_POINTS} for each when not`, max: TD_STD_GOLD_MAX },
        { label: "Not finished", how: `${TD_STD_TARGET_POINTS} for each target hit, more for hitting it early`, max: TD_STD_UNFINISHED_CAP },
      ], { penalties: [`After the first ${TD_REV3_FREE_RESETS} resets, each costs ${TD_REV3_RESET_COST}${preSpeedOverhaulPinned() ? "" : ", finished or not"}`], total: max });
    default:
      return "";
  }
}

/** The round intro SCORE line (at most two phone lines; `{max}` is filled by introScore.ts). */
export function standardNumberIntro(type: PuzzleType): string {
  switch (type) {
    case "target":
      if (!preNumberRedesignPinned()) return "Make the target; partway counts. Bonuses for speed and the fewest steps. Up to {max}.";
      return partialCreditDealt()
        ? "Make the target; partway counts. Bonuses for speed and fewer numbers. Up to {max}."
        : "Make the target; bonuses for speed and using fewer numbers. Up to {max}.";
    case "equation":
      return "Make every equation true; bonuses for speed and right first time. Up to {max}.";
    case "balance":
      if (numberDec22Dealt()) return "Balance every scale from the shared tray; bonuses for speed and few hangs. Up to {max}.";
      return "Balance every scale; bonuses for speed and hanging each weight once. Up to {max}.";
    case "numpyramid":
      if (puzzlesANumbersLive()) return "Build two linked pyramids; bonuses for speed and clean Checks. Up to {max}.";
      if (numberDec22Dealt()) return "Build both pairs of pyramids; bonuses for speed and clean Checks. Up to {max}.";
      return pyramidPartialDealt()
        ? "Fill every pyramid; each right stone counts. Bonuses for speed and no mistakes. Up to {max}."
        : "Complete every pyramid; bonuses for speed and no wrong numbers. Up to {max}.";
    case "trail":
      return preLogic2Pinned()
        ? "Complete the trail; bonuses for speed and never undoing. Up to {max}."
        : "Complete the trail; bonuses for speed and few undos. Up to {max}.";
    case "measure":
      return "Solve every puzzle; bonuses for speed and the fewest pours. Up to {max}.";
    case "checkout":
      if (numberDec22Dealt()) return "Check out every target; bonuses for speed, few darts and no busts. Up to {max}.";
      return "Check out every board; bonuses for speed, few darts and big finishes. Up to {max}.";
    case "numline":
      if (puzzlesANumbersLive()) return "Place numbers and name marks; bonuses for speed and consistency. Up to {max}.";
      if (numberDec22Dealt()) return "Place each number close; bonuses for speed and consistency. Up to {max}.";
      return "Place each number close; bonuses for speed and bullseyes. Up to {max}.";
    default:
      return "";
  }
}
