/**
 * The level pace's own lines in the "?" help (levelPace.ts): every live puzzle's Speed line names the seconds rooms deal now,
 * and one line gives the clock at each level, in place of the seconds its "Levels:" line quoted. Off while a check pins an
 * older era, as the deal is. Pure, shared.
 */
import { LEVELS, type Level } from "@/lib/levels/levels";
import { fullByText } from "./scoreList";
import { levelPaceLive, paceOf } from "./levelPace";
import type { PuzzleInstructions } from "./instructions";
import { chainWindowsText, TENFALL_PACE_LEVELS } from "@/lib/levels/speedLevels";
import { ONE_MATCH_PACE_BURN } from "@/lib/arcade/onematch";
import { PUSH_PACE_LEVELS } from "@/lib/levels/pattern/push.levels";
import { BOX_PACE2_SHOWN, BOX_PACE_LEVELS } from "./logicDec22/boxRules";
import { ROUND_TRIP_PACE_RULES } from "./roundTrip";
import { GEAR_PACE_PAR } from "./ringsGear";
import { COMMON_GROUND_PACE2_LEVELS } from "./attentionPlay/commonGround";
import { THIEF_PACE_GOAL, THIEF_PLAY } from "./wordPlay/thief";

const NAMES: Readonly<Record<Level, string>> = { easy: "Easy", normal: "Normal", hard: "Hard", expert: "Expert" };

/** "120 seconds on Easy, 80 on Normal, 70 on Hard, 55 on Expert", or one number when every level's is the same. */
export function paceClockText(type: string): string | null {
  const pace = paceOf(type);
  if (!pace) return null;
  const s = LEVELS.map((l) => pace[l].timeS);
  if (new Set(s).size === 1) return `${s[0]} seconds at every level.`;
  return `${LEVELS.map((l, i) => `${s[i]}${i ? "" : " seconds"} on ${NAMES[l]}`).join(", ")}.`;
}

/** The Speed sentence with the pace's seconds: its own words ("reach it", "set the last piece") and its points kept. */
export function paceSpeedText(score: string, type: string): string {
  const pace = paceOf(type);
  if (!pace) return score;
  const at = score.indexOf("Speed: ");
  const to = /, up to \d+\./g;
  to.lastIndex = Math.max(0, at);
  const end = at < 0 ? null : to.exec(score);
  const line = end ? score.slice(at, end.index) : "";
  const what = /^Speed: (.*?) (?:within|by) \d/.exec(line) ?? /^Speed: (.*?) sooner for more/.exec(line);
  if (!what) return score;
  const act = type === "roundtrip" ? "make your last close" : what[1];
  return `${score.slice(0, at)}Speed: ${act} within ${fullByText(pace)}${type === "pairmatch" ? " of the cards turning over" : ""} for all of it, falling to 0 at the buzzer${score.slice(end!.index)}`;
}

