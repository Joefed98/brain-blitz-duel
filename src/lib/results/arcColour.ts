/**
 * The reveal arc's colour (answer reveal redesign, Joe, 4 Dec 2026). Pure (no DOM): the reveal reads it and
 * results-meter-check proves it. Display only: the score is always the server's stored score.
 *
 * The whole filled arc takes the colour of the score it has reached, one colour at a time (never stripes): red up to 50,
 * orange 51–100, yellow 101–149, green 150–174 and gold from the star at 175, so a gold arc always means a star. While
 * the arc charges, crossing a step blends to the next colour over ARC_BLEND_MS; when it stops it rests on its step's
 * colour. Under reduced motion there is no charge: the arc is drawn once in its final colour.
 *
 * Under 150 the reveal's headline is a word of its own, changing where the colour does at 101: "Warming up" for 0–100,
 * "Nearly there" for 101–149 (the words are in src/lib/words/tiers.ts). From 150 the headline is the tier
 * (src/lib/results/tiers.ts).
 */
import { RESULT_LOW_WORDS } from "@/lib/words/tiers";

export type ArcStep = 1 | 2 | 3 | 4 | 5;

/** Each step's highest score, lowest first (the last step runs to 200 and beyond). */
export const ARC_STEP_TOPS: readonly [number, number, number, number] = [50, 100, 149, 174];

/** How long the arc takes to blend from one step's colour to the next as the charge crosses it. */
export const ARC_BLEND_MS = 120;

/** The score where the low headline changes from "Warming up" to "Nearly there" (where the colour turns yellow). */
export const NEARLY_THERE_FROM = ARC_STEP_TOPS[1] + 1;
/** The first tier's mark: from here the headline is a tier word. */
export const LOW_WORDS_UNDER = ARC_STEP_TOPS[2] + 1;

/** The step a score has reached (a missing or non-number score reads as 0). */
export function arcStepFor(score: number | null | undefined): ArcStep {
  const s = score === null || score === undefined || !Number.isFinite(score) ? 0 : score;
  let step = 1;
  for (const top of ARC_STEP_TOPS) if (s > top) step++;
  return step as ArcStep;
}

/** The step's colour token's name. */
export function arcColourToken(step: ArcStep): `--jz-arc-${ArcStep}` {
  return `--jz-arc-${step}`;
}

/** The colour to draw the arc in at `score`, as CSS. */
export function arcColourAt(score: number | null | undefined): string {
  return `var(${arcColourToken(arcStepFor(score))})`;
}

/** The colour part-way through a blend from `from` to the next step's colour (`t` 0–1), as CSS: one colour, never stripes. */
export function arcBlend(from: ArcStep, to: ArcStep, t: number): string {
  const k = Math.max(0, Math.min(1, t));
  if (k <= 0 || from === to) return `var(${arcColourToken(from)})`;
  if (k >= 1) return `var(${arcColourToken(to)})`;
  const pct = Math.round(k * 100);
  return `color-mix(in srgb, var(${arcColourToken(to)}) ${pct}%, var(${arcColourToken(from)}))`;
}

/** The reveal's headline under 150, or null from 150 (the tier word takes over there). */
export function lowWordFor(score: number | null | undefined): (typeof RESULT_LOW_WORDS)[number] | null {
  const s = score === null || score === undefined || !Number.isFinite(score) ? 0 : score;
  if (s >= LOW_WORDS_UNDER) return null;
  return s >= NEARLY_THERE_FROM ? RESULT_LOW_WORDS[1] : RESULT_LOW_WORDS[0];
}
