/** Builds Iron Wall's bastionRev 10 deal (feel-deal-lib.ts): bun scripts/bastion-armour-deal.ts. The same proof bastionRev 8 and 9 keep: the paced proof run destroys the whole force with the base untouched for exactly 200 through the server. */
import { BASTION_REV_ARMOUR } from "../src/lib/arcade/bastionValley";
import { valleyGraded } from "./bastion-valley-deal";
import { PROOF_HANDS, valleyRun } from "./bastion-valley-oracle";
import { buildFeelDeal } from "./feel-deal-lib";

export const BASTION10_WITNESS = "scripts/fixtures/bastion10-deal-witness.json.gz";
if (import.meta.main) {
  await buildFeelDeal({
    script: import.meta.path,
    name: "Iron Wall",
    constant: "BASTION10_DEALS",
    fn: "bastion10DealSeed",
    stamp: "bastionRev 10",
    salt: 0x4b3a,
    out: "src/lib/duel/bastionDeal10.server.ts",
    witness: BASTION10_WITNESS,
    prover: "scripts/bastion-valley-oracle.ts",
    prove: (seed, level) => {
      const { events } = valleyRun(seed, level, PROOF_HANDS, () => 0.5, BASTION_REV_ARMOUR);
      const g = valleyGraded(seed, level, events, BASTION_REV_ARMOUR);
      return g.score === 200 && !g.flagged ? events : null;
    },
  });
}
