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
