/** Builds Charge & Bank's bankRev 3 deal (feel-deal-lib.ts): bun scripts/chargebank3-deal.ts. Proved by the steady player (chargebank2-lib.ts: 50 ms late on every ring, one ring in twelve missed). */
import { BANK_REV_BEAT, cb2Deal, cb2LongestHold, CB2_TUNE } from "../src/lib/arcade/chargebank2";
import { steadyRun } from "./chargebank2-lib";
import { buildFeelDeal } from "./feel-deal-lib";

export const CHARGEBANK3_WITNESS = "scripts/fixtures/chargebank3-deal-witness.json.gz";
if (import.meta.main) {
  await buildFeelDeal({
    script: import.meta.path, name: "Charge & Bank", constant: "CHARGEBANK3_DEALS", fn: "chargebank3DealSeed", stamp: "bankRev 3", salt: 0x0cb3, out: "src/lib/duel/chargebank3Deal.server.ts", witness: CHARGEBANK3_WITNESS, prover: "scripts/chargebank2-lib.ts",
    prove: (seed, level) => {
      if (cb2LongestHold(cb2Deal(seed, level, BANK_REV_BEAT).cycles) < CB2_TUNE.longHold) return null;
      const r = steadyRun(seed, level, BANK_REV_BEAT);
      return !r.result.flagged && r.result.score === 200 ? r.events : null;
    },
  });
}
