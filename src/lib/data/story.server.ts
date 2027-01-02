/**
 * Ranked story's stored data (30 Dec 2026; docs/rated/story.md; supabase/migrations/20261230100000 to 20261230130000):
 * rivals, mastery, season figures and best moments, as the database answers them. Server only, the service role's.
 * Every id here is an account id: src/lib/rated/story.server.ts turns them into public ones before anything leaves.
 */
import type { TierId } from "@/lib/data/ratings";

import type { Db } from "./db.server";
import type { Result } from "./rooms.server";

type Raw = Record<string, unknown>;
type Failure = Result<unknown>["error"];
/** The story's functions and tables are not in the generated types: called through their names (as rated_career is). */
function rpc(client: Db, fn: string, args: Raw): Promise<{ data: unknown; error: Failure }> {
  return (client.rpc as unknown as (fn: string, args: Raw) => Promise<{ data: unknown; error: Failure }>).call(client, fn, args);
}
interface Rows extends PromiseLike<{ data: Raw[] | null; error: Failure }> {
  eq(column: string, value: unknown): Rows;
  is(column: string, value: null): Rows;
  in(column: string, values: readonly unknown[]): Rows;
  not(column: string, op: string, value: null): Rows;
  order(column: string, how: { ascending: boolean }): Rows;
  limit(n: number): Rows;
}
const from = (client: Db, table: string) => (client.from as unknown as (t: string) => { select(columns: string): Rows }).call(client, table);

const rec = (v: unknown): Raw => (v && typeof v === "object" && !Array.isArray(v) ? (v as Raw) : {});
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const str = (v: unknown): string => (typeof v === "string" ? v : "");
const ms = (v: unknown): number => Date.parse(str(v)) || 0;

export type StoryResult = "win" | "loss" | "draw";

/* ------------------------------------------------------------------ rivals */

export interface StoredRival {
  played: number;
  wins: number;
  losses: number;
  /** The last five, the newest first. */
  latest: StoryResult[];
  /** The newest season first, three at most. */
  seasons: { name: string; wins: number; losses: number }[];
  games: { type: string; wins: number; losses: number }[];
}

/** One player's Ranked record against one other (1v1, both live); null when they never met. */
export async function readRivalRecord(client: Db, player: string, rival: string): Promise<Result<StoredRival | null>> {
  const { data, error } = await rpc(client, "rated_rival_record", { p_player: player, p_rival: rival });
  if (error || !data) return { data: null, error };
  const o = rec(data);
  const tally = (v: unknown) => ({ wins: num(rec(v)["wins"]) ?? 0, losses: num(rec(v)["losses"]) ?? 0 });
  return {
    data: {
      ...tally(o),
      played: num(o["played"]) ?? 0,
      latest: list(o["latest"]).map((r) => (r === "win" || r === "loss" ? r : "draw")),
      seasons: list(o["seasons"]).map((s) => ({ name: str(rec(s)["name"]), ...tally(s) })),
      games: list(o["games"]).map((g) => ({ type: str(rec(g)["type"]), ...tally(g) })),
    },
    error,
  };
}

/** Who else is in a player's match (a 1v1 against a live player); null when it isn't theirs, or has nobody else live. */
export async function readMatchRival(client: Db, matchId: string, player: string): Promise<Result<string | null>> {
  const { data, error } = await client.from("mm_match_players").select("user_id").eq("match_id", matchId);
  const ids = (data ?? []).map((r) => r.user_id);
  return { data: ids.length === 2 && ids.includes(player) ? (ids.find((id) => id !== player) ?? null) : null, error };
}

/* ------------------------------------------------------------------ mastery */

/** The stars a match brought its player: a game's type to "proven" or "master". */
export async function readMatchStars(client: Db, player: string, matchId: string): Promise<Result<Record<string, "proven" | "master">>> {
  const { data, error } = await rpc(client, "rated_match_stars", { p_player: player, p_match: matchId });
  const stars: Record<string, "proven" | "master"> = {};
  for (const [type, step] of Object.entries(rec(data))) if (step === "proven" || step === "master") stars[type] = step;
  return { data: stars, error };
}

