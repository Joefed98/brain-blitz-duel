/**
 * Builds Touchdown's deal (touchdownRev 1): TD_DEAL_SIZE seeds a level, each proved by the oracle
 * (scripts/touchdown-oracle.ts) to score exactly 200 through the server replay at that level, written to
 * src/lib/duel/touchdownDeal.server.ts. Candidates come from a fixed stream, so a rebuild writes the same file.
 *
 *   bun scripts/touchdown-deal.ts           # write the file
 *   bun scripts/touchdown-deal.ts --check   # fail if the file differs from a rebuild
 */
import { readFileSync, writeFileSync } from "node:fs";
import { rngStep, rngValue } from "../src/lib/arcade/engine";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { touchdownOracleRun } from "./touchdown-oracle";

export const TD_DEAL_SIZE = 120;
const OUT = "src/lib/duel/touchdownDeal.server.ts";

function build(level: Level): { seeds: number[]; dropped: number } {
  let rng = 0x70d0 ^ (LEVELS.indexOf(level) * 0x1000193);
  const seeds: number[] = [];
  let dropped = 0;
  while (seeds.length < TD_DEAL_SIZE) {
    rng = rngStep(rng);
    const seed = rngValue(rng) & 0x7fffffff;
    const o = touchdownOracleRun(seed, level);
    if (o.result.score === 200 && !o.result.flagged && o.result.landedAll) seeds.push(seed);
    else dropped += 1;
  }
  return { seeds, dropped };
}

const t0 = performance.now();
const name = (l: Level) => `TOUCHDOWN_DEAL_${l.toUpperCase()}`;
let text = `/**
 * Touchdown's deal (touchdownRev 1, Dec 2026): ${TD_DEAL_SIZE} seeds a level, each proved by the oracle
 * (scripts/touchdown-oracle.ts) to score exactly 200 through the server replay at that level: every pad
 * of the run landed soft and central with the par fuel left. Built by \`bun scripts/touchdown-deal.ts\`;
 * touchdown-check re-proves every seed of every level. Rooms deal the level's list at [room seed % length].
 * Server-only.
 */
import type { Level } from "@/lib/levels/levels";
`;
for (const level of LEVELS) {
  const { seeds, dropped } = build(level);
  text += `\n/** ${level[0]!.toUpperCase()}${level.slice(1)}: ${seeds.length} seeds (${dropped} dropped). */\nexport const ${name(level)}: readonly number[] = [\n${seeds.map((s) => `  ${s},`).join("\n")}\n];\n`;
}
text += `
export const TOUCHDOWN_DEALS: Readonly<Record<Level, readonly number[]>> = {
${LEVELS.map((l) => `  ${l}: ${name(l)},`).join("\n")}
};

/** The seed a room deals at a level: one of the level's proved seeds, picked by the room's own seed. */
export function touchdownDealSeed(roomSeed: number, level: Level): number {
  const list = TOUCHDOWN_DEALS[level];
  return list[(roomSeed >>> 0) % list.length]!;
}
`;

if (process.argv.includes("--check")) {
  const now = readFileSync(OUT, "utf8");
  if (now !== text) {
    console.error(`FAIL ${OUT} differs from a rebuild`);
    process.exit(1);
  }
  console.log(`ok ${OUT} matches a rebuild`);
} else {
  writeFileSync(OUT, text);
  console.log(`wrote ${OUT} in ${Math.round(performance.now() - t0)} ms`);
}
