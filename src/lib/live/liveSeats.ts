/**
 * The other players' latest live readings in a room's arcade round (stage 3 PR 5, 4 Dec 2026), for the live standings a
 * finished player sees (LiveStandings.tsx). The race feed (raceFeed.ts) puts here what it already keeps for the strip: each
 * rival heard within STALE_MS, with their live score and progress, or `hidden` from a rated or tournament game's hidden final
 * 20 %. Nothing in the dark final round (null). Display only: never read by a sim, a grade or a stored score.
 */
export interface LiveSeatReading {
  /** The seat's key on the wire (its player slot as text). */
  key: string;
  /** Live run score, 0 to the game's maximum. */
  sc?: number;
  /** Progress along a course, 0–1000. */
  pr?: number;
}

export interface LiveSeats {
  readings: readonly LiveSeatReading[];
  /** A rated or tournament game's hidden final 20 %: nothing about rivals is shown. */
  hidden: boolean;
}

let current: LiveSeats | null = null;
const listeners = new Set<() => void>();

const same = (a: LiveSeats | null, b: LiveSeats | null) => JSON.stringify(a) === JSON.stringify(b);

/** The race feed's update (null: no feed, or the dark final round). Listeners hear only real changes. */
export function setLiveSeats(next: LiveSeats | null): void {
  if (same(current, next)) return;
  current = next;
  for (const fn of listeners) fn();
}

export function readLiveSeats(): LiveSeats | null {
  return current;
}

export function subscribeLiveSeats(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
