/**
 * A format room's choices (stage 9 PR 2: the veto; `room_choices`, `duel_secrets.format_private` and the veto RPCs,
 * supabase/migrations/20261204120100_room_veto.sql). Server only, through the service-role client: no phone reads or
 * writes room_choices, and its rows are deleted when the veto closes, so who vetoed what is never kept.
 */
import type { Db, DbError, Json } from "./db.server";

export interface Result<T> {
  data: T;
  error: DbError | null;
}

export type VetoCast = "ok" | "closed" | "not_shown" | "not_player" | "locked";

/** A player's veto (changeable until locked), only inside the window and for a shown game. */
export async function castRoomVeto(
  client: Db,
  input: { roomId: string; userId: string; choice: string; lock: boolean; windowMs: number },
): Promise<Result<VetoCast | null>> {
  const { data, error } = await client.rpc("cast_room_veto", {
    p_room_id: input.roomId,
    p_user_id: input.userId,
    p_choice: input.choice,
    p_lock: input.lock,
    p_window_ms: input.windowMs,
  });
  return { data: (data as VetoCast | null) ?? null, error };
}

/** The room's vetoes in this game (each player's latest choice). */
export async function readRoomVetoes(
  client: Db,
  roomId: string,
  gameIndex: number,
): Promise<Result<{ user_id: string; choice: string }[]>> {
  const { data, error } = await client
    .from("room_choices")
    .select("user_id, choice")
    .eq("duel_id", roomId)
    .eq("game_index", gameIndex)
    .eq("kind", "veto");
  return { data: (data ?? []) as { user_id: string; choice: string }[], error };
}

/** A format room's private state (the seed its ties draw on). */
export async function readFormatPrivate(client: Db, roomId: string): Promise<Result<Record<string, unknown> | null>> {
  const { data, error } = await client.from("duel_secrets").select("format_private").eq("duel_id", roomId).maybeSingle();
  return { data: (data?.format_private ?? null) as Record<string, unknown> | null, error };
}

/**
 * The veto's close in one transaction: the kept games (their places in the shown order, in playing order) become the
 * rounds, their held halves follow, the result joins format_state and the reveal begins. False when it had already
 * closed.
 */
export async function closeRoomVeto(
  client: Db,
  input: { roomId: string; keep: number[]; result: Json; at: string },
): Promise<Result<boolean | null>> {
  const { data, error } = await client.rpc("close_room_veto", {
    p_room_id: input.roomId,
    p_keep: input.keep,
    p_result: input.result,
    p_at: input.at,
  });
  return { data: (data as boolean | null) ?? null, error };
}

/**
 * A round's standings into the underdog's pick or the Mystery reveal (room_format_step), with the format's new state;
 * guarded on the round and the standings. True when this call moved the room.
 */
export async function roomFormatStep(
  client: Db,
  input: { roomId: string; round: number; phase: "underdog" | "mystery_reveal"; formatState: Json; at: string },
): Promise<Result<boolean | null>> {
  const { data, error } = await client.rpc("room_format_step", {
    p_room_id: input.roomId,
    p_round: input.round,
    p_phase: input.phase,
    p_format_state: input.formatState,
    p_at: input.at,
  });
  return { data: (data as boolean | null) ?? null, error };
}

/**
 * The underdog's pick in one transaction (close_room_underdog): the chosen option (its place among the dealt three)
 * joins the rounds and the reveal begins. False when it had already been chosen.
 */
export async function closeRoomUnderdog(
  client: Db,
  input: { roomId: string; index: number; result: Json; at: string },
): Promise<Result<boolean | null>> {
  const { data, error } = await client.rpc("close_room_underdog", {
    p_room_id: input.roomId,
    p_index: input.index,
    p_result: input.result,
    p_at: input.at,
  });
  return { data: (data as boolean | null) ?? null, error };
}

/**
 * A knockout room's drop for one round (room_knockout_drop, stage 9 PR 4): appends `out` ({ slot, round }, drop order)
 * to format_state.knockout.out once, while the round's results are on screen. True when this call wrote it.
 */
export async function roomKnockoutDrop(
  client: Db,
  input: { roomId: string; round: number; out: Json },
): Promise<Result<boolean | null>> {
  const { data, error } = await client.rpc("room_knockout_drop", {
    p_room_id: input.roomId,
    p_round: input.round,
    p_out: input.out,
  });
  return { data: (data as boolean | null) ?? null, error };
}

