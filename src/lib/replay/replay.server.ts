/**
 * Server side of round replays (display only): reads the stored puzzle and the
 * round winner's stored answer, and only once the round has closed for every
 * player (access.ts). The client never reads another player's answer for a
 * replay any other way. The database client is passed in, so
 * scripts/replay-access-check.ts can drive this exact code with a stub.
 */
import { isPartyType } from "@/lib/party/catalogue";
import { dbError, isUuid, orThrow } from "@/lib/duel/dbError";
import { mergePuzzle } from "@/lib/duel/secrets";
import { isRemovedType } from "@/lib/duel/removedGames";
import { TOTAL_ROUNDS, type DuelPlayerRow, type DuelRow, type PuzzleData, type RoundResultRow } from "@/lib/duel/types";
import { replayGameClosed, replayRoundClosed, REPLAY_MAX_ANSWER_CHARS } from "./access";
import { crowdFieldOf } from "@/lib/live/crowd/round";
import { roundWinnerSlot, runnerUpScore } from "./pick";

import type { Db } from "@/lib/data/db.server";
import { readPlayer, readPlayers } from "@/lib/data/players.server";
import { readResultsOfRounds } from "@/lib/data/results.server";
import { readPrivatePuzzles, readRoom } from "@/lib/data/rooms.server";
/** Plain JSON (round_results.extra), so the server function's result stays serialisable. */
export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

export interface ReplayWinner {
  slot: number;
  name: string;
  score: number;
  isCorrect: boolean;
  /** The stored answer (an engine run string, a move list, a tap log…). */
  answer: string | null;
  extra: { [key: string]: Json } | null;
  reactionAvgMs: number | null;
  msRemaining: number;
  /** The look the result was played in (round_results.look: the winner's skin and card back; display only). */
  look?: Json | null;
}

export interface ReplayRound {
  round: number;
  puzzle: PuzzleData;
  winner: ReplayWinner | null;
  /** The best score in the round apart from the winner's. */
  runnerUp: number;
  /** Players who answered the round. */
  answered: number;
  /** A round the whole room played at once, for its TV: the match's own record (live/crowd/record.server.ts). */
  match?: string;
}

export type ReplayResponse<T> = { ok: true; data: T } | { ok: false; message: string };

async function load(client: Db, roomId: string, userId: string) {
  if (!isUuid(roomId)) return null;
  const { data: me, error: meError } = await readPlayer(client, roomId, userId);
  // L12 (Dec 2026): a failed read is the database's (retryable), never "You are not part of this room".
  if (meError) throw dbError(meError, "replay player");
  if (!me) return null;
  const { data: room, error: roomError } = await readRoom(client, roomId);
  if (roomError) throw dbError(roomError, "replay room");
  if (!room) return null;
  // A game that goes on without a player who left is not theirs to watch; once it is over it is, as its results are.
  if (me.status === "left" && room.status !== "finished") return null;
  return room;
}

