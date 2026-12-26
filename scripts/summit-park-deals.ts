/**
 * Builds Summit tripeaksRev 8's deals (22 Dec 2026, docs/gameplay/games/tripeaks.md): src/lib/arcade/cards/summitParkDeals.data.ts
 * ([deal seed, stock par] a level) and scripts/fixtures/summit-park-deals.json (each deal's proof line; checks only).
 *
 *  1. The pool: shuffles from POOL_FROM up whose fewest draws to clear, with one park, is PAR_MIN to PAR_MAX, every lower
 *     count searched out; and which also clear in exactly that many draws with a run of ten in the same line.
 *  2. The levels: each pool deal is played TRIES times by a careful player who sees only the table, with the level's
 *     draws and no clock; a level takes the deals whose share of clears is nearest its aim (AIM, Trial), so a deal's
 *     routes narrow from Easy to Expert.
 *
 *   bun scripts/summit-park-deals.ts --part=k/n --out=<file.json>    one part of the pool
 *   bun scripts/summit-park-deals.ts --merge=<file.json>,<file.json> the levels, from every part
 */
import { readFileSync, writeFileSync } from "node:fs";
import { SUMMIT_LEVELS, summitInit, type SummitLevel } from "../src/lib/arcade/cards/tripeaks";
import { summitClearShare } from "./cards/summitParkBots";
import { summitFewestDraws } from "./cards/summitParkSolver";

const POOL_FROM = 1000;
const POOL_TO = 13000;
const PAR_MIN = 4;
const PAR_MAX = 11;
const SEARCH = 300_000;
const TRIES = 24;
const DEALS = 200;
/** Trial (Joe tunes these): the share of careful runs that clear a level's deals, the clock aside. */
const AIM: Readonly<Record<SummitLevel, number>> = { easy: 1, normal: 0.8, hard: 0.6, expert: 0.45 };

interface Deal { seed: number; par: number; line: number[]; share: Record<SummitLevel, number> }
const opt = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);

const part = opt("part");
if (part) {
  const [k, n] = part.split("/").map(Number) as [number, number];
  const pool: Deal[] = [];
  for (let seed = POOL_FROM + k - 1; seed < POOL_TO; seed += n) {
    const any = summitFewestDraws(seed, PAR_MAX, 0, SEARCH);
    if (!any || any.draws < PAR_MIN) continue;
    const ten = summitFewestDraws(seed, any.draws, 10, 3 * SEARCH, any.draws);
    if (!ten) continue;
    const share = Object.fromEntries(SUMMIT_LEVELS.map((level) => [level, summitClearShare(summitInit(level, seed, any.draws), TRIES, seed).share])) as Record<SummitLevel, number>;
    pool.push({ seed, par: any.draws, line: ten.line, share });
  }
  writeFileSync(opt("out")!, JSON.stringify(pool));
  console.log(`part ${part}: ${pool.length} deals`);
} else if (opt("merge")) {
  const pool = opt("merge")!.split(",").flatMap((f) => JSON.parse(readFileSync(f, "utf8")) as Deal[]).sort((a, b) => a.seed - b.seed);
  const taken = new Set<number>();
  const out = {} as Record<SummitLevel, Deal[]>;
  for (const level of ["expert", "hard", "easy", "normal"] as const) {
    out[level] = pool
      .filter((d) => !taken.has(d.seed) && d.share[level] > 0)
      .sort((a, b) => Math.abs(a.share[level] - AIM[level]) - Math.abs(b.share[level] - AIM[level]) || a.seed - b.seed)
      .slice(0, DEALS)
      .sort((a, b) => a.seed - b.seed);
    if (out[level].length < DEALS) throw new Error(`${level}: only ${out[level].length} deals`);
    for (const d of out[level]) taken.add(d.seed);
    const mean = (f: (d: Deal) => number) => (out[level].reduce((s, d) => s + f(d), 0) / DEALS).toFixed(2);
    console.log(`${level}: ${DEALS} deals of ${pool.length}, mean par ${mean((d) => d.par)}, clears ${mean((d) => d.share[level])}`);
  }
  const rows = SUMMIT_LEVELS.map((l) => `  ${l}: [${out[l].map((d) => `[${d.seed}, ${d.par}]`).join(", ")}],`).join("\n");
  writeFileSync("src/lib/arcade/cards/summitParkDeals.data.ts", `/**
 * Summit tripeaksRev 8's deals, written by scripts/summit-park-deals.ts (do not edit by hand): [deal seed, stock par] a
 * level, the par the fewest draws that clear the deal with one park, a run of ten in the same line.
 */
export const SUMMIT_PARK_DEALS: Readonly<Record<"easy" | "normal" | "hard" | "expert", readonly (readonly [number, number])[]>> = {
${rows}
};
`);
  writeFileSync("scripts/fixtures/summit-park-deals.json", `${JSON.stringify(Object.fromEntries(SUMMIT_LEVELS.map((l) => [l, out[l].map((d) => ({ seed: d.seed, par: d.par, line: d.line.join(",") }))])))}\n`);
}
