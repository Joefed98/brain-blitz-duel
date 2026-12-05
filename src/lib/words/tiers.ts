/**
 * Every tier word in the app, in one file (stage 8 PR 1, Joe's plan of 30 Nov 2026): the names are under review because
 * they clash between the combo callouts, the result tiers and the rating tiers, so a rename is one edit here. The values
 * are today's, unchanged; each list's owner reads it from here.
 *
 *  - COMBO_WORDS: lane C's combo callouts (src/lib/feel/milestones.ts), in the order the milestones reach them.
 *  - RESULT_TIER_WORDS: stage 4's result tiers on the reveal (LiveWord), lowest first.
 *  - RESULT_LOW_WORDS: the reveal's headline under the first tier (Joe, 4 Dec 2026), lowest first.
 *  - RATING_TIER_WORDS: W3a's rating tiers (src/lib/rated/tiers.ts), by tier id.
 *
 * Words only: no thresholds, no rules. The callouts are typed in capitals as lane C ships them today.
 */
export const COMBO_WORDS = ["CHARGED", "SUPERCHARGED", "OVERLOAD", "LIGHTNING"] as const;

export const RESULT_TIER_WORDS = ["Charged", "Supercharged", "Overload", "Lightning"] as const;

export const RESULT_LOW_WORDS = ["Warming up", "Nearly there"] as const;

export const RATING_TIER_WORDS = {
  spark: "Spark",
  charge: "Charge",
  volt: "Volt",
  surge: "Surge",
  storm: "Storm",
  lightning: "Lightning",
  top500: "Top 500",
} as const;

export type RatingTierWordId = keyof typeof RATING_TIER_WORDS;
