/**
 * Builds Bonk's proved level deals on whackRev 7's portrait lawns (the Speed redesign, 14 Dec 2026), as D3's
 * d3-speed-deal.ts built them for the square lawns: for each level, candidate seeds the limits proof player
 * (d3-speed-oracles.ts: 0.25 s to react, 0.15 s to move) takes to exactly 200 through the server's own grade, on the level's
 * dealt puzzle (whackRev 7) with the seed in its place. Writes src/lib/duel/whackLawnDeals.server.ts (do not edit by hand).
 *
 *   bun scripts/whack-lawn-deal.ts [--check] [--candidates=160]      (--check rebuilds and compares, byte for byte)
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dealAt } from "./level-tune";
import { proofScore } from "./d3-speed-oracles";
import { candidateSeed } from "./d3-speed-deal";
import type { PuzzleData } from "../src/lib/duel/types";
import { WHACK_REV_LAWN } from "../src/lib/arcade/whack";

export const WHACK_LAWN_DEALS_FILE = "src/lib/duel/whackLawnDeals.server.ts";
const LEVELS = ["easy", "hard", "expert"] as const;

export function buildLawnDeals(candidates: number): string {
  const rows: string[] = [];
  const kept: string[] = [];
  for (const level of LEVELS) {
    const base = dealAt("whack", level, 0) as PuzzleData & { whackRev?: number };
    if (base.whackRev !== WHACK_REV_LAWN) throw new Error(`whack ${level}: deals whackRev ${base.whackRev}, not ${WHACK_REV_LAWN}`);
    const seeds: number[] = [];
    for (let n = 0; n < candidates; n++) {
      const seed = candidateSeed("whack-lawn", level, n);
      if (proofScore({ ...base, seed } as PuzzleData).score >= 200) seeds.push(seed);
    }
    rows.push(`  ${level}: [${seeds.join(",")}],`);
    kept.push(`${level} ${seeds.length}`);
  }
  return `/**
 * Bonk's proved level deals on whackRev 7's portrait lawns (the Speed redesign, 14 Dec 2026; built by
 * \`bun scripts/whack-lawn-deal.ts\`, do not edit): for each level, the seeds on which a person exactly at the human limits
 * (scripts/d3-speed-oracles.ts: 0.25 s to react, 0.15 s to move, no slip) scores 200 through the server's grade. Of
 * ${candidates} candidates kept: ${kept.join(", ")}. whackRev 6's level deals keep D3's lists (d3SpeedDeals.server.ts).
 */
export const WHACK_LAWN_DEALS: Readonly<Record<"easy" | "hard" | "expert", readonly number[]>> = {
${rows.join("\n")}
};

/** The seed a whackRev 7 level deal plays: one of the level's proved seeds, drawn by the deal's own index. */
export function whackLawnDealSeed(level: "easy" | "hard" | "expert", draw: number): number | null {
  const list = WHACK_LAWN_DEALS[level];
  if (!list.length) return null;
  const n = list.length;
  return list[((Math.trunc(draw) % n) + n) % n]!;
}
`;
}

if (import.meta.main) {
  const check = process.argv.includes("--check");
  const arg = process.argv.find((a) => a.startsWith("--candidates="));
  const text = buildLawnDeals(arg ? Number(arg.split("=")[1]) : 160);
  if (check) {
    const same = readFileSync(WHACK_LAWN_DEALS_FILE, "utf8") === text;
    console.log(same ? "whackLawnDeals.server.ts rebuilds byte for byte" : "FAIL: whackLawnDeals.server.ts differs from its rebuild");
    process.exit(same ? 0 : 1);
  }
  writeFileSync(WHACK_LAWN_DEALS_FILE, text);
  console.log(`wrote ${WHACK_LAWN_DEALS_FILE}`);
}
