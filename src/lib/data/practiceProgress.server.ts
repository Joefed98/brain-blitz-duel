/**
 * Practice progress on the account (wave 2 train C, C1a; supabase/migrations/20261111101500_practice_progress.sql):
 * the practice_plays row the grading writes (with its stored breakdown and level), counting it towards progress, and
 * the player's stars, bests and one-time note. Server only. No table here is writable by any API role, the service
 * role included, except practice_plays (the beta recording's own insert): progress changes only through
 * public.practice_record_play and the note through public.practice_mark_refresh_note_seen.
 */

import { asJson, type Db, type Tables, type TablesInsert } from "./db.server";

import { syncRetirement } from "./retirement.server";
import type { Result } from "./rooms.server";

/** A Normal run's time as the server trusted it (the challenges' ClassicClock). */
export interface PlayClock {
  rev: 1;
  elapsedMs: number;
  exactPar: boolean;
  correct: boolean;
}

export type PracticeProgressRow = Tables<"practice_progress">;

/** What public.practice_record_play answers. */
export interface PracticeRecordOutcome {
  counted: boolean;
  reason?: "not_found_or_counted" | "no_player" | "example" | "flagged" | "before_fresh_start";
  game?: string;
  level?: string;
  score?: number;
  previous_best?: number | null;
  best?: number;
  best_set?: boolean;
  improved?: boolean;
  star?: boolean;
  star_earned?: boolean;
  star_score?: number | null;
  star_total?: number;
  gems_unlocked?: string[];
}

/**
 * The practice_plays row with the server's breakdown and level, answering its id (the beta columns exactly as
 * insertPracticePlay writes them; practice.server.ts).
 */
export async function insertPracticePlayWithBreakdown(
  client: Db,
  row: Omit<TablesInsert<"practice_plays">, "revision" | "breakdown"> & { revision: unknown; breakdown: unknown },
): Promise<Result<number | null>> {
  const { data, error } = await client
    .from("practice_plays")
    .insert({ ...row, revision: asJson(row.revision), breakdown: row.breakdown == null ? null : asJson(row.breakdown) })
    .select("id")
    .single();
  return { data: (data as { id: number } | null)?.id ?? null, error };
}

/** The graded facts of a run that its challenges read and practice_plays doesn't keep (practice_deal_plays.run). */
export interface ChallengeRunFacts {
  reactionAvgMs: number | null;
  classicClock?: PlayClock | undefined;
  /** Only the phone timed it (the offline queue): no coins for how fast it was (Joe, 26 Dec 2026). */
  phoneTimed?: true;
}

/** A stored play whose challenges were never finished being checked. */
export interface OwedChallengePlay {
  playId: number;
  dealKey: string;
  run: ChallengeRunFacts;
  game: string;
  level: string | null;
  score: number;
  isCorrect: boolean;
  breakdown: Record<string, unknown> | null;
  storedAt: string;
}

/** One player's plays whose challenges are still owed (public.practice_challenges_owed), oldest first. */
export async function readChallengesOwed(
  client: Db,
  input: { userId: string; fromIso: string; toIso: string; limit: number },
): Promise<Result<OwedChallengePlay[]>> {
  const { data, error } = await client.rpc("practice_challenges_owed", {
    p_user_id: input.userId,
    p_from: input.fromIso,
    p_to: input.toIso,
    p_limit: input.limit,
  });
  const rows = (Array.isArray(data) ? data : []) as Record<string, unknown>[];
  return {
    data: rows.map((r) => ({
      playId: Number(r["play_id"]),
      dealKey: String(r["deal_key"]),
      run: r["run"] as ChallengeRunFacts,
      game: String(r["game_id"]),
      level: (r["level"] as string | null) ?? null,
      score: Number(r["score"]) || 0,
      isCorrect: r["is_correct"] === true,
      breakdown: (r["breakdown"] as Record<string, unknown> | null) ?? null,
      storedAt: String(r["created_at"]),
    })),
    error,
  };
}

/** What public.practice_store_play answers: the stored play, whether this run was stored before, and its challenges. */
export interface StoredPlay {
  playId: number;
  repeat: boolean;
  /** The challenges the run completed the first time (null: not checked yet). */
  challenges: unknown[] | null;
  /** A repeat's grade as it was stored the first time. */
  grade: { score: number; isCorrect: boolean; msRemaining: number; breakdown: Record<string, unknown> | null; phoneTimed: boolean } | null;
}

/**
 * The same row, stored once for its player and deal (supabase/migrations/20261225100000_practice_play_once.sql): a run
 * sent again after a lost reply answers the play it stored the first time and writes nothing. `missing` is a database
 * without the function (the caller writes the row as before).
 */
