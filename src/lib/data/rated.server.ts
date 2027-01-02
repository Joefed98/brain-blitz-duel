/**
 * Rated matchmaking's tables (wave 3, W3b; supabase/migrations/20261114200000_matchmaking.sql): the queue,
 * matches and their players, rated runs, run uses and live progress, plus the reads of rooms and the Daily that the
 * recorded-run fallback needs. Server only (service role); no phone reads any of it.
 */
import type { Db, Json, Tables, TablesInsert } from "./db.server";
import type { Result } from "./rooms.server";

export type RatedQueueRow = Tables<"mm_queue">;
export type RatedMatchRow = Tables<"mm_matches">;
export type RatedMatchPlayerRow = Tables<"mm_match_players">;
export type RatedRunRow = Tables<"mm_runs">;
export type RatedProgressRow = Tables<"mm_progress">;

/* ------------------------------------------------------------------ testers */

/** On D1's tester list (shop.testers, read through public.mm_is_tester; false before D1's migration). */
export async function readIsRatedTester(client: Db, userId: string): Promise<Result<boolean>> {
  const { data, error } = await client.rpc("mm_is_tester", { p_user_id: userId });
  return { data: data === true, error };
}

/* ------------------------------------------------------------------ queue */

export async function readQueueEntry(client: Db, userId: string): Promise<Result<RatedQueueRow | null>> {
  const { data, error } = await client.from("mm_queue").select("*").eq("user_id", userId).maybeSingle();
  return { data, error };
}

/** The searchers held in one match, in their seats' order. */
export async function readClaimed(client: Db, matchId: string): Promise<Result<RatedQueueRow[]>> {
  const [rows, seats] = await Promise.all([
    client.from("mm_queue").select("*").eq("match_id", matchId),
    client.from("mm_offer_players").select("user_id, slot").eq("match_id", matchId),
  ]);
  const slotOf = (id: string) => seats.data?.find((s) => s.user_id === id)?.slot ?? 9;
  return { data: [...(rows.data ?? [])].sort((a, b) => slotOf(a.user_id) - slotOf(b.user_id)), error: rows.error ?? seats.error };
}

/** Starts (or restarts) a search: replaces a waiting entry, never one a match has claimed. */
export async function writeQueueEntry(client: Db, row: TablesInsert<"mm_queue">): Promise<Result<null>> {
  const { error: cleared } = await client.from("mm_queue").delete().eq("user_id", row.user_id).is("match_id", null);
  if (cleared) return { data: null, error: cleared };
  const { error } = await client.from("mm_queue").insert(row);
  return { data: null, error };
}

/** Ends a search that no match has claimed. */
export async function deleteWaitingEntry(client: Db, userId: string): Promise<Result<null>> {
  const { error } = await client.from("mm_queue").delete().eq("user_id", userId).is("match_id", null);
  return { data: null, error };
}

/** Clears a claimed entry once its player has been told about the match. */
export async function deleteClaimedEntry(client: Db, userId: string, matchId: string): Promise<Result<null>> {
  const { error } = await client.from("mm_queue").delete().eq("user_id", userId).eq("match_id", matchId);
  return { data: null, error };
}

/** The searcher's phone asked: their search stays live (public.mm_queue_seen; a search nobody asks about pairs with nobody). */
export async function markQueueSeen(client: Db, userId: string): Promise<Result<null>> {
  const { error } = await client.rpc("mm_queue_seen", { p_user: userId });
  return { data: null, error };
}

/** The searchers `me` could meet: still there, the same format, choice and side of placement, nearest rating first. */
export async function readWaitingNear(
  client: Db,
  me: { format: string; choice: string; placement: boolean; rating: number },
  band: number,
): Promise<Result<RatedQueueRow[]>> {
  const { data, error } = await client.rpc("mm_queue_near", {
    p_format: me.format,
    p_choice: me.choice,
    p_placement: me.placement,
    p_rating: Math.round(me.rating),
    p_band: band,
    p_limit: 200,
  });
  return { data: data ?? [], error };
}

