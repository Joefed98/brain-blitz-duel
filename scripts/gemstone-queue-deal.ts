/**
 * Gemstone's proved deal on matchupRev 16 (docs/arcade-standard/matchup.md "matchupRev 16"): the seeds a level deals are
 * those whose planning run (scripts/gemstone-queue-oracle.ts: a swap no sooner than 30 ticks after the board settles,
 * against HUMAN_LIMITS' 24) the server grades exactly 200 with every part full. See scripts/strategy-deal-lib.ts.
 */
import { decodeInputEvents, encodeInputEvents, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { MATCHUP_CHECKPOINT_INTERVAL, MATCHUP_REV_REFILL, MATCHUP_V16_CORE_MAX, MATCHUP_V16_GOALS_MAX, MATCHUP_V16_REFILL_MAX, MATCHUP_V16_TREASURE_MAX, matchupCheckpoint, matchupGameFor, matchupStdParts, type MatchupCheckpoint } from "../src/lib/arcade/matchup";
import { encodeMatchupRun, replayMatchupRun } from "../src/lib/duel/matchup";
import { gemOracle } from "./gemstone-queue-oracle";
import { dealMain, type BankLevel, type DealBank } from "./strategy-deal-lib";

/** The least ticks a witness leaves between the board settling and its next swap. */
export const GEM_GAP_TICKS = 30;

/** The run string the phone sends for these inputs, played to its end, and the shortest pause before a swap. */
export function gemRunString(seed: number, level: BankLevel, events: readonly ArcadeInputEvent[], rev = MATCHUP_REV_REFILL): { raw: string; pause: number } {
  const game = matchupGameFor(rev, level);
  const at = new Map(events.map((e) => [e.t, e]));
  const checkpoints: MatchupCheckpoint[] = [];
  let s = game.init(seed);
  let pause = Infinity;
  while (!game.isOver(s)) {
    const e = at.get(s.tick + 1) ?? null;
    if (e) pause = Math.min(pause, e.t - (s.busyUntil ?? 0));
    s = game.step(s, e);
    if (s.tick % MATCHUP_CHECKPOINT_INTERVAL === 0) checkpoints.push(matchupCheckpoint(s));
  }
  return { raw: encodeMatchupRun({ seed, claimedScore: game.score(s), events: [...events], endTick: s.tick, checkpoints }), pause };
}

export const GEM_BANK: DealBank = {
  script: import.meta.url,
  out: new URL("../src/lib/duel/matchupDealV16.server.ts", import.meta.url),
  witness: new URL("./fixtures/gemstone-queue-witness.json.gz", import.meta.url),
  constant: "MATCHUP_DEAL_V16",
  about: "Gemstone's deals on matchupRev 16 (planned refills, Stage 1): every seed has a legal run the server grades exactly 200.",
  want: 120,
  solve: (seed, level) => {
    for (const beam of [24, 64]) {
      const run = gemOracle(seed, level, { gap: GEM_GAP_TICKS, beam });
      if (run.score === 200) return encodeInputEvents(run.events);
    }
    return null;
  },
  problem: (seed, level, log) => {
    const { raw, pause } = gemRunString(seed, level, decodeInputEvents(log));
    const r = replayMatchupRun(seed, raw, MATCHUP_REV_REFILL, level);
    const p = matchupStdParts(r.state);
    if (r.score !== 200 || r.flagged) return `replays to ${r.score}${r.flagged ? ` (flagged: ${r.reason ?? "desync"})` : ""}`;
    if (p.core !== MATCHUP_V16_CORE_MAX || p.treasure !== MATCHUP_V16_TREASURE_MAX || p.goals !== MATCHUP_V16_GOALS_MAX || p.refills !== MATCHUP_V16_REFILL_MAX) return "a part is short";
    if (pause < GEM_GAP_TICKS) return `a swap ${pause} ticks after the board settled`;
    return null;
  },
};

if (import.meta.main) await dealMain(GEM_BANK);
