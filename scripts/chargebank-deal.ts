/**
 * Builds Charge & Bank's deal, src/lib/duel/chargebankDeal.server.ts (bankRev 1): CHARGEBANK_DEAL_SIZE seeds a level,
 * every one proved by the oracle (scripts/chargebank-oracle.ts) to score exactly 200 through the server's own encode +
 * replay path at that level. Candidate seeds come from a fixed hash of 0, 1, 2, … (hashSeed); a seed the oracle cannot
 * take to 200 is dropped (its warnings never let a deposit reach Biggest deposit's full figure, or too few banked).
 *
 *   bun scripts/chargebank-deal.ts          # rebuild the file
 *   bun scripts/chargebank-deal.ts --check  # prove the file is what this script builds, without writing
 */
import { readFileSync, writeFileSync } from "node:fs";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { chargebankOracleRun } from "./chargebank-oracle";
import { hashSeed } from "./chargebank-lib";

export const CHARGEBANK_DEAL_SIZE = 300;
const FILE = new URL("../src/lib/duel/chargebankDeal.server.ts", import.meta.url);

/** The oracle's stored score on `seed` at `level` through the server replay (−1 when the replay flags it). */
export function provedScore(seed: number, level: Level): number {
  const r = chargebankOracleRun(seed, level).result;
  return r.flagged ? -1 : r.score;
}

/** Each level's seeds and how many candidates it dropped. */
export function buildDeals(): Record<Level, { seeds: number[]; dropped: number }> {
  const out = {} as Record<Level, { seeds: number[]; dropped: number }>;
  for (const level of LEVELS) {
    const seeds: number[] = [];
    let dropped = 0;
    for (let n = 0; seeds.length < CHARGEBANK_DEAL_SIZE; n++) {
      const seed = hashSeed(n);
      if (provedScore(seed, level) === 200) seeds.push(seed);
      else dropped++;
    }
    out[level] = { seeds, dropped };
  }
  return out;
}

export function dealText(deals: Record<Level, { seeds: number[]; dropped: number }>): string {
  const list = (level: Level) => deals[level].seeds.map((s) => `    ${s},`).join("\n");
  const drops = LEVELS.map((l) => `${l} ${deals[l].dropped} of ${deals[l].dropped + CHARGEBANK_DEAL_SIZE}`).join(", ");
  return `/**
 * Charge & Bank's deal (bankRev 1, Dec 2026): ${CHARGEBANK_DEAL_SIZE} seeds a level, each proved by the oracle
 * (scripts/chargebank-oracle.ts) to score exactly 200 through the server replay at that level. Built by
 * \`bun scripts/chargebank-deal.ts\` (candidates dropped: ${drops}); chargebank-check re-proves them.
 * Rooms would deal CHARGEBANK_DEALS[level][room seed % length] (the second half wires it in).
 */
import type { Level } from "@/lib/levels/levels";
import { BANK_REV } from "@/lib/arcade/chargebank";
import { stampLevel } from "@/lib/levels/levels";
import type { ChargebankPuzzleData } from "./chargebank";

export const CHARGEBANK_DEALS: Readonly<Record<Level, readonly number[]>> = {
${LEVELS.map((l) => `  ${l}: [\n${list(l)}\n  ],`).join("\n")}
};

/** The proved seed a room deals for its own random seed at a level. */
export function chargebankDealSeed(roomSeed: number, level: Level = "normal"): number {
  const list = CHARGEBANK_DEALS[level];
  return list[(roomSeed >>> 0) % list.length]!;
}

/** The stored puzzle for a room seed at a level (\`level\` only off Normal). */
export function generateChargebank(roomSeed: number, level: Level = "normal"): ChargebankPuzzleData {
  return stampLevel<ChargebankPuzzleData>({ type: "chargebank", seed: chargebankDealSeed(roomSeed, level), bankRev: BANK_REV }, level);
}
`;
}

if (import.meta.main) {
  const deals = buildDeals();
  const text = dealText(deals);
  if (process.argv.includes("--check")) {
    const same = readFileSync(FILE, "utf8") === text;
    console.log(same ? "PASS chargebank-deal: the file is what this script builds" : "FAIL chargebank-deal: the file differs from this script's build");
    process.exit(same ? 0 : 1);
  }
  writeFileSync(FILE, text);
  console.log(`wrote ${CHARGEBANK_DEAL_SIZE} seeds a level (dropped: ${LEVELS.map((l) => `${l} ${deals[l].dropped}`).join(", ")})`);
}
