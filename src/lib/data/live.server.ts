/**
 * A live round's attempt (docs/live/audit-fixes-dec26.md; supabase/migrations/20261226130000_live_attempts.sql): opened
 * once, decided once, and what the live server said when it could not be stored. Server only. Used only while a room plays
 * a live round.
 */
import type { LiveManifest } from "@/lib/live/attempt/round";
import type { ResultColumns } from "@/lib/round/result";

import { asJson, type Db } from "./db.server";
import type { Result } from "./rooms.server";

export interface LiveAttemptKey {
  duel_id: string;
  game_index: number;
  round_number: number;
}
/** What is fixed when the round's play opens. */
export interface LiveAttemptTerms extends LiveAttemptKey {
  manifest: LiveManifest;
  opened_at: string;
  join_by: string;
  play_by: string;
}
export interface LiveAttemptRow extends LiveAttemptTerms {
  asked: number[];
  held: string | null;
  state: "open" | "stored" | "void";
  reason: string | null;
  record_sum: string | null;
}

export async function readLiveAttempt(client: Db, { duel_id, game_index, round_number }: LiveAttemptKey): Promise<Result<LiveAttemptRow | null>> {
  const { data, error } = await client
    .from("live_attempts")
    .select("duel_id, game_index, round_number, manifest, opened_at, join_by, play_by, asked, held, state, reason, record_sum")
    .eq("duel_id", duel_id)
    .eq("game_index", game_index)
    .eq("round_number", round_number)
    .maybeSingle();
  return { data: data as unknown as LiveAttemptRow | null, error };
}

/** The record of a room's whole match, once the round is stored. Null: there is none. */
export async function readLiveRecord(client: Db, { duel_id, game_index, round_number }: LiveAttemptKey): Promise<Result<string | null>> {
  const { data, error } = await client.from("live_attempts").select("record").eq("duel_id", duel_id).eq("game_index", game_index).eq("round_number", round_number).eq("state", "stored").maybeSingle();
  return { data: (data as { record: string | null } | null)?.record ?? null, error };
}

/** The round's attempt, opened on these terms if nobody had. `asked`: the slot asking for a ticket. Null: the room is not in that round's play. */
export async function openLiveAttempt(client: Db, terms: LiveAttemptTerms, asked?: number): Promise<Result<LiveAttemptRow | null>> {
  const { data, error } = await client.rpc("open_live_attempt", { p_attempt: asJson(terms), ...(asked === undefined ? {} : { p_asked: asked }) });
  return { data: data as unknown as LiveAttemptRow | null, error };
}

export interface LiveDecision {
  attempt: LiveAttemptTerms;
  state: "stored" | "void";
  reason: string | null;
  record: string | null;
  results: (ResultColumns & { player_slot: number })[];
  at: string;
}

/** Decides it, in one transaction: results, record, the room's move to the reveal and the round's end. What each answer means is in the migration. */
export async function settleLiveAttempt(client: Db, decision: LiveDecision): Promise<Result<"stored" | "void" | "again" | "conflict" | "over" | null>> {
  const { data, error } = await client.rpc("settle_live_attempt", { p: asJson(decision) });
  return { data: data as "stored" | "void" | "again" | "conflict" | "over" | null, error };
}

/** `final`: it was about this very attempt, so the round can end without a result. */
export async function holdLiveEvidence(client: Db, { duel_id, game_index, round_number }: LiveAttemptKey, why: string, body: unknown, final: boolean): Promise<Result<null>> {
  const { error } = await client.rpc("hold_live_evidence", { p_room: duel_id, p_game: game_index, p_round: round_number, p_why: why, p_body: asJson(body), p_final: final });
  return { data: null, error };
}

/** What a seat's phone said it can play live, and when (supabase/migrations/20261230120000_live_phones.sql). */
export interface LivePhoneRow {
  player_slot: number;
  games: string[];
  seen_at: string;
}

export async function writeLivePhone(client: Db, roomId: string, slot: number, games: readonly string[], at: string): Promise<Result<null>> {
  const { error } = await client.from("live_phones").upsert({ duel_id: roomId, player_slot: slot, games: [...games], seen_at: at }, { onConflict: "duel_id,player_slot" });
  return { data: null, error };
}

export async function readLivePhones(client: Db, roomId: string): Promise<Result<LivePhoneRow[] | null>> {
  const { data, error } = await client.from("live_phones").select("player_slot, games, seen_at").eq("duel_id", roomId);
  return { data, error };
}

/** Whose rooms may be dealt live, and whether any may (supabase/migrations/20270101100000_live_door.sql). */
export async function readLiveDoor(client: Db): Promise<Result<{ open: boolean; hosts: string[] } | null>> {
  const { data, error } = await client.from("live_door").select("open, hosts").maybeSingle();
  return { data, error };
}

/** The latest rooms of these hosts that aren't being played: the ones that may be dealt next. */
export async function readRoomsToDeal(client: Db, hosts: readonly string[]): Promise<Result<{ id: string }[] | null>> {
  const { data, error } = await client.from("duels").select("id").in("host_user_id", [...hosts]).neq("status", "in_progress").order("created_at", { ascending: false }).limit(40);
  return { data, error };
}

/** Whether Ranked may be dealt live (supabase/migrations/20270102100000_live_ranked.sql): its own door, and the one every live round needs. */
export async function readRankedDoor(client: Db): Promise<Result<{ open: boolean; ranked: boolean } | null>> {
  const { data, error } = await client.from("live_door").select("open, ranked").maybeSingle();
  return { data, error };
}

/** The accounts among these that are let in, with what each one's phone last said it can play. */
export async function readRankedPlayers(client: Db, users: readonly string[]): Promise<Result<{ user_id: string; games: string[]; seen_at: string | null }[] | null>> {
  const { data, error } = await client.from("live_ranked_players").select("user_id, games, seen_at").in("user_id", [...users]);
  return { data, error };
}

/** Keeps a phone's word on its account's own row. An account that isn't let in has none, so nothing is kept of it. */
export async function writeRankedWord(client: Db, userId: string, games: readonly string[], at: string): Promise<Result<null>> {
  const { error } = await client.from("live_ranked_players").update({ games: [...games], seen_at: at }).eq("user_id", userId);
  return { data: null, error };
}

/** When a round's live match was stored, or null: it wasn't, or there was none. */
export async function readLiveStoredAt(client: Db, { duel_id, game_index, round_number }: LiveAttemptKey): Promise<Result<string | null>> {
  const { data, error } = await client.from("live_attempts").select("settled_at").eq("duel_id", duel_id).eq("game_index", game_index).eq("round_number", round_number).eq("state", "stored").maybeSingle();
  return { data: data?.settled_at ?? null, error };
}
