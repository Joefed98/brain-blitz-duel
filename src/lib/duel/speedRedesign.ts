/**
 * The Speed redesign (14 Dec 2026, Joe's signed-off gallery, draft PR #718, docs/mockups/speed-galleries/): each Speed
 * game's agreed rule, deal or scoring change on a new stamp. Pure and shared by the phone and the server.
 *
 *   - Flash `tapRev 9` (TAP_REV_FLASH_GALLERY): fewer trap kinds (the plain colours, amber and the word GOLD; no gold
 *     border or half-gold screen), more traps and faster at Normal; one rule, "only a full gold screen counts". The
 *     tap log, replay and scoring are tapRev 8's.
 *
 *   - Ascend `layoutRev 1` (ASCEND_LAYOUT_REV): no two discs ever overlap, proved in the deal: every pair of centres is
 *     at least ascendMinPx(count) apart on the smallest board the game is drawn on (ASCEND_V1_REF), so on any phone each
 *     disc keeps its full 44 px tap area clear of every other. Numbers, counts, reshuffles and scoring are unchanged.
 *
 * Every older stamp deals, grades and reads exactly as before. Checks written for the stamps before pin new deals to
 * them with `pinSpeedPreRedesign(true)`.
 */
import { dealPinned, setDealPin } from "./dealEra";
import type { ReactionDecoyColour } from "./types";

/** Flash's redesign stamp (tapLog.ts). */
export { TAP_REV_FLASH_GALLERY } from "./tapLog";

/** Checks written for the stamps before the redesign deal them; returns the previous setting. */
export function pinSpeedPreRedesign(on: boolean): boolean {
  return setDealPin("speedPreRedesign", on);
}

/** True while the stamps before the redesign are dealt (a check pinned them, or an older era). */
export function speedPreRedesignPinned(): boolean {
  return dealPinned("speedPreRedesign") || dealPinned("preD3Speed") || dealPinned("preNov7") || dealPinned("preDepthTapRev");
}

/** Flash tapRev 9's trap kinds: the plain colours and the two gold-like ones that stay (amber, the word GOLD). */
export const FLASH_V9_PLAIN: readonly ReactionDecoyColour[] = ["teal", "red", "blue"];
export const FLASH_V9_GOLD_LIKE: readonly ReactionDecoyColour[] = ["amber", "word"];

/** Flash tapRev 9's Normal timing: more traps before each gold, closer together and shorter. */
/**
 * The most of a level's traps that may be gold-like on tapRev 9 (a level's own share above it is held to it): amber and
 * the word GOLD are harder to refuse than tapRev 8's border and gold-word traps were.
 */
export const FLASH_V9_GOLD_LIKE_MAX = 0.6;
export const FLASH_V9_NORMAL = {
  /** Traps before each gold, fewest and most (tapRev 8: 1 to 3). */
  decoys: [2, 3] as const,
  /** The last trap's lead before its gold, ms (tapRev 8: 1 to 5 s). */
  lead: [700, 1_600] as const,
  /** The gap between traps, ms (tapRev 8: 1.5 to 4 s). */
  trapGap: [700, 1_300] as const,
  /** How long a trap stays up, ms (tapRev 8: 600). */
  trapMs: 450,
  /** The share of traps that look like gold (amber, the word). */
  goldLike: 0.3,
  /** False starts forgiven (stamped as `flashFree`; tapRev 8's Normal: none), so more, quicker traps stay fair. */
  free: 1 as number,
};

/** The one rule the stage keeps on screen. */
export const FLASH_ONE_RULE = "Only a full gold screen counts";

/** Ascend's no-overlap layout stamp. */
export const ASCEND_LAYOUT_REV = 1;
/** The smallest board Ascend is drawn on (px): a 320-wide phone's board under the header and the figure. */
export const ASCEND_V1_REF = { w: 300, h: 380 } as const;
/**
 * The least distance between two disc centres on that board (px): a 44 px disc and a 6 px gap with up to 24 discs; the
 * busier boards (Hard's 32, Expert's 40) can't hold that on a 320-wide phone, so their discs are drawn smaller (never
 * under 38 px) and the gap kept (ascendMinPx).
 */
export const ASCEND_V1_MIN_PX = 50;
export function ascendMinPx(count: number): number {
  return count <= 24 ? ASCEND_V1_MIN_PX : count <= 32 ? 46 : 40;
}
/** Where a centre may sit (% of the board), so a 44 px disc is always inside the smallest board. */
export const ASCEND_V1_X = [8, 92] as const;
export const ASCEND_V1_Y = [6, 94] as const;

/** The distance (px) between two centres on the reference board. */
export function ascendRefDistance(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(((a.x - b.x) / 100) * ASCEND_V1_REF.w, ((a.y - b.y) / 100) * ASCEND_V1_REF.h);
}

/** The proof the deal runs on every layout: inside the board, and every pair at least ascendMinPx(count) apart. */
export function ascendLayoutClear(spots: readonly { x: number; y: number }[]): boolean {
  const min = ascendMinPx(spots.length);
  for (let i = 0; i < spots.length; i++) {
    const a = spots[i]!;
    if (a.x < ASCEND_V1_X[0] || a.x > ASCEND_V1_X[1] || a.y < ASCEND_V1_Y[0] || a.y > ASCEND_V1_Y[1]) return false;
    for (let j = i + 1; j < spots.length; j++) if (ascendRefDistance(a, spots[j]!) < min) return false;
  }
  return true;
}
