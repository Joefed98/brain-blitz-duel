/** Builds One Bolt's boltRev 2 deal (feel-deal-lib.ts): bun scripts/onebolt2-deal.ts */
import { buildFeelDeal } from "./feel-deal-lib";
import { proveRun2 } from "./onebolt2-lib";

export const ONEBOLT2_WITNESS = "scripts/fixtures/onebolt2-deal-witness.json.gz";
if (import.meta.main) {
  await buildFeelDeal({
    script: import.meta.path, name: "One Bolt", constant: "ONEBOLT2_DEALS", fn: "onebolt2DealSeed", stamp: "boltRev 2", salt: 0x0b27, out: "src/lib/duel/oneboltDeal2.server.ts", witness: ONEBOLT2_WITNESS, prover: "scripts/onebolt2-lib.ts",
    prove: (seed, level) => {
      const r = proveRun2(seed, level);
      return r && !r.result.flagged && r.result.score === 200 ? r.events : null;
    },
  });
}
