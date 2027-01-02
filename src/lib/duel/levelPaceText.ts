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
import { COMMON_GROUND_PACE_LEVELS } from "./attentionPlay/commonGround";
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
  const what = /^Speed: (.*?) (?:within|by) \d/.exec(line);
  if (!what) return score;
  return `${score.slice(0, at)}Speed: ${what[1]} within ${fullByText(pace)} for all of it, falling to 0 at the buzzer${score.slice(end!.index)}`;
}

/** The "Levels:" lines of the games whose boards the level pace changes (or whose line can't simply lose its seconds). */
const LEVELS_LINE: Readonly<Record<string, string>> = {
  tilegrid: "Easy is 8 tiles on a 6 by 6 board with one cross; Normal 15 tiles and two crosses; Hard 19 tiles on 8 by 8 with one cross that needs its own letter; Expert 23 tiles and three linked crosses, words checked only on Done.",
  target: "Easy is one two-digit target that two or three numbers make; Normal one that needs more of them; Hard is two targets in a row, the second needing five numbers; Expert one target that needs all six.",
  kakuro: "Easy is a small 5 × 5 board with one digit missing; Normal 6 across by 5 down with one missing and one used exactly once; Hard is 6 × 6 with two digits in short supply; Expert is 7 across by 6 down with three, and its clue sets ignore the supply.",
  numhunt: "Easy is 16 numbers that never move; Normal 24 with two or three rows sliding; Hard 32 with three or four rows; Expert 40 from highest to lowest with four or five rows.",
  clayshoot: "Easy is 12 slower clays, one gentle pair among them, and 2 birds; Hard 30 fast clays in crossing pairs, 24 birds; Expert 36 of the fastest in pairs and triples, 32 birds.",
  tendrop: `Easy is 8 targets up to ${TENFALL_PACE_LEVELS.easy.maxTarget}, plus and minus only; Hard 10 targets from 40 to ${TENFALL_PACE_LEVELS.hard.maxTarget}, falling faster, lots of ×2; Expert 8 targets climbing to ${TENFALL_PACE_LEVELS.expert.maxTarget}, every operator.`,
  truecolours: "Easy is 5 objects and 4.3 s a card; Normal 5 and 2.4 s; Hard 6, three on a card, 2.0 s and upside-down cards; Expert 7, 1.8 s, upside-down and word cards.",
  commonground: `Easy has 6 pictures, ${COMMON_GROUND_PACE_LEVELS.easy.goal} pairs; Normal ${COMMON_GROUND_PACE_LEVELS.normal.goal} pairs; Hard 9 pictures, ${COMMON_GROUND_PACE_LEVELS.hard.goal} pairs, more varied in size and a few alike; Expert 10 pictures, ${COMMON_GROUND_PACE_LEVELS.expert.goal} pairs, many alike in outline.`,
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
        ...own.how.map((h) => (h.action === "Levels:" ? { ...h, detail: LEVELS_LINE[type] ?? withoutClocks(h.detail) } : type === "chain" && h.action === "Keep momentum" ? { ...h, detail: chainWindowsText("normal") } : h)),
        { action: "The clock:", detail: clock, helpOnly: true },
      ] as unknown as PuzzleInstructions["how"],
      score: paceSpeedText(own.score, type),
    };
  }
  return help;
}
