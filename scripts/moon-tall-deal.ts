/** Builds Moon Climb's ricoRev 12 deal (feel-deal-lib.ts): FEEL_JOBS=2 bun scripts/moon-tall-deal.ts. The same proof as ricoRev 9 to 11's: every surface on the tower and a clean, thumb-paced climb 90 ticks inside the target. */
import { MOON_REV_TALL, MOON_TALL_LEVELS } from "../src/lib/arcade/moonRace";
import { buildFeelDeal } from "./feel-deal-lib";
import { MOON_RACE_SPARE, moonRaceProof, moonRaceWhole } from "./moon-race-deal";
import { moonRacePlan } from "./moon-race-oracle";

export const MOON12_WITNESS = "scripts/fixtures/moon12-deal-witness.json.gz";
if (import.meta.main) {
  await buildFeelDeal({
    script: import.meta.path, name: "Moon Climb", constant: "MOON12_DEALS", fn: "moon12DealSeed", stamp: "ricoRev 12", salt: 0x4d12, out: "src/lib/duel/moonDeal12.server.ts", witness: MOON12_WITNESS, prover: "scripts/moon-race-oracle.ts",
    made: "2 Jan 2027", check: "moon-tall-check",
    prove: (seed, level) => {
      if (!moonRaceWhole(seed, level, MOON_REV_TALL)) return null;
      for (const keep of [12, 32]) {
        const plan = moonRacePlan(seed, level, keep, 12, MOON_REV_TALL);
        if (plan.finish === null || plan.finish > MOON_TALL_LEVELS[level].target - MOON_RACE_SPARE) continue;
        const g = moonRaceProof(seed, level, plan.events, MOON_REV_TALL);
        if (g.score === 200 && !g.flagged && g.state.hits === 0) return plan.events;
      }
      return null;
    },
  });
}
