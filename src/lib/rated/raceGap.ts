/**
 * How far ahead a ranked race's players are of each other, in seconds: not a distance, but how long after the one the other came
 * to the same place on the course. Measured from both runs' samples (src/lib/live/rival/rules.ts). Display only; the result is
 * the server's. Pure.
 */
import type { RivalSample } from "@/lib/live/rival/rules";

export interface RaceGap {
  /** Never below 0; one decimal. */
  seconds: number;
  /** Who is ahead. */
  side: "me" | "them";
}

/** How far along a run was at `ms`: the furthest it had been. Null before its first sample. */
export function furthestAt(run: readonly RivalSample[], ms: number): number | null {
  if (!run.length || ms < run[0]![0]) return null;
  let far = -Infinity;
  for (let i = 0; i < run.length; i++) {
    const s = run[i]!;
    if (s[0] > ms) {
      const p = run[i - 1]!;
      return Math.max(far, p[4] + ((s[4] - p[4]) * (ms - p[0])) / (s[0] - p[0]));
    }
    far = Math.max(far, s[4]);
  }
  return far;
}

/** When a run first came to `along`, or null if it has not. */
export function reachedAt(run: readonly RivalSample[], along: number): number | null {
  for (let i = 0; i < run.length; i++) {
    const s = run[i]!;
    if (s[4] < along) continue;
    const p = run[i - 1];
    return !p || s[4] === p[4] ? s[0] : p[0] + ((s[0] - p[0]) * (along - p[4])) / (s[4] - p[4]);
  }
  return null;
}

/**
 * The gap at `now`. Nothing of `theirs` after `now` is used (a recorded run is known ahead). Where the newest known of them is a
 * little old and I have passed it, both are measured at that moment.
 */
export function raceGap(mine: readonly RivalSample[], theirs: readonly RivalSample[], now: number): RaceGap | null {
  const last = theirs[theirs.length - 1];
  if (!last || !mine.length) return null;
  const at = (ms: number): RaceGap | null => {
    const me = furthestAt(mine, ms), them = furthestAt(theirs, ms);
    if (me === null || them === null) return null;
    const ahead = them > me, since = ahead ? reachedAt(theirs, me) : reachedAt(mine, them);
    if (since === null) return null;
    return { seconds: Math.round(Math.max(0, ms - since) / 100) / 10, side: ahead ? "them" : "me" };
  };
  const me = furthestAt(mine, now), them = furthestAt(theirs, now);
  return at(me !== null && them !== null && them > me ? now : Math.min(now, last[0]));
}
