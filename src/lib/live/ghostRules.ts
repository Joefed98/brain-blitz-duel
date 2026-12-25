import type { GhostReading } from "./liveGhost";

/**
 * What a room needs to know about a course game's ghosts without its sim: how far a jump is, and whose channel they ride
 * (courseGhosts.ts has the readings). Kept apart so opening a room doesn't load every course game (Dec 2026).
 */
export interface CourseGhost {
  /** The state as a ghost, or null when it isn't one (an older revision's state of another shape, or not ready). */
  read(state: unknown, puzzle?: unknown): GhostReading | null;
  /** A move between two readings larger than this (in gx / gy's units) is a jump, drawn as one (ghosts.ts). */
  snap: number;
  /** Apex: its live ghosts keep their own channel (raceGhosts.ts) in this PR. */
  ownChannel?: boolean;
}

export type GhostRules = Pick<CourseGhost, "snap" | "ownChannel">;

const FP = 256;

export const GHOST_RULES = {
  flip: { snap: 200 * FP },
  swing: { snap: 240 * FP },
  ricochet: { snap: 160 * FP },
  orbit: { snap: 300 * FP },
  cross: { snap: 1_000 },
  hover: { snap: 120 * FP },
  // The spark moves at most 13 px a tick, so any honest move inside the arena glides; only the struck-down mark jumps.
  storm: { snap: 800 * FP },
  racing: { snap: 4_096 * 4, ownChannel: true },
} satisfies Record<string, GhostRules>;

const BY_TYPE: Readonly<Record<string, GhostRules>> = GHOST_RULES;

/** A game's ghost rules, or null for a game without one. */
export function ghostRulesOf(type: string): GhostRules | null {
  return BY_TYPE[type] ?? null;
}

/** The games whose live ghosts ride the room's live channel (every course game but Apex, for now). */
export function liveGhostGame(type: string): boolean {
  const c = BY_TYPE[type];
  return !!c && !c.ownChannel;
}
