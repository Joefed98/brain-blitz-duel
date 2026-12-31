/**
 * Hanoi revision 4. Build the whole pool offline, with a shortest route for every entry.
 * bun scripts/tower-contest-bank.ts [--check]
 *
 * A choice here is a position with more than one move on a shortest path. We count these on
 * the route the server will show. All other legal solutions, including other pars, still count.
 * Permuting the three plain posts or moving gold preserves all distances and choices.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { TOWER_AGREED, towerOpeningFits } from "../src/lib/duel/agreed/tower";
import { towerOpening } from "../src/lib/duel/agreed/towerOpening";
import { TOWER_SCATTER_LEVELS } from "../src/lib/duel/towerScatter";
import { readScatterBankEntry, scatteredCode } from "../src/lib/duel/towerScatter.server";
import { TOWER_SCATTER_EXPERT } from "../src/lib/duel/towerScatterBank.server";
import { scatterMove } from "../src/lib/duel/towerScatterSolve";
import { fullScatterTable } from "./tower-scatter-lib";

const OUT = "src/lib/duel/agreed/towerContestBank.server.ts";

function positions(code: number, n: number): string {
  return Array.from({ length: n }, (_, i) => (code >> (2 * i)) & 3).join("");
}

/** All sizes keep their previous par bands and opening tests. Do not keep duplicate reflections. */
function pool({ level, discs: n, minMoves: [low, high] }: (typeof TOWER_SCATTER_LEVELS)[number]) {
  const dist = fullScatterTable(n);
  const candidates = n === 12 ? TOWER_SCATTER_EXPERT.map((row) => readScatterBankEntry(row).code) : dist.keys();
  const selected = new Map<string, { row: string; run: number; choices: number }>();
  for (const code of candidates) {
    const par = dist[code]!;
    if (par < low || par > high || !scatteredCode(code, n)) continue;
    const posts = positions(code, n);
    const order = [...new Set(posts)];
    if (order.length !== 3) continue;
    const id = [...posts].map((p) => order.indexOf(p)).join("");
    if (!towerOpeningFits(towerOpening(code, n, (at) => dist[at]!), TOWER_AGREED.openings[level])) continue;
    let at = code;
    let forced = 0;
    let run = 0;
    let choices = 0;
    let fork = false;
    let moves = "";
    while (at !== 0) {
      let best = -1;
      let count = 0;
      for (let from = 0; from < 4; from++) {
        for (let to = 0; to < 4; to++) {
          const next = scatterMove(at, n, from, to);
          if (next === null || dist[next] !== dist[at]! - 1) continue;
          if (count++ === 0) {
            best = next;
            moves += String.fromCharCode(97 + from * 4 + to);
          }
        }
      }
      if (best < 0) throw new Error(`Missing route from ${at}`);
      if (count > 1) {
        choices++;
        forced = 0;
        if (best >> (2 * (n - 1))) fork = true;
      } else run = Math.max(run, ++forced);
      at = best;
    }
    // One real choice before the largest ring goes home. At least one in six overall.
    // Avoid a single transfer sequence swallowing a third of a round (a quarter on Expert).
    if (!fork || choices * 6 < par || run > Math.ceil(par / (n === 12 ? 4 : 3))) continue;
    const old = selected.get(id);
    if (old && (old.run < run || (old.run === run && old.choices >= choices))) continue;
    selected.set(id, { row: `${posts}:${par}:${moves}`, run, choices });
  }
  const entries = [...selected.values()];
  if (!entries.length) throw new Error(`No starts at ${level}`);
  console.log(level, entries.length, "spreads × 24 layouts, longest run", Math.max(...entries.map((e) => e.run)));
  return [`  ${level}: [`, ...entries.map((e) => `    "${e.row}",`), "  ],"].join("\n");
}

const source = [
  "/** Hanoi rev 4. Written by scripts/tower-contest-bank.ts. Entries use the towerScatter bank format. */",
  'import type { TowerAgreedLevel } from "./tower";',
  "",
  "export const TOWER_CONTEST_BANK: Readonly<Record<TowerAgreedLevel, readonly string[]>> = {",
  ...TOWER_SCATTER_LEVELS.map(pool),
  "};",
  "",
].join("\n");
if (process.argv.includes("--check")) {
  if (readFileSync(OUT, "utf8") !== source) throw new Error(`Rebuild ${OUT}`);
} else writeFileSync(OUT, source);
