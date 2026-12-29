/**
 * Practice's "Same deal again" (22 Dec 2026, docs/gameplay/games/fivehands.md: Practice deal replay): the games whose
 * reveal offers the round just played once more. The server seals the same deal again (practiceSameDealFn) marked as an
 * example is, so the run is graded as any other and counts towards nothing: a deal still counts once (L9).
 */
export const SAME_DEAL_TYPES: ReadonlySet<string> = new Set(["fivehands"]);

/** The mark a deal played again is sealed with, in the intro example's place (practiceSeal.server.ts `__example`). */
export const SAME_DEAL_ID = "same-deal";
