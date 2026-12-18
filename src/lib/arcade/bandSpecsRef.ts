import type { BandSpec } from "./bandParts";

/**
 * Where the arcade band table lives once loaded (speed fix F1, Dec 2026): the signature beat
 * (src/lib/fx/signature.ts) reads it from here instead of importing bandParts.ts, which imports every arcade sim
 * for its band constants. So a screen that only might fire the beat (the Games catalogue, a game's page, a room's
 * lobby) no longer downloads every sim; the arcade stage's feedback (fx/arcade.ts) and bandParts itself fill it.
 * Type-only import above: this module pulls in no game code.
 */
let specs: Readonly<Record<string, BandSpec>> | null = null;

export function setBandSpecs(table: Readonly<Record<string, BandSpec>>): void {
  specs = table;
}

/** The band table, or null before any arcade code has loaded (no arcade run can have ended then). */
export function bandSpecsNow(): Readonly<Record<string, BandSpec>> | null {
  return specs;
}
