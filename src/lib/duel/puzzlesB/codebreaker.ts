/**
 * Codebreaker on codebreakerRev 3 (26 Dec 2026, puzzlesB.ts; docs/gameplay/games/codebreaker.md): everyone starts from
 * two free rows, both already marked, and the round is shorter. The second free row is chosen from the codes the first
 * one leaves possible, never from the code, so the two say nothing beyond their marks; the deal keeps the codes left in a
 * band per level, so a first-try win stays rare and rounds are even. The marks, the log and the live check are
 * codebreaker.ts's; the score is codebreakerRev 2's (agreed/codebreaker.ts), measured from both free rows. Pure, shared.
 */
import type { CodebreakerPuzzleData } from "../codebreaker";
import type { CodebreakerLevelName } from "../codebreakerLevels";
import { CODEBREAKER_PACE_LEVELS, CODEBREAKER_PROBES_LEVELS, type CodebreakerProbesLevel } from "./codebreakerLevels";
import { LEVEL_PACE } from "../levelPace.data";
import { CODEBREAKER_AGREED, type CodebreakerProbe } from "../agreed/codebreaker";
import type { PuzzleInstructions } from "../instructions";
import { scoreList } from "../scoreList";
import { STANDARD_FINISH } from "../standard/shape";
import { PUZZLES_B_STAMPS } from "../puzzlesB";

export const CODEBREAKER_REV_PROBES = PUZZLES_B_STAMPS.codebreaker.rev;

export { CODEBREAKER_PROBES_LEVELS, type CodebreakerProbesLevel } from "./codebreakerLevels";

/** Every free row a deal starts from: none (codebreakerRev 1), one (2) or two (3). */
export function codebreakerFreeRows(p: Pick<CodebreakerPuzzleData, "probe" | "probe2"> | null | undefined): CodebreakerProbe[] {
  return [p?.probe, p?.probe2].filter((r): r is CodebreakerProbe => !!r);
}

const about = (level: CodebreakerLevelName) => {
  const l = CODEBREAKER_PACE_LEVELS[level];
  return `${l.pegs} pegs, ${l.colours} colours, ${l.repeats ? "repeats allowed" : "no repeats"}, ${l.tries} tries, ${LEVEL_PACE.codebreaker![level].timeS} s.`;
};
/** One plain line a level, for the intro and the "?" help (levelAbout.ts). */
export const CODEBREAKER_PROBES_ABOUT: Readonly<Record<Exclude<CodebreakerLevelName, "normal">, string>> = {
  easy: about("easy"),
  hard: about("hard"),
  expert: about("expert"),
};

export const CODEBREAKER_PROBES_INTRO_SHORT = { goal: "Two rows are marked for you. Crack the code.", how: "Fill a row, then press Check." } as const;

export function codebreakerProbesInstructions(): PuzzleInstructions {
  const l = CODEBREAKER_PROBES_LEVELS;
  const s = (ms: number) => `${ms / 1000} s`;
  return {
    goal: "Crack the hidden colour code in as few tries as you can.",
    how: [
      { action: "Two Free rows are already marked,", detail: "the same for everyone, and use no tries. Read them together first." },
      { action: "Tap colours", detail: "to fill the gold row, then press Check." },
      { action: "A red pin", detail: "is a right colour in the right place; a yellow ring a right colour in the wrong place." },
      { action: "The marks never say which pegs.", detail: "If the code is red, red, blue, green, a row of four reds shows two red pins and no rings.", helpOnly: true },
      { action: "A row you have tried", detail: "can’t be played again, and neither Free row is ever the code.", helpOnly: true },
      { action: "The Target", detail: "can always be met from the marks alone, whatever the code: no luck is needed.", helpOnly: true },
      { action: "Tap the key under a colour", detail: "to cross it out, again to tick it, again to clear. Notes are yours alone.", helpOnly: true },
      { action: "Tap a placed peg", detail: "to lift it out, or Clear the row. Both are free.", helpOnly: true },
      { action: "On a computer,", detail: "keys 1 to 8 pick colours, Backspace lifts the last peg, Escape clears the row, Enter checks.", helpOnly: true },
      { action: "Same code", detail: "for everyone.", helpOnly: true },
    ],
    score: scoreList(
      [
        { label: "Finish", how: "crack the code within the tries", fixed: STANDARD_FINISH },
        { label: "Speed", how: `crack it within ${s(l.normal.fullByMs)} for all of it, falling to 0 at the buzzer (Easy ${s(l.easy.fullByMs)}, Hard ${s(l.hard.fullByMs)}, Expert ${s(l.expert.fullByMs)})`, max: CODEBREAKER_AGREED.speed },
        { label: "Tries", how: "crack it by the Target for all of it, falling to 0 on the last try; the Free rows never count", max: CODEBREAKER_AGREED.tries },
        { label: "Not cracked", how: "how far your tries narrowed the code down after the Free rows", max: CODEBREAKER_AGREED.unfinished },
      ],
      { total: "{max}" as unknown as number },
    ),
  };
}
