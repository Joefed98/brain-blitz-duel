/**
 * A recorded run's position track (stage 3 PR 4, 4 Dec 2026; recordedGhost.ts), made by the server from the stored run alone,
 * as timeline.server.ts makes its score timeline: the replay stepper (src/lib/replay/steppers.ts, proved by replay-check to
 * end on the server replay's own state) stepped to the end, the player's position read every GHOST_TRACK_STEP_TICKS ticks
 * through the game's own ghost reading (courseGhosts.ts). Only a course game with a ghost has one; any other game, or a run
 * the stepper can't play, has none. Display only: nothing here grades, scores or writes a stored row.
 */
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import type { PuzzleData } from "@/lib/duel/types";
import { courseGhostOf } from "@/lib/live/courseGhosts";
import { makeStepper, replayToEnd } from "@/lib/replay/steppers";

import { rivalReadOf } from "@/lib/live/rival/readsAll";
import { rivalRulesOf, type RivalPlace } from "@/lib/live/rival/rules";

import { GHOST_TRACK_STEP_TICKS, type StoredGhostTrack } from "./recordedGhost";
import { packRival, RIVAL_TRACK_STEP, type StoredRivalTrack } from "./rivalTrack";

/** The stored run's positions over time, or null (no course ghost for the game, or no engine replay). */
export const ghostTrack = (puzzle: PuzzleData, answer: string): StoredGhostTrack | null => runTracks(puzzle, answer)?.ghost ?? null;

/**
 * Both tracks of a stored run from one replay: the course ghost's (`ghost`), and, in a ranked race, the whole run's the ranked
 * ghost plays (`run`, rivalTrack.ts). Null when the game has neither or the stepper can't play it.
 */
export function runTracks(puzzle: PuzzleData, answer: string): { ghost: StoredGhostTrack | null; run: StoredRivalTrack | null } | null {
  const course = courseGhostOf(puzzle.type);
  const rival = rivalRulesOf(puzzle.type) ? rivalReadOf(puzzle.type) : null;
  if (!course && !rival) return null;
  let stepper;
  try {
    stepper = makeStepper(puzzle, answer);
  } catch {
    return null;
  }
  if (!stepper || stepper.needsDict) return null;
  const points: [number, number, number][] = [];
  const places: RivalPlace[] = [];
  let whole = true;
  const seen = (state: unknown) => {
    const at = rival?.(state);
    if (at) places.push(at);
    else whole = false;
  };
  const note = (tick: number, state: unknown) => {
    const at = course?.read(state, puzzle);
    if (!at) return;
    points.push([Math.round((tick * 1000) / TICKS_PER_SECOND), Math.round(at.gx), Math.round(at.gy)]);
  };
  try {
    const first = stepper.init();
    note(0, first);
    seen(first);
    const end = replayToEnd(stepper, (state, tick) => {
      if (tick % GHOST_TRACK_STEP_TICKS === 0) note(tick, state);
      if (tick % RIVAL_TRACK_STEP === 0) seen(state);
    });
    if (end.ticks % GHOST_TRACK_STEP_TICKS !== 0) note(end.ticks, end.state);
  } catch {
    return null;
  }
  return { ghost: points.length ? points : null, run: whole && places.length ? packRival(places) : null };
}
