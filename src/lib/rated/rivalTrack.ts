/**
 * A recorded opponent's whole run for a ranked race's ghost (2 Jan 2027): made and stored by the server with the match
 * (ghostTrack.server.ts), a place every RIVAL_TRACK_STEP ticks, and handed to the phone in one piece as far as the hidden last
 * fifth and never past it, so the ghost is there from the start and moves with every frame. Beside recordedGhost.ts's track, whose
 * answer is as it was. Pure.
 */
import type { RivalSample } from "@/lib/live/rival/rules";

import { HIDDEN_FINISH_SHARE } from "./matchmaking";
import type { StoredGhostTrack } from "./recordedGhost";

/** Six places a second: with the curve drawn through them, more tells nothing. */
export const RIVAL_TRACK_STEP = 10;
const STEP_MS = (RIVAL_TRACK_STEP * 1000) / 60;
const WIDE = 4;

/** The run's places as one flat list (each place its four numbers' change from the one before), a step apart from the run's start. */
export interface StoredRivalTrack {
  d: readonly number[];
}

export function packRival(places: readonly (readonly [number, number, number, number])[]): StoredRivalTrack {
  return { d: places.flatMap((p, i) => p.map((v, k) => v - (i ? places[i - 1]![k]! : 0))) };
}

/** What a phone may have: every place before the hidden last fifth of a game `limitMs` long. */
export function rivalPart(track: StoredRivalTrack, limitMs: number): StoredRivalTrack {
  return { d: track.d.slice(0, Math.ceil((limitMs * (1 - HIDDEN_FINISH_SHARE)) / STEP_MS) * WIDE) };
}

/** A track as samples on the run's own clock. */
export function unpackRival(track: StoredRivalTrack): RivalSample[] {
  const out: RivalSample[] = [], at = [0, 0, 0, 0];
  for (let i = 0; i + WIDE <= track.d.length; i += WIDE) {
    for (let k = 0; k < WIDE; k++) at[k]! += track.d[i + k]!;
    out.push([Math.round((i / WIDE) * STEP_MS), at[0]!, at[1]!, at[2]!, at[3]!]);
  }
  return out;
}

/** A match made before these tracks were: the places its older track has, for the five games that have one. */
const ALONG: Readonly<Record<string, (gx: number, gy: number) => number>> = { hover: (x) => x, racing: (x) => x, swing: (x) => x, ricochet: (_, y) => y, orbit: (_, y) => -y };
export function rivalFromGhost(type: string, track: StoredGhostTrack | undefined): StoredRivalTrack | null {
  const along = ALONG[type];
  if (!along || !track?.length) return null;
  const places: [number, number, number, number][] = [];
  // Its places are a little over a step and a half apart: read at each step, on the line between two.
  for (let ms = 0, i = 0; ms <= track[track.length - 1]![0]; ms += STEP_MS) {
    while (i < track.length - 2 && track[i + 1]![0] <= ms) i++;
    const a = track[i]!, b = track[i + 1] ?? a, k = b[0] > a[0] ? Math.min(1, Math.max(0, (ms - a[0]) / (b[0] - a[0]))) : 0;
    const x = Math.round(a[1] + (b[1] - a[1]) * k), y = Math.round(a[2] + (b[2] - a[2]) * k);
    places.push([x, y, 0, along(x, y)]);
  }
  return packRival(places);
}
