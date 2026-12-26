/**
 * Codebreaker's marks-only solver (codebreakerRev 3, 26 Dec 2026), server only: the codes that fit marked rows, the row
 * that splits them most evenly, and how many tries a player who sees nothing but marks needs at worst. Codes are packed
 * four bits a peg, so Expert's 262,144 take 1 MB. Integers only: the same deal on every server.
 */
import { codebreakerMarks, eachCodebreakerCode, type CodebreakerMarks, type CodebreakerPuzzleData } from "../codebreaker";

export type CodebreakerShape = Pick<CodebreakerPuzzleData, "pegs" | "colours" | "repeats">;

export const packCode = (code: readonly number[]): number => code.reduce((x, c, i) => x | (c << (i * 4)), 0);
export const unpackCode = (x: number, pegs: number): number[] => Array.from({ length: pegs }, (_, i) => (x >> (i * 4)) & 15);
/** A row's marks as one number under 49: red pins × 7 + yellow rings. */
export const markKey = (m: CodebreakerMarks): number => m.beads * 7 + m.rings;

const countA = new Int8Array(16);
const countB = new Int8Array(16);
/** Two packed codes' marks, as markKey. */
export function packedMarks(a: number, b: number, pegs: number): number {
  countA.fill(0);
  countB.fill(0);
  let pins = 0;
  for (let i = 0; i < pegs; i++) {
    const x = (a >> (i * 4)) & 15;
    const y = (b >> (i * 4)) & 15;
    if (x === y) pins++;
    else {
      countA[x]!++;
      countB[y]!++;
    }
  }
  let rings = 0;
  for (let c = 0; c < 8; c++) rings += Math.min(countA[c]!, countB[c]!);
  return pins * 7 + rings;
}

/** Every code of a shape, packed (Expert's 262,144 take 1 MB). */
export function allCodes(s: CodebreakerShape): Int32Array {
  const out = new Int32Array(s.colours ** s.pegs);
  let n = 0;
  eachCodebreakerCode(s.pegs, s.colours, s.repeats, (code) => {
    out[n++] = packCode(code);
  });
  return out.slice(0, n);
}

/** Those of `codes` that fit a marked row. */
export function codesFitting(codes: Int32Array, row: { pegs: readonly number[] } & CodebreakerMarks): Int32Array {
  const packed = packCode(row.pegs);
  const key = markKey(row);
  return codes.filter((x) => packedMarks(x, packed, row.pegs.length) === key);
}

const groups = new Int32Array(49);
/** What playing `row` leaves of `codes`: the sum of the squares of the groups (small = even) and the biggest group. */
export function splitOf(codes: Int32Array, row: number, pegs: number): { even: number; most: number } {
  groups.fill(0);
  for (const x of codes) groups[packedMarks(x, row, pegs)]!++;
  let even = 0;
  let most = 0;
  for (const n of groups) {
    even += n * n;
    if (n > most) most = n;
  }
  return { even, most };
}

export interface CodebreakerLine {
  /** The row to play. */
  row: number;
  /** What to play after each possible answer (markKey), and how many tries the whole takes at worst. */
  next: Map<number, CodebreakerLine>;
  worst: number;
}

/** The solver judges this many of the codes left, spread over them, as its next row. */
const OWN_ROWS = 60;

/**
 * A whole line of play from `codes` that cracks every one of them within `tries`, or null when this player can't. At each
 * step it tries the rows that split what is left most evenly, from the codes left and from `outside`, one still possible
 * first on a tie; `wide` of them before giving up.
 */
export function cracksWithin(codes: Int32Array, tries: number, pegs: number, outside: Int32Array, wide = 6): CodebreakerLine | null {
  const win = pegs * 7;
  if (codes.length === 1) return tries >= 1 ? { row: codes[0]!, next: new Map(), worst: 1 } : null;
  if (tries < 2) return null;
  if (codes.length === 2) return { row: codes[0]!, next: new Map([[packedMarks(codes[1]!, codes[0]!, pegs), { row: codes[1]!, next: new Map(), worst: 1 }]]), worst: 2 };
  const step = Math.max(1, Math.floor(codes.length / OWN_ROWS));
  const best: { row: number; even: number; own: number }[] = [];
  const consider = (row: number, own: number) => {
    const { even, most } = splitOf(codes, row, pegs);
    if (most === codes.length) return;
    best.push({ row, even, own });
  };
  for (let i = 0; i < codes.length; i += step) consider(codes[i]!, 0);
  if (codes.length > 3) for (const row of outside) consider(row, 1);
  best.sort((a, b) => a.even - b.even || a.own - b.own || a.row - b.row);
  for (const { row } of best.slice(0, wide)) {
    const parts = new Map<number, number[]>();
    for (const x of codes) {
      const k = packedMarks(x, row, pegs);
      const part = parts.get(k);
      if (part) part.push(x);
      else parts.set(k, [x]);
    }
    const next = new Map<number, CodebreakerLine>();
    let worst = 1;
    let ok = true;
    for (const [k, part] of [...parts].sort((a, b) => b[1].length - a[1].length)) {
      if (k === win) continue;
      const line = cracksWithin(Int32Array.from(part), tries - 1, pegs, outside, Math.max(1, wide >> 1));
      if (!line) {
        ok = false;
        break;
      }
      next.set(k, line);
      worst = Math.max(worst, 1 + line.worst);
    }
    if (ok) return { row, next, worst };
  }
  return null;
}

/** The solver's rows against one code, in order (the last is the code). */
export function playLine(line: CodebreakerLine, code: readonly number[]): number[][] {
  const out: number[][] = [];
  for (let at: CodebreakerLine | undefined = line; at; ) {
    const row = unpackCode(at.row, code.length);
    out.push(row);
    const m = codebreakerMarks(code, row);
    if (m.beads === code.length) break;
    at = at.next.get(markKey(m));
  }
  return out;
}
