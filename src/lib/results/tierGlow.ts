/**
 * The top tier's glow, fired once as its mark is passed (stage 4 PR 4.3; the gallery's tier table). Lane C's pieces
 * only, no new effect: Charged a gold edge flash, Supercharged a stronger one, Overload the held gold edge (build, on,
 * then its end pulses), Lightning the Surge with the held edge. Returns a stop that clears a held edge (the screen
 * leaving early). Overload and Lightning also touch (tierHaptic, Joe's approval of 1 Dec 2026).
 */
import { EDGE_HOLD_BUILD_MS, EDGE_HOLD_END_MS, edgeFlash, edgeHold } from "@/lib/feel/edge";
import { surge } from "@/design/motifs/surge";
import { haptic } from "@/lib/haptics";
import type { Tier } from "@/lib/results/tiers";

/**
 * The top tier's touch on a reveal (Joe, 1 Dec 2026): success at Overload, celebrate at Lightning, nothing below. Called
 * only by the reveals' sequences (fireTierGlow, the puzzle reveal's opening beat); not an in-game moment, so the answer
 * reveal's holdHaptics leaves it be, and the setting, support and gaps of lib/haptics.ts still apply.
 */
export function tierHaptic(tier: Tier): void {
  if (tier.at === 200) haptic("celebrate");
  else if (tier.at === 190) haptic("success");
}

/** How long the held edge stays on before its end pulses (Overload and Lightning). */
export const TIER_HOLD_ON_MS = 1200;
/** Supercharged's stronger flash, ms (Charged takes edgeFlash's own 900). */
export const TIER_STRONG_FLASH_MS = 1300;

export function fireTierGlow(tier: Tier): () => void {
  tierHaptic(tier);
  if (tier.at === 150) {
    edgeFlash("gold");
    return () => undefined;
  }
  if (tier.at === 175) {
    edgeFlash("gold", "flash", TIER_STRONG_FLASH_MS);
    return () => undefined;
  }
  if (tier.at === 200) surge();
  const timers: number[] = [];
  edgeHold("gold", "build");
  timers.push(window.setTimeout(() => edgeHold("gold", "on"), EDGE_HOLD_BUILD_MS));
  timers.push(window.setTimeout(() => edgeHold("gold", "ending"), EDGE_HOLD_BUILD_MS + TIER_HOLD_ON_MS));
  timers.push(window.setTimeout(() => edgeHold("gold", "off"), EDGE_HOLD_BUILD_MS + TIER_HOLD_ON_MS + EDGE_HOLD_END_MS));
  return () => {
    for (const id of timers) window.clearTimeout(id);
    edgeHold("gold", "off");
  };
}