/** Puts every listed searcher in `matchId`, or none (public.mm_queue_claim). */
export async function claimQueue(
  client: Db,
  input: { users: string[]; matchId: string; format: string; choice: string },
): Promise<Result<boolean>> {
  const { data, error } = await client.rpc("mm_queue_claim", {
    p_users: input.users,
    p_match: input.matchId,
    p_format: input.format,
    p_choice: input.choice,
  });
  return { data: data === true, error };
}

/* ------------------------------------------------------------------ accept and decline (docs/rated/accept.md) */

/** One player's view of an offer (public.mm_offer_look). `rating` and `placement` are the seat's own, while it is held. */
export interface OfferLook {
  state: "open" | "making" | "made" | "closed";
  kind: "live" | "recorded";
  format: string;
  choice: string;
  rival: Json | null;
  left_ms: number;
  players: { user_id: string; slot: number; auto: boolean; accepted: boolean; missed: "declined" | "ran_out" | null; rating: number | null; placement: boolean | null }[];
}

/** Seats and offers a match, or neither (false: someone was taken or gone meanwhile). */
export async function makeOffer(
  client: Db,
  input: { matchId: string; users: string[]; kind: "live" | "recorded"; format: string; choice: string; seconds: number; rival?: Json; run?: Json },
): Promise<Result<boolean>> {
  const { data, error } = await client.rpc("mm_offer_make", {
    p_match: input.matchId,
    p_users: input.users,
    p_kind: input.kind,
    p_format: input.format,
    p_choice: input.choice,
    p_seconds: input.seconds,
    ...(input.rival === undefined ? {} : { p_rival: input.rival }),
    ...(input.run === undefined ? {} : { p_run: input.run }),
  });
  return { data: data === true, error };
}

/** What the player's offer is now (null: not one of its players). Notes that they were shown it, and closes one whose time is up. */
export async function lookAtOffer(client: Db, userId: string, matchId: string): Promise<Result<OfferLook | null>> {
  const { data, error } = await client.rpc("mm_offer_look", { p_user: userId, p_match: matchId });
  return { data: (data as unknown as OfferLook | null) ?? null, error };
}

/** Accept or decline. "make": everyone is in, and this caller (one alone) makes the match. */
export async function answerOffer(client: Db, userId: string, matchId: string, accept: boolean): Promise<Result<"make" | "waiting" | "closed">> {
  const { data, error } = await client.rpc("mm_offer_answer", { p_user: userId, p_match: matchId, p_accept: accept });
  return { data: data === "make" || data === "waiting" ? data : "closed", error };
}

/** The offer's match was made, or couldn't be (everyone goes back to searching). */
export async function finishOffer(client: Db, matchId: string, made: boolean): Promise<Result<null>> {
  const { error } = await client.rpc("mm_offer_done", { p_match: matchId, p_made: made });
  return { data: null, error };
}

/** The chosen recorded run an offer holds, until the match is made. */
export async function readOfferRun(client: Db, matchId: string): Promise<Result<Json | null>> {
  const { data, error } = await client.from("mm_offers").select("run").eq("match_id", matchId).maybeSingle();
  return { data: data?.run ?? null, error };
}

/** When the player turned a match down or let one run out, ms (public.mm_recent_misses). */
export async function readRecentMisses(client: Db, userId: string, sinceIso: string): Promise<Result<number[]>> {
  const { data, error } = await client.rpc("mm_recent_misses", { p_user: userId, p_since: sinceIso });
  return { data: timesOf(data), error };
}

/* ------------------------------------------------------------------ matches */

export async function insertRatedMatch(client: Db, row: TablesInsert<"mm_matches">): Promise<Result<null>> {
  const { error } = await client.from("mm_matches").insert(row);
  return { data: null, error };
}

export async function insertMatchPlayers(client: Db, rows: TablesInsert<"mm_match_players">[]): Promise<Result<null>> {
  const { error } = await client.from("mm_match_players").insert(rows);
  return { data: null, error };
}

