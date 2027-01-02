/**
 * The opponent's ghost in a ranked race (2 Jan 2027; docs/rated/ghosts.md): which ranked games are races, and what each needs
 * besides its own reading (reads.ts). Apart from ordinary rooms' ghosts (courseGhosts.ts), which stay as they are. No sim is
 * imported here, so a room that opens loads none.
 */
import { RANKED_ROSTER } from "@/lib/duel/rankedRoster";
import type { PuzzleType } from "@/lib/duel/types";

/**
 * A place at a moment: [ms since the round's puzzle phase began, three coordinates in the game's own drawing units, how far along
 * the course]. Whole numbers. The last one only ever compares two runs of one course: bigger is further.
 */
export type RivalSample = readonly [ms: number, a: number, b: number, c: number, along: number];
/** What a game's reading gives: the same without the moment. */
export type RivalPlace = readonly [a: number, b: number, c: number, along: number];
export type RivalRead = (state: unknown) => RivalPlace | null;

export interface RivalRules {
  /** A move between two samples larger than this, on any coordinate, is a jump (a restart), drawn as one. */
  snap: number;
  /**
   * The coordinate that runs along the course, and which way. A live rival is heard about a little late; on these games they are
   * drawn forward along it by their own speed, so that level on the course is level on the screen. Null: a course that winds too
   * much for that (Orbit, Vertigo), where they are drawn where they last were.
   */
  lead: 0 | 1 | 2 | null;
}

const FP = 256;
const FAR = 1 << 24;
const RULES: Partial<Record<PuzzleType, RivalRules>> = {
  hover: { snap: 120 * FP, lead: 0 },
  downhill: { snap: 400 * FP, lead: 1 },
  slipstream: { snap: FAR, lead: 0 },
  racing: { snap: FAR, lead: 0 },
  swing: { snap: 240 * FP, lead: 0 },
  ricochet: { snap: 160 * FP, lead: 1 },
  orbit: { snap: 300 * FP, lead: null },
  vertigo: { snap: 4 * FP, lead: null },
  swerve: { snap: 60 * FP, lead: 2 },
};

/** The ranked roster's races, in the roster's order. */
export const RIVAL_RACES: readonly PuzzleType[] = RANKED_ROSTER.filter((t) => RULES[t]);

/** A game's rules, or null when it is not a race on the ranked roster. */
export function rivalRulesOf(type: string): RivalRules | null {
  return (RIVAL_RACES as readonly string[]).includes(type) ? RULES[type as PuzzleType]! : null;
}

/** A sample this often (ten a second). */
export const RIVAL_SAMPLE_MS = 100;
/** A live rival is played this far behind the newest it could know: a batch's wait and the network's. */
export const RIVAL_DELAY_MS = 650;
