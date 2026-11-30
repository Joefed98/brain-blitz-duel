/**
 * The final round's ambience (lane C, Joe 30 Nov 2026; presentation only: nothing here reaches a sim, a score or a deal).
 * For the whole live final round, in rooms and the Daily only, never practice:
 *
 *  - embers: a few slow gold sparks drifting up from the bottom edge of the screen: fine, soft-glowing, varied in size
 *    and speed, gently fading, sparse (never a shower), never over the header or the game's own scoreboard rows
 *    (pilot.ts FEEL_PILOT_LOOK); reduced motion a few still, faint glints;
 *  - spotlight: the game scene's edges darken slightly, a soft vignette like stadium lights on the pitch, so the eye goes
 *    to the board; it darkens only what lies outside the play area (`[data-game-arena]`), never a play element.
 *
 * Drawn by components/fx/FinalRoundAmbience.tsx (mounted by FxLayer), only on a live board (live.ts: never an intro demo,
 * a replay or a reveal). Every length and amount is in FEEL_TIMINGS.finalRound (timings.ts).
 *
 * The signal: lane B decides when a round is the final one and calls `setFinalRound({ mode, game })` as the round goes
 * live, and `setFinalRound(null)` when it ends; practice is never drawn (`mode: "practice"` is ignored).
 */
import { FEEL_TIMINGS } from "./timings";

export type FinalRoundMode = "room" | "daily" | "practice";
export interface FinalRoundState {
  mode: FinalRoundMode;
  /** The round's game (its own scoreboard rows are kept clear). */
  game?: string;
}

let current: FinalRoundState | null = null;
const subscribers = new Set<() => void>();

/** Lane B's signal: the live final round's mode and game, or null when it ends. Practice never shows. */
export function setFinalRound(next: FinalRoundState | null): void {
  const value = next && next.mode !== "practice" ? next : null;
  if (value?.mode === current?.mode && value?.game === current?.game) return;
  current = value;
  for (const fn of subscribers) fn();
}
export function finalRound(): FinalRoundState | null {
  return current;
}
export function subscribeFinalRound(fn: () => void): () => void {
  subscribers.add(fn);
  return () => subscribers.delete(fn);
}

/* ---------------------------------------------------------------- the embers (pure; the component draws them) */

export interface Ember {
  /** Born at (ms), x (CSS px), and from the screen's bottom edge. */
  born: number;
  x: number;
  life: number;
  /** How far it rises over its life, px. */
  rise: number;
  /** Its core's radius, px, and its peak opacity. */
  size: number;
  peak: number;
  /** A slow sideways sway: amplitude px, period ms, phase. */
  sway: number;
  swayMs: number;
  phase: number;
}

const between = (r: () => number, [a, b]: readonly [number, number]) => a + (b - a) * r();

/** A new ember for a screen of `w` × `h` at `now`, from the random source `r` (0–1). */
export function newEmber(now: number, w: number, h: number, r: () => number): Ember {
  const T = FEEL_TIMINGS.finalRound;
  // Smaller embers are commoner and slower to fade; a larger one now and then.
  const sizeShare = r() ** 1.8;
  return {
    born: now,
    x: 8 + r() * Math.max(1, w - 16),
    life: between(r, T.emberLifeMs),
    rise: h * between(r, T.emberRise),
    size: T.emberSizePx[0] + (T.emberSizePx[1] - T.emberSizePx[0]) * sizeShare,
    peak: between(r, T.emberPeak),
    sway: 3 + r() * 11,
    swayMs: 2600 + r() * 2600,
    phase: r() * Math.PI * 2,
  };
}

/** Where an ember is at `now` and how bright (0 once its life is over): eased rise, a fade in, then a long soft fade. */
export function emberAt(e: Ember, now: number, h: number): { x: number; y: number; alpha: number } | null {
  const t = (now - e.born) / e.life;
  if (t < 0 || t >= 1) return null;
  const rise = 1 - (1 - t) * (1 - t); // a gentle ease-out: quicker off the edge, slowing as it fades
  const y = h + 2 - e.rise * rise;
  const x = e.x + e.sway * Math.sin(e.phase + ((now - e.born) / e.swayMs) * Math.PI * 2);
  const fadeIn = Math.min(1, t / 0.14);
  const fadeOut = (1 - t) ** 1.4;
  // A slow, slight shimmer (never a blink).
  const shimmer = 0.9 + 0.1 * Math.sin(e.phase * 3 + (now - e.born) / 420);
  return { x, y, alpha: e.peak * fadeIn * fadeOut * shimmer };
}

/** The gap before the next ember, ms. */
export function emberGap(r: () => number): number {
  return between(r, FEEL_TIMINGS.finalRound.emberEveryMs);
}

/** At most this many embers at once (half with reduced effects: a slow phone, the battery saver). */
export function emberCap(lite: boolean): number {
  const n = FEEL_TIMINGS.finalRound.emberMax;
  return lite ? Math.ceil(n / 2) : n;
}

export type Rect = { x: number; y: number; w: number; h: number };

/** Whether (x, y) lies in any of the kept-clear rectangles (the header, the game's scoreboard rows), with a margin. */
export function inClear(x: number, y: number, clear: readonly Rect[], margin = 6): boolean {
  return clear.some((c) => x >= c.x - margin && x <= c.x + c.w + margin && y >= c.y - margin && y <= c.y + c.h + margin);
}
