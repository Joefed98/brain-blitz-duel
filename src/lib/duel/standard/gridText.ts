/**
 * Score text for the four grid puzzles on the scoring standard (gridRules.ts): the "?" help SCORE text and the round
 * intro's SCORE line, from the numbers the server grades with, written with the game's maximum (roundMax.ts). The intro
 * stays within two phone lines with no scoring terms (intro-score-text-check). Shared and pure.
 */
import { KAKURO_SUPPLY_CLEAN, KAKURO_SUPPLY_CLEAN_PER, KAKURO_SUPPLY_LEVELS, KAKURO_SUPPLY_SPEED } from "../kakuroSupply";
import { preLogic2Pinned } from "../logicOverhaul2";
import { numberDec22Dealt } from "../numberGameplay";
import { roundMaxFor } from "../roundMax";
import { GRID_STANDARD, type GridStandardType } from "./gridRules";
import { puzzleScoreList } from "../scoreList";

const fmt = (n: number) => String(Math.round(n * 10) / 10);

/** What counts unfinished (plain words). */
const UNFINISHED: Record<GridStandardType, string> = {
  fences: "the share of the loop you draw, less lines drawn off it, more for drawing it early",
  fillomino: "the share of blank squares numbered right, less those numbered wrong, more for doing it early",
  bridges: "the share of the solution’s bridges you build, less wrong ones, more for building them early",
  kakuro: "the share of white squares filled right, less those filled wrong, more for doing it early",
  queens: "the share of crowns on the right squares, less crowns on wrong ones, more for placing them early",
};

/** What a mistake is, for the clean bonus. */
const MISTAKE: Record<GridStandardType, string> = {
  fences: "no line ever drawn off the loop",
  fillomino: "no wrong number ever entered (erased ones too)",
  bridges: "no wrong bridge ever built",
  kakuro: "no digit ever entered that broke a rule (erased ones too)",
  queens: "no crown ever placed on a wrong square (removed ones too)",
};

/** Regions fillominoRev 2 (the Logic overhaul, 15 Nov 2026): one stroke over wrong squares is one mistake. */
function mistakeText(type: GridStandardType): string {
  if (type === "fillomino" && !preLogic2Pinned()) return "no wrong number ever entered (one stroke or tap counts once, erased ones too)";
  return MISTAKE[type];
}

const FINISH: Record<GridStandardType, string> = {
  fences: "draw the whole loop",
  fillomino: "fill every region correctly",
  bridges: "link every island correctly",
  kakuro: "fill the grid correctly",
  queens: "place every crown",
};

/** The "?" help SCORE text: one line a part (scoreList.ts). */
export function gridStandardHelp(type: GridStandardType): string {
  const r = GRID_STANDARD[type];
  if (type === "kakuro" && numberDec22Dealt())
    return puzzleScoreList({
      finish: "fill the grid, using every copy of the ringed digits",
      speed: { max: KAKURO_SUPPLY_SPEED, fullByS: KAKURO_SUPPLY_LEVELS.normal.fullByS, levels: `${KAKURO_SUPPLY_LEVELS.expert.fullByS} s on Expert` },
      bonuses: [{ label: "Accuracy", how: `no digit ever entered that broke a rule (erased ones too), ${KAKURO_SUPPLY_CLEAN_PER} less for each`, max: KAKURO_SUPPLY_CLEAN }],
      unfinished: UNFINISHED[type],
      total: roundMaxFor(type),
    });
  const word = r.word.charAt(0).toUpperCase() + r.word.slice(1);
  return puzzleScoreList({
    finish: FINISH[type],
    speed: { max: r.speed, fullByS: r.fullByS },
    bonuses: [{ label: word, how: `${mistakeText(type)}, ${fmt(r.per)} less for each`, max: r.bonus }],
    unfinished: UNFINISHED[type],
    total: roundMaxFor(type),
  });
}

/** The round intro SCORE line (at most 90 characters, no scoring terms). */
const INTRO: Record<GridStandardType, string> = {
  fences: "Draw the whole loop; bonuses for speed and no wrong lines.",
  fillomino: "Fill every region; bonuses for speed and no wrong numbers.",
  bridges: "Link every island; bonuses for speed and no wrong bridges.",
  kakuro: "Fill the grid; bonuses for speed and no rule broken.",
  queens: "Place every crown; bonuses for speed and no wrong crowns.",
};

export function gridStandardIntro(type: GridStandardType): string {
  return `${INTRO[type]} Up to ${roundMaxFor(type)}.`;
}
