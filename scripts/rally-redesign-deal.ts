/**
 * Rally's rallyRev 16 deal (the Retro redesign's placement scoring, 18 Dec 2026; docs/arcade-standard/rally.md
 * "rallyRev 16"): writes src/lib/duel/rallyRedesignDeals.server.ts, the seeds each level deals on rallyRev 16 (Normal
 * too), and the witnesses that prove them, scripts/fixtures/rally-redesign-deal-witness.json.gz.
 *
 * The proof standard is D5's: a seed is dealt at a level only when the placement planner held to the human limits
 * (scripts/rally-oracle.ts on rallyRev 16: the flawless player seeing 0.15 s late and reacting no sooner than 0.25 s,
 * taking each ball where its return is placed best) scores exactly 200 on it through the server's replay at that level,
 * unflagged; up to RALLY_DEAL_TRIES draws of its reactions are tried. Candidates are the skill-band room seeds n = 0, 1,
 * 2… (tuning first, then fresh from 10000), in order, until RALLY_DEAL_KEEP are kept a level.
 *
 *   bun scripts/rally-redesign-deal.ts [--levels=easy,hard]   (writes both files; levels not named keep their witnesses)
 *   bun scripts/rally-redesign-deal.ts --check                (replays every stored witness and rebuilds the deal file)
 */
import { RALLY_REV_PLACE } from "../src/lib/arcade/rally";
import { roomSeed } from "./arcade-skill-bands/games";
import { levelDealSource, runLevelDeal, type LevelDealPlan } from "./ladder-deal-lib";
import { RALLY_DEAL_KEEP, RALLY_DEAL_TRIES } from "./rally-level-deal";

export const RALLY_REDESIGN_DEAL_PLAN: LevelDealPlan = {
  type: "rally",
  field: "rallyRev",
  rev: RALLY_REV_PLACE,
  keep: RALLY_DEAL_KEEP,
  seedFor: (n) => roomSeed(n),
  candidates: [...Array.from({ length: 60 }, (_, i) => i), ...Array.from({ length: 2000 }, (_, i) => 10000 + i)],
  dealFile: "src/lib/duel/rallyRedesignDeals.server.ts",
  witnessFile: "scripts/fixtures/rally-redesign-deal-witness.json.gz",
  source: (kept, tried) =>
    levelDealSource(
      {
        title: "Rally",
        exportName: "RALLY_REDESIGN_DEALS",
        fnName: "rallyRedesignDealSeed",
        builder: "bun scripts/rally-redesign-deal.ts",
        witness: "scripts/fixtures/rally-redesign-deal-witness.json.gz",
        rev: "rallyRev 16",
        prover: "the placement planner held to the human limits (scripts/rally-oracle.ts)",
      },
      kept,
      tried,
    ),
};

if (import.meta.main) {
  const { rallyProof } = await import("./rally-oracle");
  await runLevelDeal(RALLY_REDESIGN_DEAL_PLAN, async (puzzle) => rallyProof(puzzle, RALLY_DEAL_TRIES), process.argv.slice(2));
}
