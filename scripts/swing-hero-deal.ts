/**
 * Builds Grappler's proved deal on swingRev 22 (the bigger Captain, 24 Dec 2026): src/lib/duel/swingDealV22.server.ts. Its
 * courses are swingRev 21's dealt ones, each proved again with the bigger body.
 *
 *   bun scripts/swing-hero-deal.ts [--check]
 */
import { SWING_RACE_LEVELS, SWING_REV_HERO, swingRaceInit } from "../src/lib/arcade/swingRace";
import { SWING_V21_DEAL } from "../src/lib/duel/swingDealV21.server";
import { ACTION_LEVELS, runDealScript, type ActionLevel } from "./action-gameplay-lib";
import { restProved, SHORTCUT_SAVES, SWING_RACE_SPARE, swingRaceProof } from "./swing-race-deal";
import { shortcutSaves, swingRacePlan } from "./swing-race-oracle";

/** Whether a seed's course is proved with the bigger body: the same proof swingRev 21's deal keeps. */
export function swingHeroProved(seed: number, level: ActionLevel): boolean {
  const s = swingRaceInit(seed, level, SWING_REV_HERO);
  if (!restProved(s) || !s.race.low.every((r) => shortcutSaves(s, r) >= SHORTCUT_SAVES)) return false;
  const plan = swingRacePlan(s);
  if (plan.finish === null || plan.finish > SWING_RACE_LEVELS[level].target - SWING_RACE_SPARE) return false;
  const g = swingRaceProof(seed, level, plan.events, SWING_REV_HERO);
  return g.score === 200 && !g.flagged && g.state.race.falls === 0 && (g.state.caught ?? 0) === 0;
}
if (import.meta.main)
  runDealScript({
    file: "src/lib/duel/swingDealV22.server.ts",
    doc: `Grappler's proved deal on swingRev 22 (the bigger Captain, 24 Dec 2026; built by \`bun scripts/swing-hero-deal.ts\`, do\n * not edit): swingRev 21's dealt seeds whose course, with the bigger body, is proved the same way: every vine has a way on\n * from a standstill, every direct flight past a safe vine saves time, and a thumb-paced run crosses the line ${SWING_RACE_SPARE} ticks or\n * more inside the target with no fall for exactly 200 through the server's grade.`,
    name: "SWING_V22_DEAL",
    pick: "swingDealSeedV22",
    candidates: [...new Set(ACTION_LEVELS.flatMap((l) => SWING_V21_DEAL[l]))],
    max: 200,
    keep: (level, seed) => SWING_V21_DEAL[level].includes(seed) && swingHeroProved(seed, level),
  });
