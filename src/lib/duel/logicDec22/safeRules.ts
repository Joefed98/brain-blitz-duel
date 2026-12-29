/**
 * Safe Cracker's sealed clue slips (`safeRev 1`, docs/gameplay/games/safe.md). The card shows some clues; the rest are slips
 * that say which dials and what relationship they are about, but not the answer. A key opens one. Try works once the opened
 * clues leave one code. The dials, slips, keys, clocks and the 5 points are the page's trial values; every other number here is
 * a trial value too. Dealt puzzles store their own. Shared and pure: the values of sealed slips never reach this file's
 * callers on the phone before the server has opened them.
 */
import { DIAL_MARKS, clueHolds, type SafeClue } from "../safe";
import type { SafePuzzleData } from "../types";
import type { LogicDec22Level } from "./live";

export const SAFE_REV_SLIPS = 1;

/** "sum": a + b. "gap": how far apart they are, not which is higher. "compare": which is higher. */
export type SafeSlipKind = "sum" | "gap" | "compare";
export interface SafeSlip {
  kind: SafeSlipKind;
  a: number;
  b: number;
  /** The slip that must be open first (Expert's link). */
  needs?: number;
}

export interface SafeSlipsLevel {
  dials: number;
  /** The highest number a dial shows. */
  max: number;
  slips: number;
  /** Free keys, which are also the fewest that always leave one code, whatever the slips say. */
  keys: number;
  /** Clues shown from the start: sums or differences that give their number, and which of two dials is higher. */
  equations: number;
  orders: number;
  /** Sealed slips that only say which dial is higher. */
  compares: number;
  /** How many choices of `keys` slips always leave one code. */
  sets: readonly [number, number];
  /** One slip can be opened only after another, and that rules out a choice that would otherwise do. */
  link: boolean;
  timeLimitMs: number;
  /** Speed is full by this many seconds. */
  fullByS: number;
}

export const SAFE_SLIP_LEVELS: Readonly<Record<LogicDec22Level, SafeSlipsLevel>> = {
  easy: { dials: 3, max: 9, slips: 4, keys: 3, equations: 0, orders: 1, compares: 1, sets: [1, 3], link: false, timeLimitMs: 75_000, fullByS: 30 },
  normal: { dials: 4, max: 9, slips: 5, keys: 3, equations: 1, orders: 1, compares: 1, sets: [1, 1], link: false, timeLimitMs: 75_000, fullByS: 30 },
  hard: { dials: 5, max: 15, slips: 8, keys: 4, equations: 1, orders: 2, compares: 2, sets: [1, 6], link: false, timeLimitMs: 90_000, fullByS: 37 },
  expert: { dials: 6, max: 15, slips: 10, keys: 5, equations: 1, orders: 2, compares: 2, sets: [1, 10], link: true, timeLimitMs: 120_000, fullByS: 52 },
};

export const SAFE_SLIPS_SCORE = {
  speed: 30,
  clean: 20,
  /** Off the clean crack for each key past the free ones, and for each wrong Try. */
  perExtra: 5,
  /** Unfinished: this × the share of the uncertainty the opened slips removed (the log of the codes still possible)… */
  evidence: 100,
  /** …plus this × the share of dials standing right, once the opened clues leave one code. */
  dials: 30,
} as const;

const mark = (d: number) => DIAL_MARKS[d]!;

/** A slip's line: sealed without its value, opened with it. */
export function slipText(slip: SafeSlip, value: number | null): string {
  const [a, b] = [mark(slip.a), mark(slip.b)];
  if (slip.kind === "sum") return `${a} + ${b} = ${value ?? "?"}`;
  if (slip.kind === "gap") return `${a} and ${b} differ by ${value ?? "?"}`;
  return value === null ? `${a} or ${b} higher?` : value === 0 ? `${a} equals ${b}` : value > 0 ? `${a} is higher than ${b}` : `${b} is higher than ${a}`;
}
export function slipValue(slip: SafeSlip, dials: readonly number[]): number {
  const [a, b] = [dials[slip.a]!, dials[slip.b]!];
  return slip.kind === "sum" ? a + b : slip.kind === "gap" ? Math.abs(a - b) : Math.sign(a - b);
}

/** An opened slip as a clue on the card. */
export function slipClue(slip: SafeSlip, value: number): SafeClue {
  const { kind, a, b } = slip;
  const text = slipText(slip, value);
  if (kind === "sum") return { kind: "sum2", a, b, value, text };
  if (kind === "gap") return { kind: "differby", a, b, value, text };
  return value === 0 ? { kind: "diff2", a, b, value: 0, text } : { kind: value > 0 ? "greater" : "less", a, b, text };
}
/** What a slip is called on the card: A, B, C… */
export const slipName = (i: number) => String.fromCharCode(65 + i);

/** Something known about one or two dials. */
export interface SafeFact {
  dials: readonly number[];
  holds(dials: readonly number[]): boolean;
}
export const clueFact = (clue: SafeClue): SafeFact => ({ dials: [clue.a!, ...(clue.b === undefined ? [] : [clue.b])], holds: (d) => clueHolds(clue, d as number[]) });
export const slipFact = (slip: SafeSlip, value: number): SafeFact => ({ dials: [slip.a, slip.b], holds: (d) => slipValue(slip, d) === value });

