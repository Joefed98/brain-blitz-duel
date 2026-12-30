/** Builds Grappler's swingRev 23 deal (feel-deal-lib.ts): bun scripts/swing-flow-deal.ts. The same proof swingRev 21's deal keeps: a way on from a standstill on every ring, every shortcut quicker, and a clean paced run 90 ticks inside the target for exactly 200 through the server. */
import { SWING_FLOW_LEVELS, SWING_REV_FLOW, swingRaceInit } from "../src/lib/arcade/swingRace";
import { buildFeelDeal } from "./feel-deal-lib";
import { restProved, SHORTCUT_SAVES, SWING_RACE_SPARE, swingRaceProof } from "./swing-race-deal";
import { shortcutSaves, swingRacePlan } from "./swing-race-oracle";

export const SWING23_WITNESS = "scripts/fixtures/swing23-deal-witness.json.gz";
if (import.meta.main) {
  await buildFeelDeal({
    script: import.meta.path,
    name: "Grappler",
    constant: "SWING23_DEALS",
    fn: "swing23DealSeed",
    stamp: "swingRev 23",
    salt: 0x5317,
    out: "src/lib/duel/swingDeal23.server.ts",
    witness: SWING23_WITNESS,
    prover: "scripts/swing-race-oracle.ts",
    prove: (seed, level) => {
      const s = swingRaceInit(seed, level, SWING_REV_FLOW);
      if (!restProved(s) || !s.race.low.every((r) => shortcutSaves(s, r) >= SHORTCUT_SAVES)) return null;
      const plan = swingRacePlan(s);
      if (plan.finish === null || plan.finish > SWING_FLOW_LEVELS[level].target - SWING_RACE_SPARE) return null;
      const g = swingRaceProof(seed, level, plan.events, SWING_REV_FLOW);
      return g.score === 200 && !g.flagged && g.state.race.falls === 0 && (g.state.caught ?? 0) === 0 ? plan.events : null;
    },
  });
}
