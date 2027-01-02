/**
 * Gemstone's proved deal on matchupRev 17 (2 Jan 2027, docs/arcade-standard/matchup.md "matchupRev 17"): as
 * scripts/gemstone-queue-deal.ts on matchupRev 17's levels. The seeds a level deals are those whose planning run
 * (scripts/gemstone-queue-oracle.ts: a swap no sooner than 30 ticks after the board settles, against HUMAN_LIMITS' 24) the
 * server grades exactly 200 with every part full.
 *
 *   bun scripts/gemstone17-deal.ts [--check]
 */
import { decodeInputEvents, encodeInputEvents } from "../src/lib/arcade/engine";
import { MATCHUP_REV_LEVELS, MATCHUP_V17_CORE_MAX, MATCHUP_V17_GOALS_MAX, MATCHUP_V17_REFILL_MAX, MATCHUP_V17_TREASURE_MAX, matchupStdParts } from "../src/lib/arcade/matchup";
import { replayMatchupRun } from "../src/lib/duel/matchup";
import { GEM_GAP_TICKS, gemRunString } from "./gemstone-queue-deal";
import { gemOracle } from "./gemstone-queue-oracle";
import { dealMain, type DealBank } from "./strategy-deal-lib";

export const GEM17_BANK: DealBank = {
  script: import.meta.url,
  out: new URL("../src/lib/duel/matchupDealV17.server.ts", import.meta.url),
  witness: new URL("./fixtures/gemstone17-witness.json.gz", import.meta.url),
  constant: "MATCHUP_DEAL_V17",
  about: "Gemstone's deals on matchupRev 17 (the levels step up): every seed has a legal run the server grades exactly 200.",
  want: 60,
  solve: (seed, level) => {
    for (const beam of [24, 64]) {
      const run = gemOracle(seed, level, { gap: GEM_GAP_TICKS, beam, rev: MATCHUP_REV_LEVELS });
      if (run.score === 200) return encodeInputEvents(run.events);
    }
    return null;
  },
  problem: (seed, level, log) => {
    const { raw, pause } = gemRunString(seed, level, decodeInputEvents(log), MATCHUP_REV_LEVELS);
    const r = replayMatchupRun(seed, raw, MATCHUP_REV_LEVELS, level);
    const p = matchupStdParts(r.state);
    if (r.score !== 200 || r.flagged) return `replays to ${r.score}${r.flagged ? ` (flagged: ${r.reason ?? "desync"})` : ""}`;
    if (p.core !== MATCHUP_V17_CORE_MAX || p.treasure !== MATCHUP_V17_TREASURE_MAX || p.goals !== MATCHUP_V17_GOALS_MAX || p.refills !== MATCHUP_V17_REFILL_MAX) return "a part is short";
    if (pause < GEM_GAP_TICKS) return `a swap ${pause} ticks after the board settled`;
    return null;
  },
};

if (import.meta.main) await dealMain(GEM17_BANK);
