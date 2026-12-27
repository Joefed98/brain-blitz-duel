/**
 * Joe's rules for how a live match ends (26 December 2026; docs/live/server-plan.md section 17), rules 1. A round dealt since
 * carries them in its stamp, and so in its terms, tickets and record; one without plays as it always did. The live server
 * asks here before it says how a match ended, and the main app asks again before it stores it. Pure.
 */
export const LIVE_RULES = 1;
export type LiveRules = typeof LIVE_RULES;

/** The `rules` of a stamp or a setup read from outside: only a known one. */
export const liveRulesOf = (value: unknown): { rules?: LiveRules } => ((value as { rules?: unknown } | null | undefined)?.rules === LIVE_RULES ? { rules: LIVE_RULES } : {});

/** How a match ended, for the two rules below. */
export interface LiveEnding {
  rules: LiveRules | undefined;
  ranked: boolean;
  /** Everybody in it has gone. */
  allGone: boolean;
  /** Somebody had already won: nobody could catch them any more. */
  won: boolean;
  /** Each player who came first (one, or more when they are level) and whether they ever played; empty for a draw. */
  winnersPlayed: readonly boolean[];
  /** Nobody but the winner ever came. */
  rivalsCame: boolean;
}

/**
 * Why a finished match has no result, or null: it stands.
 *
 *  - Everybody went quiet: no result, whatever the score, unless somebody had already won.
 *  - Ranked: a player who never played doesn't win on play. They win only when no rival ever came.
 */
export function liveNoResult({ rules, ranked, allGone, won, winnersPlayed, rivalsCame }: LiveEnding): string | null {
  if (!rules) return null;
  if (allGone && !won) return "everybody went quiet";
  return ranked && rivalsCame && winnersPlayed.length > 0 && !winnersPlayed.some(Boolean) ? "the winner never played" : null;
}
