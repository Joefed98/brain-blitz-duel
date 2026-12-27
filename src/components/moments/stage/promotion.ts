/**
 * The promotion's clock (27 Dec 2026): each tier has its own sound (Joe's picks), and the old emblem bursts on that
 * sound's hit. The sound starts early enough to build up first; one with a longer build makes the moment longer.
 */
import type { TierId } from "@/lib/data/ratings";

/** Each tier's sound, and how long after its start its hit lands, ms (measured: scripts/promotion-hit-check.ts). */
export const PROMOTE_SOUNDS: Partial<Record<TierId, { cue: string; hit: number }>> = {
  charge: { cue: "rated.promote.charge", hit: 13 },
  volt: { cue: "rated.promote.volt", hit: 542 },
  surge: { cue: "rated.promote.surge", hit: 203 },
  storm: { cue: "rated.promote.storm", hit: 283 },
  lightning: { cue: "rated.promote.lightning", hit: 582 },
  top500: { cue: "rated.promote.top500", hit: 1630 },
};
/** The first crack opens here; there are seven, evenly spaced, the last all but open as the emblem bursts. */
export const CRACK_FROM = 420, CRACKS = 7, CRACK_OPENS = 280;
const BURST = 1330, BURST_AGAIN = 450, AFTER = 2270, AFTER_AGAIN = 1150;

/** The burst, the sound's start and the end on the moment's clock; the short form is for a tier already held this season. */
export function promotionTimes(tier: TierId | undefined, again: boolean) {
  const hit = (tier && PROMOTE_SOUNDS[tier]?.hit) ?? 0;
  // The full form's build starts with the cracks; the short one starts with the sound.
  const burst = again ? Math.max(BURST_AGAIN, hit + 60) : Math.max(BURST, CRACK_FROM + hit);
  return { hit, burst, sound: burst - hit, end: burst + (again ? AFTER_AGAIN : AFTER) };
}
export const crackStep = (burst: number) => (burst - CRACK_FROM - CRACK_OPENS + 30) / (CRACKS - 1);
