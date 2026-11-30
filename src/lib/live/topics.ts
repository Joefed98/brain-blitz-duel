/**
 * The live channels' topics (stage 3 PR 1, 30 Nov 2026; docs/live/README.md). One place builds them, so the phone and
 * the database's rule (public.room_topic_allowed, supabase/migrations/20261130120000_live_channels.sql) agree:
 *
 *   room-live-<room id>:<round>            live packets: the race strip, ghosts, moments, "following seat n"
 *   room-watch-<room id>:<round>           watchers only (their own result stored): reactions, sent by the server
 *   room-follow-<room id>:<round>:<seat>   Follow: one player's input stream, read by finished players
 *
 * The final round is dark (Joe, 30 Nov 2026): none of the three exists in a room's last round, here and in the
 * database. Pure: no React, no Supabase.
 */
import { MAX_PLAYERS } from "@/lib/duel/types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** A room's last round shows and sends nothing live about rivals, in every room. */
export function isFinalRound(round: number, roundCount: number): boolean {
  return round >= roundCount;
}

function liveRound(roomId: string, round: number, roundCount: number): boolean {
  return UUID.test(roomId) && Number.isInteger(round) && round >= 1 && round <= 99 && !isFinalRound(round, roundCount);
}

/** The room's live topic for a round, or null when there is none (the final round, or bad input). */
export function liveTopic(roomId: string, round: number, roundCount: number): string | null {
  return liveRound(roomId, round, roundCount) ? `room-live-${roomId}:${round}` : null;
}

/** The watchers' topic for a round (joinable only once your own result for it is stored), or null. */
export function watchTopic(roomId: string, round: number, roundCount: number): string | null {
  return liveRound(roomId, round, roundCount) ? `room-watch-${roomId}:${round}` : null;
}

/** One seat's Follow topic for a round, or null. */
export function followTopic(roomId: string, round: number, roundCount: number, seat: number): string | null {
  if (!liveRound(roomId, round, roundCount)) return null;
  if (!Number.isInteger(seat) || seat < 1 || seat > MAX_PLAYERS) return null;
  return `room-follow-${roomId}:${round}:${seat}`;
}
