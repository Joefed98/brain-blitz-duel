/** A room's match on one field as a round (docs/live/server-plan.md section 12): the dealt puzzle's stamp, `crowdField`. A puzzle without it is an ordinary round. Pure; it imports no game. */
import type { PuzzleData } from "@/lib/duel/types";
import { liveRulesOf, type LiveRules } from "../match/rules";
import type { AnyCrowdGame } from "./game";
import { CROWD_AWAY_MS, CROWD_COUNTDOWN_MS, CROWD_RESUME_MS, CROWD_WAIT_MS } from "./protocol";

export interface CrowdFieldStamp {
  id: string;
  rev: number;
  /** The puzzle's own clock, which its game still grades by; the round's (`timeLimitMs`) also holds the gathering. */
  ownMs?: number;
  /** The rules for how a match ends (../match/rules.ts); left out before 26 Dec 2026. */
  rules?: LiveRules;
}

export function crowdFieldOf(puzzle: PuzzleData | null | undefined): CrowdFieldStamp | null {
  const s = (puzzle as { crowdField?: Partial<CrowdFieldStamp> } | null | undefined)?.crowdField;
  return s && typeof s.id === "string" && typeof s.rev === "number" ? { id: s.id, rev: s.rev, ...(typeof s.ownMs === "number" ? { ownMs: s.ownMs } : {}), ...liveRulesOf(s) } : null;
}

/** The longest the round can need: the wait, the count, the match and two restarts. The settle call ends it sooner. */
export const crowdRoundMs = (game: AnyCrowdGame): number =>
  CROWD_WAIT_MS + CROWD_COUNTDOWN_MS + Math.ceil(((game.runTicks + game.delayTicks) * 1000) / 60) + 2 * (CROWD_AWAY_MS + CROWD_RESUME_MS);

/** An ordinary dealt puzzle as a round the room plays together. `rules`: `LIVE_RULES` for every room dealt now (live-rules-check). */
export function dealtCrowd<T extends PuzzleData>(puzzle: T, game: AnyCrowdGame, rules?: LiveRules): T {
  const { timeLimitMs } = puzzle as { timeLimitMs?: number };
  return { ...puzzle, crowdField: { id: game.id, rev: game.rev, ...(timeLimitMs ? { ownMs: timeLimitMs } : {}), ...(rules ? { rules } : {}) }, timeLimitMs: crowdRoundMs(game) };
}

/** The puzzle as it was dealt, for its own grader. */
export function ownPuzzle(puzzle: PuzzleData): PuzzleData {
  const { crowdField, timeLimitMs: _round, ...rest } = puzzle as PuzzleData & { crowdField?: CrowdFieldStamp; timeLimitMs?: number };
  return { ...rest, ...(crowdField?.ownMs ? { timeLimitMs: crowdField.ownMs } : {}) } as PuzzleData;
}
