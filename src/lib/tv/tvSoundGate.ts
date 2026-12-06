/**
 * The phone's side of the TV as the show (5 Dec 2026; tvShow.ts): whether this phone's room has a TV attached with its
 * sound on, from the heartbeat's reply. A tiny module of its own, written by api.ts and read by the sound gate in
 * src/lib/sound.ts, so neither imports the other. Off by default, off again when the phone leaves the room.
 */
let onTv = false;
const listeners = new Set<(on: boolean) => void>();

export function roomSoundsOnTv(): boolean {
  return onTv;
}

export function setRoomSoundsOnTv(on: boolean): void {
  if (on === onTv) return;
  onTv = on;
  for (const listener of listeners) listener(on);
}

export function onRoomSoundsOnTv(listener: (on: boolean) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The sounds a phone leaves to an attached TV: the room's, never a game's own (its slots, arcade and puzzle feedback, its clock). */
const ROOM_SOUND_PREFIXES = ["room.", "crowd.", "shared.tier.", "shared.celebrate", "shared.roundResults"] as const;
const ROOM_SOUNDS = new Set(["winner_drumroll", "winner_crash", "podium_fanfare", "round_won", "player_joined"]);
export function isRoomLevelSound(id: string, channel: string | undefined): boolean {
  if (channel === "music" || channel === "voice") return true;
  return ROOM_SOUNDS.has(id) || ROOM_SOUND_PREFIXES.some((p) => id.startsWith(p));
}