export async function readRatedMatch(client: Db, matchId: string): Promise<Result<RatedMatchRow | null>> {
  const { data, error } = await client.from("mm_matches").select("*").eq("id", matchId).maybeSingle();
  return { data, error };
}

export async function readMatchByRoom(client: Db, roomId: string): Promise<Result<RatedMatchRow | null>> {
  const { data, error } = await client.from("mm_matches").select("*").eq("duel_id", roomId).maybeSingle();
  return { data, error };
}

export async function readMatchPlayers(client: Db, matchId: string): Promise<Result<RatedMatchPlayerRow[]>> {
  const { data, error } = await client
    .from("mm_match_players")
    .select("*")
    .eq("match_id", matchId)
    .order("slot", { ascending: true });
  return { data: data ?? [], error };
}

/** The player's matches still open (at most a few), joined in the database however long their history is. */
export async function readOpenMatchIds(client: Db, userId: string): Promise<Result<string[]>> {
  const { data, error } = await client.rpc("mm_open_matches", { p_user: userId });
  return { data: data ?? [], error };
}

/** A settled live match two players both played, from the first one's seat: their slot and who the result says won. */
export interface MatchBetween {
  slot: number;
  result: Json;
}

/** The settled live matches both players played (head to head; recorded matches have one player, so never match). */
export async function readSettledLiveMatchesBetween(client: Db, userId: string, opponentId: string): Promise<Result<MatchBetween[]>> {
  const { data, error } = await client.rpc("mm_matches_between", { p_user: userId, p_other: opponentId });
  return { data: (data ?? []) as unknown as MatchBetween[], error };
}

/** The owner of the viewer's most recent recorded opponent. */
export async function readLastRecordedOwner(client: Db, viewerId: string): Promise<Result<string | null>> {
  const { data, error } = await client.rpc("mm_last_recorded_owner", { p_user: viewerId });
  return { data: data ?? null, error };
}

/** Finished matches nobody has settled, `quietSeconds` after they ended (public.mm_matches_to_settle), in no order. */
export async function readMatchesToSettle(client: Db, quietSeconds: number, limit: number): Promise<Result<string[]>> {
  const { data, error } = await client.rpc("mm_matches_to_settle", { p_quiet_seconds: quietSeconds, p_lease_seconds: SETTLE_LEASE_S, p_limit: limit });
  return { data: data ?? [], error };
}

/** Live matches still being played whose every player has been gone for `quietSeconds` (public.mm_matches_left). */
export async function readMatchesLeft(client: Db, quietSeconds: number, limit: number): Promise<Result<string[]>> {
  const { data, error } = await client.rpc("mm_matches_left", { p_quiet_seconds: quietSeconds, p_limit: limit });
  return { data: data ?? [], error };
}

/** How long a claim to settle a match holds before another caller may take it over (the worker holding it stopped). */
export const SETTLE_LEASE_S = 30;

/**
 * Claims a match for settling (public.mm_claim_settle): playing → settling, or a settling match whose claim has run
 * out. The claim's time for exactly one caller, null for everyone else.
 */
export async function claimSettle(client: Db, matchId: string, finishedAt: string): Promise<Result<string | null>> {
  const { data, error } = await client.rpc("mm_claim_settle", { p_match: matchId, p_finished_at: finishedAt, p_lease_seconds: SETTLE_LEASE_S });
  return { data: typeof data === "string" ? data : null, error };
}

/**
 * The settle went through: the result is stored and the match settled. False when this caller's claim (`claimedAt`) no
 * longer holds: the match was settled, or taken over by a later caller, whose result is the one that counts.
 */
export async function markSettled(client: Db, matchId: string, claimedAt: string, result: Json, at: string): Promise<Result<boolean>> {
  const { data, error } = await client
    .from("mm_matches")
    .update({ status: "settled", result, settled_at: at })
    .eq("id", matchId)
    .eq("status", "settling")
    .eq("settling_at", claimedAt)
    .select("id");
  return { data: (data ?? []).length === 1, error };
}

