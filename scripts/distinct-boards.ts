/**
 * How many different boards each level deals (2 Jan 2027; docs/ranked-review-jan2 found Mosaic, Gridlock and Crowns coming round
 * again). Deals `--deals=` rooms (1,000) a level through generatePuzzle and counts the boards that differ as shown, and, in
 * brackets, the ones that still differ once a turn or a mirror of a board counts as the same.
 *
 *   bun scripts/distinct-boards.ts [nonogram unblock queens] [--deals=1000] [--level=expert] [--pin=preLevelPace]
 */
import { withDealOptions, type DealPin } from "../src/lib/duel/dealEra";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import type { PuzzleType } from "../src/lib/duel/types";
import { LEVELS } from "../src/lib/levels/levels";
import { UNBLOCK_BANK } from "../src/lib/duel/unblockBank.server";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Grid = { cols: number; rows: number; at: (c: number) => string | number };
const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);

/** A board drawn as a grid, for the turns and mirrors. */
function gridOf(p: any): Grid {
  if (p.type === "nonogram") return { cols: p.cols.length, rows: p.rows.length, at: (c) => (p.pattern[c] ? 1 : 0) };
  if (p.type === "queens") return { cols: p.size, rows: p.size, at: (c) => p.regions[c] };
  const cols = p.cols ?? 7;
  const rows = p.rows ?? cols;
  const cells = Array<string>(cols * rows).fill(".");
  const gates = new Set((p.gates ?? [{ id: 0 }]).map((g: any) => g.id));
  for (const v of p.vehicles) for (let i = 0; i < v.len; i++) cells[(v.axis === "h" ? v.row : v.row + i) * cols + (v.axis === "h" ? v.col + i : v.col)] = `${gates.has(v.id) ? "M" : "c"}${v.axis}${v.len}${i}`;
  return { cols, rows, at: (c) => cells[c]! };
}
/** Regions are named by order met, so a turned board's names don't matter. */
function text(cells: (string | number)[], named: boolean): string {
  if (!named) return cells.join();
  const ids = new Map<string | number, number>();
  return cells.map((v) => ids.get(v) ?? (ids.set(v, ids.size), ids.size - 1)).join();
}
export function boardKeys(p: any): { shown: string; same: string } {
  const { cols, rows, at } = gridOf(p);
  const named = p.type === "queens";
  const all: string[] = [];
  for (const swap of cols === rows && p.type !== "unblock" ? [false, true] : [false])
    for (const fx of p.type === "unblock" ? [false] : [false, true])
      for (const fy of [false, true])
        all.push(`${cols}x${rows}:${text(Array.from({ length: cols * rows }, (_, c) => {
          let [x, y] = [c % cols, Math.floor(c / cols)];
          if (fx) x = cols - 1 - x;
          if (fy) y = rows - 1 - y;
          return at(swap ? x * cols + y : y * cols + x);
        }), named)}`);
  return { shown: all[0]!, same: [...all].sort()[0]! };
}

if (import.meta.main) {
  const games = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const deals = Number(arg("deals") ?? 1000);
  const pin = arg("pin") as DealPin | undefined;
  for (const type of games.length ? games : ["nonogram", "unblock", "queens"])
    for (const level of LEVELS) {
      if (arg("level") && arg("level") !== level) continue;
      const shown = new Set<string>();
      const same = new Set<string>();
      for (let i = 0; i < deals; i++) {
        const seed = 91_000_000 + i * 7_919;
        const [layout, min_moves, solution] = UNBLOCK_BANK[i % UNBLOCK_BANK.length]!.split("|");
        const row = type === "unblock" ? { layout: layout!, min_moves: Number(min_moves), solution: solution! } : null;
        const p = withSeededRandom(seed, () => withDealOptions({ pins: pin ? [pin] : [] }, () => generatePuzzle(type as PuzzleType, { bankSeed: seed, level, unblockRow: row } as never)));
        const k = boardKeys(p);
        shown.add(k.shown);
        same.add(k.same);
      }
      console.log(`${type.padEnd(9)} ${level.padEnd(7)} ${String(shown.size).padStart(5)} different boards in ${deals} deals (${same.size} once turns and mirrors count as one)`);
    }
}
