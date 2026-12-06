/**
 * The puzzle reveal's opening beat (stage 4 follow-up, approved by Joe on 1 Dec 2026; the frame strip
 * https://claude.ai/artifact/AmaowVuQCHCGs1D11Y4U89). The full gold arc charges in the middle of the screen, the
 * tier word lands, the word fades, then the arc shrinks and glides into the verdict row's dial while the answer board
 * rises at its full size. Display only: the arc is a fixed overlay outside the reveal's layout, so the board lays out
 * at its final size from the first frame (answer-board-size-check). A tap skips to the settled screen; reduced motion
 * and Battery saver never start it. Pure rules here; the overlay is src/components/results/OpeningBeat.tsx.
 */
import { checkOverride } from "@/lib/checkOverride";
import { SEQUENCE } from "@/lib/results/timings";

/** The beat's times (ms from its start): the puzzle row of the reveal's one timeline table (timings.ts). */
export const BEAT = {
  chargeMs: SEQUENCE.puzzle.chargeTotalMs,
  tierAtMs: SEQUENCE.puzzle.chargeTotalMs,
  tierFadeFromMs: SEQUENCE.puzzle.tierFadeFromMs,
  tierFadeMs: SEQUENCE.puzzle.tierFadeMs,
  glideFromMs: SEQUENCE.puzzle.glideFromMs,
  glideMs: SEQUENCE.puzzle.glideMs,
  endMs: SEQUENCE.puzzle.endMs,
} as const;

/** How far the answer board rises during the glide (px). */
export const BEAT_BOARD_RISE_PX = 24;
/** The full arc's size in the middle of the screen (px), capped by the board's width. */
export const BEAT_ARC_SIZE = 236;

/** Ease-out (cubic), 0–1. */
export function beatEase(p: number): number {
  const q = Math.max(0, Math.min(1, p));
  return 1 - (1 - q) ** 3;
}

/** The glide's progress at time `t` (0 before it, 1 after), eased. */
export function beatGlideAt(t: number): number {
  return beatEase((t - BEAT.glideFromMs) / BEAT.glideMs);
}

/** The tier word's opacity at time `t`: in at the landing, out over the fade, before the glide crosses the board. */
export function beatTierOpacityAt(t: number): number {
  if (t < BEAT.tierAtMs) return 0;
  if (t < BEAT.tierFadeFromMs) return 1;
  return Math.max(0, 1 - (t - BEAT.tierFadeFromMs) / BEAT.tierFadeMs);
}

/**
 * The tier word's reel under the beat's arc (reel.ts, Joe 5 Dec 2026): shown from the first frame, rolling with the count
 * and landing with it, then out over the same fade as before the glide crosses the board.
 */
export function beatReelOpacityAt(t: number): number {
  if (t < BEAT.tierFadeFromMs) return 1;
  return Math.max(0, 1 - (t - BEAT.tierFadeFromMs) / BEAT.tierFadeMs);
}

export interface Ring {
  /** The ring's centre (page px). */
  cx: number;
  cy: number;
  /** Its radius (px). */
  r: number;
}

/**
 * The glide as one move: the translate and scale (about the full ring's centre) that carry the full ring onto the dial's
 * ring, at progress p. At p = 1 the rings coincide exactly.
 */
export function beatGlide(from: Ring, to: Ring, p: number): { dx: number; dy: number; scale: number } {
  const q = Math.max(0, Math.min(1, p));
  const scale = 1 + (to.r / from.r - 1) * q;
  return { dx: (to.cx - from.cx) * q, dy: (to.cy - from.cy) * q, scale };
}

export interface BeatConditions {
  /** Celebrations on (FX_CELEBRATIONS): the beat is one of the reveal's moments; off, every screen is as before. */
  celebrate: boolean;
  /** A reveal reopened from a results list (AnswerReveal's heroRun false) never plays it. */
  fresh: boolean;
  reducedMotion: boolean;
  batterySaver: boolean;
  /** A browser under automation (navigator.webdriver) unless the page sets __DUELZ_ALLOW_REVEAL_BEAT__. */
  automated: boolean;
  score: number | null;
}

/** Whether this reveal plays the beat. Off: the settled screen from the first frame (exactly #547's). */
export function beatAllowed(c: BeatConditions): boolean {
  return c.celebrate && c.fresh && !c.reducedMotion && !c.batterySaver && !c.automated && c.score !== null;
}

/** navigator.webdriver, unless a check allows the beat (never read in a production build: checkOverride). */
export function beatAutomated(): boolean {
  if (typeof navigator === "undefined" || navigator.webdriver !== true) return false;
  return !checkOverride("__DUELZ_ALLOW_REVEAL_BEAT__");
}
