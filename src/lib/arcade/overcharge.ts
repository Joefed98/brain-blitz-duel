/**
 * Overcharge (lane C, set 2, Joe's decisions of 29 Nov 2026): one 8-second window a run in which every core unit a
 * player earns counts twice. Shared by the games that deal it (Breaker, Gemstone, High Rise, each on its own new
 * stamp; older stamps never read any of this).
 *
 * The arcade rule holds: the window is fixed at init from the room seed, the same for every player, and never depends on
 * how a run is going. It comes from its own stream (the seed salted, drawn once here), so nothing the game itself
 * deals from the seed (boards, pieces, bags, courses) moves: the new stamp's play is the previous stamp's exactly.
 * Integer arithmetic only (sims rule 1).
 *
 * Scoring: each core unit earned inside the window adds one more unit (`ocExtra` on the state, counted by the game's own
 * core line and capped as before by its part's maximum and the 200 total). Joe tunes the rest later.
 */
import { rngBelow, type ArcadeGame } from "./engine";

/** The window's length, ticks (8 s at 60 ticks a second). */
export const OC_TICKS = 480;
/** It starts in this share of the run, from its start to its end, as per cents (25 %–65 %). */
export const OC_FROM_PCT = 25;
export const OC_TO_PCT = 65;
/** The salt that gives the window its own stream of the room seed. */
export const OC_SALT = 0x0c4a7e57;

/** The window: Overcharge runs on ticks `from` < tick ≤ `to`. */
export interface OcWindow {
  from: number;
  to: number;
}

/** The window for a run of `runTicks` dealt from `seed` (whole ticks; the same for every player of the seed). */
export function ocWindow(seed: number, runTicks: number): OcWindow {
  const lo = Math.floor((runTicks * OC_FROM_PCT) / 100);
  const hi = Math.max(lo, Math.floor((runTicks * OC_TO_PCT) / 100) - OC_TICKS);
  const start = lo + rngBelow((seed ^ OC_SALT) | 0, hi - lo + 1).value;
  return { from: start, to: start + OC_TICKS };
}

/** Whether `tick` is inside the window. */
export function ocActive(window: OcWindow | undefined, tick: number): boolean {
  return !!window && tick > window.from && tick <= window.to;
}

/** The extra units for `gained` core units earned on `tick` (as many again inside the window, none outside it). */
export function ocBonus(window: OcWindow | undefined, tick: number, gained: number): number {
  return gained > 0 && ocActive(window, tick) ? gained : 0;
}

/** The fields an Overcharge stamp adds to a state (absent on every other round). */
export interface OcFields {
  oc?: OcWindow;
  ocExtra?: number;
}

/** The core units a state counts again for Overcharge (0 on a state with no window). */
export function ocExtraOf(state: OcFields): number {
  return state.oc ? state.ocExtra ?? 0 : 0;
}

/**
 * A game's Overcharge stamp (stage 12 O1, 3 Dec 2026): `game`'s play exactly, plus the seed's window on its state from
 * init, and every core unit gained inside it (`units`, the game's own core count, which never falls) added once more to
 * `ocExtra`. The game's core part reads `ocExtraOf` and keeps its own cap. Nothing else changes.
 */
export function withOvercharge<S extends { tick: number } & OcFields, I>(game: ArcadeGame<S, I>, units: (state: S) => number): ArcadeGame<S, I> {
  return {
    ...game,
    init: (seed: number) => ({ ...game.init(seed), oc: ocWindow(seed, game.runTicks), ocExtra: 0 }),
    step: (state: S, input: I) => {
      const next = game.step(state, input);
      if (next === state) return next;
      const extra = ocBonus(next.oc, next.tick, units(next) - units(state));
      return extra > 0 ? { ...next, ocExtra: (next.ocExtra ?? 0) + extra } : next;
    },
  };
}

/** The field `withOverchargeHigh` adds: the most core units the run has held (absent on every other round). */
export interface OcHighFields extends OcFields {
  ocHigh?: number;
}

/**
 * A game with Undo or Reset (stage 12 O4, 4 Dec 2026: Mahjong, Thirteen, Summit's Easy), whose core count can fall: the
 * same as `withOvercharge`, but on the most units the run has ever held (`ocHigh`, kept on the state from init), so a unit
 * undone and earned again inside the window never counts twice, and one undone after the window keeps its extra.
 */
export function withOverchargeHigh<S extends { tick: number } & OcHighFields, I>(game: ArcadeGame<S, I>, units: (state: S) => number): ArcadeGame<S, I> {
  const tracked: ArcadeGame<S, I> = {
    ...game,
    init: (seed: number) => {
      const s = game.init(seed);
      return { ...s, ocHigh: Math.max(0, units(s)) };
    },
    step: (state: S, input: I) => {
      const next = game.step(state, input);
      if (next === state) return next;
      const high = Math.max(state.ocHigh ?? 0, units(next));
      return high !== next.ocHigh ? { ...next, ocHigh: high } : next;
    },
  };
  return withOvercharge(tracked, (s) => s.ocHigh ?? 0);
}
