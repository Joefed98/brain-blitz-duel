/**
 * Builds Night Shift's deal, src/lib/duel/nightshiftDeal.server.ts (shiftRev 1): NIGHTSHIFT_DEAL_SIZE seeds a level, every
 * one proved by the oracle (scripts/nightshift-oracle.ts) to clear all three floors unseen and score exactly 200 through
 * the server's own encode + replay path at that level. Candidate seeds come from a fixed hash of 0, 1, 2, … (hashSeed).
 * (The sim already builds only floors its search proves can be cleared unseen; this is the proof through the replay.)
 *
 *   bun scripts/nightshift-deal.ts          # rebuild the file
 *   bun scripts/nightshift-deal.ts --check  # prove the file is what this script builds, without writing
 */
import { readFileSync, writeFileSync } from "node:fs";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { nightshiftOracleRun } from "./nightshift-oracle";
import { hashSeed } from "./nightshift-lib";

export const NIGHTSHIFT_DEAL_SIZE = 200;
const FILE = new URL("../src/lib/duel/nightshiftDeal.server.ts", import.meta.url);

/** The oracle's stored score on `seed` at `level` through the server replay (−1 when flagged or seen). */
export function provedScore(seed: number, level: Level): number {
  const r = nightshiftOracleRun(seed, level).result;
  return r.flagged || r.seen > 0 || r.floors !== 3 ? -1 : r.score;
}

export function buildDeals(): Record<Level, { seeds: number[]; dropped: number }> {
  const out = {} as Record<Level, { seeds: number[]; dropped: number }>;
  for (const level of LEVELS) {
    const seeds: number[] = [];
    let dropped = 0;
    for (let n = 0; seeds.length < NIGHTSHIFT_DEAL_SIZE; n++) {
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
  const drops = LEVELS.map((l) => `${l} ${deals[l].dropped} of ${deals[l].dropped + NIGHTSHIFT_DEAL_SIZE}`).join(", ");
  return `/**
 * Night Shift's deal (shiftRev 1, Dec 2026): ${NIGHTSHIFT_DEAL_SIZE} seeds a level, each proved by the oracle
 * (scripts/nightshift-oracle.ts) to clear all three floors unseen and score exactly 200 through the server replay at that
 * level. Built by \`bun scripts/nightshift-deal.ts\` (candidates dropped: ${drops}); nightshift-check re-proves them.
 * Rooms would deal NIGHTSHIFT_DEALS[level][room seed % length] (the second half wires it in).
 */
import type { Level } from "@/lib/levels/levels";
import { SHIFT_REV } from "@/lib/arcade/nightshift";
import type { NightshiftPuzzleData } from "./nightshift";

export const NIGHTSHIFT_DEALS: Readonly<Record<Level, readonly number[]>> = {
${LEVELS.map((l) => `  ${l}: [\n${list(l)}\n  ],`).join("\n")}
};

/** The proved seed a room deals for its own random seed at a level. */
export function nightshiftDealSeed(roomSeed: number, level: Level = "normal"): number {
  const list = NIGHTSHIFT_DEALS[level];
  return list[((roomSeed % list.length) + list.length) % list.length]!;
}

/** The stored puzzle for a room seed at a level (no level field at Normal). */
export function generateNightshift(roomSeed: number, level: Level = "normal"): NightshiftPuzzleData {
  return { type: "nightshift", seed: nightshiftDealSeed(roomSeed, level), shiftRev: SHIFT_REV, ...(level !== "normal" ? { level } : {}) };
}
`;
}

if (import.meta.main) {
  const text = dealText(buildDeals());
  if (process.argv.includes("--check")) {
    const same = readFileSync(FILE, "utf8") === text;
    console.log(same ? "PASS nightshift-deal: the file is what the script builds" : "FAIL nightshift-deal: the file differs from what the script builds");
    process.exit(same ? 0 : 1);
  }
  writeFileSync(FILE, text);
  console.log("wrote", FILE.pathname);
}