export async function storePracticePlayOnce(
  client: Db,
  dealKey: string,
  row: Omit<TablesInsert<"practice_plays">, "revision" | "breakdown"> & {
    revision: unknown;
    breakdown: unknown;
    /** What its challenges read that the row doesn't hold (null: a run whose challenges are never checked). */
    run?: ChallengeRunFacts | null;
  },
): Promise<Result<StoredPlay | null> & { missing: boolean }> {
  const { data, error } = await client.rpc("practice_store_play", { p_deal_key: dealKey, p_play: asJson(row) });
  const said = data as { play_id?: unknown; repeat?: unknown; challenges?: unknown; grade?: Record<string, unknown> | null } | null;
  if (error || typeof said?.play_id !== "number") {
    return { data: null, error, missing: !!error && /practice_store_play/.test(String(error.message ?? "")) && error.code !== "42501" };
  }
  const g = said.repeat === true && typeof said.grade?.["score"] === "number" ? said.grade : null;
  return {
    data: {
      playId: said.play_id,
      repeat: said.repeat === true,
      challenges: Array.isArray(said.challenges) ? said.challenges : null,
      grade: g && {
        score: Number(g["score"]),
        isCorrect: g["is_correct"] === true,
        msRemaining: Number(g["ms_remaining"]) || 0,
        breakdown: (g["breakdown"] as Record<string, unknown> | null) ?? null,
        phoneTimed: g["timing"] === "phone",
      },
    },
    error: null,
    missing: false,
  };
}

/** Keeps the challenges a stored run completed, so the same run sent again can name them. */
export async function keepPlayChallenges(client: Db, playId: number, challenges: unknown): Promise<Result<null>> {
  const { error } = await client.rpc("practice_keep_challenges", { p_play_id: playId, p_challenges: asJson(challenges) });
  return { data: null, error };
}

/** What a play that is counted already did for its player, read back from the stored rows (null: it doesn't count). */
export async function readPlayOutcome(client: Db, playId: number): Promise<Result<PracticeRecordOutcome | null>> {
  const { data, error } = await client.rpc("practice_play_outcome", { p_play_id: playId });
  return { data: (data as unknown as PracticeRecordOutcome | null) ?? null, error };
}

/** Counts one stored play towards its player's progress (once; see the migration for what never counts). */
export async function countPracticePlay(client: Db, playId: number): Promise<Result<PracticeRecordOutcome | null>> {
  // The star total and gems read the retired-games mirror (retirement.server.ts).
  await syncRetirement(client);
  const { data, error } = await client.rpc("practice_record_play", { p_play_id: playId });
  return { data: (data as unknown as PracticeRecordOutcome | null) ?? null, error };
}

/** One player's stored plays that count towards progress and were never counted (the count failed), oldest first. */
export async function readUncountedPlays(
  client: Db,
  input: { userId: string; fromIso: string; toIso: string; limit: number },
): Promise<Result<number[]>> {
  const { data, error } = await client
    .from("practice_plays")
    .select("id")
    .eq("user_id", input.userId)
    .is("progress_counted_at", null)
    .eq("example", false)
    .eq("flagged", false)
    .gte("created_at", input.fromIso)
    .lt("created_at", input.toIso)
    .order("created_at", { ascending: true })
    .limit(input.limit);
  return { data: (data ?? []).map((r) => r.id), error };
}

/** Every progress row of one player (bests and stars per game and level). */
export async function readPracticeProgress(client: Db, userId: string): Promise<Result<PracticeProgressRow[]>> {
  const { data, error } = await client
    .from("practice_progress")
    .select("user_id, game_id, level, best_score, best_play_id, best_at, star_at, star_score")
    .eq("user_id", userId);
  return { data: (data as PracticeProgressRow[] | null) ?? [], error };
}

/** Whether the note is due: the player existed before the fresh start and hasn't seen it. */
export async function readRefreshNoteDue(client: Db, userId: string): Promise<Result<boolean>> {
  const { data, error } = await client.rpc("practice_refresh_note_due", { p_user_id: userId });
  return { data: data === true, error };
}

/** Records that the player has seen the note (true when this call recorded it). */
export async function markRefreshNoteSeen(client: Db, userId: string): Promise<Result<boolean>> {
  const { data, error } = await client.rpc("practice_mark_refresh_note_seen", { p_user_id: userId });
  return { data: data === true, error };
}

/** The stored breakdown of one play (checks and C1b read it this way). */
export async function readPracticePlayBreakdown(
  client: Db,
  playId: number,
): Promise<Result<Pick<Tables<"practice_plays">, "id" | "user_id" | "game_id" | "level" | "score" | "breakdown" | "created_at"> | null>> {
  const { data, error } = await client
    .from("practice_plays")
    .select("id, user_id, game_id, level, score, breakdown, created_at")
    .eq("id", playId)
    .maybeSingle();
  return { data: data ?? null, error };
}

/** The fresh start's moment (ISO), or null on a database without it. */
export async function readFreshStartAt(client: Db): Promise<Result<string | null>> {
  const { data, error } = await client.from("practice_progress_start").select("fresh_start_at").maybeSingle();
  return { data: data?.fresh_start_at ?? null, error };
}
