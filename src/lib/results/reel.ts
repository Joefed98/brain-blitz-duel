/**
 * The tier word's reel (Joe, 5 Dec 2026): as the arc counts up when a reveal opens, the headline rolls up through the
 * words in turn, like a slot reel, each tick landing as the arc crosses that word's mark, and stops on the player's own
 * word as the count lands; then that word pulses softly in its arc colour a few beats and rests, the higher the tier the
 * bigger the landing. Pure (no DOM, no clock): the reel reads the value the reveal's one timeline already plays
 * (timings.ts sequencePlan and its holds: the arcade reveal's useRevealSequence, the puzzle reveal's opening beat), so it
 * adds no clock and the reveal is no longer. The words are the existing lists' (src/lib/words/tiers.ts through
 * arcColour.ts's low words and src/lib/results/tiers.ts), never typed here. The component is
 * src/components/results/TierReel.tsx.
 */
import { lowWordFor, NEARLY_THERE_FROM } from "@/lib/results/arcColour";
import { TIERS, topTier, type Tier } from "@/lib/results/tiers";
import { RESULT_LOW_WORDS } from "@/lib/words/tiers";

/** One stop on the reel: its word, the score where the arc reaches it, and its tier (null for the two low words). */
export interface ReelStop {
  word: string;
  at: number;
  tier: Tier | null;
}

/** Every stop, lowest first: "Warming up", "Nearly there", then the four tiers. */
export const REEL_STOPS: readonly ReelStop[] = [
  { word: RESULT_LOW_WORDS[0], at: 0, tier: null },
  { word: RESULT_LOW_WORDS[1], at: NEARLY_THERE_FROM, tier: null },
  ...TIERS.map((tier) => ({ word: tier.word, at: tier.at, tier })),
];

/** The stop the arc has reached at `value` (a missing value reads as 0). */
export function reelIndexFor(value: number | null | undefined): number {
  const v = value === null || value === undefined || !Number.isFinite(value) ? 0 : value;
  let i = 0;
  REEL_STOPS.forEach((s, k) => {
    if (v >= s.at) i = k;
  });
  return i;
}

/** The word a stored score lands on: the same as the settled headline (the tier, else the low word). */
export function reelWordFor(score: number | null | undefined): string {
  return REEL_STOPS[reelIndexFor(score)]!.word;
}

/** The headline the reveal settles on, as before the reel (proved equal to reelWordFor). */
export function settledWordFor(score: number | null | undefined): string | null {
  return topTier(score)?.word ?? lowWordFor(score);
}

/** The longest word on the reel: the reel's box is sized for it from the first frame, so nothing moves as it rolls. */
export function reelLongestWord(): string {
  return REEL_STOPS.reduce((a, s) => (s.word.length > a.length ? s.word : a), "");
}

/** Each tick's roll up to the next word (ms): short, so a tick lands as the arc crosses its mark. */
export const REEL_ROLL_MS = 90;

/** A pulse beat's length (ms): the landed word's soft glow, in its arc colour. */
export const REEL_BEAT_MS = 480;

export interface ReelLanding {
  /** How many glow beats, then it rests. */
  beats: number;
  /** The glow's blur (px) at the beat's peak. */
  glowPx: number;
  /** The word's scale at the landing's pop (1: no pop). */
  pop: number;
  /** Lane C's edge flash with the landing (Lightning only, as the top tier's glow already does). */
  edgeFlash: boolean;
}

/** The landing for a stored score: the higher the tier, the bigger; Lightning the strongest, with the edge flash. */
export function reelLandingFor(score: number | null | undefined): ReelLanding {
  const tier = topTier(score);
  if (!tier) return { beats: 2, glowPx: 6, pop: 1, edgeFlash: false };
  return { beats: tier.pulses, glowPx: 6 + tier.strength * 4, pop: 1 + tier.strength * 0.02, edgeFlash: tier.at === 200 };
}

/** How long the landing's pulses take (ms), so a check knows when the word has come to rest. */
export function reelLandingMs(score: number | null | undefined): number {
  return reelLandingFor(score).beats * REEL_BEAT_MS;
}

/**
 * A tier word's level in game (lane C's callout levels, styled by level, never by word): the tier's place in TIERS, 1–4,
 * the same place its word holds in the combo milestones. 0 for the low words, which have no in-game look.
 */
export function reelLevelFor(stop: ReelStop): number {
  return stop.tier ? TIERS.indexOf(stop.tier) + 1 : 0;
}

/** The reel's sound: a soft tick per word (silent until Joe's file is set: manifest.ts). */
export const REEL_TICK_SLOT = "shared.tier.reel";
