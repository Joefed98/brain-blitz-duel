/** Builds Iron Wall's bastionRev 9 deal (feel-deal-lib.ts): bun scripts/bastion-parts-deal.ts. The same proof bastionRev 8's deal keeps: the paced proof run destroys the whole force with the base untouched for exactly 200 through the server. */
import { BASTION_REV_PARTS } from "../src/lib/arcade/bastionValley";
import { valleyGraded } from "./bastion-valley-deal";
import { PROOF_HANDS, valleyRun } from "./bastion-valley-oracle";
import { buildFeelDeal } from "./feel-deal-lib";

export const BASTION9_WITNESS = "scripts/fixtures/bastion9-deal-witness.json.gz";
if (import.meta.main) {
  await buildFeelDeal({
    script: import.meta.path,
    name: "Iron Wall",
    constant: "BASTION9_DEALS",
    fn: "bastion9DealSeed",
    stamp: "bastionRev 9",
    salt: 0x4b39,
    out: "src/lib/duel/bastionDeal9.server.ts",
    witness: BASTION9_WITNESS,
    prover: "scripts/bastion-valley-oracle.ts",
    prove: (seed, level) => {
      const { events } = valleyRun(seed, level, PROOF_HANDS, () => 0.5, BASTION_REV_PARTS);
      const g = valleyGraded(seed, level, events, BASTION_REV_PARTS);
      return g.score === 200 && !g.flagged ? events : null;
    },
  });
}
