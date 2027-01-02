/** The ranked race's places on the room's live channel (raceFeed.ts): this phone's last second and a half out, the opponent's in. */
import { ownRunNow } from "./own";
import type { RivalSample } from "./rules";
import { packTrail, unpackTrail } from "./wire";

let hear: ((batch: readonly RivalSample[]) => void) | null = null;

/** The ranked ghost takes the opponent's batches (null when it stops). */
export function onRivalTrail(fn: ((batch: readonly RivalSample[]) => void) | null): void {
  hear = fn;
}
export function readRivalTrail(): number[] | null {
  const own = ownRunNow();
  return own?.samples.length ? packTrail(own.samples) : null;
}
export function hearRivalTrail(trail: readonly number[]): void {
  const batch = hear ? unpackTrail(trail, Infinity) : null;
  if (batch) hear?.(batch);
}