async function buildRounds(client: Db, room: DuelRow, rounds: number[], /** Whose run; nobody's named: the round's winner's. */ whose?: number): Promise<ReplayRound[]> {
  const players: DuelPlayerRow[] = orThrow(await readPlayers(client, room.id), "replay players") ?? [];
  const secrets = orThrow(await readPrivatePuzzles(client, room.id), "replay puzzles");
  const results: RoundResultRow[] = orThrow(await readResultsOfRounds(client, room.id, rounds), "replay results") ?? [];
  const out: ReplayRound[] = [];
  for (const round of rounds) {
    const pub = room.puzzles_public[round - 1];
    if (!pub) continue;
    // Rounds of deleted games (removedGames.ts) keep only their name and stored score: no replay.
    if (isRemovedType((pub as { type?: unknown }).type)) continue;
    // A party round was the whole room's, watched on the TV: there is no one player's round of it to show again.
    if (isPartyType((pub as { type?: unknown }).type)) continue;
    const puzzle = mergePuzzle(pub, secrets[round - 1]);
    const slot = whose ?? roundWinnerSlot(players, results, round);
    const row =
      slot === null
        ? null
        : (results.find((r) => r.round_number === round && r.player_slot === slot) ?? null);
    const answer = row?.answer && row.answer.length <= REPLAY_MAX_ANSWER_CHARS ? row.answer : null;
    out.push({
      round,
      puzzle,
      winner:
        row && slot !== null
          ? {
              slot,
              name: players.find((p) => p.player_slot === slot)?.display_name ?? "Player",
              score: row.score,
              isCorrect: row.is_correct,
              answer,
              extra: (row.extra ?? null) as { [key: string]: Json } | null,
              reactionAvgMs: row.reaction_avg_ms,
              msRemaining: row.ms_remaining,
              look: ((row as { look?: unknown }).look ?? null) as Json | null,
            }
          : null,
      runnerUp: slot === null ? 0 : runnerUpScore(results, round, slot),
      answered: results.filter((r) => r.round_number === round).length,
    });
  }
  return out;
}

/** One closed round's replay (the results screen). */
export async function loadRoundReplay(
  client: Db,
  userId: string,
  input: { roomId: string; roundNumber: number },
): Promise<ReplayResponse<ReplayRound | null>> {
  const room = await load(client, input.roomId, userId);
  if (!room) return { ok: false, message: "You are not part of this room." };
  if (!replayRoundClosed(room, input.roundNumber))
    return { ok: false, message: "That round has not closed yet." };
  const [round] = await buildRounds(client, room, [input.roundNumber]);
  return { ok: true, data: round ?? null };
}

/** Every round of a finished game (the podium's play of the game). */
export async function loadGameReplays(
  client: Db,
  userId: string,
  input: { roomId: string },
): Promise<ReplayResponse<ReplayRound[]>> {
  const room = await load(client, input.roomId, userId);
  if (!room) return { ok: false, message: "You are not part of this room." };
  if (!replayGameClosed(room)) return { ok: false, message: "The game has not finished yet." };
  const count = Math.min(
    room.puzzles_public.length,
    room.round_count ?? room.puzzles_public.length,
  );
  const rounds = Array.from({ length: count }, (_, i) => i + 1);
  return { ok: true, data: await buildRounds(client, room, rounds) };
}

/**
 * One closed round's replay for the room's TV (5 Dec 2026, src/lib/tv/): the same round and the same rule as the results
 * screen's (replayRoundClosed: only once the round has closed for every player, never while anyone still plays, the final
 * round held until the winner reveal). The caller has already opened the room from its TV code.
 */
export async function loadRoundReplayForTv(client: Db, room: DuelRow, roundNumber: number): Promise<ReplayResponse<ReplayRound | null>> {
  if (!replayRoundClosed(room, roundNumber)) return { ok: false, message: "That round has not closed yet." };
  const [round] = await buildRounds(client, room, [roundNumber]);
  const match = round && crowdFieldOf(round.puzzle) ? await (await import("@/lib/live/crowd/record.server")).crowdRecordOf(client, room, roundNumber) : null;
  if (round && match) round.match = match;
  return { ok: true, data: round ?? null };
}

/**
 * The same for the TV game show (docs/live/tv-show.md), which needs a run a little before it shows it: the round's own winner's
 * from the moment the answers are out on every phone (the last round's stays held), and for the interval any one player's run of
 * a round that is over. The caller has made sure the room has the show.
 */
export async function loadShowRun(client: Db, room: DuelRow, roundNumber: number, slot?: number): Promise<ReplayRound | null> {
  const answersOut = room.status === "in_progress" && room.current_round === roundNumber && room.phase === "reveal" && roundNumber < (room.round_count ?? TOTAL_ROUNDS);
  if (!answersOut && !replayRoundClosed(room, roundNumber)) return null;
  const [round] = await buildRounds(client, room, [roundNumber], slot);
  return round ?? null;
}
