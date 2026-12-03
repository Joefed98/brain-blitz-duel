/**
 * The reveal's win tiers (stage 4; their names in this one file, Joe: nothing shares them with lane C's combo
 * callouts). Each arrives as the arc passes its mark; the glow belongs to the highest reached.
 */
export interface Tier {
  word: "Charged" | "Supercharged" | "Overload" | "Lightning";
  at: 150 | 175 | 190 | 200;
  /** LiveWord's strength (its pulses and their brightness). */
  strength: 1 | 2 | 3 | 4;
  /** LiveWord's pulses after its sweep. */
  pulses: 2 | 3;
  /** Lightning's fine crackle (lane C's crackle.ts). */
  crackle: boolean;
}

export const TIERS: readonly Tier[] = [
  { word: "Charged", at: 150, strength: 1, pulses: 2, crackle: false },
  { word: "Supercharged", at: 175, strength: 2, pulses: 2, crackle: false },
  { word: "Overload", at: 190, strength: 3, pulses: 3, crackle: false },
  { word: "Lightning", at: 200, strength: 4, pulses: 3, crackle: true },
];

/** The tier whose mark is exactly `at`, or null. */
export function tierFor(at: number): Tier | null {
  return TIERS.find((t) => t.at === at) ?? null;
}

/** The highest tier a stored score reached, or null below 150. */
export function topTier(score: number | null | undefined): Tier | null {
  if (score === null || score === undefined || !Number.isFinite(score)) return null;
  let got: Tier | null = null;
  for (const t of TIERS) if (score >= t.at) got = t;
  return got;
}
