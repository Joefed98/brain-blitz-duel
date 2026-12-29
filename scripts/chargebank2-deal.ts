/**
 * Builds Charge & Bank's bankRev 2 deal, src/lib/duel/chargebank2Deal.server.ts (22 Dec 2026): CHARGEBANK2_DEAL_SIZE seeds
 * a level, every one proved by the steady player (scripts/chargebank2-lib.ts: 50 ms late on every pulse, one pulse in
 * twelve missed, no planning ahead) to score exactly 200 through the server's own encode + replay path. A seed is dropped
 * when the steady player falls short, or when no hold between two real surges reaches CB2_TUNE.longHold (×6 out of reach).
 * Candidates come from the same fixed hash of 0, 1, 2, … as bankRev 1's (hashSeed).
 *
 *   bun scripts/chargebank2-deal.ts          # rebuild the file
 *   bun scripts/chargebank2-deal.ts --check  # prove the file is what this script builds, without writing
 */
import { readFileSync, writeFileSync } from "node:fs";
import { cb2Deal, cb2LongestHold, CB2_TUNE } from "../src/lib/arcade/chargebank2";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { hashSeed } from "./chargebank-lib";
import { steadyRun } from "./chargebank2-lib";

export const CHARGEBANK2_DEAL_SIZE = 300;
const FILE = new URL("../src/lib/duel/chargebank2Deal.server.ts", import.meta.url);

/** The steady player's stored score on `seed` at `level` through the server replay (−1 when the replay flags it). */
export function provedScore2(seed: number, level: Level): number {
  const r = steadyRun(seed, level).result;
  return r.flagged ? -1 : r.score;
}

export function buildDeals2(): Record<Level, { seeds: number[]; dropped: number }> {
  const out = {} as Record<Level, { seeds: number[]; dropped: number }>;
  for (const level of LEVELS) {
    const seeds: number[] = [];
    let dropped = 0;
    for (let n = 0; seeds.length < CHARGEBANK2_DEAL_SIZE; n++) {
      const seed = hashSeed(n);
      if (cb2LongestHold(cb2Deal(seed, level).cycles) >= CB2_TUNE.longHold && provedScore2(seed, level) === 200) seeds.push(seed);
      else dropped++;
    }
    out[level] = { seeds, dropped };
  }
  return out;
}

export function dealText2(deals: Record<Level, { seeds: number[]; dropped: number }>): string {
  const list = (level: Level) => deals[level].seeds.map((s) => `    ${s},`).join("\n");
  const drops = LEVELS.map((l) => `${l} ${deals[l].dropped} of ${deals[l].dropped + CHARGEBANK2_DEAL_SIZE}`).join(", ");
  return `/**
 * Charge & Bank's deal (bankRev 2, 22 Dec 2026): ${CHARGEBANK2_DEAL_SIZE} seeds a level, each proved by the steady player
 * (scripts/chargebank2-lib.ts) to score exactly 200 through the server replay at that level. Built by
 * \`bun scripts/chargebank2-deal.ts\` (candidates dropped: ${drops}); chargebank2-check re-proves them.
 * bankRev 1's seeds stay in chargebankDeal.server.ts for its own checks; new rounds are dealt from here.
 */
import type { Level } from "@/lib/levels/levels";
import { stampLevel } from "@/lib/levels/levels";
import { BANK_REV_PULSE } from "@/lib/arcade/chargebank2";
import type { ChargebankPuzzleData } from "./chargebank";
import { generateChargebank } from "./chargebankDeal.server";
import { dealPinned } from "./dealEra";

export const CHARGEBANK2_DEALS: Readonly<Record<Level, readonly number[]>> = {
${LEVELS.map((l) => `  ${l}: [\n${list(l)}\n  ],`).join("\n")}
};

/** The stored puzzle for a room seed at a level (\`level\` only off Normal). */
export function generateChargebank2(roomSeed: number, level: Level = "normal"): ChargebankPuzzleData {
  if (dealPinned("joulzPreDec22")) return generateChargebank(roomSeed, level);
  const list = CHARGEBANK2_DEALS[level];
  return stampLevel<ChargebankPuzzleData>({ type: "chargebank", seed: list[(roomSeed >>> 0) % list.length]!, bankRev: BANK_REV_PULSE }, level);
}
`;
}

if (import.meta.main) {
  const deals = buildDeals2();
  const text = dealText2(deals);
  if (process.argv.includes("--check")) {
    const same = readFileSync(FILE, "utf8") === text;
    console.log(same ? "PASS chargebank2-deal: the file is what this script builds" : "FAIL chargebank2-deal: the file differs from this script's build");
    process.exit(same ? 0 : 1);
  }
  writeFileSync(FILE, text);
  console.log(`wrote ${CHARGEBANK2_DEAL_SIZE} seeds a level (dropped: ${LEVELS.map((l) => `${l} ${deals[l].dropped}`).join(", ")})`);
}
