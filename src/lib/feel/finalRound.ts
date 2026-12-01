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

/**
 * Where embers may rise: the whole width, or (a game whose board fills the screen, pilot.ts `embersIn: "margins"`) the
 * side margins beside the play area, plus the strip under it, where an ember stops before the play area's foot.
 */
export interface EmberLanes {
  /** Ranges of x (CSS px) to rise through, with how far an ember there may rise at most (px; Infinity: its own rise). */
  lanes: { from: number; to: number; maxRise: number }[];
}

/** The lanes for a screen of `w` × `h`: the whole width, or the margins and the strip under `play`. */
export function emberLanes(w: number, h: number, play: Rect | null, margins: boolean): EmberLanes {
  if (!margins || !play) return { lanes: [{ from: 8, to: Math.max(9, w - 8), maxRise: Infinity }] };
  const lanes: EmberLanes["lanes"] = [];
  if (play.x >= 8) lanes.push({ from: 3, to: play.x - 3, maxRise: Infinity });
  if (w - (play.x + play.w) >= 8) lanes.push({ from: play.x + play.w + 3, to: w - 3, maxRise: Infinity });
  const strip = h - (play.y + play.h);
  if (strip >= 10) lanes.push({ from: play.x + 6, to: play.x + play.w - 6, maxRise: strip - 4 });
  return lanes.length ? { lanes } : { lanes: [{ from: 8, to: Math.max(9, w - 8), maxRise: Infinity }] };
}

/** A new ember for a screen of `w` × `h` at `now`, from the random source `r` (0–1), in one of `lanes`. */
export function newEmber(now: number, w: number, h: number, r: () => number, lanes?: EmberLanes): Ember {
  const T = FEEL_TIMINGS.finalRound;
  // Smaller embers are commoner; a larger one now and then.
  const sizeShare = r() ** 1.6;
  // A lane in proportion to its width; the short strip under a board counts a quarter (most embers rise up the margins).
  const list = lanes?.lanes ?? [{ from: 8, to: Math.max(9, w - 8), maxRise: Infinity }];
  const weight = (l: (typeof list)[number]) => Math.max(1, l.to - l.from) * (l.maxRise === Infinity ? 1 : 0.25);
  const total = list.reduce((n, l) => n + weight(l), 0);
  let pick = r() * total;
  let lane = list[0]!;
  for (const l of list) {
    pick -= weight(l);
    if (pick <= 0) {
      lane = l;
      break;
    }
  }
  const rise = Math.min(h * between(r, T.emberRise), lane.maxRise);
  const x = lane.from + r() * Math.max(1, lane.to - lane.from);
  // Its sway stays inside its lane (a margin beside a board is never crossed).
  const room = lanes ? Math.max(0, Math.min(x - lane.from, lane.to - x)) : Infinity;
  return {
    born: now,
    x,
    life: between(r, T.emberLifeMs) * (rise < h * T.emberRise[0] ? 0.6 : 1),
    rise,
    size: T.emberSizePx[0] + (T.emberSizePx[1] - T.emberSizePx[0]) * sizeShare,
    peak: between(r, T.emberPeak),
    sway: Math.min(room, lane.maxRise === Infinity ? 3 + r() * 11 : 2 + r() * 6),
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

/** At most this many embers at once (fewer with reduced effects: a slow phone, the battery saver). */
export function emberCap(lite: boolean): number {
  return lite ? FEEL_TIMINGS.finalRound.emberMaxLite : FEEL_TIMINGS.finalRound.emberMax;
}

export type Rect = { x: number; y: number; w: number; h: number };

/** Whether (x, y) lies in any of the kept-clear rectangles (the header, the game's scoreboard rows), with a margin. */
export function inClear(x: number, y: number, clear: readonly Rect[], margin = 6): boolean {
  return clear.some((c) => x >= c.x - margin && x <= c.x + c.w + margin && y >= c.y - margin && y <= c.y + c.h + margin);
}
