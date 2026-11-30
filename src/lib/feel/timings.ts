/**
 * The game-feel kit's timings (lane C, Joe's notes from the live build, 29 Nov 2026: "the effects are too brief"), in
 * one table so Joe can tune them. Presentation only: nothing here reaches a sim, a score or a deal. Reduced motion keeps
 * the same lengths in calm forms (plain fades and gentle steps); each effect's component says how.
 *
 *  - callout: a milestone's word (CHARGED, SUPERCHARGED, OVERLOAD, LIGHTNING): a quick pop in, held, then a soft fade;
 *    a new milestone while one shows replaces it.
 *  - surgeFlashMs: the 10 s mark's gold edge flash, fading gently into the first red beat.
 *  - comboDrainMs: the combo glow draining when a combo breaks.
 *  - overcharge: the gold edge building up before the window and its three slow end pulses (in proportion: each lengthened
 *    as the rest were, the three pulses as long as the callout's hold).
 *  - goFlashMs: GO's green edge flash (Joe, 30 Nov 2026): in at once, then a gentle fade (`edgeFlash("green", "go")`).
 *  - finalRound: the final round's ambience (Joe, 30 Nov 2026; lib/feel/finalRound.ts): the embers' pace, count, life,
 *    rise and size, and the spotlight's darkness and soft edge.
 */
export const FEEL_TIMINGS = {
  callout: { popInMs: 150, holdMs: 800, fadeMs: 250 },
  surgeFlashMs: 1800,
  comboDrainMs: 1000,
  overcharge: { buildMs: 2400, endMs: 2400 },
  goFlashMs: 1200,
  finalRound: {
    /** A new ember every this many ms (a random gap between the two), at most `emberMax` at once (half on reduced effects). */
    emberEveryMs: [520, 980],
    emberMax: 9,
    /** Each ember's life, ms, and how far it rises, as a share of the screen's height (it fades before it gets there). */
    emberLifeMs: [3800, 6800],
    emberRise: [0.18, 0.34],
    /** The glowing core's radius, CSS px, and its peak opacity. */
    emberSizePx: [0.9, 2.5],
    emberPeak: [0.55, 0.9],
    /** Reduced motion: this many still, faint glints. */
    stillGlints: 3,
    /** The spotlight: the scene's darkness at its outer edge (0–1 of the scrim) and how softly it meets the play area, px. */
    spotlightDark: 0.42,
    spotlightFeatherPx: 18,
  },
} as const;

/** A callout's whole length, ms (pop in + hold + fade). */
export const CALLOUT_TOTAL_MS = FEEL_TIMINGS.callout.popInMs + FEEL_TIMINGS.callout.holdMs + FEEL_TIMINGS.callout.fadeMs;

/** Milliseconds as whole sim ticks (60 a second). */
export const msToTicks = (ms: number): number => Math.round((ms * 60) / 1000);
