/**
 * Guarded room writes for the between-round screens and the early finish.
 * Every write names the round and phase (or status) it moves away from, so
 * several phones, a timer expiry and the last tap arriving together change
 * the room exactly once. Server-only; the client is the service-role
 * Supabase client (or an in-memory stand-in in scripts/*-check.ts).
 */
import type { Db } from "@/lib/data/db.server";
import { markContinued, setPlayerStatus } from "@/lib/data/players.server";
import {
  claimFinishNow,
  finishFromStandings,
  movePhase,
  readRoomHistory,
  startNextRound,
  writeRoomHistory,
} from "@/lib/data/rooms.server";

import { gameIndexOf, recordRoomEvent } from "./betaRecord.server";
import { dbError, orThrow } from "./dbError";
import { recordEvents } from "@/lib/data/events.server";
import { canFinishNow, continueMark, forfeitOutcome, type ContinuePhase } from "./roomFlow";
import { totalScore } from "./scoring";
import {
  TOTAL_ROUNDS,
  type DuelPhase,
  type DuelPlayerRow,
  type DuelRow,
  type RoundResultRow,
  type TournamentEntry,
} from "./types";

function nowIso(): string {
  return new Date().toISOString();
}

/**
 * Guarded so several phones calling at the same moment can never skip a screen.
 * Returns the new phase's start stamp to the one call that moved the room
 * (null to every other), so the beta recording logs each move once.
 */
export async function setPhase(
  client: Db,
  roomId: string,
  round: number,
  from: DuelPhase,
  to: DuelPhase,
  /** The new phase's start when it isn't now (a paced round's, on the last beat of its 3-2-1). */
  at: string = nowIso(),
): Promise<string | null> {
  // A failed move is said as one: null means another call moved the room, never that this one couldn't.
  const data = orThrow(await movePhase(client, roomId, round, from, to, at), `phase ${from} to ${to}`);
  return Array.isArray(data) && data.length > 0 ? at : null;
}

/**
 * Leaves a between-round screen (results or standings) for the next one:
 * results → standings (or the winner reveal after the last round), standings
 * → the next round's title (or finished, for older rooms).
 */
export async function leaveBetweenRoundScreen(
  client: Db,
  room: Pick<DuelRow, "id" | "phase" | "round_count"> & Partial<Pick<DuelRow, "tournament_history" | "format_state">>,
  round: number,
): Promise<void> {
  const lastRound = round >= (room.round_count ?? TOTAL_ROUNDS);
  if (room.phase === "result") {
    // A knockout room (stage 9 PR 4): the round's drop is written before the standings show it.
    if (room.format_state && (room.format_state as { knockout?: unknown }).knockout) {
      const { knockoutDropAfter } = await import("./roomFormats/extras.server");
      await knockoutDropAfter(client, room.id, round);
    }
    // Last round: the shared winner reveal replaces the overall standings.
    const at = await setPhase(client, room.id, round, "result", lastRound ? "winner_reveal" : "standings");
    // Beta recording: reaching the winner reveal is the game's end.
    if (at && lastRound)
      await recordRoomEvent(client, {
        duel_id: room.id,
        game_index: gameIndexOf(room),
        round_number: 0,
        event: "game_ended",
        reason: "completed",
        at,
      });
    if (at && lastRound) recordEvents({ event: "room_finished", mode: "room", roomId: room.id, props: { reason: "completed", game_index: gameIndexOf(room) } });
    return;
  }
  if (room.phase !== "standings") return;

  if (lastRound) {
    const ended = orThrow(await finishFromStandings(client, room.id, round), "finish from standings");
    // Older rooms end on the last round's standings.
    if (Array.isArray(ended) && ended.length > 0)
      await recordRoomEvent(client, {
        duel_id: room.id,
        game_index: gameIndexOf(room),
        round_number: 0,
        event: "game_ended",
        reason: "completed",
      });
    if (Array.isArray(ended) && ended.length > 0) recordEvents({ event: "room_finished", mode: "room", roomId: room.id, props: { reason: "completed", game_index: gameIndexOf(room) } });
    return;
  }

  const startedAt = nowIso();
  // A format room (stage 9 PR 3) may step into the underdog's pick or the Mystery reveal instead of the next title.
  if (room.format_state) {
    const { formatStepFromStandings } = await import("./roomFormats/extras.server");
    if (await formatStepFromStandings(client, room.id, round, startedAt)) return;
  }
  orThrow(await startNextRound(client, room.id, round, startedAt), "next round");
}

/** Stores a player's Continue tap; the mark only ever rises. */
export async function recordContinue(
  client: Db,
  playerId: string,
  round: number,
  phase: ContinuePhase,
): Promise<void> {
  const mark = continueMark(round, phase);
  orThrow(await markContinued(client, playerId, mark, nowIso()), "continue");
}

/**
 * "Finish now": when the caller is the only player still here, the room
 * finishes outside the winner reveal (roomFlow.endedByForfeit) and everyone
 * who had gone is stored as left. Round results are never touched.
 */
