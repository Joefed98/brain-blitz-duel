/**
 * Free Cell freecellRev 9's deal banks (2 Jan 2027, docs/arcade-standard/freecell.md): src/lib/arcade/cards/freecellDealsV9.data.ts,
 * [deal seed, par] for Easy, Normal and Expert on the level's own cards and free cells (Hard keeps FC_DEALS_V4, Normal's of before).
 * Every deal is solved by the bank solver on the start rooms play; par is the fewest moves it found, and the solution goes to
 * scripts/fixtures/freecell-solutions-v9.json (checks only, never shipped). Deterministic.
 *
 *   bun scripts/freecell-reach-bank.ts [--check]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fcAllHome, fcApply, FC_REV_REACH, fcV8InitFrom } from "../src/lib/arcade/cards/freecell";
import { fcBestSolution, type FcMove } from "../src/lib/arcade/cards/freecellSolver";

const SIZE = 120;
const LIMIT = 30_000;
/** Each level's fewest and most moves: no deal plays itself, and none is far longer than the rest. */
const PAR = { easy: [9, 16], normal: [15, 25], expert: [24, 36] } as const;
const DATA = "src/lib/arcade/cards/freecellDealsV9.data.ts";
const LINES = "scripts/fixtures/freecell-solutions-v9.json";

const banks: Record<string, { seed: number; sol: FcMove[] }[]> = {};
for (const level of ["easy", "normal", "expert"] as const) {
  const kept: { seed: number; sol: FcMove[] }[] = [];
  let tried = 0;
  for (let seed = 1; kept.length < SIZE; seed++, tried++) {
    const start = fcV8InitFrom(level, seed, 0, 0, FC_REV_REACH);
    const sol = fcBestSolution(start, LIMIT);
    if (!sol || sol.length < PAR[level][0] || sol.length > PAR[level][1]) continue;
    let s = start;
    for (const m of sol) s = fcApply(s, m[0], m[1], m[2]) ?? s;
    if (fcAllHome(s)) kept.push({ seed, sol });
  }
  banks[level] = kept;
  console.log(`${level}: ${kept.length} of ${tried} deals, par ${Math.min(...kept.map((k) => k.sol.length))} to ${Math.max(...kept.map((k) => k.sol.length))}`);
}
const data = `/**
 * Free Cell freecellRev 9's deals, written by scripts/freecell-reach-bank.ts (do not edit by hand): [deal seed, par] for each deal
 * on the level's own cards and free cells (FC_V9_TABLE); par is the fewest moves the solver found. A puzzle's seed is its index.
 */
export const FC_V9_BANKS: Readonly<Record<"easy" | "normal" | "expert", readonly (readonly [number, number])[]>> = {
${Object.entries(banks).map(([l, b]) => `  ${l}: [${b.map((e) => `[${e.seed}, ${e.sol.length}]`).join(", ")}],`).join("\n")}
};
`;
const lines = JSON.stringify(Object.fromEntries(Object.entries(banks).map(([l, b]) => [l, b.map((e) => e.sol.map((m) => m.join(":")).join(","))])));
if (process.argv.includes("--check")) {
  const same = readFileSync(DATA, "utf8") === data && readFileSync(LINES, "utf8") === lines;
  console.log(same ? "PASS freecell-reach-bank: the stored deals are these" : "FAIL freecell-reach-bank: the stored deals differ");
  process.exit(same ? 0 : 1);
} else {
  writeFileSync(DATA, data);
  writeFileSync(LINES, lines);
}
