/**
 * Play again's saved winner on tie-break rooms (`tieRev: 1`, tieBreak.ts).
 *
 * The restart_duel_room RPC appends this game's history entry with the points
 * leader, breaking equal totals by player slot. On rooms stamped `tieRev: 1`
 * the final screen ranks with standings() and its tie-break time, so the
 * saved winner is read the same way before the reset and written over the
 * entry the reset just appended. Rooms played before the stamp keep the
 * entry the RPC saved. Only that one entry is touched (guarded on the history
 * length and the room being back in its lobby); earlier entries and round
 * scores are never changed. A forfeited game is recorded by
 * recordForfeitInHistory (roomPhase.server.ts) instead.
 */
import { roomKnockout } from "./roomFormats/knockout";
import type { Db } from "@/lib/data/db.server";
import { readRoomHistory, writeRoomHistory } from "@/lib/data/rooms.server";

import { standings } from "./scoring";
import { roomScoringMode } from "./scoringMode";
import { roomTieRounds } from "./tieBreak";
import {
  TOTAL_ROUNDS,
  type DuelPlayerRow,
  type DuelRow,
  type RoundResultRow,
  type TournamentEntry,
} from "./types";


export interface TieWinnerRecord {
  /** The history length before Play again appends this game's entry. */
  historyIndex: number;
  winner: string;
  score: number;
  /** Everyone level in first place, when that is two or more. */
  drawn?: string[];
}

/**
 * The winner the final standings show (first position; players still level
 * after the tie-break time keep the lower slot, as the table lists them).
 * Null for rooms played before the tie-break stamp, or with no one left in it.
 */
export function tieWinnerRecord(
  room: Pick<DuelRow, "puzzles_public" | "round_count" | "tournament_history" | "scoring_mode"> & { format_state?: unknown },
  players: readonly DuelPlayerRow[],
  results: readonly RoundResultRow[],
): TieWinnerRecord | null {
  const top = finalTable(room, players, results)?.[0];
  if (!top) return null;
  return {
    historyIndex: room.tournament_history?.length ?? 0,
    winner: top.name,
    score: top.total,
  };
}

/** Everyone level in first place when that is two or more, for the lobby's "Sam and Jo drew"; null for a sole winner. */
export function drawnFirst(...game: Parameters<typeof finalTable>): string[] | null {
  const table = finalTable(...game) ?? [];
  const level = table.filter((row) => row.position === table[0]!.position);
  return level.length > 1 ? level.map((row) => row.name) : null;
}

/** The final standings; null for rooms played before the tie-break stamp. */
function finalTable(
  room: Pick<DuelRow, "puzzles_public" | "round_count" | "scoring_mode"> & { format_state?: unknown },
  players: readonly DuelPlayerRow[],
  results: readonly RoundResultRow[],
) {
  const tie = roomTieRounds(room.puzzles_public);
  if (!tie) return null;
  return standings(
    [...players],
    [...results],
    room.round_count ?? TOTAL_ROUNDS,
    undefined,
    tie,
    // A Placings room's winner is the most placing points (scoringMode.ts), as its podium shows.
    roomScoringMode(room),
    // Knockout rooms (stage 9 PR 4): places from the shared ranking with each player's round out.
    roomKnockout(room),
  );
}

/** Writes the standings' winner over the entry Play again's reset just appended. */
export async function recordTieWinnerInHistory(
  client: Db,
  roomId: string,
  record: TieWinnerRecord,
): Promise<boolean> {
  const { data } = await readRoomHistory(client, roomId);
  const history = data?.tournament_history ?? null;
  if (!Array.isArray(history) || data?.status !== "waiting") return false;
  if (history.length !== record.historyIndex + 1) return false;
  const saved = history[record.historyIndex]!;
  if (saved.winner === record.winner && saved.score === record.score && !record.drawn) return true;
  const entry: TournamentEntry = { ...saved, winner: record.winner, score: record.score, ...(record.drawn ? { drawn: record.drawn } : {}) };
  const { data: written } = await writeRoomHistory(client, roomId, [
    ...history.slice(0, record.historyIndex),
    entry,
  ]);
  return !!written;
}