/** The "Levels:" lines of the games whose boards the level pace changes (or whose line can't simply lose its seconds). */
const LEVELS_LINE: Readonly<Record<string, string>> = {
  tilegrid: "Easy is 8 tiles on a 6 by 6 board with one cross; Normal 15 tiles and two crosses; Hard 19 tiles on 8 by 8 with one cross that needs its own letter; Expert 23 tiles and three linked crosses, words checked only on Done.",
  target: "Easy is one two-digit target that two or three numbers make; Normal one that needs more of them; Hard is two targets in a row, the second needing five numbers; Expert one target that needs all six.",
  kakuro: "Easy is a small 5 × 5 board with one digit missing; Normal 6 across by 5 down with one missing and one used exactly once; Hard is 6 × 6 with two digits in short supply; Expert is 7 across by 6 down with three, and its clue sets ignore the supply.",
  numhunt: "Easy is 16 numbers that never move; Normal 24 with two or three rows sliding; Hard 32 with three or four rows; Expert 40 from highest to lowest with four or five rows.",
  clayshoot: "Easy is 14 slow clays, three gentle pairs among them, and 1 bird, and two clays can get away; Hard 30 fast clays in crossing pairs, 24 birds; Expert 36 of the fastest in pairs and triples, 32 birds.",
  tendrop: `Easy is 8 targets up to ${TENFALL_PACE_LEVELS.easy.maxTarget}, plus and minus only; Hard 10 targets from 40 to ${TENFALL_PACE_LEVELS.hard.maxTarget}, falling faster, lots of ×2; Expert 8 targets climbing to ${TENFALL_PACE_LEVELS.expert.maxTarget}, every operator.`,
  truecolours: "Easy is 5 objects and 4.3 s a card; Normal 5 and 2.4 s; Hard 6, three on a card, 2.0 s and upside-down cards; Expert 7, 1.8 s, upside-down and word cards.",
  commonground: `Easy has 6 pictures, ${COMMON_GROUND_PACE2_LEVELS.easy.goal} pairs; Normal ${COMMON_GROUND_PACE2_LEVELS.normal.goal} pairs; Hard 9 pictures, ${COMMON_GROUND_PACE2_LEVELS.hard.goal} pairs, more varied in size and a few alike; Expert 10 pictures, ${COMMON_GROUND_PACE2_LEVELS.expert.goal} pairs, many alike in outline.`,
  // Pattern
  pipes: "Easy is 5 × 5 with 2 seconds a step and a 1-second drain; every other level 1.5 seconds a step and a 3-second drain. Hard is 7 × 7 with branches at different depths; Expert 7 × 9, a long trunk with short branches.",
  flow: "Easy is 6 × 6 with 5 or 6 pairs and no bridges or arrows; Normal 9 × 9 with a bridge and two one-way squares; Hard 9 × 11 and Expert 9 × 13, each with two bridges and two one-way squares.",
  push: `Easy has ${PUSH_PACE_LEVELS.easy.crates} crates and one guarded mark; Normal ${PUSH_PACE_LEVELS.normal.crates} and two sections; Hard ${PUSH_PACE_LEVELS.hard.crates}, and the gold crate has to open the shutter twice; Expert 7, with a second shutter whose blue plate any crate can hold.`,
  gravity: "Every level is two boards. Easy has 3 marbles and no switches; Normal 6 with a turning wall; Hard 7 with tray turns; Expert 8 with both.",
  rings: `Easy is 3 rings, par ${GEAR_PACE_PAR.easy}, and the white arrows hint which way to turn; Normal 4 rings with one small one, par ${GEAR_PACE_PAR.normal}; Hard 5 rings with two small ones, par ${GEAR_PACE_PAR.hard}; Expert 6 rings, two small ones and a locked ring only the rings it touches move, par ${GEAR_PACE_PAR.expert}. Each level has three or four ways its rings can be joined.`,
  // Logic
  sudoku: `Easy gives ${BOX_PACE_LEVELS.easy.givens + BOX_PACE2_SHOWN.easy!} digits and cages of 2 or 3; Normal gives ${BOX_PACE_LEVELS.normal.givens} and cages up to 4; Hard gives ${BOX_PACE_LEVELS.hard.givens}; Expert gives ${BOX_PACE_LEVELS.expert.givens}, cages up to 5, and shows clashes only when you press Check.`,
  safe: "Easy has 3 dials of 0 to 9, 4 sealed clues and 3 keys; Normal 4 dials, 5 clues and 3 keys, with one best choice; Hard 5 dials of 0 to 15, 8 clues and 4 keys; Expert 6 dials, 10 clues and 5 keys, and one clue opens only after another.",
  balltrack: "Easy is 3 marbles, 3 paddles and 2 cups, par 1 or 2; Normal 5 marbles, 5 paddles and 3 cups, par 2 or 3; Hard 7 marbles and a linked pair, par 3; Expert 9 marbles, 4 cups, two linked pairs and a bridge, par 3.",
  roundtrip: `Easy is ${ROUND_TRIP_PACE_RULES.easy.towns} towns; Normal ${ROUND_TRIP_PACE_RULES.normal.towns}; Hard ${ROUND_TRIP_PACE_RULES.hard.towns} in clusters; Expert ${ROUND_TRIP_PACE_RULES.expert.towns} and a river: every crossing costs 20 km, but the marked ferry route crosses once for free.`,
  onematch: `Easy is 4 by 4; Normal 5 by 5, where you need the gaps; Hard 5 by 6 with a loose bomb; Expert 5 by 7 with a loose bomb and two slow fuses. A match burns for ${ONE_MATCH_PACE_BURN.easy} seconds on Easy, ${ONE_MATCH_PACE_BURN.normal} on Normal, ${ONE_MATCH_PACE_BURN.hard} on Hard and ${ONE_MATCH_PACE_BURN.expert} on Expert.`,
  wordsearch: "Easy has 5 words, across or down; Easy and Normal show how many words the message has, and each word sets a space. Hard has 8 words and every second word sets one; Expert 10 words, no letter counts, misleading starts, and every third word.",
  wordthief: `Easy has ${THIEF_PLAY.easy.letters} letters and asks for ${THIEF_PACE_GOAL.easy} points; Hard has ${THIEF_PLAY.hard.letters}, J, X and Z among them, words of ${THIEF_PLAY.hard.minLen} letters or more, ${THIEF_PACE_GOAL.hard} points; Expert has ${THIEF_PLAY.expert.letters}, Q too, ${THIEF_PACE_GOAL.expert} points.`,
};

/** A "Levels:" line without the clocks it quoted (the clock line has them). */
export function withoutClocks(detail: string): string {
  return detail
    .replace(/,? (?:and )?(?:in |with )?\d+ ?(?:seconds|s)\b(?! (?:to|of|before|after))/g, "")
    .replace(/ in(?=[,;.])/g, "")
    .replace(/\s+([,;.])/g, "$1")
    .replace(/([;,])(?=[;.])/g, "");
}

export function withPaceHelp<T extends Partial<Record<string, PuzzleInstructions>>>(help: T): T {
  if (!levelPaceLive()) return help;
  for (const [type, own] of Object.entries(help)) {
    const clock = paceClockText(type);
    if (!own) continue;
    if (clock === null) {
      // A run of a fixed length: only its "Levels:" line changes.
      const line = LEVELS_LINE[type];
      if (line) (help as Record<string, PuzzleInstructions>)[type] = { ...own, how: own.how.map((h) => (h.action === "Levels:" ? { ...h, detail: line } : h)) as PuzzleInstructions["how"] };
      continue;
    }
    (help as Record<string, PuzzleInstructions>)[type] = {
      ...own,
      how: [
        ...own.how.filter((h) => h.action !== "The clock").map((h) => (h.action === "Levels:" ? { ...h, detail: LEVELS_LINE[type] ?? withoutClocks(h.detail) } : type === "chain" && h.action === "Keep momentum" ? { ...h, detail: chainWindowsText("normal") } : h)),
        { action: "The clock:", detail: clock, helpOnly: true },
      ] as unknown as PuzzleInstructions["how"],
      score: paceSpeedText(own.score, type),
    };
  }
  return help;
}
