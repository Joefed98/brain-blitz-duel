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
 *  - edges: the shared screen edge's stronger looks (Joe, 2 Dec 2026: more emphatic; edges only, never the middle):
 *    GO's green edge brighter and wider; the last ten seconds' beats building a step a second from faint (9 s left) to
 *    strongest (1 s); Overcharge's gold edge stronger, held the whole window with a slow deep pulse. Reduced motion and
 *    Battery saver keep the calm edge as it was (ScreenEdge).
 *  - finalRound: the final round's ambience (Joe, 30 Nov 2026; lib/feel/finalRound.ts): the embers' pace, count, life,
 *    rise and size, and the spotlight's darkness and soft edge.
 */
export const FEEL_TIMINGS = {
  callout: { popInMs: 150, holdMs: 800, fadeMs: 250 },
  surgeFlashMs: 1800,
  comboDrainMs: 1000,
  overcharge: { buildMs: 2400, endMs: 2400 },
  goFlashMs: 1200,
  edges: {
    /** GO's flash: the line's width, the glow's blur and spread (px), and how much white brightens the line (share). */
    go: { linePx: 4, glowPx: 26, spreadPx: 8, whiten: 0.4 },
    /** The last ten seconds' red beats (Joe's verdict, 2 Dec 2026: the build starts visibly), [first at 9 s, strongest at 1 s]: peak opacity, line, glow blur and spread. */
    surgeBeat: { opacity: [0.55, 1], linePx: [2.25, 4], glowPx: [16, 24], spreadPx: [3, 8] },
    /** Overcharge's held gold edge: line, glow blur and spread, and its slow deep pulse (ms a cycle, opacity low to high). */
    overcharge: { linePx: 5, glowPx: 32, spreadPx: 10, pulseMs: 2000, pulseLow: 0.5, pulseHigh: 1 },
  },
  finalRound: {
    /** A new ember every this many ms (a random gap between the two), at most `emberMax` at once (`emberMaxLite` on
     *  reduced effects: a slow phone, the battery saver). Joe's review of #541 (30 Nov 2026): more present. */
    emberEveryMs: [300, 600],
    emberMax: 14,
    emberMaxLite: 8,
    /** Each ember's life, ms, and how far it rises, as a share of the screen's height: through the lower third. */
    emberLifeMs: [3600, 6200],
    emberRise: [0.3, 0.44],
    /** The glowing core's radius, CSS px, its peak opacity, and the warm halo's size (× the core) and strength. */
    emberSizePx: [1.2, 3],
    emberPeak: [0.75, 1],
    emberHalo: 10,
    emberHaloAlpha: 0.85,
    /** Reduced motion: this many still, faint glints. */
    stillGlints: 3,
    /** The spotlight (Joe's review of #541: clearly visible): everything outside the play area falls away to
     *  `spotlightSurround` of the scrim, deepening to `spotlightDark` at the scene's outer corners; its edge meets the play
     *  area softly over spotlightFeatherPx, outwards only. */
    spotlightSurround: 0.85,
    spotlightDark: 1,
    spotlightFeatherPx: 22,
  },
} as const;

/** A callout's whole length, ms (pop in + hold + fade). */
export const CALLOUT_TOTAL_MS = FEEL_TIMINGS.callout.popInMs + FEEL_TIMINGS.callout.holdMs + FEEL_TIMINGS.callout.fadeMs;

/** Milliseconds as whole sim ticks (60 a second). */
export const msToTicks = (ms: number): number => Math.round((ms * 60) / 1000);
