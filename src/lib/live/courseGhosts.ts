/**
 * The course games that draw ghosts (stage 3 PR 4, 4 Dec 2026; the plan's Q7, approved 30 Nov 2026): Roofbound, Grappler,
 * Moon Climb, Orbit, Spacewalk and Hover, plus Apex as before. For each, how a state is read as a ghost: a position in the
 * sim's own units (`gx`, `gy`, the same for every player of the round, since rooms deal the same course to everyone), and,
 * where the run has a real distance to go, progress along it (0 to 1000) for the race strip. Pure reads of the state the
 * stage already holds or the server's replay steps: nothing here writes to a sim.
 *
 * Units, per game (each renderer draws a ghost from them, courseGhosts.renderer.ts):
 *  - Roofbound: gx the course distance (1/256 px, `x`), gy the runner's drawn centre height (px, `flipRunnerPoint`).
 *  - Grappler: gx, gy the hero's world position (1/256 px).
 *  - Moon Climb: gx the ninja's x (px), gy its height above the floor (1/256 px).
 *  - Orbit: gx, gy the rocket's world position (1/256 px).
 *  - Spacewalk: gx the walker's column centre (px) plus 10,000 a crossing done (each crossing is its own course, so a ghost
 *    shows only to a player on the same crossing), gy its lane centre (px).
 *  - Hover: gx the distance scrolled (1/256 px), gy the disc's height (1/256 px).
 *  - Apex: gx the track distance `s`, gy the lateral `x` (raceGhosts.ts's units; Apex's live ghosts stay on their own channel
 *    in this PR, so only its recorded ghost is read here).
 *  - The Storm (22 Dec 2026; docs/gameplay/games/storm.md): gx, gy the spark's centre (1/256 px); a struck-down spark sends
 *    STORM_GHOST_OUT, so the others' screens burst it and take it off the count at once.
 */
import * as COURSE_GHOSTS from "./courseGhostReads";
import type { CourseGhost } from "./ghostRules";

export { COURSE_GHOSTS };
export { CROSSING_STRIDE } from "./courseGhostStride";
export { liveGhostGame, type CourseGhost } from "./ghostRules";

const BY_TYPE: Readonly<Record<string, CourseGhost>> = COURSE_GHOSTS;

/** A game's course ghost, or null for a game without one (the server's reading; a phone's screen needs only ghostRulesOf). */
export function courseGhostOf(type: string): CourseGhost | null {
  return BY_TYPE[type] ?? null;
}
