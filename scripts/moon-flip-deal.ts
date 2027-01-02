/** Builds Moon Climb's ricoRev 11 deal (feel-deal-lib.ts): bun scripts/moon-flip-deal.ts. The same proof ricoRev 9 and 10's deals keep: every surface on the tower and a clean, thumb-paced climb 90 ticks inside the target. */
import { MOON_RACE_LEVELS, MOON_REV_FLIP } from "../src/lib/arcade/moonRace";
import { buildFeelDeal } from "./feel-deal-lib";
import { MOON_RACE_SPARE, moonRaceProof, moonRaceWhole } from "./moon-race-deal";
import { moonRacePlan } from "./moon-race-oracle";

export const MOON11_WITNESS = "scripts/fixtures/moon11-deal-witness.json.gz";
if (import.meta.main) {
  await buildFeelDeal({
    script: import.meta.path, name: "Moon Climb", constant: "MOON11_DEALS", fn: "moon11DealSeed", stamp: "ricoRev 11", salt: 0x4d11, out: "src/lib/duel/moonDeal11.server.ts", witness: MOON11_WITNESS, prover: "scripts/moon-race-oracle.ts",
    prove: (seed, level) => {
      if (!moonRaceWhole(seed, level, MOON_REV_FLIP)) return null;
      const plan = moonRacePlan(seed, level, 40, 12, MOON_REV_FLIP);
      if (plan.finish === null || plan.finish > MOON_RACE_LEVELS[level].target - MOON_RACE_SPARE) return null;
      const g = moonRaceProof(seed, level, plan.events, MOON_REV_FLIP);
      return g.score === 200 && !g.flagged && g.state.hits === 0 ? plan.events : null;
    },
  });
}
