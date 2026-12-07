/**
 * Who follows whom (stage 3 PR 8). Two small stores the race feed shares with Follow:
 *  - `following`: the seat this (finished) phone is watching, which its live packet names (`f`, packet.ts), so that seat
 *    knows to stream;
 *  - `watchedBy`: the seats whose latest packets name this phone's seat, which its Follow stream reads (stream.ts).
 * Display only. Pure: no React, no Supabase.
 */
let following: number | null = null;
let watchedBy: readonly string[] = [];
const listeners = new Set<() => void>();
const notify = () => {
  for (const fn of listeners) fn();
};

export function setFollowing(seat: number | null): void {
  const next = seat !== null && Number.isInteger(seat) && seat >= 1 ? seat : null;
  if (next === following) return;
  following = next;
  notify();
}
export function readFollowing(): number | null {
  return following;
}

export function setWatchedBy(seats: readonly string[]): void {
  const next = [...new Set(seats)].sort();
  if (next.join(",") === watchedBy.join(",")) return;
  watchedBy = next;
  notify();
}
export function readWatchedBy(): readonly string[] {
  return watchedBy;
}

export function subscribeFollow(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
