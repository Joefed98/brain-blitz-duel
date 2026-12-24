/**
 * What the performance box says, read from the server's stored result with the reveal's own readers, so the box and the
 * answer reveal after it always agree. Nothing here adds, scales or guesses a figure: a part is a stored part.
 */
import {
  arcadeRevealOf,
  FINISH_ONLY_TYPES,
  PUZZLE_REVEAL_ENGINE_TYPES,
  verdictLine,
} from "@/components/duel/AnswerReveal";
import { revealShown } from "@/components/duel/ArcadeReveal";
import { bandStdLines, standardPartLabels } from "@/lib/duel/arcadeBandStd";
import type { ArcadeRevealData } from "@/lib/arcade/reveal";
import { engineScoreLines } from "@/lib/duel/engineBreakdown";
import { partialProgressNote } from "@/lib/duel/partialCredit";
import { storedScoreParts } from "@/lib/duel/puzzleScoreRev";
import {
  breakdownRows,
  engineLines,
  foldedLine,
  puzzlePartRows,
  type BreakdownRow,
} from "@/lib/duel/revealBreakdown";
import { puzzleTimeLimitMs } from "@/lib/duel/catalogue";
import { STANDARD_FINISH } from "@/lib/duel/standard/shape";
import { usesStandard } from "@/lib/duel/standard/stamps";
import type { PuzzleData, PuzzleType } from "@/lib/duel/types";
import { safeAchieved, type Achieved } from "@/lib/finish/achieved";
import type { RoundEndResult } from "@/lib/roundEnd/result";

/** One part as stored: a figure that counts up, or (`value` null) a stored fact in words ("53 s of 120"). */
export interface StoredPart {
  name: string;
  value: number | null;
  max: number | null;
  words: string | null;
}

export interface BoxValues {
  score: number | null;
  /** The words standing in for a score that is not here. */
  waiting: string;
  parts: StoredPart[];
  line: string;
}

export const BOX_PARTS_MIN = 2;
export const BOX_PARTS_MAX = 4;

/** A stored part line's own figure: "Distance: 412 ft (3 in Overcharge) → 110 of 130" pays 110, as stored. */
const LINE_FIGURE = /→ (-?\d+)(?: of (\d+))?$/;

function partOf(row: BreakdownRow): StoredPart {
  const stored = LINE_FIGURE.exec(row.line);
  return {
    name: row.name,
    value: stored ? Number(stored[1]) : row.points,
    max: stored?.[2] ? Number(stored[2]) : row.max,
    words: null,
  };
}

/** The engine games' and arcade games' stored lines, as their reveal reads them. */
function engineRows(
  puzzle: PuzzleData,
  result: RoundEndResult,
): { rows: BreakdownRow[]; facts: StoredPart[] } {
  const stored = (result.extra?.["reveal"] as ArcadeRevealData | undefined) ?? null;
  if (!stored || result.score === null) return { rows: [], facts: [] };
  const like = puzzle as unknown as { type: string } & Record<string, unknown>;
  const lines = arcadeRevealOf(puzzle)
    ? (bandStdLines(like, stored.lines, result.score) ?? stored.lines)
    : (engineScoreLines(puzzle.type, result.extra, stored.lines, result.score) ??
      engineLines(puzzle.type, stored.lines));
  const shown = revealShown({ ...stored, lines }, result.score, standardPartLabels(like)[0]);
  return {
    rows: breakdownRows(shown.lines, result.score),
    facts: shown.tiles.map((t) => ({
      name: t.label,
      value: null,
      max: null,
      words: String(t.value),
    })),
  };
}

function timeFact(puzzle: PuzzleData, result: RoundEndResult): StoredPart[] {
  const limit = puzzleTimeLimitMs(puzzle);
  if (!(limit > 0)) return [];
  const used = Math.max(0, Math.round((limit - result.msRemaining) / 1000));
  return [
    {
      name: "Time",
      value: null,
      max: null,
      words: `${used} s of ${Math.round(limit / 1000)}`,
    },
  ];
}

/** Two to four parts: the ones the game named, else the first as stored; too few are made up from the stored facts. */
function choose(
  parts: StoredPart[],
  facts: StoredPart[],
  names: readonly string[] | undefined,
): StoredPart[] {
  const all = [...parts, ...facts];
  const named = (names ?? []).flatMap((name) => all.find((p) => p.name === name) ?? []);
  const out = (named.length ? named : parts).slice(0, BOX_PARTS_MAX);
  for (const more of all) {
    if (out.length >= BOX_PARTS_MIN) break;
    if (!out.some((p) => p.name === more.name)) out.push(more);
  }
  return out;
}

export function boxValues(
  puzzle: PuzzleData,
  result: RoundEndResult | null,
  achievedOf: ((puzzle: PuzzleData, answer: string) => Achieved | null) | undefined,
  names?: readonly string[],
): BoxValues {
  if (!result) return { score: null, waiting: "Scoring…", parts: [], line: "" };
  if (result.offline) {
    const { status, score } = result.offline;
    if (status === "rejected")
      return {
        score: null,
        waiting: "Couldn’t be confirmed",
        parts: [],
        line: "",
      };
    const line =
      status === "confirmed"
        ? "Confirmed"
        : score !== null
          ? "Provisional score"
          : "Confirmed when you’re back online";
    return { score, waiting: "Score pending", parts: [], line };
  }
  const { score, correct } = result;
  if (score === null) return { score, waiting: "Scoring…", parts: [], line: "" };
  const type: PuzzleType = puzzle.type;
  const engine = arcadeRevealOf(puzzle) || PUZZLE_REVEAL_ENGINE_TYPES.has(type);
  const puzzleParts = engine ? null : storedScoreParts(result.extra);
  const read = puzzleParts
    ? {
        rows: puzzlePartRows(puzzleParts, score, usesStandard(puzzle) ? STANDARD_FINISH : null),
        facts: [] as StoredPart[],
      }
    : engineRows(puzzle, result);
  const progress =
    puzzleParts?.kind === "partial" ? partialProgressNote(puzzle, result.extra) : null;
  const facts = [
    ...read.facts,
    ...(progress ? [{ name: "Progress", value: null, max: null, words: progress }] : []),
    ...(engine ? [] : timeFact(puzzle, result)),
  ];
  const parts = choose(read.rows.filter((r) => r.kind === "part").map(partOf), facts, names);
  if (arcadeRevealOf(puzzle)) {
    // The reveal strip's own line: the first stored part in plain words.
    const first = read.rows.find((r) => r.kind === "part");
    const line = first?.detail ?? foldedLine(read.rows).split(/ \+ |, /)[0] ?? "";
    return {
      score,
      waiting: "",
      parts,
      line: line.replace(/\s*\([^)]*\)/g, "").trim(),
    };
  }
  const achieved = correct ? null : safeAchieved(achievedOf, puzzle, result.answer);
  const line = verdictLine(
    correct,
    score,
    result.msRemaining,
    puzzleTimeLimitMs(puzzle),
    FINISH_ONLY_TYPES.has(type) ? type : undefined,
    achieved,
  );
  return { score, waiting: "", parts, line };
}
