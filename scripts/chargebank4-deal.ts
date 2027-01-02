/** Builds Charge & Bank's bankRev 4 deal (feel-deal-lib.ts): bun scripts/chargebank4-deal.ts. Proved by the best line on the deal (cb4Best), press by press. */
import { bestRun4 } from "./chargebank4-lib";
import { buildFeelDeal } from "./feel-deal-lib";

export const CHARGEBANK4_WITNESS = "scripts/fixtures/chargebank4-deal-witness.json.gz";
if (import.meta.main) {
  await buildFeelDeal({
    script: import.meta.path, name: "Charge & Bank", constant: "CHARGEBANK4_DEALS", fn: "chargebank4DealSeed", stamp: "bankRev 4", date: "1 Jan 2027", check: "chargebank4-check", salt: 0x0cb4,
    out: "src/lib/duel/chargebank4Deal.server.ts", witness: CHARGEBANK4_WITNESS, prover: "the deal's best line (cb4Best)",
    prove: (seed, level) => {
      const { events, result } = bestRun4(seed, level);
      return !result.flagged && result.score === 200 ? events : null;
    },
  });
}
