/**
 * Builds Moon Climb's proved deal on ricoRev 10 (the bigger Captain, 24 Dec 2026): src/lib/duel/moonDealV10.server.ts.
 *
 *   bun scripts/moon-hero-deal.ts [--check]
 */
import { MOON_RACE_LEVELS, MOON_REV_HERO } from "../src/lib/arcade/moonRace";
import { dealCandidates, runDealScript, type ActionLevel } from "./action-gameplay-lib";
import { MOON_RACE_SPARE, moonRaceProof, moonRaceWhole } from "./moon-race-deal";
import { moonRacePlan } from "./moon-race-oracle";

/** Whether a seed's tower is proved with the bigger body: the same proof ricoRev 9's deal keeps. */
export function moonHeroProved(seed: number, level: ActionLevel): boolean {
  if (!moonRaceWhole(seed, level, MOON_REV_HERO)) return false;
  const plan = moonRacePlan(seed, level, 40, 12, MOON_REV_HERO);
  if (plan.finish === null || plan.finish > MOON_RACE_LEVELS[level].target - MOON_RACE_SPARE) return false;
  const g = moonRaceProof(seed, level, plan.events, MOON_REV_HERO);
  return g.score === 200 && !g.flagged && g.state.hits === 0;
}
if (import.meta.main)
  runDealScript({
    file: "src/lib/duel/moonDealV10.server.ts",
    doc: `Moon Climb's proved deal on ricoRev 10 (the bigger Captain, 24 Dec 2026; built by \`bun scripts/moon-hero-deal.ts\`, do\n * not edit): for each level, the seeds whose tower has every surface, a ledge, a lantern and a shuriken, and on which, with\n * the bigger body, a thumb-paced run reaches the summit ${MOON_RACE_SPARE} ticks or more inside the target for exactly 200 through the\n * server's grade.`,
    name: "MOON_V10_DEAL",
    pick: "moonDealSeedV10",
    candidates: dealCandidates(320, 0x4d43),
    max: 200,
    keep: (level, seed) => moonHeroProved(seed, level),
  });
