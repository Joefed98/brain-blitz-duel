/**
 * Gemstone under the arcade scoring standard (matchupRev 16, planned refills, at Normal; docs/arcade-standard/matchup.md;
 * matchupRev 15 and earlier are still proved by gemstone-overcharge-check, d6-strategy-levels-check, gemstone-levels-check,
 * gemstone-rev12-check and gemstone-standard-check). `perfect()` replays a stored run of the proved deal through the
 * server's own replay (replayMatchupRun) and scores its final state with the sim's own parts; every deal at every level is
 * proved by gemstone-queue-check.
 */
import { decodeInputEvents } from "../../src/lib/arcade/engine";
import { matchupStdParts, MATCHUP_REV_OVERCHARGE, MATCHUP_REV_REFILL, MATCHUP_V16_CORE_MAX, MATCHUP_V16_GOALS_MAX, MATCHUP_V16_REFILL_MAX, MATCHUP_V16_TREASURE_MAX, type MatchupState } from "../../src/lib/arcade/matchup";
import { replayMatchupRun } from "../../src/lib/duel/matchup";
import { GEM_BANK, gemRunString } from "../gemstone-queue-deal";
import { candidateSeed, readWitnesses } from "../strategy-deal-lib";
import type { StdEntry, StdRun } from "./entry";

/** Changed 22 Dec 2026 (routine consequence of matchupRev 16): the first Normal witness of the proved deal
 * (scripts/gemstone-queue-deal.ts), replayed by the server. */
export const entry: StdEntry = {
  type: "matchup",
  field: "matchupRev",
  rev: MATCHUP_REV_REFILL,
  /** matchupRev 15 was dealt before it. */
  before: MATCHUP_REV_OVERCHARGE,
  parts: [
    { key: "core", label: "Gems cleared", max: MATCHUP_V16_CORE_MAX },
    { key: "goals", label: "Colour goals met", max: MATCHUP_V16_GOALS_MAX },
    { key: "treasure", label: "Treasure chests brought down", max: MATCHUP_V16_TREASURE_MAX },
    { key: "refills", label: "Planned refills", max: MATCHUP_V16_REFILL_MAX },
  ],
  perfect(): StdRun[] {
    const w = readWitnesses(GEM_BANK.witness).witnesses.find((x) => x.level === "normal")!;
    const { raw } = gemRunString(candidateSeed(w.i), "normal", decodeInputEvents(w.log));
    const run = replayMatchupRun(candidateSeed(w.i), raw, MATCHUP_REV_REFILL);
    if (run.flagged) throw new Error("the stored perfect run is flagged by the server replay");
    const p = matchupStdParts(run.state as MatchupState);
    return [{ label: "a proved deal's stored run, server replay", score: run.score, parts: { core: p.core, goals: p.goals, treasure: p.treasure, refills: p.refills ?? 0 } }];
  },
};