/** How many codes keep every fact (stops at `limit`), group by group of dials the facts tie together. */
export function countCodes(dials: number, max: number, facts: readonly SafeFact[], limit = Infinity): number {
  const seen = new Set<number>();
  let total = 1;
  for (let start = 0; start < dials; start++) {
    if (seen.has(start)) continue;
    const order = [start];
    seen.add(start);
    for (let i = 0; i < order.length; i++)
      for (const f of facts)
        if (f.dials.includes(order[i]!))
          for (const d of f.dials)
            if (!seen.has(d)) {
              seen.add(d);
              order.push(d);
            }
    const checks = order.map((_, i) => facts.filter((f) => f.dials.includes(order[i]!) && f.dials.every((d) => order.indexOf(d) <= i)));
    const code = new Array<number>(dials).fill(0);
    let count = 0;
    const walk = (i: number): void => {
      if (i === order.length) {
        count++;
        return;
      }
      for (let v = 0; v <= max && count < limit; v++) {
        code[order[i]!] = v;
        if (checks[i]!.every((f) => f.holds(code))) walk(i + 1);
      }
    };
    walk(0);
    total *= count;
    if (!total) return 0;
  }
  return total;
}

/* ------------------------------------------------------------------ the log: every key and Try, in order */

export type SafeMove = { open: number } | { code: number[] };
const two = (dials: readonly number[]) => dials.map((d) => String(d).padStart(2, "0")).join("");

/** "a" opens the first slip, "T0712" tries a code; after "|" the dials as they stand. */
export function encodeSlipLog(moves: readonly SafeMove[], dials: readonly number[]): string {
  return `${moves.map((m) => ("open" in m ? String.fromCharCode(97 + m.open) : `T${two(m.code)}`)).join("")}|${two(dials)}`;
}
function readCode(text: string, dials: number, max: number): number[] | null {
  if (text.length !== dials * 2 || !/^\d+$/.test(text)) return null;
  const code = Array.from({ length: dials }, (_, i) => Number(text.slice(i * 2, i * 2 + 2)));
  return code.every((d) => d <= max) ? code : null;
}

type SlipsPuzzle = Pick<SafePuzzleData, "clues" | "slips" | "keys" | "dialCount" | "dialMax">;

/** The slips a log opens, in order: each once, and never before the one it needs. */
export function slipsOpened(puzzle: SlipsPuzzle, raw: string): number[] {
  const slips = puzzle.slips ?? [];
  const out: number[] = [];
  for (const [ch] of String(raw ?? "").split("|")[0]!.matchAll(/[a-z]/g)) {
    const i = ch.charCodeAt(0) - 97;
    const slip = slips[i];
    if (slip && !out.includes(i) && (slip.needs === undefined || out.includes(slip.needs))) out.push(i);
  }
  return out;
}

/** What is known once these slips are open. */
export function knownFacts(puzzle: SlipsPuzzle, opened: readonly number[], values: readonly (number | null)[]): SafeFact[] {
  return [...puzzle.clues.map(clueFact), ...opened.flatMap((i) => (typeof values[i] === "number" ? [slipFact(puzzle.slips![i]!, values[i]!)] : []))];
}
export const codesLeft = (puzzle: SlipsPuzzle, opened: readonly number[], values: readonly (number | null)[], limit?: number): number =>
  countCodes(puzzle.dialCount!, puzzle.dialMax!, knownFacts(puzzle, opened, values), limit);

export interface SlipsReplay {
  opened: number[];
  /** Every Try made while the opened clues left one code; an earlier one is no Try. */
  tries: number[][];
  solved: boolean;
  /** Keys past the free ones. */
  extraKeys: number;
  /** The opened clues leave one code. */
  settled: boolean;
  dials: number[] | null;
}

/** The server's replay of a log against the stored values and code. Nothing after the safe opens counts. */
export function replaySlips(puzzle: SafePuzzleData, raw: string): SlipsReplay {
  const [log, standing] = String(raw ?? "").split("|");
  const [n, max] = [puzzle.dialCount!, puzzle.dialMax!];
  const values = puzzle.slipValues ?? [];
  const code = puzzle.combination ?? [];
  let opened: number[] = [];
  let settled = false;
  let solved = false;
  const tries: number[][] = [];
  let sofar = "";
  for (const [token] of log!.matchAll(/[a-z]|T\d+/g)) {
    if (token[0] === "T") {
      const tried = settled ? readCode(token.slice(1), n, max) : null;
      if (!tried) continue;
      tries.push(tried);
      solved = code.length === n && tried.every((d, i) => d === code[i]);
      if (solved) break;
    } else {
      sofar += token;
      const next = slipsOpened(puzzle, sofar);
      if (next.length === opened.length) continue;
      opened = next;
      settled = codesLeft(puzzle, opened, values, 2) === 1;
    }
  }
  return { opened, tries, solved, settled, extraKeys: Math.max(0, opened.length - (puzzle.keys ?? 0)), dials: readCode(standing ?? "", n, max) };
}

export function isSafeSlips(puzzle: { type?: string; safeRev?: number } | null | undefined): boolean {
  return puzzle?.type === "safe" && (puzzle.safeRev ?? 0) >= SAFE_REV_SLIPS;
}
