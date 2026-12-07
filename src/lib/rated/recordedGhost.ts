/**
 * A recorded run's ghost in a rated match (stage 3 PR 4, 4 Dec 2026; Joe's review of 30 Nov 2026: recorded ghosts in rated
 * games). The server makes a course game's position track from the stored run alone (ghostTrack.server.ts: the replay
 * stepper, never the input log sent to a phone) and hands the phone only the part of it the player may see now: up to a
 * little ahead of the game's clock, so it can glide smoothly, and never into the hidden final 20 %, where the opponent's
 * score is hidden too. Pure.
 */
import { HIDDEN_FINISH_SHARE } from "./matchmaking";

/** A position track: [ms since the game's puzzle phase began, gx, gy], rising in time (ghosts.ts's GhostTrack). */
export type StoredGhostTrack = readonly (readonly [number, number, number])[];

/** A point every this many ticks of the stored run (four a second). */
export const GHOST_TRACK_STEP_TICKS = 15;
/** The phone is sent the track this far ahead of the game's clock, so the ghost glides between polls. */
export const GHOST_TRACK_LEAD_MS = 3_000;
/** The phone asks again this often. */
export const GHOST_TRACK_POLL_MS = 2_000;

/** The last moment of the track a player may be sent `elapsedMs` into a game of `limitMs`. */
export function ghostTrackCutMs(elapsedMs: number, limitMs: number): number {
  return Math.min(elapsedMs + GHOST_TRACK_LEAD_MS, limitMs * (1 - HIDDEN_FINISH_SHARE));
}

/** The part of a stored track a player may be sent now: every point up to the cut, none past it. */
export function recordedGhostPart(track: StoredGhostTrack | null | undefined, elapsedMs: number, limitMs: number): StoredGhostTrack {
  if (!track || !track.length || elapsedMs < 0) return [];
  const cut = ghostTrackCutMs(elapsedMs, limitMs);
  return track.filter((p) => p[0] < cut);
}
