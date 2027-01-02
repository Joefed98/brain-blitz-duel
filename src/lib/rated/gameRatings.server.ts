/**
 * Each ranked game's own rating, on the server (2 Jan 2027; docs/rated/README.md "A rating for every game").
 *
 *   rateMatchGames(client, matchId)    counts one stored match's games, once (finishRatedMatch calls it after the match
 *                                      is recorded; never throws, and nothing about the match waits on it)
 *   rateOwedGames(client)              the matches a failure left uncounted (the standings job's, every run)
 *   myRankedRoster(client, userId)     the signed-in player's Ranked roster, as the phone sees it
 *
 * It reads only what recordRatedMatch stored, so a retry hours later gives the same answer as the moment it was settled,
 * and it writes only its own tables: no rating, placement, tier, standing or Joule of the match is touched.
 */
import type { Json } from "@/integrations/supabase/types";
import type { Db } from "@/lib/data/db.server";
import { applyGameRatings, readGameRatings, readGameState, readOwedGameMatches, type GameStateRows } from "@/lib/data/gameRatings.server";
import type { PoolView, RatedPool } from "@/lib/data/ratings";
import { readSeasonView } from "@/lib/data/seasons.server";
import { isRanked } from "@/lib/duel/catalogue";
import { RANKED_ROSTER } from "@/lib/duel/rankedRoster";

import { rateGames, strongestFirst, type GamePre, type RankedRoster, type RosterGame, type RosterSide } from "./gameRatings";
import { gamePool } from "./match";
import { getMyRatings } from "./ratings.server";

/** Two matches of one player settling together: the second reads again. */
const TRIES = 6;
/** Uncounted matches taken up in one run of the standings job. */
const OWED_AT_ONCE = 100;

function preOf(rows: GameStateRows): GamePre {
  const pre: GamePre = { games: {}, pools: {} };
  for (const r of rows.ratings)
    (pre.games[r.player_id] ??= {})[r.game] = { rating: r.rating, rd: r.rd, volatility: r.volatility, matches: r.matches, wins: r.wins, losses: r.losses, draws: r.draws, lastAt: r.last_ms };
  for (const p of rows.pools) (pre.pools[p.player_id] ??= {})[p.key] = p.rating;
  return pre;
}

export type GamesRated = "recorded" | "duplicate" | "not_counted" | "failed";

/** Counts one stored match's games, once however often it is asked. Never throws. */
export async function rateMatchGames(client: Db, matchId: string): Promise<GamesRated> {
  try {
    for (let attempt = 0; attempt < TRIES; attempt++) {
      const state = await readGameState(client, matchId);
      if (state.error) throw new Error(state.error.message);
      const rows = state.data;
      // A match of 4 or 8 rates no single game; one stored before counting began never counts.
      if (!rows || !rows.counts || rows.result.format.kind !== "duel") return "not_counted";
      if (rows.counted) return "duplicate";
      const moved = rateGames(rows.result, rows.outcome, rows.finished_ms, preOf(rows));
      const versions = new Map(rows.ratings.map((r) => [`${r.player_id}:${r.game}`, r.version]));
      const applied = await applyGameRatings(client, {
        match_id: matchId,
        at: new Date(rows.finished_ms).toISOString(),
        rows: moved.map(({ playerId, game, after: s }) => ({
          player_id: playerId, game, expect: versions.get(`${playerId}:${game}`) ?? 0,
          rating: s.rating, rd: s.rd, volatility: s.volatility, matches: s.matches, wins: s.wins, losses: s.losses, draws: s.draws,
        })),
      } as Json);
      if (applied.error) throw new Error(applied.error.message);
      if (applied.data === "stale") continue;
      if (applied.data === "refused" || applied.data === null) return "not_counted";
      return applied.data;
    }
    throw new Error("busy");
  } catch (error) {
    // Uncounted until the standings job's next run: rated_game_owed lists it.
    console.warn(`[rated] game ratings owed for ${matchId}: ${error instanceof Error ? error.message : String(error)}`);
    return "failed";
  }
}

/** Counts every match still owed, oldest first. Throws last, when one failed or the list couldn't be read. */
export async function rateOwedGames(client: Db): Promise<number> {
  const owed = await readOwedGameMatches(client, OWED_AT_ONCE);
  if (owed.error) throw new Error(`game ratings owed: ${owed.error.message}`);
  let done = 0;
  let failed = 0;
  for (const id of owed.data) {
    const r = await rateMatchGames(client, id);
    if (r === "recorded") done++;
    else if (r === "failed") failed++;
  }
  if (failed) throw new Error(`game ratings owed: ${failed} of ${owed.data.length} failed`);
  return done;
}

const poolRating = (v: PoolView | undefined): number | null => (v?.status === "rated" ? v.rating : null);

/**
 * The signed-in player's roster: the games Ranked deals today (`isRanked`), those they have a rating in first, strongest
 * first. A rating in a game that has left Ranked stays stored and isn't listed; it is there again if the game returns.
 * In placement every rating is hidden, as the pool ratings are, and the order gives nothing away.
 */
export async function myRankedRoster(client: Db, userId: string, nowMs: number): Promise<RankedRoster> {
  const [ratings, stored, season] = await Promise.all([getMyRatings(client, userId, nowMs), readGameRatings(client, userId), readSeasonView(client, userId, new Date(nowMs).toISOString())]);
  if (stored.error) throw new Error(`ranked roster: ${stored.error.message}`);
  const placed = ratings.placement.done;
  const roster = RANKED_ROSTER.filter(isRanked) as readonly string[];
  const has = new Map(stored.data.games.map((g) => [g.game, g]));
  const side = (pool: RatedPool): RosterSide => {
    const types = roster.filter((t) => gamePool(t) === pool);
    const played = types.flatMap((type): RosterGame[] => {
      const g = has.get(type);
      return g ? [{ type, rating: placed ? Math.round(g.rating) : null, wins: g.wins, losses: g.losses, draws: g.draws }] : [];
    });
    return { rating: poolRating(ratings.pools?.[pool]), played: placed ? strongestFirst(played, roster) : played, rest: types.filter((t) => !has.has(t)) };
  };
  // The season is only the chip's word: unread, the chip isn't drawn.
  const name = (season.data as { current?: { name?: unknown } } | null)?.current?.name;
  return {
    season: typeof name === "string" && name ? name : null,
    placement: placed ? null : ratings.placement.label,
    sinceMs: stored.data.sinceMs,
    puzzles: side("puzzles"),
    arcade: side("arcade"),
  };
}
