/** The banks' proved lines (scripts/fixtures/*-solutions.json; checks and bots only, never shipped to the phone). */
import { readFileSync } from "node:fs";
import type { FcMove } from "./freecellSolver";

const root = new URL("../fixtures/", import.meta.url);
let fc: FcMove[][] | null = null;
let fc4: FcMove[][] | null = null;
let fc9: Record<string, string[]> | null = null;
let tp: number[][] | null = null;

const fcLines = (file: string) =>
  (JSON.parse(readFileSync(new URL(file, root), "utf8")) as string[]).map((s) => s.split(",").filter(Boolean).map((m) => m.split(":").map(Number) as unknown as FcMove));

/** FreeCell's solution for bank index `i`: [from, index, to] moves, `par` of them (freecellRev 4: the 40-card bank's). */
export function freecellSolution(i: number, rev = 1): FcMove[] {
  if (rev === 9) return (fc9 ??= JSON.parse(readFileSync(new URL("freecell-solutions-v9.json", root), "utf8")) as Record<string, string[]>).normal![i]!.split(",").map((m) => m.split(":").map(Number) as unknown as FcMove);
  if (rev >= 4) {
    fc4 ??= fcLines("freecell-solutions-v4.json");
    return fc4[i]!;
  }
  fc ??= fcLines("freecell-solutions.json");
  return fc[i]!;
}

/** TriPeaks' clearing line (with a run of ten) for bank index `i`: taps, a peak card's index or the stock (28). */
export function tripeaksSolution(i: number): number[] {
  tp ??= (JSON.parse(readFileSync(new URL("tripeaks-solutions.json", root), "utf8")) as string[]).map((s) => s.split(",").filter(Boolean).map(Number));
  return tp[i]!;
}

let tpPar: number[][] | null = null;
/** Summit's stock-par line for bank index `i` (tripeaksRev 2): a clear with a run of ten turning the stock par times. */
const stockLines: Partial<Record<number, number[]>> = {
  24: [20, 28, 28, 23, 28, 27, 28, 28, 28, 22, 21, 11, 25, 26, 24, 18, 19, 14, 12, 15, 13, 16, 28, 5, 28, 28, 9, 28, 28, 28, 28, 17, 28, 6, 10, 7, 8, 28, 4, 28, 2, 28, 1, 28, 3, 0],
  115: [28, 21, 28, 23, 28, 24, 28, 22, 12, 27, 14, 28, 28, 28, 13, 25, 19, 20, 15, 18, 26, 16, 6, 17, 28, 9, 28, 5, 10, 8, 28, 28, 3, 28, 7, 1, 28, 28, 2, 28, 11, 4, 0],
  183: [28, 24, 20, 28, 27, 28, 21, 28, 22, 23, 13, 11, 28, 28, 26, 28, 25, 16, 12, 15, 28, 28, 19, 28, 28, 28, 17, 8, 14, 5, 18, 9, 6, 10, 7, 4, 28, 1, 28, 3, 0, 28, 28, 2],
  252: [22, 27, 23, 19, 20, 28, 13, 24, 14, 18, 28, 10, 28, 28, 26, 28, 28, 28, 6, 21, 12, 11, 17, 9, 25, 3, 16, 8, 15, 28, 4, 28, 28, 5, 7, 0, 2, 1],
  264: [28, 28, 21, 28, 28, 28, 28, 20, 11, 27, 22, 25, 18, 26, 19, 9, 17, 10, 24, 15, 28, 4, 23, 14, 28, 3, 12, 28, 16, 8, 0, 13, 28, 28, 28, 7, 28, 2, 28, 6, 28, 28, 28, 5, 28, 28, 28, 1],
};
export function tripeaksParSolution(i: number, rev = 6): number[] {
  if (rev === 7 && stockLines[i]) return stockLines[i]!;
  tpPar ??= (JSON.parse(readFileSync(new URL("tripeaks-par-solutions.json", root), "utf8")) as string[]).map((s) => s.split(",").filter(Boolean).map(Number));
  return tpPar[i]!;
}

let gs: number[][] | null = null;
/** Golf Solitaire's clearing line (five runs of five) for bank index `i`: taps, a column (0–6) or the stock (7). */
export function golfSolSolution(i: number): number[] {
  gs ??= (JSON.parse(readFileSync(new URL("golfsol-solutions.json", root), "utf8")) as string[]).map((s) => s.split(",").filter(Boolean).map(Number));
  return gs[i]!;
}
