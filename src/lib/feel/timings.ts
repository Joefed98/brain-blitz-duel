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
 */
export const FEEL_TIMINGS = {
  callout: { popInMs: 150, holdMs: 800, fadeMs: 250 },
  surgeFlashMs: 1800,
  comboDrainMs: 1000,
  overcharge: { buildMs: 2400, endMs: 2400 },
} as const;

/** A callout's whole length, ms (pop in + hold + fade). */
export const CALLOUT_TOTAL_MS = FEEL_TIMINGS.callout.popInMs + FEEL_TIMINGS.callout.holdMs + FEEL_TIMINGS.callout.fadeMs;

/** Milliseconds as whole sim ticks (60 a second). */
export const msToTicks = (ms: number): number => Math.round((ms * 60) / 1000);
