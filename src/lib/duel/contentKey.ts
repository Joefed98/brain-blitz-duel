/**
 * What makes a round's board that board, whatever mode, room or bank it was dealt from (the outside audit's finding 7;
 * docs/rated/fair-play.md): its game and its public content, without its rule stamps, level and clock. A board shown as a
 * mirror of another is the same board (Mosaic's pictures, Box Six's, Shikaku's, Crowns' and Gridlock's Expert banks).
 *
 * Null where the content can't say: Tempo's track is the day's for everybody by design, and Word Thief's words are all
 * private.
 */
import { splitPuzzle } from "./secrets";
import type { PuzzleData } from "./types";

type Loose = Record<string, unknown>;

const cellsMirrored = (w: number, h: number, mirror: number) => (cell: number) => {
  const r = Math.floor(cell / w);
  const c = cell % w;
  return (mirror & 2 ? h - 1 - r : r) * w + (mirror & 1 ? w - 1 - c : c);
};

const least = (forms: readonly unknown[]): string => forms.map((f) => JSON.stringify(f)).sort()[0]!;
const byNumber = (a: number, b: number) => a - b;

/** The games whose bank is shown mirrored, in one form for every mirror. Null: not a shape read here. */
function mirrorForm(p: Loose): string | null {
  if (p["type"] === "nonogram" && Array.isArray(p["rows"]) && Array.isArray(p["cols"])) {
    const rows = p["rows"] as number[][];
    const cols = p["cols"] as number[][];
    return least([
      [rows, cols],
      [rows.map((r) => [...r].reverse()), [...cols].reverse()],
    ]);
  }
  if (p["type"] === "sudoku" && Array.isArray(p["cages"]) && Array.isArray(p["givens"])) {
    const givens = p["givens"] as number[];
    const cages = p["cages"] as { cells: number[]; sum: number }[];
    return least(
      [0, 1, 2, 3].map((m) => {
        const at = cellsMirrored(6, 6, m);
        return [givens.map((_, i) => givens[at(i)]), cages.map((c) => [c.cells.map(at).sort(byNumber), c.sum] as const).sort((a, b) => a[0][0]! - b[0][0]!)];
      }),
    );
  }
  if (p["type"] === "shikaku" && Array.isArray(p["clues"])) {
    const w = p["size"] as number;
    const h = (p["height"] as number | undefined) ?? w;
    const clues = p["clues"] as { cell: number; n: number }[];
    return least([0, 1, 2, 3].map((m) => clues.map((c) => [cellsMirrored(w, h, m)(c.cell), c.n] as const).sort((a, b) => a[0] - b[0])));
  }
  // Crowns' Expert bank is dealt turned and mirrored (2 Jan 2027); regions are named in the order they are met.
  if (p["type"] === "queens" && Array.isArray(p["regions"])) {
    const n = p["size"] as number;
    const regions = p["regions"] as number[];
    return least(
      Array.from({ length: 8 }, (_, m) => {
        const at = cellsMirrored(n, n, m);
        const names = new Map<number, number>();
        return regions.map((_, i) => {
          const c = at(i);
          const r = regions[m & 4 ? (c % n) * n + Math.floor(c / n) : c]!;
          return names.get(r) ?? (names.set(r, names.size), names.size - 1);
        });
      }),
    );
  }
  // Gridlock's Expert lots, whose exit is the middle row, are dealt upside down half the time (2 Jan 2027).
  if (p["type"] === "unblock" && p["rows"] === 9 && p["exitRow"] === 4 && Array.isArray(p["vehicles"])) {
    const cars = p["vehicles"] as { id: number; row: number; col: number; len: number; axis: "h" | "v" }[];
    const marked = new Set(((p["gates"] ?? []) as { id: number }[]).map((g) => g.id));
    const form = (down: boolean) =>
      cars.map((v) => `${down ? 9 - v.row - (v.axis === "v" ? v.len : 1) : v.row},${v.col},${v.len}${v.axis}${marked.has(v.id) ? "m" : ""}`).sort();
    return least([form(false), form(true)]);
  }
  return null;
}

export function contentKey(puzzle: PuzzleData | null | undefined): string | null {
  if (!puzzle || typeof puzzle !== "object" || puzzle.type === "beat") return null;
  try {
    const pub = splitPuzzle(puzzle).pub as unknown as Loose;
    const mirror = mirrorForm(pub);
    if (mirror) return `${puzzle.type}:${mirror}`;
    // Everything that is not a plain number or switch, and the seed: sorted, so a stored row's key order says nothing.
    const said = Object.keys(pub)
      .filter((k) => k !== "type" && k !== "level" && (k === "seed" || typeof pub[k] === "string" || (typeof pub[k] === "object" && pub[k] !== null)))
      .sort()
      .map((k) => [k, pub[k]]);
    return said.length ? `${puzzle.type}:${JSON.stringify(said, sorted)}` : null;
  } catch {
    return null;
  }
}

/** Postgres stores an object's keys in its own order: written here in one. */
function sorted(_key: string, value: unknown): unknown {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return value;
  return Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
}
