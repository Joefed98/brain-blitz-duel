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
import { STORM_GHOST_OUT, type StormState } from "@/lib/arcade/storm";
import { CROSS_GHOST_STRIDE, crossColumnCentreFp, crossGeomOf, crossLaneCentre, type CrossState } from "@/lib/arcade/cross";
import { flipRunnerPoint, type FlipState } from "@/lib/arcade/flip";
import { ORBIT_TOTAL } from "@/lib/arcade/orbit";
import { isMoonState, moonFullM, ninjaMetres, type NinjaState } from "@/lib/arcade/ricochetNinja";
import { SWING_FINISH_M, swingMetres, type SwingState } from "@/lib/arcade/swing";
import { isSwingRaceState, swingRaceShare } from "@/lib/arcade/swingRace";

import type { GhostReading } from "./liveGhost";
import { PROGRESS_MAX } from "./packet";

export interface CourseGhost {
  /** The state as a ghost, or null when it isn't one (an older revision's state of another shape, or not ready). */
  read(state: unknown, puzzle?: unknown): GhostReading | null;
  /** A move between two readings larger than this (in gx / gy's units) is a jump, drawn as one (ghosts.ts). */
  snap: number;
  /** Apex: its live ghosts keep their own channel (raceGhosts.ts) in this PR. */
  ownChannel?: boolean;
}

/** Spacewalk: a crossing done moves gx this far, so ghosts on another crossing never line up with yours. */
export const CROSSING_STRIDE = CROSS_GHOST_STRIDE;

const FP = 256;
const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const per = (done: number, total: number) => Math.round(Math.min(1, Math.max(0, total > 0 ? done / total : 0)) * PROGRESS_MAX);

export const COURSE_GHOSTS = {
  flip: {
    snap: 200 * FP,
    read: (raw) => {
      const s = raw as FlipState;
      if (!s || !num(s.x) || !num(s.warpY)) return null;
      const p = flipRunnerPoint(s);
      return { gx: s.x, gy: Math.round(p.y) };
    },
  },
  swing: {
    snap: 240 * FP,
    read: (raw) => {
      const s = raw as SwingState;
      if (!s || !num(s.x) || !num(s.y)) return null;
      const pr = isSwingRaceState(s) ? swingRaceShare(s, PROGRESS_MAX) : s.sections?.length ? per(s.sec ?? 0, s.sections.length) : per(swingMetres(s), SWING_FINISH_M);
      return { gx: s.x, gy: s.y, pr };
    },
  },
  ricochet: {
    snap: 160 * FP,
    read: (raw) => {
      const s = raw as NinjaState;
      if (!s || !num(s.x) || !num(s.y) || !num(s.best) || !num(s.rev) || s.rev < 2) return null;
      return isMoonState(s) ? { gx: s.x, gy: s.y, pr: per(ninjaMetres(s), moonFullM(s as never)) } : { gx: s.x, gy: s.y };
    },
  },
  orbit: {
    snap: 300 * FP,
    read: (raw) => {
      const s = raw as { x?: unknown; y?: unknown; best?: unknown };
      if (!s || !num(s.x) || !num(s.y)) return null;
      return num(s.best) ? { gx: s.x, gy: s.y, pr: per(s.best, ORBIT_TOTAL) } : { gx: s.x, gy: s.y };
    },
  },
  cross: {
    snap: 1_000,
    read: (raw) => {
      const s = raw as CrossState;
      // crossRev 18: each player picks their own order, so no ghost shows a route.
      if (s?.cargo) return null;
      if (!s || !num(s.col) || !num(s.lane) || !num(s.crossings)) return null;
      const cx = crossColumnCentreFp(s.col) / FP;
      const cy = crossLaneCentre(s.lane, crossGeomOf(s));
      return { gx: Math.round(cx) + s.crossings * CROSSING_STRIDE, gy: Math.round(cy) };
    },
  },
  hover: {
    snap: 120 * FP,
    read: (raw) => {
      const s = raw as { distance?: unknown; y?: unknown };
      if (!s || !num(s.distance) || !num(s.y)) return null;
      return { gx: s.distance, gy: s.y };
    },
  },
  storm: {
    // The spark moves at most 13 px a tick, so any honest move inside the arena glides; only the struck-down mark jumps.
    snap: 800 * FP,
    read: (raw) => {
      const s = raw as StormState;
      if (!s || !num(s.px) || !num(s.py) || !num(s.ended)) return null;
      return s.ended === 2 ? { gx: STORM_GHOST_OUT, gy: STORM_GHOST_OUT } : { gx: s.px, gy: s.py };
    },
  },
  racing: {
    snap: 4_096 * 4,
    ownChannel: true,
    read: (raw) => {
      const s = raw as { s?: unknown; x?: unknown };
      if (!s || !num(s.s) || !num(s.x)) return null;
      return { gx: s.s, gy: s.x };
    },
  },
} satisfies Record<string, CourseGhost>;

const BY_TYPE: Readonly<Record<string, CourseGhost>> = COURSE_GHOSTS;

/** A game's course ghost, or null for a game without one. */
export function courseGhostOf(type: string): CourseGhost | null {
  return BY_TYPE[type] ?? null;
}

/** The games whose live ghosts ride the room's live channel (every course game but Apex, for now). */
export function liveGhostGame(type: string): boolean {
  const c = BY_TYPE[type];
  return !!c && !c.ownChannel;
}