/**
 * One step of a 1v1 draft (room_draft_step, stage 9 PR 5): writes the draft's new state once, guarded on the draft
 * phase and the number of steps taken (`steps`, before this one), and starts the next turn's clock. True when this call
 * wrote it (a second writer for the same turn gets false).
 */
export async function roomDraftStep(
  client: Db,
  input: { roomId: string; steps: number; draft: Json; at: string },
): Promise<Result<boolean | null>> {
  const { data, error } = await client.rpc("room_draft_step", {
    p_room_id: input.roomId,
    p_steps: input.steps,
    p_draft: input.draft,
    p_at: input.at,
  });
  return { data: (data as boolean | null) ?? null, error };
}

/**
 * The draft's close in one transaction (close_room_draft): the pool's games at `keep` (the two picks, then the decider)
 * become the three rounds, the result joins format_state.draft, `mystery` (the decider as round 3, masked until its
 * wheel) joins format_state, and the reveal begins. False when it had already closed.
 */
export async function closeRoomDraft(
  client: Db,
  input: { roomId: string; keep: number[]; result: Json; mystery: Json; at: string },
): Promise<Result<boolean | null>> {
  const { data, error } = await client.rpc("close_room_draft", {
    p_room_id: input.roomId,
    p_keep: input.keep,
    p_result: input.result,
    p_mystery: input.mystery,
    p_at: input.at,
  });
  return { data: (data as boolean | null) ?? null, error };
}

/** A ban or a pick in a draft of three or more (changeable until locked), on its own step and inside its window. */
export async function castRoomDraft(
  client: Db,
  input: { roomId: string; userId: string; choice: string; lock: boolean; windowMs: number },
): Promise<Result<VetoCast | null>> {
  const { data, error } = await client.rpc("cast_room_draft", {
    p_room_id: input.roomId,
    p_user_id: input.userId,
    p_choice: input.choice,
    p_lock: input.lock,
    p_window_ms: input.windowMs,
  });
  return { data: (data as VetoCast | null) ?? null, error };
}

/** The room's bans or picks in this game (each player's latest choice). */
export async function readRoomDraftChoices(
  client: Db,
  roomId: string,
  gameIndex: number,
  kind: "ban" | "pick",
): Promise<Result<{ user_id: string; choice: string }[]>> {
  const { data, error } = await client
    .from("room_choices")
    .select("user_id, choice")
    .eq("duel_id", roomId)
    .eq("game_index", gameIndex)
    .eq("kind", kind);
  return { data: (data ?? []) as { user_id: string; choice: string }[], error };
}

/** A draft of three or more, one step on (the bans' close, the picks' start), written once. True when this call wrote it. */
export async function roomDraftNext(
  client: Db,
  input: { roomId: string; from: "ban" | "out"; next: Json; at: string },
): Promise<Result<boolean | null>> {
  const { data, error } = await client.rpc("room_draft_next", { p_room_id: input.roomId, p_from: input.from, p_next: input.next, p_at: input.at });
  return { data: (data as boolean | null) ?? null, error };
}

/**
 * A draft's close, for a room of any size: the built games at `keep` become the rounds, in playing order, the result joins
 * the draft and the line-up begins. `from`: a room of two's steps taken, null for a bigger room. False when already closed.
 */
export async function closeRoomLineup(
  client: Db,
  input: { roomId: string; from: number | null; keep: number[]; result: Json; at: string },
): Promise<Result<boolean | null>> {
  const { data, error } = await client.rpc("close_room_lineup", {
    p_room_id: input.roomId,
    p_from: input.from,
    p_keep: input.keep,
    p_result: input.result,
    p_at: input.at,
  });
  return { data: (data as boolean | null) ?? null, error };
}

/** What each player averages at each game (`games`: game to level), from `least` scores up. Averages only, never a score. */
export async function readDraftScout(
  client: Db,
  input: { users: string[]; games: Record<string, string>; least: number; at: string },
): Promise<Result<{ user: string; type: string; average: number }[]>> {
  const { data, error } = await client.rpc("room_draft_scout", { p_users: input.users, p_games: input.games, p_least: input.least, p_now: input.at });
  return { data: (Array.isArray(data) ? data : []) as { user: string; type: string; average: number }[], error };
}