/** The settle failed: this caller's own claim goes back to playing, so the next call retries at once. */
export async function releaseSettle(client: Db, matchId: string, claimedAt: string): Promise<Result<null>> {
  const { error } = await client
    .from("mm_matches")
    .update({ status: "playing", settling_at: null })
    .eq("id", matchId)
    .eq("status", "settling")
    .eq("settling_at", claimedAt);
  return { data: null, error };
}

/** A player's rematch accept (the first one stands). */
export async function writeRematchAccept(client: Db, matchId: string, userId: string, at: string): Promise<Result<null>> {
  const { error } = await client
    .from("mm_match_players")
    .update({ rematch_at: at })
    .eq("match_id", matchId)
    .eq("user_id", userId)
    .is("rematch_at", null);
  return { data: null, error };
}

/** Takes back the player's rematch accepts since `sinceIso`: they are searching for someone else. */
export async function withdrawRematchAccepts(client: Db, userId: string, sinceIso: string): Promise<Result<null>> {
  const { error } = await client.from("mm_match_players").update({ rematch_at: null }).eq("user_id", userId).gte("rematch_at", sinceIso);
  return { data: null, error };
}

export type RematchReserve = "reserved" | "taken" | "unready" | "busy";

/** Reserves every seat of a rematch, or none (public.mm_rematch_reserve; "reserved" for exactly one caller). */
export async function reserveRematch(client: Db, matchId: string, rematchId: string): Promise<Result<RematchReserve>> {
  const { data, error } = await client.rpc("mm_rematch_reserve", { p_match: matchId, p_rematch: rematchId });
  return { data: (data ?? "unready") as RematchReserve, error };
}

/**
 * Lets a reserved rematch and its seats go, so asking again makes it (public.mm_rematch_release). With `staleSeconds`
 * only one reserved longer ago than that and never made. True when it was let go.
 */
export async function releaseRematch(client: Db, matchId: string, rematchId: string, staleSeconds?: number): Promise<Result<boolean>> {
  const { data, error } = await client.rpc("mm_rematch_release", {
    p_match: matchId,
    p_rematch: rematchId,
    ...(staleSeconds === undefined ? {} : { p_stale_seconds: staleSeconds }),
  });
  return { data: data === true, error };
}

/* ------------------------------------------------------------------ runs and uses */

export async function insertRatedRuns(client: Db, rows: TablesInsert<"mm_runs">[]): Promise<Result<null>> {
  if (!rows.length) return { data: null, error: null };
  const { error } = await client.from("mm_runs").upsert(rows, { onConflict: "key", ignoreDuplicates: true });
  return { data: null, error };
}

/** Rated runs of this format and choice since `sinceIso`, newest first. */
export async function readRatedRuns(client: Db, format: string, choice: string, sinceIso: string): Promise<Result<RatedRunRow[]>> {
  const { data, error } = await client
    .from("mm_runs")
    .select("*")
    .eq("format", format)
    .eq("choice", choice)
    .gte("recorded_at", sinceIso)
    .order("recorded_at", { ascending: false })
    .limit(500);
  return { data: data ?? [], error };
}

/** How many times each run has been played against since `dayStartIso`. */
export async function readRunUses(client: Db, keys: string[], dayStartIso: string): Promise<Result<Map<string, number>>> {
  const counts = new Map<string, number>();
  if (!keys.length) return { data: counts, error: null };
  const { data, error } = await client
    .from("mm_run_uses")
    .select("run_key")
    .in("run_key", keys)
    .gte("used_at", dayStartIso);
  for (const row of data ?? []) counts.set(row.run_key, (counts.get(row.run_key) ?? 0) + 1);
  return { data: counts, error };
}

/** Counts one use of a run unless it already has `max` today (public.mm_run_use). */
export async function useRun(
  client: Db,
  input: { key: string; viewerId: string; matchId: string; dayStartIso: string; max: number },
): Promise<Result<boolean>> {
  const { data, error } = await client.rpc("mm_run_use", {
    p_key: input.key,
    p_viewer: input.viewerId,
    p_match: input.matchId,
    p_day_start: input.dayStartIso,
    p_max: input.max,
  });
  return { data: data === true, error };
}

