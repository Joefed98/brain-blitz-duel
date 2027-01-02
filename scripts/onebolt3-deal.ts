/** Builds One Bolt's boltRev 3 deal (feel-deal-lib.ts): bun scripts/onebolt3-deal.ts */
import { buildFeelDeal } from "./feel-deal-lib";
import { proveRun2 } from "./onebolt2-lib";

export const ONEBOLT3_WITNESS = "scripts/fixtures/onebolt3-deal-witness.json.gz";
if (import.meta.main) {
  await buildFeelDeal({
    script: import.meta.path, name: "One Bolt", constant: "ONEBOLT3_DEALS", fn: "onebolt3DealSeed", stamp: "boltRev 3", salt: 0x0c27, out: "src/lib/duel/oneboltDeal3.server.ts", witness: ONEBOLT3_WITNESS, prover: "scripts/onebolt2-lib.ts",
    date: "2 Jan 2027", check: "arcade-difficulty-check",
    prove: (seed, level) => {
      const r = proveRun2(seed, level, 3);
      return r && !r.result.flagged && r.result.score === 200 ? r.events : null;
    },
  });
}
