/**
 * Codebreaker on its agreed rules (codebreakerRev 2, 22 Dec 2026; docs/gameplay/games/codebreaker.md): everyone starts
 * from the same free opening row, already marked; a row played before cannot be played again; an uncracked round scores
 * how far its rows narrowed the code down. The marks, the log and the live check are codebreaker.ts's. Pure, shared.
 */
import { codebreakerMarks, eachCodebreakerCode, type CodebreakerMarks, type CodebreakerPuzzleData } from "../codebreaker";
import { CODEBREAKER_LEVELS, type CodebreakerLevelName } from "../codebreakerLevels";
import type { PuzzleInstructions } from "../instructions";
import { scoreList } from "../scoreList";
import { STANDARD_FINISH } from "../standard/shape";

export const CODEBREAKER_REV_AGREED = 2;

/** Trial values, for Joe's tuning. Pegs, colours, tries, clocks and the attempt target (`par`) are CODEBREAKER_LEVELS. */
export const CODEBREAKER_AGREED = {
  /** Speed points, full by the level's own time, nothing at the buzzer. */
  speed: 30,
  /** Tries points: full at the target or under, falling evenly to nothing on the final allowed try. */
  tries: 20,
  /** Uncracked: this many points × the share of the way (in logs) from the codes left by the opening row to one. */
  unfinished: 130,
  /** The opening row leaves at least this many codes possible, so a first try is a lucky win at most 1 time in this many. */
  leastCodes: { easy: 6, normal: 24, hard: 100, expert: 400 } as Record<CodebreakerLevelName, number>,
} as const;

/** The free opening row, the same for everyone: its pegs and its marks. */
export interface CodebreakerProbe extends CodebreakerMarks {
  pegs: number[];
}

export function usesCodebreakerAgreed(p: { type?: string; codebreakerRev?: number } | null | undefined): boolean {
  return p?.type === "codebreaker" && (p.codebreakerRev ?? 1) >= CODEBREAKER_REV_AGREED;
}

/** Codes that fit every marked row, `rows` in order: the count after the first row, and after them all. */
export function codebreakerCodesLeft(p: Pick<CodebreakerPuzzleData, "pegs" | "colours" | "repeats">, rows: readonly CodebreakerProbe[]): { afterFirst: number; left: number } {
  let afterFirst = 0;
  let left = 0;
  eachCodebreakerCode(p.pegs, p.colours, p.repeats, (code) => {
    let i = 0;
    for (; i < rows.length; i++) {
      const row = rows[i]!;
      const m = codebreakerMarks(code, row.pegs);
      if (m.beads !== row.beads || m.rings !== row.rings) break;
    }
    if (i >= 1) afterFirst++;
    if (i === rows.length) left++;
  });
  return { afterFirst, left };
}

/** The unfinished credit from the codes left after the opening row and after the player's own rows. */
export function codebreakerNarrowed(afterFirst: number, left: number): number {
  if (!(afterFirst > 1) || !(left >= 1)) return 0;
  return CODEBREAKER_AGREED.unfinished * Math.max(0, Math.min(1, 1 - Math.log(left) / Math.log(afterFirst)));
}

export function codebreakerAgreedInstructions(): PuzzleInstructions {
  const { easy, normal, hard, expert } = CODEBREAKER_LEVELS;
  const s = (ms: number) => `${ms / 1000} s`;
  return {
    goal: "Crack the hidden colour code in as few tries as you can.",
    how: [
      { action: "The Free row", detail: "is already marked, the same for everyone, and uses no try. Start from what it tells you." },
      { action: "Tap colours", detail: "to fill the gold row, then press Check." },
      { action: "A red pin", detail: "is a right colour in the right place; a yellow ring a right colour in the wrong place." },
      { action: "The marks never say which pegs.", detail: "If the code is red, red, blue, green, a row of four reds shows two red pins and no rings.", helpOnly: true },
      { action: "A row you have tried", detail: "can’t be played again, and the Free row is never the code.", helpOnly: true },
      { action: "Tap the key under a colour", detail: "to cross it out, again to tick it, again to clear. Notes are yours alone.", helpOnly: true },
      { action: "Tap a placed peg", detail: "to lift it out, or Clear the row. Both are free.", helpOnly: true },
      { action: "On a computer,", detail: "keys 1 to 8 pick colours, Backspace lifts the last peg, Escape clears the row, Enter checks.", helpOnly: true },
      { action: "Same code", detail: "for everyone.", helpOnly: true },
    ],
    score: scoreList(
      [
        { label: "Finish", how: "crack the code within the tries", fixed: STANDARD_FINISH },
        { label: "Speed", how: `crack it within ${s(normal.fullByMs)} for all of it, falling to 0 at the buzzer (Easy ${s(easy.fullByMs)}, Hard ${s(hard.fullByMs)}, Expert ${s(expert.fullByMs)})`, max: CODEBREAKER_AGREED.speed },
        { label: "Tries", how: "crack it by the Target for all of it, falling to 0 on the last try; the Free row never counts", max: CODEBREAKER_AGREED.tries },
        { label: "Not cracked", how: "how far your tries narrowed the code down after the Free row", max: CODEBREAKER_AGREED.unfinished },
      ],
      { total: "{max}" as unknown as number },
    ),
  };
}