/* ------------------------------------------------------------------ live progress (display only) */

export async function writeProgress(client: Db, row: TablesInsert<"mm_progress">): Promise<Result<null>> {
  const { error } = await client.from("mm_progress").upsert(row, { onConflict: "match_id,user_id" });
  return { data: null, error };
}

export async function readProgress(client: Db, matchId: string): Promise<Result<RatedProgressRow[]>> {
  const { data, error } = await client.from("mm_progress").select("*").eq("match_id", matchId);
  return { data: data ?? [], error };
}

/* ------------------------------------------------------------------ fallback sources */

/** A finished room's stored deal and the players' results (the recorded-run fallback). */
export interface FinishedRoomSource {
  room: Pick<Tables<"duels">, "id" | "puzzles_public" | "phase_started_at">;
  privatePuzzles: Record<string, unknown>[];
  players: Pick<Tables<"duel_players">, "player_slot" | "user_id" | "display_name">[];
  results: (Pick<Tables<"round_results">, "player_slot" | "round_number" | "score" | "ms_remaining" | "reaction_avg_ms" | "answer" | "extra"> & { look: Json | null })[];
}

/** E1's stored look on a result row (wave 2, the `look` column; null before E1's migration or for none). */
function lookOf(row: object): Json | null {
  return "look" in row ? ((row as { look: Json | null }).look ?? null) : null;
}

/**
 * The deal origins of every room the player has sat in (supabase/migrations/20261117500200_recorded_run_origins.sql):
 * their joins, their seats and seats archived by Play again. A recorded run from any of these deals is never theirs.
 */
export async function readSeenDealOrigins(client: Db, userId: string): Promise<Result<Set<string>>> {
  const { data, error } = await client.rpc("mm_seen_deal_origins", { p_user_id: userId });
  // A set of uuids comes back as plain values (an object per row is read too).
  const ids = ((data ?? []) as unknown[]).map((r) => (typeof r === "string" ? r : (r as { mm_seen_deal_origins?: string } | null)?.mm_seen_deal_origins));
  return { data: new Set(ids.filter((id): id is string => typeof id === "string" && id.length > 0)), error };
}

/** The boards of these games the players have met in any mode, newest first (mm_seen_puzzles). */
export async function readSeenPuzzles(client: Db, userIds: readonly string[], types: readonly string[]): Promise<Result<Json[]>> {
  if (!userIds.length || !types.length) return { data: [], error: null };
  const { data, error } = await client.rpc("mm_seen_puzzles", { p_users: [...userIds], p_types: [...types] });
  return { data: data ?? [], error };
}

/** Which of these async rooms (Dailies) the player has an attempt in. */
export async function readOwnAsyncRooms(client: Db, userId: string, roomIds: string[]): Promise<Result<Set<string>>> {
  if (!roomIds.length) return { data: new Set(), error: null };
  const { data, error } = await client.from("async_attempts").select("room_id").eq("user_id", userId).in("room_id", roomIds);
  return { data: new Set((data ?? []).map((r) => r.room_id)), error };
}

/** Finished, not disbanded rooms that ended since `sinceIso`, newest first (rated rooms left out by the caller). */
export async function readFinishedRoomIds(client: Db, sinceIso: string, limit: number): Promise<Result<string[]>> {
  const { data, error } = await client
    .from("duels")
    .select("id")
    .eq("status", "finished")
    .is("disbanded_at", null)
    .gte("phase_started_at", sinceIso)
    .order("phase_started_at", { ascending: false })
    .limit(limit);
  return { data: (data ?? []).map((r) => r.id), error };
}

/** Which of these rooms are rated matches' rooms. */
export async function readRatedRoomIds(client: Db, roomIds: string[]): Promise<Result<Set<string>>> {
  if (!roomIds.length) return { data: new Set(), error: null };
  const { data, error } = await client.from("mm_matches").select("duel_id").in("duel_id", roomIds);
  return { data: new Set((data ?? []).map((r) => r.duel_id).filter((id): id is string => !!id)), error };
}

