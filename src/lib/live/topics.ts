/**
 * The live channels' topics (stage 3 PR 1, 30 Nov 2026; docs/live/README.md). One place builds them, so the phone and
 * the database's rule (public.room_topic_allowed, supabase/migrations/20261130120000_live_channels.sql) agree:
 *
 *   room-live-<room id>:<round>            live packets: the race strip, ghosts, moments, "following seat n"
 *   room-watch-<room id>:<round>           watchers only (their own result stored): reactions, sent by the server
 *   room-follow-<room id>:<round>:<seat>   Follow: one player's input stream, read by finished players
 *
 * The final round is dark (Joe, 30 Nov 2026): none of the three exists in a room's last round. The phone's one rule for
 * that is Lane B's final-round signal (`isFinalRound` in src/components/moments/lastRoundSignal.ts); these builders take
 * its answer from the caller (PR 2's src/lib/live/finalRound.ts) rather than keep a second rule. The database refuses
 * the same rounds (round >= the room's round count). Pure: no React, no Supabase.
 */
import { MAX_PLAYERS } from "@/lib/duel/types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function liveRound(roomId: string, round: number, finalRound: boolean): boolean {
  return !finalRound && UUID.test(roomId) && Number.isInteger(round) && round >= 1 && round <= 99;
}

/** The room's live topic for a round, or null when there is none (the final round, or bad input). */
export function liveTopic(roomId: string, round: number, finalRound: boolean): string | null {
  return liveRound(roomId, round, finalRound) ? `room-live-${roomId}:${round}` : null;
}

/** The watchers' topic for a round (joinable only once your own result for it is stored), or null. */
export function watchTopic(roomId: string, round: number, finalRound: boolean): string | null {
  return liveRound(roomId, round, finalRound) ? `room-watch-${roomId}:${round}` : null;
}

/** One seat's Follow topic for a round, or null. */
export function followTopic(roomId: string, round: number, finalRound: boolean, seat: number): string | null {
  if (!liveRound(roomId, round, finalRound)) return null;
  if (!Number.isInteger(seat) || seat < 1 || seat > MAX_PLAYERS) return null;
  return `room-follow-${roomId}:${round}:${seat}`;
}

/**
 * One seat's watching topic for a round (src/lib/live/look, 2 Jan 2027), or null: that player's own phone reads and writes it, a watcher
 * the server let in reads it (supabase/migrations/20270102152000_watching.sql).
 */
export function lookTopic(roomId: string, round: number, finalRound: boolean, seat: number): string | null {
  return followTopic(roomId, round, finalRound, seat)?.replace("room-follow-", "room-look-") ?? null;
}
