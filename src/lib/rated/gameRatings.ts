/**
 * A rating for every ranked game (Joe's signed Ranked roster; 2 Jan 2027; docs/rated/README.md "A rating for every
 * game"). Pure: given one stored match (its checked result and the outcome recordRatedMatch stored) and its players'
 * game ratings, it answers every game rating's new value. gameRatings.server.ts reads the state and stores the answer.
 *
 * It follows what the match itself decided, never its own view of it: a player the match froze (the 4th match against
 * the same opponent in a day, a flagged run, a recorded run past its limits) is frozen here, and the match's ratings,
 * placement, tiers and Joules are not read or changed by anything in this file's path.
 *
 * - Each game is one full Glicko-2 result (weight 1) for its own game, won, lost or drawn as the match counted it.
 * - 1v1 only: a match of 4 or 8 is decided on placings, so no single game in it is won or lost.
 * - A forfeit counts only the games both players have a score in, each on its own result: a game cut short by someone
 *   leaving says nothing about who plays it better. The match itself is already a full loss for the leaver.
 * - A live game nobody has a result in (docs/rated/live-ranked.md) counts for neither: it isn't a drawn one.
 * - A new game starts from the player's Puzzles or Arcade rating as it stood before the match (1,000 with none), at the
 *   start RD, so their strongest and weakest games part from where they really are.
 * - A recorded run moves its owner at half, as the match does, only in a game they already have a rating in, and never
 *   adds to their won and lost: they weren't there.
 */
import type { RatedMatchResult, RatedPlayerChange, RatedPool } from "@/lib/data/ratings";

import { RECORDED_OWNER_FACTOR, START_RATING, START_RD } from "./glicko.config";
import { glickoUpdate, idleDays, newGlickoState, rdAfterIdle, type GlickoResult, type GlickoState } from "./glicko2";
import { gameScore } from "./match";

export interface GameRating extends GlickoState {
  wins: number;
  losses: number;
  draws: number;
}

export interface GamePre {
  /** Each player's ratings in this match's games. */
  games: Record<string, Partial<Record<string, GameRating>>>;
  /** Each player's pool ratings now, for a player the match moved nothing for. */
  pools: Record<string, Partial<Record<RatedPool, number>>>;
}

export interface GameAfter {
  playerId: string;
  game: string;
  before: GameRating | null;
  after: GameRating;
}

/** Where a new game rating starts: the player's pool rating before the match, else now, else 1,000. */
function poolBefore(change: RatedPlayerChange, pools: GamePre["pools"][string] | undefined, pool: RatedPool): number {
  return change.changes.find((c) => c.key === pool)?.before ?? pools?.[pool] ?? START_RATING;
}

/** Every game rating one stored match moves (none for a match of 4 or 8, or one that moved nobody). */
export function rateGames(match: RatedMatchResult, outcome: readonly RatedPlayerChange[], finishedMs: number, pre: GamePre): GameAfter[] {
  if (match.format.kind !== "duel") return [];
  const changes = match.players.map((p) => outcome.find((c) => c.playerId === p.playerId));
  const [a, b] = changes;
  if (!a || !b) return [];
  const forfeit = (match.forfeit?.leavers?.length ?? 0) > 0;
  const games = match.games.filter((g) => !g.noResult && (!forfeit || (g.scores[a.playerId]! > 0 && g.scores[b.playerId]! > 0)));
  const out: GameAfter[] = [];
  for (const [me, them] of [[a, b], [b, a]] as const) {
    if (me.frozen) continue;
    const live = me.side === "live";
    for (const type of new Set(games.map((g) => g.type))) {
      const mine = games.filter((g) => g.type === type);
      const pool = mine[0]!.pool;
      const before = pre.games[me.playerId]?.[type] ?? null;
      if (!live && !before) continue;
      const theirs = pre.games[them.playerId]?.[type];
      const opponent = theirs
        ? { rating: theirs.rating, rd: rdAfterIdle(theirs.rd, idleDays(theirs.lastAt, finishedMs)) }
        : { rating: poolBefore(them, pre.pools[them.playerId], pool), rd: START_RD };
      const scores = mine.map((g) => gameScore(g, me.playerId, them.playerId));
      const results: GlickoResult[] = scores.map((score) => ({ opponentRating: opponent.rating, opponentRd: opponent.rd, score, weight: 1 }));
      const start: GameRating = before ?? { ...newGlickoState(), rating: poolBefore(me, pre.pools[me.playerId], pool), wins: 0, losses: 0, draws: 0 };
      const next = glickoUpdate(start, results, finishedMs, live ? 1 : RECORDED_OWNER_FACTOR);
      const won = live ? scores.filter((s) => s === 1).length : 0;
      const lost = live ? scores.filter((s) => s === 0).length : 0;
      const level = live ? scores.length - won - lost : 0;
      out.push({ playerId: me.playerId, game: type, before, after: { ...next, wins: start.wins + won, losses: start.losses + lost, draws: start.draws + level } });
    }
  }
  return out;
}

/* ------------------------------------------------------------------ the roster as a phone sees it */

export interface RosterGame {
  type: string;
  /** Null while placement hides every rating (the rows then come in the roster's own order), and for a game not rated yet. */
  rating: number | null;
  wins: number;
  losses: number;
  draws: number;
}

export interface RosterSide {
  /** The pool's rating: null while hidden or not played. */
  rating: number | null;
  /** The games played in Ranked, strongest first. */
  played: RosterGame[];
  /** The rest of the Ranked roster, in its own order. */
  rest: string[];
}

export interface RankedRoster {
  season: string | null;
  /** "Placement 2 of 5" while ratings are hidden; null once placed. */
  placement: string | null;
  /** When games began to count. */
  sinceMs: number | null;
  puzzles: RosterSide;
  arcade: RosterSide;
}

export type RosterAnswer = { ok: true; roster: RankedRoster } | { ok: false; reason: "busy" | "error" };

/** Strongest first: by rating as shown, then more games won, then the roster's own order. */
export function strongestFirst(games: readonly RosterGame[], order: readonly string[]): RosterGame[] {
  const at = (t: string) => order.indexOf(t);
  return [...games].sort((x, y) => (y.rating ?? 0) - (x.rating ?? 0) || y.wins - x.wins || at(x.type) - at(y.type));
}

/** "4 January 2027": the UK day games began to count, kept on one line. */
export function rosterSince(ms: number): string {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" }).format(ms).replace(/ /g, "\u00a0");
}