export interface StoredMastery {
  player: string;
  type: string;
  /** The Practice levels with a star, as stored ("classic" is Normal). */
  levels: string[];
  proven: boolean;
  masterWins: number;
  /** Ranked scores in the version dealt today, and the average of the last ten. */
  n: number;
  average: number | null;
  /** The first player's only: the last ten, the oldest first, and the average a week ago. */
  scores: number[];
  before: number | null;
  place: number | null;
  players: number | null;
}

/** The games of each player given, the caller first: single scores and places are read for the first alone. */
export async function readMastery(client: Db, players: readonly string[], versions: Readonly<Record<string, string>>, nowMs: number): Promise<Result<StoredMastery[]>> {
  const { data, error } = await rpc(client, "rated_mastery", { p_players: players, p_versions: versions, p_now: new Date(nowMs).toISOString() });
  return {
    data: list(data).map((v) => {
      const o = rec(v);
      return {
        player: str(o["player"]),
        type: str(o["type"]),
        levels: list(o["levels"]).map(str),
        proven: o["proven"] === true,
        masterWins: num(o["master_wins"]) ?? 0,
        n: num(o["n"]) ?? 0,
        average: num(o["average"]),
        scores: list(o["scores"]).map(num).filter((n): n is number => n !== null),
        before: num(o["before"]),
        place: num(o["place"]),
        players: num(o["players"]),
      };
    }),
    error,
  };
}

/** The day's places in every game, worked out once a UK day; null when today's are in already. */
export async function refreshGameStandings(client: Db, versions: Readonly<Record<string, string>>, nowMs: number): Promise<Result<number | null>> {
  const { data, error } = await rpc(client, "rated_game_standings_refresh", { p_versions: versions, p_now: new Date(nowMs).toISOString() });
  return { data: num(data), error };
}

/* ------------------------------------------------------------------ seasons */

export interface StoredSeason {
  id: string;
  name: string;
  test: boolean;
  startMs: number;
  endMs: number | null;
}

/** The season a player is in now (a tester's own season first); null between seasons. */
export async function readSeasonNow(client: Db, player: string, nowMs: number): Promise<Result<StoredSeason | null>> {
  const { data, error } = await rpc(client, "season_at", { p_user_id: player, p_at: new Date(nowMs).toISOString() });
  const row = rec(list(data)[0]);
  const id = str(row["season_id"]);
  if (error || !id) return { data: null, error };
  const found = await from(client, "pass_seasons").select("name, ends_at").eq("id", id).limit(1);
  const season = rec(found.data?.[0]);
  return {
    data: { id, name: str(season["name"]) || id, test: row["test"] === true, startMs: ms(row["season_start"]), endMs: ms(season["ends_at"]) || null },
    error: found.error,
  };
}

export interface StoredFigures {
  played: number;
  won: number;
  lost: number;
  points: { atMs: number; rating: number }[];
  run: { n: number; atMs: number } | null;
  rival: { id: string; played: number; wins: number; losses: number } | null;
}

export async function readSeasonFigures(client: Db, player: string, season: StoredSeason): Promise<Result<StoredFigures>> {
  const { data, error } = await rpc(client, "rated_season_figures", { p_player: player, p_season: season.id, p_start: new Date(season.startMs).toISOString() });
  const o = rec(data);
  const run = rec(o["run"]);
  const rival = rec(o["rival"]);
  return {
    data: {
      played: num(o["played"]) ?? 0,
      won: num(o["won"]) ?? 0,
      lost: num(o["lost"]) ?? 0,
      points: list(o["points"]).map((p) => ({ atMs: num(rec(p)["at"]) ?? 0, rating: num(rec(p)["rating"]) ?? 0 })),
      run: num(run["n"]) ? { n: num(run["n"])!, atMs: num(run["at"]) ?? 0 } : null,
      rival: str(rival["id"]) ? { id: str(rival["id"]), played: num(rival["played"]) ?? 0, wins: num(rival["wins"]) ?? 0, losses: num(rival["losses"]) ?? 0 } : null,
    },
    error,
  };
}

