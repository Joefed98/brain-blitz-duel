/**
 * Pipeline's and Heave's words on their 26 Dec 2026 stamps (puzzlesB.ts): how to play, the "?" help's SCORE text and the
 * round intro's SCORE line (at most 90 characters), from the numbers the graders use. Shared, pure.
 */
import { PIPES_AUTO, PIPES_AUTO_LEVELS, type PipesValveLevel } from "@/lib/levels/pattern/pipes.levels";
import { PUSH_PLATE_FULL_BY_S } from "@/lib/levels/pattern/push.levels";
import type { PuzzleInstructionLine } from "../instructions";
import { prePatternDec22Pinned } from "../patternDec22";
import { prePuzzlesBPinned } from "../puzzlesB";
import { puzzleScoreList } from "../scoreList";
import { PIPES_VALVE_STD, PUSH_PLATE_STD, PUSH_STD } from "../standard/patternRules";

/** True while Pipeline and Heave deal these stamps (no older era pinned). */
export const pipesPushBLive = (): boolean => !prePuzzlesBPinned() && !prePatternDec22Pinned();

const total = "{max}" as unknown as number;
const others = (say: (level: PipesValveLevel) => string) => (["easy", "hard", "expert"] as const).map((l) => `${l[0]!.toUpperCase()}${l.slice(1)} ${say(l)}`).join(", ");
const P = PIPES_AUTO_LEVELS, openS = PIPES_AUTO.openMs / 1000;
const size = (l: PipesValveLevel) => `${P[l].cols} × ${P[l].rows}`;

export const PIPES_B_HOW: [PuzzleInstructionLine, PuzzleInstructionLine, ...PuzzleInstructionLine[]] = [
  { action: "Tap a pipe’s right half", detail: "to turn it clockwise, its left half to turn it back." },
  { action: "Work outwards from the red valve:", detail: `the water comes on by itself at ${openS} seconds.` },
  { action: "Tap the valve sooner", detail: "to finish faster. Wet pipes lock, so stay ahead of the water." },
  { action: "A spill", detail: `at an open end drains the board and counts as ${PIPES_AUTO.spillTurns} turns. Your pipes stay as you turned them.` },
  { action: "Lighter squares", detail: "mark the pipes that fill next. Check that every end there meets another pipe.", helpOnly: true },
  { action: "The valve glows", detail: `for the last few seconds before it opens. After ${openS} seconds the water also comes back by itself soon after every spill.`, helpOnly: true },
  { action: "Waiting for the water", detail: "still finishes the round, but it is too late for all of the speed points.", helpOnly: true },
  { action: "Undo and Reset", detail: "turn dry pipes back, and every turn back counts. Reset drains the water first; tap it twice.", helpOnly: true },
  { action: "Levels:", detail: `Easy is ${size("easy")} with 2 seconds a step and a 1-second drain; every other level 1.5 seconds a step and a 3-second drain. Hard is ${size("hard")} with branches at different depths; Expert ${size("expert")}, a long trunk with short branches. Easy and Normal run ${P.normal.timeLimitS} seconds, Hard ${P.hard.timeLimitS}, Expert ${P.expert.timeLimitS}.`, helpOnly: true },
];

export const PIPES_B_HELP = puzzleScoreList({
  finish: "fill every pipe with water, every opening joined",
  speed: { max: PIPES_VALVE_STD.speed, fullByS: P.normal.fullByS, note: `${others((l) => `${P[l].fullByS} s`)}; the last pipe filling stops the clock` },
  bonuses: [{ label: "Turns", how: `the fewest quarter turns, either way (par, shown) for all of it, less for each one over, nothing at twice that; a spill counts as ${PIPES_AUTO.spillTurns}, and turning back counts`, max: PIPES_VALVE_STD.turns }],
  unfinished: "the share of the pipes joined to the valve with every opening answered, beyond the deal’s; water alone earns nothing",
  total,
});
export const PIPES_B_INTRO = "Fill every pipe with water; bonuses for speed and the fewest turns. Up to {max}.";

export const PUSH_B_HOW: [PuzzleInstructionLine, PuzzleInstructionLine, ...PuzzleInstructionLine[]] = [
  { action: "Tap a square to walk there.", detail: "Swipe to push the crate beside you; crates can’t be pulled." },
  { action: "The gold crate", detail: "on the gold plate holds a shutter open." },
  { action: "Send crates through", detail: "before you move the gold one." },
  { action: "Finish", detail: "with every crate on a mark; any mark will do." },
  { action: "Walking is free,", detail: "by the shortest way round. A swipe with no crate beside you walks one square. You push one crate at a time.", helpOnly: true },
  { action: "Shutters", detail: "are floor while their plate is held (green lights) and a wall when it isn’t (red lights). A dashed line joins each plate to its shutter.", helpOnly: true },
  { action: "A push that would shut one on a crate", detail: "is refused, and what is in the way is ringed: move it first.", helpOnly: true },
  { action: "A crate on a mark", detail: "shows a green diamond, and can be pushed off again to open a way.", helpOnly: true },
  { action: "Moves", detail: "count each push left on the board and each Undo; par is the fewest pushes, shown above the board.", helpOnly: true },
  { action: "Undo", detail: "takes back your last push, with any walking since, and counts as a move, so a push you undo costs the same as one you keep. Reset starts the room again and keeps the count.", helpOnly: true },
  { action: "A crate cornered", detail: "off every mark gets an amber ring and a “!”: it can never leave, so undo it.", helpOnly: true },
  { action: "Levels:", detail: "Easy has 3 crates and one guarded mark; Normal 5 and two sections; Hard 6, and the gold crate has to open the shutter twice; Expert 7, with a second shutter whose blue plate any crate can hold.", helpOnly: true },
  { action: "Computer:", detail: "the arrows or W, A, S and D walk and push, Z undoes, R resets.", helpOnly: true },
];

export const PUSH_B_HELP = puzzleScoreList({
  finish: "every crate on a mark at the same time",
  speed: { max: PUSH_PLATE_STD.speed, fullByS: PUSH_PLATE_FULL_BY_S },
  bonuses: [{ label: "Moves", how: "the fewest pushes (par, shown) for all of it, less for each one over, nothing at twice that; a push that stays and each Undo is a move, and Reset keeps the count", max: PUSH_PLATE_STD.moves }],
  unfinished: `${PUSH_STD.perCrate} for each more crate on a mark than at the start, up to ${PUSH_STD.earlyPerCrate} more for getting it there early; wasted moves take it down`,
  total,
});
export const PUSH_B_INTRO = "Every crate on a mark; bonuses for speed and the fewest moves. Up to {max}.";
