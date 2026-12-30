/** Builds Roofbound's flipRev 18 deal (feel-deal-lib.ts): bun scripts/flip-steady-deal.ts. The same proof flipRev 17's deal keeps: every gate clean and every gold at a thumb's pace, the safe way clean too, a way on after any crash, and exactly 200 through the server. */
import { CV, CVP, FLIP_REV_STEADY } from "../src/lib/arcade/flipCave";
import { buildFeelDeal } from "./feel-deal-lib";
import { CAVE_BEAT, CAVE_ROOM } from "./flip-cave-deal";
import { caveSolve } from "./flip-cave-oracle";
import { pairsForgive, pairsProof } from "./flip-pairs-deal";

export const FLIP18_WITNESS = "scripts/fixtures/flip18-deal-witness.json.gz";
if (import.meta.main) {
  await buildFeelDeal({
    script: import.meta.path,
    name: "Roofbound",
    constant: "FLIP18_DEALS",
    fn: "flip18DealSeed",
    stamp: "flipRev 18",
    salt: 0x4612,
    out: "src/lib/duel/flipDeal18.server.ts",
    witness: FLIP18_WITNESS,
    prover: "scripts/flip-cave-oracle.ts",
    prove: (seed, level) => {
      const plan = caveSolve(seed, level, () => true, FLIP_REV_STEADY);
      if (!plan || plan.least < CAVE_ROOM[level] || !pairsForgive(seed, level, FLIP_REV_STEADY)) return null;
      if (plan.events.some((e, i) => i > 0 && e.t - plan.events[i - 1]!.t < CAVE_BEAT)) return null;
      const safe = caveSolve(seed, level, () => false, FLIP_REV_STEADY);
      if (!safe || safe.least < CAVE_ROOM[level]) return null;
      const g = pairsProof(seed, level, plan.events, FLIP_REV_STEADY);
      return g.score === 200 && !g.flagged && g.state.cave.clean === CV.gates && g.state.cave.golds === CVP.golds ? plan.events : null;
    },
  });
}
