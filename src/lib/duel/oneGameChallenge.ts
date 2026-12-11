/**
 * One-game challenges (stage 8 PR 8, the challenge link; Joe's plan v5), shared by the phone and the server. Any
 * graded result becomes a challenge to play the same deal: a room or rated match round, a counted Practice play, a
 * Daily round once its day has closed, or the player's own one-game challenge result ("Challenge them back"). The
 * link is /c/<CODE>; it opens the same deal at once, with no sign-up (the device's guest session, as every room link).
 *
 * Built on friend challenges (challenge.ts): an async room of kind "challenge" with one round, the challenger's stored
 * result copied in as their finished attempt (never regraded), their score fixed when the link is made. One attempt
 * per device (the async room's own unique index); the link lasts CHALLENGE_DAYS. A challenger the viewer may not see
 * by name (an under-18, an account waiting for deletion) shares as "A Joulz player" with no card.
 */
import { APP_NAME } from "@/lib/brand";

import type { Level } from "@/lib/levels/levels";

import type { ChallengeState } from "./challenge";
import type { StoredPuzzleType } from "./types";

/** Where a result is stored (challenges.result_kind). */
export const ONE_GAME_KINDS = ["room", "practice", "daily", "challenge"] as const;
export type OneGameKind = (typeof ONE_GAME_KINDS)[number];

/**
 * A stored result, named by its own key (challenges.result_ref):
 * - room: the room's id, its game (Play again's count) and the round, "<uuid>:<game>:<round>"
 * - practice: the counted play's id, "<digits>"
 * - daily: the Daily's async room and the round, "<uuid>:<round>"
 * - challenge: the one-game challenge's async room, "<uuid>"
 */
export interface OneGameSource {
  kind: OneGameKind;
  ref: string;
}

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const REF_RE: Record<OneGameKind, RegExp> = {
  room: new RegExp(`^(${UUID}):(\\d{1,4}):(\\d{1,2})$`),
  practice: /^(\d{1,15})$/,
  daily: new RegExp(`^(${UUID}):(\\d{1,2})$`),
  challenge: new RegExp(`^(${UUID})$`),
};

/** The source, if it is one (a kind and a well-formed key for it); anything else is null. */
export function oneGameSourceFrom(kind: unknown, ref: unknown): OneGameSource | null {
  if (typeof kind !== "string" || typeof ref !== "string") return null;
  if (!(ONE_GAME_KINDS as readonly string[]).includes(kind)) return null;
  const k = kind as OneGameKind;
  return REF_RE[k].test(ref) ? { kind: k, ref } : null;
}

/** The key's parts: the id, then the numbers it carries (game and round, or round). */
export function oneGameRefParts(source: OneGameSource): { id: string; numbers: number[] } {
  const m = REF_RE[source.kind].exec(source.ref)!;
  return { id: m[1]!, numbers: m.slice(2).map(Number) };
}

export const roomResultRef = (duelId: string, game: number, round: number): string => `${duelId}:${game}:${round}`;
export const dailyResultRef = (roomId: string, round: number): string => `${roomId}:${round}`;

/**
 * A room round on its reveal has stopped taking answers once every player still in the room has one stored (one answer
 * a player): the server's rule for making a challenge from it, and the phone's for showing "Challenge a friend" (where
 * it reads `duel_players.submitted_round`). A player who left is not waited for.
 */
export function roundAnswersIn(players: readonly { status: string; answered: boolean }[]): boolean {
  return players.every((p) => p.status === "left" || p.answered);
}

/** The challenge link: joulz.uk/c/<CODE>. */
export function oneGameLink(origin: string, code: string): string {
  return `${origin.replace(/\/+$/, "")}/c/${code}`;
}

/** A challenger the viewer may not see by name. */
export const HIDDEN_CHALLENGER = `A ${APP_NAME} player`;

/** The line under Play on the landing (the beta terms, agreed by playing). */
export const ONE_GAME_TERMS_LINE = "No sign-up. By playing you agree to the beta terms.";

/** What the challenge link shows the device that opened it. */
export type OneGameInfo =
  /** `limited`: the lookup was refused for asking too often (journeys B5): not "not found". */
  | { found: false; limited?: true }
  | {
      found: true;
      code: string;
      roomId: string;
      /** The game (its id); the deal itself only reaches the phone when its round starts. */
      type: StoredPuzzleType;
      /** The level the deal was played at ("normal" for rooms, rated play and the Daily). */
      level: Level;
      /** The challenger's score, fixed when the link was made. */
      score: number;
      /** The challenger by name and room colour, or null for a hidden player ("A Joulz player", no card). */
      challenger: { name: string; colour: number | null } | null;
      isCreator: boolean;
      state: ChallengeState;
      expiresAt: number;
      /** This device's own score once played (state "done"). */
      myScore: number | null;
    };

/** The result line: who won and by how much (a draw is level). */
export function oneGameOutcome(mine: number, theirs: number): { won: boolean; level: boolean; by: number } {
  return { won: mine > theirs, level: mine === theirs, by: Math.abs(mine - theirs) };
}

/** "You beat Sam" / "Sam wins" / "Level with Sam". */
export function oneGameHeadline(mine: number, theirs: number, name: string): string {
  const o = oneGameOutcome(mine, theirs);
  return o.level ? `Level with ${name}` : o.won ? `You beat ${name}` : `${name} wins`;
}
