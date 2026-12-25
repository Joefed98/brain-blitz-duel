/**
 * Practice without a clock, the server's half (server only; noClock.ts, docs/build-dec-2026/no-clock/README.md).
 *
 * A no-clock deal is a practice deal like any other (same dealing code, levels and version stamps) with two things done
 * to it after dealing: its own limit is a day (NO_CLOCK_LIMIT_MS, in the public half, so covered by the deal's digest) and
 * its sealed half carries a no-clock mark the phone can neither read nor change (practiceSeal.server.ts).
 *
 * Nothing here can record a play: this module imports no progress, challenge, hill, rated or board code and is the only
 * place a marked deal is graded. Every other practice call refuses the mark (practice.functions.ts), so a no-clock round
 * can't reach a best, a star, a board, a rating, a challenge or a reward whatever a phone sends. The other way round, a
 * timed deal is refused here, so nobody reads a timed puzzle's answer before playing it.
 */
import { withLongRound } from "./longRound";
import { gearDealOf, gearSolution, gearTrain } from "./ringsGear";
import { BLOCKED_WORDS } from "./profanity.server";
import { gradeAnswer } from "./gradeAnswer.server";
import { NO_CLOCK_LIMIT_MS, noClockTime, type NoClockFact, type NoClockResult } from "./noClock";
import type { Graded, SubmitExtra } from "./grade";
import type { PuzzleData } from "./types";

/** A dealt puzzle's public half as a no-clock round plays it: the same puzzle, with a day on its clock. */
export function withNoClockLimit(pub: PuzzleData): PuzzleData {
  return { ...pub, timeLimitMs: NO_CLOCK_LIMIT_MS } as PuzzleData;
}

/** What the grade's breakdown says about points, stripped before anything is sent. */
const SCORING_KEYS: ReadonlySet<string> = new Set([
  "parts", "rev1Score", "result", "standard", "timeline", "speedMax", "speedOf", "cleanOf", "parPoints", "extrasPoints", "cleanPoints", "penalty", "time", "efficiency", "progressShare", "d4Progress", "share",
]);

/**
 * Grades a no-clock round. The number the grader works out is dropped here: with a day on the clock it means nothing.
 * Every move counts (one millisecond is left whatever the phone or the server's clock says), and the move lists have a
 * no-clock round's room (longRound.ts).
 */
export function gradeNoClock(puzzle: PuzzleData, answer: string, extra?: SubmitExtra): Graded {
  return withLongRound(true, () => gradeAnswer(puzzle, answer, 1, extra));
}

/** Words Nucleus takes but its full answer list leaves out: the ones the room chat masks. Dealing and grading never read this. */
const UNSHOWN = new Set(BLOCKED_WORDS);

export function noClockResult(puzzle: PuzzleData, answer: string, tookMs: number, extra?: SubmitExtra): NoClockResult {
  const graded = gradeNoClock(puzzle, answer, extra);
  const own = ownFact(puzzle, graded);
  const kept = [...Object.entries(graded.extra ?? {}).filter(([key]) => !SCORING_KEYS.has(key)), ...turntableTurns(puzzle)];
  return {
    puzzle: puzzle.type === "wordsmith" && puzzle.words ? { ...puzzle, words: puzzle.words.filter((w) => !UNSHOWN.has(w.word.toLowerCase())) } : puzzle,
    solved: graded.isCorrect,
    tookMs,
    facts: [{ label: "You took", value: noClockTime(tookMs) }, ...(own ? [own] : [])],
    answer: graded.answer,
    extraJson: kept.length ? JSON.stringify(Object.fromEntries(kept)) : null,
  };
}

/** Turntable's deal stores no answer, so its shortest turns are worked out here, once the round is over ("l0,r2": left on the first ring, right on the third). */
function turntableTurns(puzzle: PuzzleData): [string, unknown][] {
  const deal = gearDealOf(puzzle.type === "rings" ? puzzle : null);
  const turns = deal ? gearSolution(gearTrain(deal.level), deal.start) : null;
  return turns ? [["answerTurns", turns.map((t) => `${t.dir < 0 ? "l" : "r"}${t.ring}`).join(",")]] : [];
}

/** The one figure each game's end shows beside the time, from what its grade already worked out (null: none to show). */
function ownFact(puzzle: PuzzleData, graded: Graded): NoClockFact | null {
  const x = graded.extra ?? {};
  const num = (key: string): number | null => (typeof x[key] === "number" && Number.isFinite(x[key]) ? (x[key] as number) : null);
  const count = (label: string, n: number | null): NoClockFact | null => (n === null ? null : { label, value: String(Math.round(n)) });
  const length = (key: string): number | null => (Array.isArray(x[key]) ? (x[key] as unknown[]).length : null);
  switch (puzzle.type) {
    case "spotdiff":
      return count("Slips", num("wrongTaps"));
    case "bomb":
      return count("Slips", num("fails"));
    case "letterwheel":
    case "tilegrid":
      return count("Slips", num("misses"));
    case "wordsearch":
      return count("Slips", num("wrong"));
    case "numpyramid":
      return count("Slips", num("failedChecks"));
    case "strikeout":
      return count("Strikes", num("strikes"));
    case "pairmatch":
      return count("Tries", num("tries"));
    case "safe":
    case "codebreaker":
      return count("Tries", num("tries"));
    case "maze":
      return count("Steps", num("steps"));
    case "wordsmith":
    case "wordhunt":
      return count("Words", length("words"));
    case "swapword":
      return count("Swaps", num("swaps"));
    case "wordslide":
    case "unblock":
    case "tower":
    case "tubes":
    case "flood":
    case "rings":
    case "untangle":
      return count("Moves", num("moves"));
    case "iceslide":
      return count("Slides", num("slides") ?? num("moves"));
    case "push":
      return count("Pushes", num("pushes"));
    case "gravity":
      return count("Tilts", num("tilts"));
    case "balance":
      return count("Hangs", num("hangsUsed"));
    case "target":
      return count("Tiles", num("tilesUsed"));
    case "checkout":
      return count("Darts", num("darts"));
    case "numline": {
      const off = num("averageError");
      return off === null ? null : { label: "Closeness", value: `${Math.round((1 - off) * 100)}%` };
    }
    case "flow":
      return count("Redraws", num("redraws"));
    case "blueprint":
      return count("Checks", num("checks"));
    case "laser":
      return count("Shots", num("fires"));
    case "pipes":
      return count("Turns", num("turns"));
    case "trio":
      return count("Trios", num("found"));
    case "balltrack":
      return count("Goes", num("goes"));
    case "roundtrip": {
      const km = num("lenKm");
      return km === null ? null : { label: "Length", value: `${Math.round(km)} km` };
    }
    default:
      // The grids: wrong marks the grade counted, when it could.
      return count("Slips", num("mistakes"));
  }
}
