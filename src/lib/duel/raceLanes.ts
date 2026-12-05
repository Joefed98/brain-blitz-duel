/**
 * Race lanes (stage 4 PR 4.8; gallery v7 "Race lanes"): the reveal's "who's ahead" for rooms and matches of 3 or more
 * players, in place of the snake chart (arcadeChart.ts, kept for two-player rooms). Pure geometry, no React: one thin
 * lane a player in place order, each dot's x from their stored score on one 0–200 axis, lane heights that fit 16
 * players on a 375 × 667 reveal. Positions only: nothing here is ever drawn as a number.
 */
import { SCORE_CEILING } from "./roundMax";

/** Rooms of this many players or more get race lanes; fewer keep today's reveal. */
export const RACE_LANES_FROM = 3;
/** A lane's height, px: at least LANE_MIN (16 at 375 × 667), at most LANE_MAX. */
export const LANE_MIN = 18;
export const LANE_MAX = 40;
/**
 * The arcade reveal's room chart (answer reveal PR 3, 5 Dec 2026, Joe: the lanes take the spare height, as the snake
 * did): lanes up to LANE_FILL_MAX px, the whole block at most LANES_FILL_BLOCK px (the snake's 360).
 */
export const LANE_FILL_MAX = 72;
export const LANES_FILL_BLOCK = 360;
/** The guide labels' row above the lanes (the ★ and the flag), px. */
export const LANE_TOP = 20;
/** The marks drawn through every lane (the arc's system): faint 150 and 190, the ★ at 175, the flag at 200. */
export const LANE_GUIDES: readonly { at: number; kind: "faint" | "star" | "flag" }[] = [
  { at: 150, kind: "faint" },
  { at: 175, kind: "star" },
  { at: 190, kind: "faint" },
  { at: 200, kind: "flag" },
];
/** The run in: everyone else's dots settle by LANE_RUN_MS, mine last at LANE_MINE_MS (with its tick and sound). */
export const LANE_RUN_MS = 900;
export const LANE_MINE_MS = 1150;

/**
 * The reveals' slow count (Joe, 5 Dec 2026: the order in doubt until late): every dot rides one shared front along its
 * lane over LANE_COUNT_MS, starting slowly and slowing again near the end, and stops at its own place, so the lowest
 * settle first and the leader lands last. The reveal's Room view leaves at least 1.5 s after it (roomRevealMs).
 */
export const LANE_COUNT_MS = 3500;
/** Samples of the front for each dot's keyframes. */
export const LANE_COUNT_STEPS = 24;

/** The shared front at u (0–1 of LANE_COUNT_MS): ease in and out (cubic), 0 → 1. */
export function laneFront(u: number): number {
  const t = Math.max(0, Math.min(1, u));
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

/** When the front reaches `x` (0–1 of the lane), as a share of LANE_COUNT_MS, the leader at `leaderX` landing at 1. */
export function laneLandShare(x: number, leaderX: number): number {
  if (leaderX <= 0) return 1;
  const goal = Math.max(0, Math.min(1, x / leaderX));
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (laneFront(mid) < goal) lo = mid;
    else hi = mid;
  }
  return hi;
}

/** A dot's place along its lane (0–1) at u of the count: the front, scaled to the leader, held at its own x. */
export function laneDotAt(x: number, leaderX: number, u: number): number {
  return Math.min(x, laneFront(u) * leaderX);
}

export interface LaneEntry {
  slot: number;
  name: string;
  isMe: boolean;
  /** The server's stored round score (positions only, never drawn); null while their answer isn't in. */
  score: number | null;
}

export interface Lane extends LaneEntry {
  /** 0 = the top lane. */
  index: number;
  /** The dot's place on the axis, 0–1 (null: no dot yet). */
  x: number | null;
  /** The round's leader (the top score, every one of a shared top). */
  lead: boolean;
}

/** A score's place on the 0–200 axis, clamped to the game's own maximum (a 150 game's 150 sits at 150, not past it). */
export function laneX(score: number, max: number = SCORE_CEILING): number {
  const top = Math.min(SCORE_CEILING, Math.max(1, max));
  return Math.max(0, Math.min(score, top)) / SCORE_CEILING;
}

/**
 * The lanes in place order: the stored score, highest first; a shared score keeps seat order (each in their own lane,
 * the dots sharing a column); players without a score yet after everyone with one, in seat order.
 */
export function laneOrder(entries: readonly LaneEntry[], max: number = SCORE_CEILING): Lane[] {
  const sorted = [...entries].sort((a, b) => {
    if (a.score === null || b.score === null) return a.score === null && b.score === null ? a.slot - b.slot : a.score === null ? 1 : -1;
    return b.score - a.score || a.slot - b.slot;
  });
  const top = sorted.find((e) => e.score !== null)?.score ?? null;
  return sorted.map((e, index) => ({
    ...e,
    index,
    x: e.score === null ? null : laneX(e.score, max),
    lead: top !== null && top > 0 && e.score === top,
  }));
}

/** A lane's height for `n` lanes in `available` px (the block's own height less the guide row), within LANE_MIN–LANE_MAX (or `maxLane`). */
export function laneHeight(n: number, available: number, maxLane: number = LANE_MAX): number {
  if (n <= 0) return maxLane;
  return Math.max(LANE_MIN, Math.min(maxLane, Math.floor((available - LANE_TOP) / n)));
}

/** The names column, px: narrower from 9 players so the lanes keep their length. */
export function laneNameWidth(n: number): number {
  return n >= 9 ? 72 : 86;
}

/**
 * The arcade reveal's taller lanes (LANE_FILL_MAX, answer reveal PR 3, 5 Dec 2026): a wider names column so a name can
 * take its largest size (LANE_NAME_SIZES), narrower again from 9 players.
 */
export function laneFillNameWidth(n: number): number {
  return n >= 9 ? 72 : 112;
}

/** A lane name's sizes, px, largest first: the first at which it fits on one line, or on two within the lane. */
export const LANE_NAME_SIZES: readonly number[] = [17, 16, 15, 14, 13, 12, 11, 10];

/** The whole block's height for `n` lanes of `lh` px. */
export function lanesBlockHeight(n: number, lh: number): number {
  return LANE_TOP + n * lh;
}
