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

import { GHOST_TRACK_STEP_TICKS, type StoredGhostTrack } from "./recordedGhost";

/** The stored run's positions over time, or null (no course ghost for the game, or no engine replay). */
export function ghostTrack(puzzle: PuzzleData, answer: string): StoredGhostTrack | null {
  const course = courseGhostOf(puzzle.type);
  if (!course) return null;
  let stepper;
  try {
    stepper = makeStepper(puzzle, answer);
  } catch {
    return null;
  }
  if (!stepper || stepper.needsDict) return null;
  const points: [number, number, number][] = [];
  const note = (tick: number, state: unknown) => {
    const at = course.read(state, puzzle);
    if (!at) return;
    points.push([Math.round((tick * 1000) / TICKS_PER_SECOND), Math.round(at.gx), Math.round(at.gy)]);
  };
  try {
    note(0, stepper.init());
    const end = replayToEnd(stepper, (state, tick) => {
      if (tick % GHOST_TRACK_STEP_TICKS === 0) note(tick, state);
    });
    if (end.ticks % GHOST_TRACK_STEP_TICKS !== 0) note(end.ticks, end.state);
  } catch {
    return null;
  }
  return points.length ? points : null;
}
