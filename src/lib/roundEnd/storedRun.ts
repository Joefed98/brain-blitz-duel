/**
 * What a game's own result line may be built from (`line` in types.ts): the server's stored result and nothing else. The
 * answer log is left out on purpose, so a line can never replay a run to find a figure, and `ownLine` checks every figure
 * a line shows against the stored ones.
 */
import type { PuzzleData } from "@/lib/duel/types";

/** One part as stored: a figure that counts up, or (`value` null) a stored fact in words ("53 s of 120"). */
export interface StoredPart {
  name: string;
  value: number | null;
  max: number | null;
  words: string | null;
}

export interface StoredRun {
  /** The puzzle as dealt (its level, its targets). */
  puzzle: PuzzleData;
  score: number;
  correct: boolean;
  msRemaining: number;
  /** The grade's stored detail, as the server wrote it (src/lib/duel/grade.ts, `extraDetail`). */
  extra: Readonly<Record<string, unknown>>;
  /** Every stored part and fact, not only the ones the box shows. */
  parts: readonly StoredPart[];
  /** The reveal's own line, what the box shows when the game gives none. */
  line: string;
}

const FIGURE = /\d[\d,]*(?:\.\d+)?/g;
const plain = (figure: string) => figure.replace(/,/g, "");

/** Every figure in a stored value: numbers, and the figures written in stored words. */
function figuresIn(value: unknown, out: Set<number>, depth = 0): void {
  if (typeof value === "number") out.add(value);
  else if (typeof value === "string")
    for (const f of value.match(FIGURE) ?? []) out.add(Number(plain(f)));
  else if (value && typeof value === "object" && depth < 4)
    for (const inner of Object.values(value)) figuresIn(inner, out, depth + 1);
}

/** A figure of the game's rules its line may quote: Landing Lights' low-fuel landing counts 2. */
const RULE_FIGURES: Partial<Record<string, readonly number[]>> = { landing: [2] };

/** Whether every figure a line shows is a stored one (or the game's own rule), as stored or to the decimals shown (a stored ms also in seconds). */
export function figuresStored(line: string, run: StoredRun): boolean {
  const shown = line.match(FIGURE) ?? [];
  if (!shown.length) return true;
  const stored = new Set<number>([run.score, run.msRemaining / 1000, ...(RULE_FIGURES[run.puzzle.type] ?? [])]);
  figuresIn([run.extra, run.parts, run.line], stored);
  for (const [key, value] of Object.entries(run.extra))
    if (/ms$/i.test(key) && typeof value === "number") stored.add(value / 1000);
  // The deal's own plain figures (a target, a par), never its grids.
  for (const value of Object.values(run.puzzle)) if (typeof value === "number") stored.add(value);
  return shown.every((figure) => {
    const want = plain(figure);
    const decimals = want.split(".")[1]?.length ?? 0;
    return [...stored].some(
      (n) => n === Number(want) || (decimals > 0 && n.toFixed(decimals) === want),
    );
  });
}

/** The game's own line, or null to keep the reveal's: none given, a line that throws, or a figure the server never stored. */
export function ownLine(
  lineOf: ((run: StoredRun) => string | null) | undefined,
  run: StoredRun,
): string | null {
  if (!lineOf) return null;
  try {
    const line = lineOf(run)?.trim();
    if (!line) return null;
    if (figuresStored(line, run)) return line;
    console.warn(
      `[roundEnd] ${run.puzzle.type}: "${line}" has a figure the server did not store; the reveal's line shows`,
    );
  } catch (error) {
    console.warn(`[roundEnd] ${run.puzzle.type}: its result line failed`, error);
  }
  return null;
}