export async function readFinishedRoomSource(client: Db, roomId: string): Promise<Result<FinishedRoomSource | null>> {
  const { data: room, error } = await client.from("duels").select("id, puzzles_public, phase_started_at").eq("id", roomId).maybeSingle();
  if (error || !room) return { data: null, error };
  const [{ data: secrets, error: e1 }, { data: players, error: e2 }, { data: results, error: e3 }] = await Promise.all([
    client.from("duel_secrets").select("puzzles_private, puzzles_public").eq("duel_id", roomId).maybeSingle(),
    client.from("duel_players").select("player_slot, user_id, display_name").eq("duel_id", roomId),
    // "*" so E1's `look` comes with each row once its migration is applied (and nothing breaks before).
    client.from("round_results").select("*").eq("duel_id", roomId),
  ]);
  const priv = Array.isArray(secrets?.puzzles_private) ? (secrets.puzzles_private as Record<string, unknown>[]) : [];
  // A room that never finished keeps its public halves held on the server (rooms.server.ts withHeldPuzzles).
  const held = Array.isArray(secrets?.puzzles_public) && secrets.puzzles_public.length > 0 ? secrets.puzzles_public : null;
  const empty = !Array.isArray(room.puzzles_public) || room.puzzles_public.length === 0;
  return {
    data: {
      room: held && empty ? { ...room, puzzles_public: held } : room,
      privatePuzzles: priv,
      players: players ?? [],
      results: (results ?? []).map((r) => ({
        player_slot: r.player_slot, round_number: r.round_number, score: r.score, ms_remaining: r.ms_remaining,
        reaction_avg_ms: r.reaction_avg_ms, answer: r.answer, extra: r.extra, look: lookOf(r),
      })),
    },
    error: e1 ?? e2 ?? e3 ?? null,
  };
}

/** A finished Daily attempt and its room's deal (the recorded-run fallback). */
export interface DailyAttemptSource {
  attempt: Pick<Tables<"async_attempts">, "id" | "user_id" | "display_name" | "finished_at">;
  room: Pick<Tables<"async_rooms">, "id" | "kind" | "puzzles_public">;
  privatePuzzles: Record<string, unknown>[];
  results: (Pick<Tables<"async_results">, "round_number" | "score" | "ms_remaining" | "reaction_avg_ms" | "answer" | "answered" | "extra"> & { look: Json | null })[];
}

/** Daily attempts finished since `sinceIso`, newest first (never challenges). */
export async function readFinishedDailyAttemptIds(client: Db, sinceIso: string, limit: number): Promise<Result<string[]>> {
  const { data: rooms, error } = await client
    .from("async_rooms")
    .select("id")
    .in("kind", ["daily_puzzle", "daily_arcade"])
    .gte("closes_at", sinceIso);
  if (error || !rooms?.length) return { data: [], error };
  const { data, error: e2 } = await client
    .from("async_attempts")
    .select("id")
    .in("room_id", rooms.map((r) => r.id))
    .not("finished_at", "is", null)
    .gte("finished_at", sinceIso)
    .order("finished_at", { ascending: false })
    .limit(limit);
  return { data: (data ?? []).map((r) => r.id), error: e2 };
}

