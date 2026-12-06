/**
 * Reactions while others play (stage 3 PR 6, 4 Dec 2026; the gallery's "Reactions"). Pure rules; the hook is
 * useWatchReactions.ts.
 *
 *  - A finished player has a tray of four reactions: the first emote of each reaction pack they have equipped (wave 2
 *    E2's four reaction slots), then the room's own emoji until there are four.
 *  - In the round's puzzle phase the server sends a finished player's reaction on the round's watch topic
 *    (room-watch-<room id>:<round>, readable only by players whose result is stored), so players still playing never
 *    receive one. It refuses a reaction from a player still playing.
 *  - A player who finishes is told once how many were sent while they played: "3 reactions while you played".
 */
import { REACTION_MIN_GAP_MS, ROOM_EMOJI, type FloatingReaction } from "@/lib/duel/chatConstants";
import { GUEST_NAME_MAX } from "@/lib/names/username";
import { acceptReaction, type ReactionRosterRow } from "@/lib/duel/reactionRoster";

/** How many reactions the tray holds. */
export const TRAY_SIZE = 4;
/** A reaction's rise from its sender's row to the top of the list (eased), then it is gone. */
export const WATCH_FLOAT_MS = 1_400;

/** The tray's reactions: each equipped pack's first emote code, then the room's emoji, four in all. */
export function trayReactions(equippedEmotes: readonly string[]): string[] {
  const out: string[] = [];
  for (const code of equippedEmotes) if (out.length < TRAY_SIZE && !out.includes(code)) out.push(code);
  for (const emoji of ROOM_EMOJI) if (out.length < TRAY_SIZE && !out.includes(emoji)) out.push(emoji);
  return out;
}

/** The line a player sees once they finish, or null when nobody reacted while they played. */
export function whilePlayingLine(sent: number | null): string | null {
  if (sent === null || !Number.isFinite(sent) || sent < 1) return null;
  const n = Math.floor(sent);
  return n === 1 ? "1 reaction while you played" : `${n} reactions while you played`;
}

/**
 * One received watch reaction, or null: the room's checks (acceptReaction: the fixed emoji or a known owner's emote,
 * a player in the room not muted by the host) and the one-a-second limit per sender, which every phone enforces.
 */
export function takeWatchReaction(
  payload: unknown,
  roster: readonly ReactionRosterRow[] | null | undefined,
  lastAt: Map<string, number>,
  now: number,
  nonce: string,
): FloatingReaction | null {
  const data = acceptReaction(payload, roster);
  if (!data) return null;
  const previous = lastAt.get(data.playerId);
  if (previous !== undefined && now - previous < REACTION_MIN_GAP_MS) return null;
  lastAt.set(data.playerId, now);
  return { id: `${data.playerId}-${now}-${nonce}`, emoji: data.emoji, name: data.name.slice(0, GUEST_NAME_MAX), userId: data.playerId, at: now };
}