/** Finish now's answer in a rated match's or a tournament's room, which play on to their own end. */
export const FINISH_NOW_MATCH_MESSAGE = "This match plays on to its end.";

/**
 * Finish now's refusal for a rated match's or a tournament's room (13 Nov 2026): those rooms play on to their own end
 * (the rated grace and forfeit, a tournament's own settle), so the server never ends them early. Null elsewhere.
 * `rated` and `tournament` are the room's lookups (rated.server.ts isRatedRoom, tournaments.server.ts isTournamentRoom).
 */
export async function finishNowRefusal(
  roomId: string,
  lookups: { rated: (roomId: string) => Promise<boolean>; tournament: (roomId: string) => Promise<boolean> },
): Promise<string | null> {
  if ((await lookups.rated(roomId)) || (await lookups.tournament(roomId))) return FINISH_NOW_MATCH_MESSAGE;
  return null;
}

export async function finishGame(
  client: Db,
  room: Pick<DuelRow, "id" | "status" | "phase" | "current_round" | "disbanded_at"> &
    Partial<Pick<DuelRow, "tournament_history">>,
  players: readonly DuelPlayerRow[],
  userId: string,
  now: number,
): Promise<{ ok: true; finished: boolean } | { ok: false; message: string }> {
  if (room.status !== "in_progress" || room.disbanded_at) return { ok: true, finished: false };
  if (room.phase === "winner_reveal") return { ok: false, message: "The game is already ending." };
  if (!canFinishNow(players, userId, now))
    return { ok: false, message: "Other players are still here." };

  const claimed = orThrow(await claimFinishNow(client, room.id, room.current_round, room.phase), "finish now");
  if (!claimed) return { ok: true, finished: false };
  for (const gone of players.filter((p) => p.user_id !== userId && p.status !== "left"))
    await markGone(client, gone.id);
  await recordRoomEvent(client, {
    duel_id: room.id,
    game_index: gameIndexOf(room),
    round_number: 0,
    event: "game_ended",
    reason: "finish_now",
  });
  recordEvents({ event: "room_finished", mode: "room", roomId: room.id, props: { reason: "finish_now", game_index: gameIndexOf(room) } });
  return { ok: true, finished: true };
}

/**
 * Stores a player as left once Finish now has ended the game: those marks are what make it the stayer's win
 * (roomFlow.forfeitOutcome), and the claim above can't be made twice, so a refused write is tried again here.
 */
async function markGone(client: Db, playerId: string): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    const { error } = await setPlayerStatus(client, playerId, "left");
    if (!error) return;
    if (attempt === 3) throw dbError(error, "finish now: left player");
  }
}

/** What a forfeited game's history entry must say, read before the room resets. */
export interface ForfeitRecord {
  /** The history length before Play again appends this game's entry. */
  historyIndex: number;
  winner: string;
  score: number;
  forfeitedBy: string[];
}

/** Null unless the room ended through "Finish now" (roomFlow.forfeitOutcome). */
export function forfeitRecord(
  room: Pick<DuelRow, "status" | "phase" | "disbanded_at" | "tournament_history">,
  players: readonly DuelPlayerRow[],
  results: readonly RoundResultRow[],
): ForfeitRecord | null {
  const outcome = forfeitOutcome(room, players);
  if (!outcome) return null;
  return {
    historyIndex: room.tournament_history?.length ?? 0,
    winner: outcome.winner.display_name,
    score: totalScore([...results], outcome.winner.player_slot),
    forfeitedBy: outcome.forfeited.map((p) => p.display_name),
  };
}

/** The keys of a history entry a forfeit sets: the player who stayed, their score and who had gone. */
export function forfeitEntry(record: ForfeitRecord): Pick<TournamentEntry, "winner" | "score" | "forfeit" | "forfeited_by"> {
  return { winner: record.winner, score: record.score, forfeit: true, forfeited_by: record.forfeitedBy };
}

/**
 * Play again's reset (the restart_duel_room RPC) appends this game's history
 * entry with the points leader as winner. For a forfeited game that entry is
 * set to the player who stayed, marked as a forfeit. Only the entry the reset
 * just appended is touched (guarded on the history length and the room being
 * back in its lobby); earlier entries and round scores are never changed.
 */
export async function recordForfeitInHistory(
  client: Db,
  roomId: string,
  record: ForfeitRecord,
): Promise<boolean> {
  const { data } = await readRoomHistory(client, roomId);
  const history = data?.tournament_history ?? null;
  if (!Array.isArray(history) || data?.status !== "waiting") return false;
  if (history.length !== record.historyIndex + 1) return false;
  const entry: TournamentEntry = {
    ...history[record.historyIndex]!,
    ...forfeitEntry(record),
  };
  const { data: written } = await writeRoomHistory(client, roomId, [
    ...history.slice(0, record.historyIndex),
    entry,
  ]);
  return !!written;
}