export interface StoredFinish {
  season: string;
  name: string;
  startMs: number;
  endMs: number;
  tier: TierId;
  rating: number;
  best: number | null;
  placedAt: number | null;
  below: number;
  finishers: number;
  played: number;
  won: number;
  lost: number;
  run: { n: number; atMs: number } | null;
  /** `id` null when their account has gone. */
  rival: { id: string | null; wins: number; losses: number } | null;
  seen: boolean;
}

/** A player's finished seasons, the newest first. */
export async function readSeasonFinishes(client: Db, player: string): Promise<Result<StoredFinish[]>> {
  const names = await from(client, "pass_seasons").select("id, name").limit(200);
  const nameOf = new Map((names.data ?? []).map((o) => [str(o["id"]), str(o["name"])]));
  const { data, error } = await from(client, "season_finishes")
    .select("*")
    .eq("user_id", player)
    .order("season_start", { ascending: false })
    .limit(40);
  return {
    data: (data ?? []).map((o) => ({
      season: str(o["season_id"]),
      name: nameOf.get(str(o["season_id"])) || str(o["season_id"]),
      startMs: ms(o["season_start"]),
      endMs: ms(o["season_end"]),
      tier: str(o["tier"]) as TierId,
      rating: num(o["rating"]) ?? 0,
      best: num(o["best"]),
      placedAt: num(o["placed_at_rating"]),
      below: num(o["below"]) ?? 0,
      finishers: num(o["finishers"]) ?? 0,
      played: num(o["played"]) ?? 0,
      won: num(o["won"]) ?? 0,
      lost: num(o["lost"]) ?? 0,
      run: num(o["run"]) ? { n: num(o["run"])!, atMs: ms(o["run_at"]) } : null,
      rival: num(o["rival_wins"]) === null ? null : { id: str(o["rival_id"]) || null, wins: num(o["rival_wins"])!, losses: num(o["rival_losses"]) ?? 0 },
      seen: !!o["story_seen_at"],
    })),
    error: error ?? names.error,
  };
}

/** Marks a finished season's story as shown: true the first time only. */
export async function markSeasonStorySeen(client: Db, player: string, season: string, startMs: number): Promise<Result<boolean>> {
  const { data, error } = await rpc(client, "season_story_seen", { p_player: player, p_season: season, p_start: new Date(startMs).toISOString() });
  return { data: data === true, error };
}

/** The Joulz Rating of each player given who has one now. */
export async function readJoulz(client: Db, players: readonly string[]): Promise<Result<Map<string, number>>> {
  if (!players.length) return { data: new Map(), error: null };
  const { data, error } = await from(client, "rated_profiles").select("player_id, joulz").in("player_id", players).not("joulz", "is", null);
  return { data: new Map((data ?? []).map((r) => [str(r["player_id"]), num(r["joulz"]) ?? 0])), error };
}

/* ------------------------------------------------------------------ best moments */

export type MomentKind = "first200" | "ended_run" | "comeback" | "higher_tier" | "best" | "fastest" | "swing";

export interface StoredMoment {
  id: string;
  userId: string;
  matchId: string;
  idx: number;
  type: string;
  kind: MomentKind;
  detail: Raw;
  score: number;
  timeMs: number | null;
  won: boolean;
  gamesWon: number;
  gamesLost: number;
  games: number;
  atMs: number;
  pinned: boolean;
}

const momentOf = (o: Raw): StoredMoment => ({
  id: str(o["id"]),
  userId: str(o["user_id"]),
  matchId: str(o["match_id"]),
  idx: num(o["idx"]) ?? 0,
  type: str(o["type"]),
  kind: str(o["kind"]) as MomentKind,
  detail: rec(o["detail"]),
  score: num(o["score"]) ?? 0,
  timeMs: num(o["time_ms"]),
  won: o["won"] === true,
  gamesWon: num(o["games_won"]) ?? 0,
  gamesLost: num(o["games_lost"]) ?? 0,
  games: num(o["games"]) ?? 0,
  atMs: ms(o["at"]),
  pinned: !!o["pinned_at"],
});

