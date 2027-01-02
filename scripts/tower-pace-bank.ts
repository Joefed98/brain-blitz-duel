/**
 * Hanoi's Expert boards on the level pace (paceRev 1, 2 Jan 2027): twelve rings as before with a shorter best route, so a
 * good player can finish inside the clock. Built as towerRev 2's bank is (scripts/tower-scatter-bank.ts, the full search over
 * all 4^12 spreads), keeping only starts whose opening fits towerRev 3's rule.
 *
 *   bun scripts/tower-pace-bank.ts           write src/lib/duel/agreed/towerPaceBank.server.ts
 *   bun scripts/tower-pace-bank.ts --check   fail unless a fresh build matches the file
 */
import { readFileSync, writeFileSync } from "node:fs";
import { TOWER_AGREED, TOWER_PACE_EXPERT, towerOpeningFits } from "../src/lib/duel/agreed/tower";
import { towerOpening } from "../src/lib/duel/agreed/towerOpening";
import { buildScatterBank } from "./tower-scatter-bank";
import { fullScatterTable } from "./tower-scatter-lib";

const OUT = "src/lib/duel/agreed/towerPaceBank.server.ts";
const table = fullScatterTable(12);
const entries = buildScatterBank(table, TOWER_PACE_EXPERT, (code) => towerOpeningFits(towerOpening(code, 12, (c) => table[c]!), TOWER_AGREED.openings.expert));
const source = `/** Written by scripts/tower-pace-bank.ts: posts of rings 1…12 in the gold post's frame, the fewest moves, one shortest route. Do not edit. */\nexport const TOWER_PACE_BANK: readonly string[] = [\n${entries.map((e) => `  "${e}",`).join("\n")}\n];\n`;
if (process.argv.includes("--check")) {
  const same = readFileSync(OUT, "utf8") === source;
  console.log(same ? `PASS tower-pace-bank: ${entries.length} starts rebuilt` : `FAIL tower-pace-bank: ${OUT} differs from a fresh build`);
  process.exit(same ? 0 : 1);
}
writeFileSync(OUT, source);
console.log(`wrote ${OUT}: ${entries.length} starts`);
