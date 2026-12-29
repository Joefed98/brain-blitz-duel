/**
 * Which entries of Hanoi's proved Expert bank (towerScatterBank.server.ts) open as the agreed rules ask (towerRev 3,
 * src/lib/duel/agreed/tower.ts), from the full search over all 4^12 spreads.
 *
 *   bun scripts/tower-openings.ts           write src/lib/duel/agreed/towerExpert.data.ts
 *   bun scripts/tower-openings.ts --check   fail unless the file matches
 */
import { readFileSync, writeFileSync } from "node:fs";
import { TOWER_AGREED, towerOpeningFits } from "../src/lib/duel/agreed/tower";
import { towerOpening } from "../src/lib/duel/agreed/towerOpening";
import { readScatterBankEntry } from "../src/lib/duel/towerScatter.server";
import { TOWER_SCATTER_EXPERT } from "../src/lib/duel/towerScatterBank.server";
import { fullScatterTable } from "./tower-scatter-lib";

const OUT = "src/lib/duel/agreed/towerExpert.data.ts";
const table = fullScatterTable(12);
const fits = TOWER_SCATTER_EXPERT.flatMap((e, i) => (towerOpeningFits(towerOpening(readScatterBankEntry(e).code, 12, (c) => table[c]!), TOWER_AGREED.openings.expert) ? [i] : []));
const lines: string[] = [];
for (let i = 0; i < fits.length; i += 20) lines.push(`  ${fits.slice(i, i + 20).join(", ")},`);
const source = `/** Written by scripts/tower-openings.ts: the Expert bank's entries whose opening fits TOWER_AGREED. Do not edit. */\nexport const TOWER_EXPERT_OPENINGS: readonly number[] = [\n${lines.join("\n")}\n];\n`;
if (process.argv.includes("--check")) {
  const same = readFileSync(OUT, "utf8") === source;
  console.log(same ? `PASS tower-openings: ${fits.length} of ${TOWER_SCATTER_EXPERT.length}` : "FAIL tower-openings: run bun scripts/tower-openings.ts");
  process.exit(same ? 0 : 1);
}
writeFileSync(OUT, source);
console.log(`wrote ${OUT}: ${fits.length} of ${TOWER_SCATTER_EXPERT.length}`);