export async function readDailyAttemptSource(client: Db, attemptId: string): Promise<Result<DailyAttemptSource | null>> {
  const { data: attempt, error } = await client
    .from("async_attempts")
    .select("id, user_id, display_name, finished_at, room_id")
    .eq("id", attemptId)
    .maybeSingle();
  if (error || !attempt) return { data: null, error };
  const [{ data: room, error: e1 }, { data: secrets, error: e2 }, { data: results, error: e3 }] = await Promise.all([
    client.from("async_rooms").select("id, kind, puzzles_public").eq("id", attempt.room_id).maybeSingle(),
    client.from("async_room_secrets").select("puzzles_private").eq("room_id", attempt.room_id).maybeSingle(),
    client.from("async_results").select("*").eq("attempt_id", attemptId),
  ]);
  if (!room) return { data: null, error: e1 ?? e2 ?? e3 ?? null };
  const priv = Array.isArray(secrets?.puzzles_private) ? (secrets.puzzles_private as Record<string, unknown>[]) : [];
  return {
    data: {
      attempt: { id: attempt.id, user_id: attempt.user_id, display_name: attempt.display_name, finished_at: attempt.finished_at },
      room,
      privatePuzzles: priv,
      results: (results ?? []).map((r) => ({
        round_number: r.round_number, score: r.score, ms_remaining: r.ms_remaining, reaction_avg_ms: r.reaction_avg_ms,
        answer: r.answer, answered: r.answered, extra: r.extra, look: lookOf(r),
      })),
    },
    error: e2 ?? e3 ?? null,
  };
}

/** Undoes a claim no match was made for (a recorded run that couldn't be taken after all). */
export async function releaseClaim(client: Db, userId: string, matchId: string): Promise<Result<null>> {
  const { error } = await client.from("mm_queue").update({ match_id: null, claimed_at: null }).eq("user_id", userId).eq("match_id", matchId);
  return { data: null, error };
}

export async function readRatedRun(client: Db, key: string): Promise<Result<RatedRunRow | null>> {
  const { data, error } = await client.from("mm_runs").select("*").eq("key", key).maybeSingle();
  return { data, error };
}

/* ------------------------------------------------------------------ practice deals (Practice as a recorded-run source) */

export type PracticeDealRow = Tables<"mm_practice_deals">;

/** Stores a counted Practice play's deal (once per play). */
export async function insertPracticeDeal(client: Db, row: TablesInsert<"mm_practice_deals">): Promise<Result<null>> {
  const { error } = await client.from("mm_practice_deals").upsert(row, { onConflict: "play_id", ignoreDuplicates: true });
  return { data: null, error };
}

/** Practice deals since `sinceIso`, newest first, never the viewer's own and never flagged. */
export async function readRecentPracticeDeals(client: Db, sinceIso: string, viewerId: string, limit: number): Promise<Result<PracticeDealRow[]>> {
  const { data, error } = await client
    .from("mm_practice_deals")
    .select("*")
    .gte("recorded_at", sinceIso)
    .neq("user_id", viewerId)
    .eq("flagged", false)
    .order("recorded_at", { ascending: false })
    .limit(limit);
  return { data: data ?? [], error };
}

/** Which of these users have asked to delete their account (hidden at once, removed after 30 days). */
export async function readDeletionRequested(client: Db, userIds: string[]): Promise<Result<Set<string>>> {
  if (!userIds.length) return { data: new Set(), error: null };
  const { data, error } = await client.from("profiles").select("user_id, deletion_requested_at").in("user_id", userIds);
  return { data: new Set((data ?? []).filter((r) => r.deletion_requested_at !== null).map((r) => r.user_id)), error };
}

/** Removes Practice deals older than 15 days (public.mm_purge_practice_deals); answers how many went. */
export async function purgePracticeDeals(client: Db): Promise<Result<number>> {
  const { data, error } = await client.rpc("mm_purge_practice_deals");
  return { data: typeof data === "number" ? data : 0, error };
}

/* ------------------------------------------------------------------ leaving a match (Joe, 12 Nov 2026) */

/** A player's own Leave, once. */
export async function markMatchPlayerLeft(client: Db, matchId: string, userId: string, at: string): Promise<Result<null>> {
  const { error } = await client.from("mm_match_players").update({ left_at: at }).eq("match_id", matchId).eq("user_id", userId).is("left_at", null);
  return { data: null, error };
}

/** Marks a player who never came to a live game stored at `since` as gone, once; not one who has said since then that they are here. */
export async function markNoShowLeft(client: Db, matchId: string, userId: string, at: string, since: string): Promise<Result<null>> {
  const { error } = await client.from("mm_match_players").update({ left_at: at }).eq("match_id", matchId).eq("user_id", userId).is("left_at", null).lt("stayed_at", since);
  return { data: null, error };
}

