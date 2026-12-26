/**
 * What the performance box says, read from the server's stored result with the reveal's own readers, so the box and the
 * answer reveal after it always agree. Nothing here scales or guesses a figure: a part is a stored part, or the plain sum of
 * the stored parts its game names together (`BoxPartSum`).
 */
import {
  arcadeRevealOf,
  FINISH_ONLY_TYPES,
  PUZZLE_REVEAL_ENGINE_TYPES,
  verdictLine,
} from "@/components/duel/AnswerReveal";
import { revealShown } from "@/components/duel/ArcadeReveal";
import { bandStdLines, standardPartLabels, standardSpecParts } from "@/lib/duel/arcadeBandStd";
import type { ArcadeRevealData } from "@/lib/arcade/reveal";
import { engineScoreLines } from "@/lib/duel/engineBreakdown";
import { partialProgressNote } from "@/lib/duel/partialCredit";
import { storedScoreParts } from "@/lib/duel/puzzleScoreRev";
import {
  breakdownRows,
  engineLines,
  foldedLine,
  ORDER_ROW,
  puzzlePartRows,
  type BreakdownRow,
} from "@/lib/duel/revealBreakdown";
import { puzzleTimeLimitMs } from "@/lib/duel/catalogue";
import { STANDARD_FINISH } from "@/lib/duel/standard/shape";
import { usesStandard } from "@/lib/duel/standard/stamps";
import type { PuzzleData, PuzzleType } from "@/lib/duel/types";
import { safeAchieved, type Achieved } from "@/lib/finish/achieved";
import type { RoundEndResult } from "@/lib/roundEnd/result";
import type { BoxPartSum } from "@/lib/roundEnd/types";
import { ownLine, type StoredPart, type StoredRun } from "@/lib/roundEnd/storedRun";

export interface BoxValues {
  score: number | null;
  /** The words standing in for a score that is not here. */
  waiting: string;
  parts: StoredPart[];
  line: string;
}

export const BOX_PARTS_MIN = 2;
/** What a box shows when its game names no parts; a game with a signed five-part box names all five (`boxParts`). */
export const BOX_PARTS_PLAIN = 4;
export const BOX_PARTS_MAX = 5;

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

/** A stored plain line with its own points: "10 / 10 targets → 150", "Speed → 30 of 30". */
const PLAIN_FIGURE =
  /^(?:\d+ (?:\/|of) \d+ )?([^:→·\d][^:→·]*?)(?: \([^)]*\))? → (\d+)(?: of (\d+))?$/;

/**
 * The parts among a stored breakdown's rows. Tenfall stores two of its three parts as plain lines, which the reveal lists as
 * notes: they are parts too, but only when every figure together is the stored score, so a line that repeats the total never is.
 */
function partsOf(rows: readonly BreakdownRow[], score: number): StoredPart[] {
  const scored = rows.filter((r) => r.kind === "part" || r.name === ORDER_ROW).map(partOf);
  const all = rows.flatMap((row) => {
    if (row.kind === "part" || row.name === ORDER_ROW) return [partOf(row)];
    const plain = row.kind === "note" ? PLAIN_FIGURE.exec(row.line) : null;
    if (!plain) return [];
    const name = plain[1]!.charAt(0).toUpperCase() + plain[1]!.slice(1);
    return [
      { name, value: Number(plain[2]), max: plain[3] ? Number(plain[3]) : null, words: null },
    ];
  });
  if (all.length === scored.length) return scored;
  return all.reduce((sum, p) => sum + (p.value ?? 0), 0) === score ? all : scored;
}

/** A game on the arcade standard whose reveal is its own picture: its parts as the server stores them, `part_<key>`. */
function standardParts(puzzle: PuzzleData, extra: RoundEndResult["extra"]): StoredPart[] {
  const like = puzzle as unknown as { type: string } & Record<string, unknown>;
  return standardSpecParts(like).flatMap((p) => {
    const points = extra?.[`part_${p.key}`];
    return typeof points === "number"
      ? [{ name: p.label, value: points, max: p.max, words: null }]
      : [];
  });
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
  // A stage sends its board a moment before the buzzer, so an unfinished round with under a second left ran the clock out.
  const left = !result.correct && result.msRemaining < 1000 ? 0 : result.msRemaining;
  const used = Math.max(0, Math.round((limit - left) / 1000));
  return [
    {
      name: "Time",
      value: null,
      max: null,
      words: `${used} s of ${Math.round(limit / 1000)}`,
    },
  ];
}

/** A line for several stored parts: their figures added up. None unless every one of them is stored with a figure. */
function sumOf(all: readonly StoredPart[], { name, of }: BoxPartSum): StoredPart[] {
  const parts = of.flatMap((n) => all.find((p) => p.name === n && p.value !== null) ?? []);
  if (!parts.length || parts.length !== of.length) return [];
  const total = (figure: (p: StoredPart) => number | null) =>
    parts.reduce<number | null>((sum, p) => {
      const add = figure(p);
      return sum === null || add === null ? null : sum + add;
    }, 0);
  return [{ name, value: total((p) => p.value), max: total((p) => p.max), words: null }];
}

/** Two to five parts: the ones the game named, else the first four as stored; too few are made up from the stored facts. */
function choose(
  parts: StoredPart[],
  facts: StoredPart[],
  names: readonly (string | BoxPartSum)[] | undefined,
): StoredPart[] {
  const all = [...parts, ...facts];
  const named = (names ?? []).flatMap((name) =>
    typeof name === "string" ? (all.find((p) => p.name === name) ?? []) : sumOf(all, name),
  );
  const out = named.length ? named.slice(0, BOX_PARTS_MAX) : parts.slice(0, BOX_PARTS_PLAIN);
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
  names?: readonly (string | BoxPartSum)[],
  lineOf?: (run: StoredRun) => string | null,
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
  const listed = partsOf(read.rows, score);
  const stored = listed.length || puzzleParts ? listed : standardParts(puzzle, result.extra);
  const parts = choose(stored, facts, names);
  const line = revealLine(puzzle, result, score, read.rows, achievedOf);
  const run = {
    puzzle,
    score,
    correct,
    msRemaining: result.msRemaining,
    extra: result.extra ?? {},
  };
  return {
    score,
    waiting: "",
    parts,
    line: ownLine(lineOf, { ...run, parts: [...stored, ...facts], line }) ?? line,
  };
}

/** The reveal's own line for this result. */
function revealLine(
  puzzle: PuzzleData,
  { correct, msRemaining, answer }: RoundEndResult,
  score: number,
  rows: readonly BreakdownRow[],
  achievedOf: ((puzzle: PuzzleData, answer: string) => Achieved | null) | undefined,
): string {
  if (arcadeRevealOf(puzzle)) {
    // The reveal strip's own line: the first stored part in plain words.
    const first = rows.find((r) => r.kind === "part");
    const line = first?.detail ?? foldedLine(rows).split(/ \+ |, /)[0] ?? "";
    return line.replace(/\s*\([^)]*\)/g, "").trim();
  }
  return verdictLine(
    correct,
    score,
    msRemaining,
    puzzleTimeLimitMs(puzzle),
    FINISH_ONLY_TYPES.has(puzzle.type) ? puzzle.type : undefined,
    correct ? null : safeAchieved(achievedOf, puzzle, answer),
  );
}
