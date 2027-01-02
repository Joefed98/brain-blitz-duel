/** Builds All-Rounder's rounderRev 1 deal (feel-deal-lib.ts): bun scripts/allrounder-deal.ts */
import { buildFeelDeal } from "./feel-deal-lib";
import { proveRun } from "./allrounder-lib";

export const ALLROUNDER_WITNESS = "scripts/fixtures/allrounder-deal-witness.json.gz";
if (import.meta.main) {
  await buildFeelDeal({
    script: import.meta.path, name: "All-Rounder", constant: "ALLROUNDER_DEALS", fn: "allrounderDealSeed", stamp: "rounderRev 1", salt: 0xa110, out: "src/lib/duel/allrounderDeal.server.ts", witness: ALLROUNDER_WITNESS, prover: "scripts/allrounder-lib.ts",
    made: "2 Jan 2027", check: "allrounder-check",
    prove: (seed, level) => proveRun(seed, level)?.events ?? null,
  });
}
