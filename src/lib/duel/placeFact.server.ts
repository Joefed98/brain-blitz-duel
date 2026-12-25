/**
 * The verified time that places a graded answer (placeRule.ts), server only. gradeRound (roomGrade.server.ts) asks for it
 * on a `placeRev` puzzle and stores it with the grade. It reads the finished grade and never changes the score.
 *
 * Arcade and engine rounds: simulation time, from the server's own replay. A 200 counts from the tick the score reached
 * 200 for good (the replay stepper, proved by replay-check to end on the graded state and score), or from the end of the
 * run when the stepper can't say. Puzzles: the time the grade stored, held to the server's receipt (trust.ts).
 */
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { makeStepper, replayToEnd } from "@/lib/replay/steppers";

import { puzzleRunMs, puzzleTimeLimitMs } from "./catalogue";
import { placeSeatsOf, type PlaceFact } from "./placeRule";
import { survivalRank } from "./roundRank";
import type { Graded } from "./resultShape";
import { SCORE_CEILING } from "./roundMax";
import type { PuzzleData } from "./types";
import { scoreThiefPlay } from "./wordPlay/thief.server";

type Extra = Record<string, unknown>;

/** Races by their first race stamp (an older version of the same game isn't one). */
const RACES: Readonly<Record<string, readonly [field: string, from: number]>> = {
  hover: ["hoverRev", 16],
  racing: ["racingRev", 6],
  downhill: ["downhillRev", 2],
  ricochet: ["ricoRev", 9],
  orbit: ["orbitRev", 20],
  swing: ["swingRev", 21],
  vertigo: ["vertigoRev", 2],
  sprint: ["sprintRev", 1],
};

/**
 * Arcade games whose completed objective ends the run and whose live scoring has points for doing it quickly. The others
 * that end on a clear (Bubble, Mini Golf, Pool, Rummy, TriPeaks) score no speed, so they draw when level below 200; so
 * does The Divide, whose speed points are for the target and whose run plays on after it.
 */
export const TIMED_FINISHES: ReadonlySet<string> = new Set([
  "breaker", "cross", "freecell", "golfsol", "inkbridge", "mahjong", "minesweeper", "muggins", "nightshift", "puckrush",
  "pyramid", "slipstream", "tilt", "touchdown", "wavefront",
]);

/** Puzzles that play on after they qualify: only their 200 has a time, never a finish below it. */
const CONTINUING: ReadonlySet<string> = new Set(["wordhunt", "wordthief", "trio", "wordsearch"]);

/** Flash and Bang On store an average, not a time. */
const NO_TIME: ReadonlySet<string> = new Set(["reaction", "stopwatch"]);

const tickMs = (tick: number) => Math.round((tick * 1000) / TICKS_PER_SECOND);
const above0 = (value: unknown): number | null => (typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null);

export function isRaceRound(puzzle: PuzzleData): boolean {
  const race = RACES[puzzle.type];
  if (!race) return false;
  const rev = (puzzle as unknown as Extra)[race[0]];
  return typeof rev === "number" && rev >= race[1];
}

const endTickOf = (extra: Extra) => above0((extra["diag"] as Extra | undefined)?.["replayEndTick"]);
const finishedRun = (extra: Extra) => (extra["reveal"] as Extra | undefined)?.["outcome"] === "finish";

/** A race's verified finish, ms, penalties included; null short of the line. */
function raceFinishMs(type: string, extra: Extra): number | null {
  if (type === "sprint") return above0(extra["raceMs"]);
  const ticks =
    type === "downhill"
      ? extra["finished"] === true ? above0(extra["raceTime"]) : null
      : type === "hover" || type === "racing"
        ? finishedRun(extra) ? endTickOf(extra) : null
        : above0(extra["finishTick"]);
  return ticks === null ? null : tickMs(ticks);
}

/** The first tick from which the replay's score stayed at 200 to the end, or null when the stepper can't say. */
function fullScoreTick(puzzle: PuzzleData, answer: string): number | null {
  try {
    const stepper = makeStepper(puzzle, answer);
    if (!stepper || stepper.needsDict) return null;
    let since: number | null = null;
    const end = replayToEnd(stepper, (state, tick) => {
      if (stepper.score(state) < SCORE_CEILING) since = null;
      else since ??= tick;
    });
    return end.score === SCORE_CEILING ? since : null;
  } catch {
    return null;
  }
}

/** Word Thief plays on after it qualifies: the word that brought its 200, on the round's clock. */
function thiefFullMs(puzzle: PuzzleData, sent: string): number | null {
  if (puzzle.type !== "wordthief") return null;
  const { r } = scoreThiefPlay(puzzle, sent, puzzle.timeLimitMs);
  return r.made.find((m) => scoreThiefPlay(puzzle, sent, m.ms).s.score >= SCORE_CEILING)?.ms ?? null;
}

/** The placing fact of one graded answer (`sent`: the answer as it was graded). */
export function placeFactFor(puzzle: PuzzleData, sent: string, graded: Pick<Graded, "score" | "storedMs" | "extra">): PlaceFact {
  const fact = timedFact(puzzle, sent, graded);
  // placeRev 2: an empty answer that scored nothing is no answer, and earns no placing points.
  return placeSeatsOf(puzzle) !== undefined && graded.score === 0 && emptyAnswer(sent) ? { ...fact, none: true } : fact;
}

/** "", or nothing but empty lists and records ("[]", `{"moves":[]}`): what a phone sends when nothing was entered. */
export function emptyAnswer(sent: string): boolean {
  const text = sent.trim();
  if (text === "") return true;
  if (!/^[[{]/.test(text)) return false;
  const bare = (value: unknown): boolean => value === null || value === "" || (typeof value === "object" && Object.values(value as object).every(bare));
  try {
    return bare(JSON.parse(text));
  } catch {
    return false;
  }
}

function timedFact(puzzle: PuzzleData, sent: string, graded: Pick<Graded, "score" | "storedMs" | "extra">): PlaceFact {
  const extra = (graded.extra ?? {}) as Extra;
  if (isRaceRound(puzzle)) return { by: "race", at: raceFinishMs(puzzle.type, extra) };
  const survived = survivalRank({ score: graded.score, extra });
  if (survived !== undefined) return { by: "survival", at: survived };
  const none: PlaceFact = { by: "score", at: null };
  const full = graded.score >= SCORE_CEILING;
  const runMs = puzzleRunMs(puzzle);
  if (runMs !== null) {
    const endTick = endTickOf(extra);
    if (full) {
      // Never after the run's own end: a stepper can tick on past it.
      const reached = fullScoreTick(puzzle, sent);
      const tick = reached === null ? endTick : Math.min(reached, endTick ?? reached);
      return tick === null ? none : { by: "score", at: tickMs(tick) };
    }
    if (!TIMED_FINISHES.has(puzzle.type) || !finishedRun(extra) || endTick === null || tickMs(endTick) >= runMs) return none;
    return { by: "score", at: tickMs(endTick) };
  }
  if (NO_TIME.has(puzzle.type)) return none;
  const at = Math.max(0, Math.round(puzzleTimeLimitMs(puzzle) - graded.storedMs));
  if (full) return { by: "score", at: thiefFullMs(puzzle, sent) ?? at };
  const finished = extra["standard"] === 1 && (extra["parts"] as Extra | undefined)?.["kind"] === "finish";
  return finished && !CONTINUING.has(puzzle.type) ? { by: "score", at } : none;
}
