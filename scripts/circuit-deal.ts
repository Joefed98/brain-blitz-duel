/**
 * Builds Circuit Duel's deal, src/lib/duel/circuitDeal.server.ts (circuitRev 1; docs/arcade-standard/circuit.md): one
 * list of CIRCUIT_DEAL_SIZE seeds per level, each proved by the oracle (scripts/circuit-oracle.ts) to score exactly 200
 * through the server's own encode + replay path. Seeds come from a fixed hash of 0, 1, 2, … (a stream per level); a seed
 * the oracle can't take to 200 is dropped and counted.
 *
 *   bun scripts/circuit-deal.ts          # rebuild the file
 *   bun scripts/circuit-deal.ts --check  # prove the file is what this script builds, without writing
 */
import { readFileSync, writeFileSync } from "node:fs";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { circuitOracleRun } from "./circuit-oracle";

export const CIRCUIT_DEAL_SIZE = 150;
const FILE = new URL("../src/lib/duel/circuitDeal.server.ts", import.meta.url);
const STREAM: Readonly<Record<Level, number>> = { easy: 1_000_000, normal: 0, hard: 2_000_000, expert: 3_000_000 };

export function circuitHashSeed(n: number): number {
  let x = (n + 1) * 0x9e3779b1;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  x ^= x >>> 16;
  return ((x >>> 0) % 0x7ffffffe) + 1;
}

/** The oracle's stored score on `seed` at `level` through the server replay (−1 when the replay flags it). */
export function circuitProvedScore(seed: number, level: Level): number {
  const r = circuitOracleRun(seed, level).result;
  return r.flagged ? -1 : r.score;
}

const NAME: Readonly<Record<Level, string>> = { easy: "CIRCUIT_DEAL_EASY", normal: "CIRCUIT_DEAL_NORMAL", hard: "CIRCUIT_DEAL_HARD", expert: "CIRCUIT_DEAL_EXPERT" };

if (import.meta.main) {
  const blocks: string[] = [];
  const notes: string[] = [];
  for (const level of LEVELS) {
    const seeds: number[] = [];
    let dropped = 0;
    for (let n = 0; seeds.length < CIRCUIT_DEAL_SIZE; n++) {
      const seed = circuitHashSeed(STREAM[level] + n);
      if (circuitProvedScore(seed, level) === 200) seeds.push(seed);
      else dropped++;
    }
    notes.push(`${level} ${dropped} dropped of ${CIRCUIT_DEAL_SIZE + dropped}`);
    blocks.push(`/** ${level[0]!.toUpperCase()}${level.slice(1)}: ${CIRCUIT_DEAL_SIZE} seeds (${dropped} dropped). */
export const ${NAME[level]}: readonly number[] = [
${seeds.map((s) => `  ${s},`).join("\n")}
];`);
    if (!process.argv.includes("--quiet")) console.log(`${level}: ${seeds.length} seeds, ${dropped} dropped`);
  }
  const text = `/**
 * Circuit Duel's deal (circuitRev 1, Dec 2026; docs/arcade-standard/circuit.md): ${CIRCUIT_DEAL_SIZE} seeds a level, each proved by the
 * oracle (scripts/circuit-oracle.ts) to score exactly 200 through the server replay at its level. Built by
 * \`bun scripts/circuit-deal.ts\` (${notes.join("; ")}); circuit-check re-proves them. Rooms would deal
 * the level's list[room seed % length] (the second half wires it in).
 */
import type { Level } from "@/lib/levels/levels";

${blocks.join("\n\n")}

export const CIRCUIT_DEALS: Readonly<Record<Level, readonly number[]>> = {
  easy: CIRCUIT_DEAL_EASY,
  normal: CIRCUIT_DEAL_NORMAL,
  hard: CIRCUIT_DEAL_HARD,
  expert: CIRCUIT_DEAL_EXPERT,
};

/** The proved seed a room deals at a level for its own random seed. */
export function circuitDealSeed(roomSeed: number, level: Level = "normal"): number {
  const list = CIRCUIT_DEALS[level];
  return list[(roomSeed >>> 0) % list.length]!;
}
`;
  if (process.argv.includes("--check")) {
    const same = readFileSync(FILE, "utf8") === text;
    console.log(same ? "PASS circuit-deal: the file is what this script builds" : "FAIL circuit-deal: the file differs from this script's build");
    process.exit(same ? 0 : 1);
  }
  writeFileSync(FILE, text);
  console.log(`wrote ${CIRCUIT_DEAL_SIZE} seeds a level (${notes.join("; ")})`);
}
