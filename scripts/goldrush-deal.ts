/**
 * Builds Gold Rush's deal (goldrushRev 1): GR_DEAL_SIZE seeds a level, each proved by the oracle
 * (scripts/goldrush-oracle.ts) to score exactly 200 through the server replay at that level, written to
 * src/lib/duel/goldrushDeal.server.ts. Candidates come from a fixed stream, so a rebuild writes the same file.
 *
 *   bun scripts/goldrush-deal.ts           # write the file
 *   bun scripts/goldrush-deal.ts --check   # fail if the file differs from a rebuild
 */
import { readFileSync, writeFileSync } from "node:fs";
import { rngStep, rngValue } from "../src/lib/arcade/engine";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { goldrushOracleRun } from "./goldrush-oracle";

export const GR_DEAL_SIZE = 120;
const OUT = "src/lib/duel/goldrushDeal.server.ts";

function build(level: Level): { seeds: number[]; dropped: number } {
  let rng = 0x601d ^ (LEVELS.indexOf(level) * 0x1000193);
  const seeds: number[] = [];
  let dropped = 0;
  while (seeds.length < GR_DEAL_SIZE) {
    rng = rngStep(rng);
    const seed = rngValue(rng) & 0x7fffffff;
    const o = goldrushOracleRun(seed, level);
    if (o.result.score === 200 && !o.result.flagged) seeds.push(seed);
    else dropped += 1;
  }
  return { seeds, dropped };
}

const name = (l: Level) => `GOLDRUSH_DEAL_${l.toUpperCase()}`;
let text = `/**
 * Gold Rush's deal (goldrushRev 1, Dec 2026): ${GR_DEAL_SIZE} seeds a level, each proved by the oracle
 * (scripts/goldrush-oracle.ts) to score exactly 200 through the server replay at that level: every gem of all three
 * depths, no life lost, out by the ladder with the par lamp left. Built by \`bun scripts/goldrush-deal.ts\`;
 * goldrush-check re-proves every seed of every level. Rooms deal the level's list at [room seed % length].
 * Server-only.
 */
import type { Level } from "@/lib/levels/levels";
`;
for (const level of LEVELS) {
  const { seeds, dropped } = build(level);
  text += `\n/** ${level[0]!.toUpperCase()}${level.slice(1)}: ${seeds.length} seeds (${dropped} dropped). */\nexport const ${name(level)}: readonly number[] = [\n${seeds.map((s) => `  ${s},`).join("\n")}\n];\n`;
}
text += `
export const GOLDRUSH_DEALS: Readonly<Record<Level, readonly number[]>> = {
${LEVELS.map((l) => `  ${l}: ${name(l)},`).join("\n")}
};

/** The seed a room deals at a level: one of the level's proved seeds, picked by the room's own seed. */
export function goldrushDealSeed(roomSeed: number, level: Level): number {
  const list = GOLDRUSH_DEALS[level];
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
  console.log(`wrote ${OUT}`);
}
