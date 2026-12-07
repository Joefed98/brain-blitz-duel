/**
 * This phone's own ghost position in a course game's room round (stage 3 PR 4, 4 Dec 2026): the stage publishes its player's
 * position here, in the sim's own units, while the room's live feed asks for it (raceFeed.ts sends it as the packet's `gx` /
 * `gy`, and `pr` for the race strip). Display only: read from the state the stage already holds, never written back to the
 * sim, its input log, its score or its replay. Imports nothing, like liveScore.ts, so a game stage that publishes reaches no
 * live, rated or Supabase module.
 */

export interface GhostReading {
  gx: number;
  gy: number;
  /** Progress along the course, 0 to 1000, when the game has one. */
  pr?: number;
}

let wanted = 0;
let live: GhostReading | null = null;

/** The live feed is up in a course game's round: the stage should publish its position. Returns the release. */
export function wantLiveGhost(): () => void {
  wanted += 1;
  live = null;
  return () => {
    wanted = Math.max(0, wanted - 1);
    if (!wanted) live = null;
  };
}

export function liveGhostWanted(): boolean {
  return wanted > 0;
}

export function publishLiveGhost(reading: GhostReading | null): void {
  if (!reading || !Number.isFinite(reading.gx) || !Number.isFinite(reading.gy)) {
    live = null;
    return;
  }
  live = { gx: reading.gx, gy: reading.gy, ...(reading.pr !== undefined && Number.isFinite(reading.pr) ? { pr: reading.pr } : {}) };
}

export function readLiveGhost(): GhostReading | null {
  return live;
}