/** Keeps the moments of the player's matches that have none yet. */
export async function keepMoments(client: Db, player: string): Promise<{ error: Failure }> {
  return { error: (await rpc(client, "rated_moments_keep", { p_player: player })).error };
}

/** The most moments one read of the collection answers. */
export const MOMENTS_MAX = 300;

/** A player's kept moments, the newest first. */
export async function readMoments(client: Db, player: string): Promise<Result<StoredMoment[]>> {
  const { data, error } = await from(client, "rated_moments").select("*").eq("user_id", player).order("at", { ascending: false }).limit(MOMENTS_MAX);
  return { data: (data ?? []).map(momentOf), error };
}

/** One of the player's own moments: by its id, or by its match. */
export async function readMoment(client: Db, player: string, by: { id: string } | { matchId: string }): Promise<Result<StoredMoment | null>> {
  const rows = from(client, "rated_moments").select("*").eq("user_id", player);
  const { data, error } = await ("id" in by ? rows.eq("id", by.id) : rows.eq("match_id", by.matchId)).limit(1);
  return { data: data?.[0] ? momentOf(data[0]) : null, error };
}

/** Where a match was played: its room, and each live player's slot in it. */
export async function readMatchRoom(client: Db, matchId: string): Promise<Result<{ duelId: string; slots: Map<string, number> } | null>> {
  const [match, players] = await Promise.all([
    client.from("mm_matches").select("duel_id").eq("id", matchId).maybeSingle(),
    client.from("mm_match_players").select("user_id, slot").eq("match_id", matchId),
  ]);
  const duelId = match.data?.duel_id;
  return { data: duelId ? { duelId, slots: new Map((players.data ?? []).map((p) => [p.user_id, p.slot])) } : null, error: match.error ?? players.error };
}

export async function pinMoment(client: Db, player: string, moment: string, pinned: boolean): Promise<Result<boolean>> {
  const { data, error } = await rpc(client, "rated_moment_pin", { p_player: player, p_moment: moment, p_pinned: pinned });
  return { data: data === true, error };
}

/** The link to a moment of the player's own, made once for each choice; null when it isn't theirs. */
export async function linkMoment(
  client: Db,
  player: string,
  q: { moment: string; code: string; showName: boolean; pick: number; challenge: string | null },
): Promise<Result<string | null>> {
  const { data, error } = await rpc(client, "rated_moment_link", {
    p_player: player, p_moment: q.moment, p_code: q.code, p_show_name: q.showName, p_pick: q.pick, p_challenge: q.challenge,
  });
  return { data: str(data) || null, error };
}

/** Turns every link to a moment off. */
export async function unlinkMoment(client: Db, player: string, moment: string): Promise<Result<number>> {
  const { data, error } = await rpc(client, "rated_moment_links_off", { p_player: player, p_moment: moment });
  return { data: num(data) ?? 0, error };
}

/** What a shared link opens; null for a code that never was or was turned off. */
export async function readMomentLink(client: Db, code: string): Promise<Result<{ moment: StoredMoment; showName: boolean; pick: number; challenge: string | null } | null>> {
  const link = await from(client, "rated_moment_links").select("*").eq("code", code).is("off_at", null).limit(1);
  const row = link.data?.[0];
  if (link.error || !row) return { data: null, error: link.error };
  const { data, error } = await from(client, "rated_moments").select("*").eq("id", str(row["moment_id"])).limit(1);
  return {
    data: data?.[0] ? { moment: momentOf(data[0]), showName: row["show_name"] === true, pick: num(row["pick"]) ?? 0, challenge: str(row["challenge"]) || null } : null,
    error,
  };
}