/** They are here, and the mark that was read (null: none yet) goes: a Leave pressed since isn't touched. True when it was written. */
export async function noteNoShowStays(client: Db, matchId: string, userId: string, leftAt: string | null, at: string): Promise<Result<boolean>> {
  const mine = client.from("mm_match_players").update({ left_at: null, stayed_at: at }).eq("match_id", matchId).eq("user_id", userId).is("gone_at", null);
  const { data, error } = await (leftAt === null ? mine.is("left_at", null) : mine.eq("left_at", leftAt)).select("user_id");
  return { data: (data ?? []).length === 1, error };
}

/** Players found gone for good from a 4- or 8-player match that carries on, once each. */
export async function markMatchPlayersGone(client: Db, matchId: string, userIds: string[], at: string): Promise<Result<null>> {
  if (!userIds.length) return { data: null, error: null };
  const { error } = await client.from("mm_match_players").update({ gone_at: at }).eq("match_id", matchId).in("user_id", userIds).is("gone_at", null);
  return { data: null, error };
}

/** Ends a playing match by an abort or a forfeit; true for exactly one caller. An abort also marks it abandoned. */
export async function claimMatchEnd(
  client: Db,
  matchId: string,
  end: { ended: "abort" | "forfeit"; at: string; step: string; leavers: Json },
): Promise<Result<boolean>> {
  const { data, error } = await client
    .from("mm_matches")
    .update({ ended: end.ended, ended_at: end.at, ended_step: end.step, leavers: end.leavers, ...(end.ended === "abort" ? { status: "abandoned" } : {}) })
    .eq("id", matchId)
    .eq("status", "playing")
    .is("ended", null)
    .select("id");
  return { data: (data ?? []).length === 1, error };
}

/** A rated room ended by a forfeit or an abort: finished now (an abort also disbanded), guarded on it still playing. */
export async function endRatedRoom(client: Db, roomId: string, at: string, disband: boolean): Promise<Result<null>> {
  const { error } = await client
    .from("duels")
    .update(disband ? { status: "finished", phase_started_at: at, disbanded_at: at } : { status: "finished", phase_started_at: at })
    .eq("id", roomId)
    .eq("status", "in_progress");
  return { data: null, error };
}

/** A recorded match its player left for good: the room ends on game `round`, guarded on it still playing. */
export async function endRunOutRoom(client: Db, roomId: string, round: number, at: string): Promise<Result<null>> {
  const { error } = await client
    .from("duels")
    .update({ status: "finished", current_round: round, phase_started_at: at })
    .eq("id", roomId)
    .eq("status", "in_progress");
  return { data: null, error };
}

/** The leavers of a rated room no longer take part (the room's own flow stops waiting for them). */
export async function markRoomPlayersLeft(client: Db, roomId: string, userIds: string[]): Promise<Result<null>> {
  if (!userIds.length) return { data: null, error: null };
  const { error } = await client.from("duel_players").update({ status: "left" }).eq("duel_id", roomId).in("user_id", userIds);
  return { data: null, error };
}

/**
 * When this player was among an aborted live match's leavers (left during set-up) since `sinceIso`, newest first
 * (public.mm_recent_aborts, service role; the queue's cooldown). Empty on a database without the function.
 */
export async function readRecentAborts(client: Db, userId: string, sinceIso: string): Promise<Result<number[]>> {
  const { data, error } = await client.rpc("mm_recent_aborts", { p_user: userId, p_since: sinceIso });
  return { data: timesOf(data, "mm_recent_aborts"), error };
}

/** A set of times as the database answers it: plain values, or an object a row. */
function timesOf(data: unknown, name = "mm_recent_misses"): number[] {
  return ((Array.isArray(data) ? data : []) as unknown[])
    .map((r) => Date.parse(typeof r === "string" ? r : String((r as Record<string, unknown>)?.[name] ?? "")))
    .filter(Number.isFinite);
}
