/**
 * The reveal meter (stage 4 PR 4.1, 30 Nov 2026; Joe's gallery v7): a fine gold arc on the 0–200 scale, its marks and
 * the one line under it. Pure (no DOM), so results-meter-check proves it and ArcMeter draws it. Display only: the
 * score drawn is always the server's stored score, never worked out here.
 *
 * The arc is 270°, from the lower left (0) round the top to the lower right (200). Faint marks at 150 and 190; 175 and
 * 200 carry the ★ in practice (where stars exist) and are plain marks elsewhere. Your best is a cyan dashed mark.
 */
import { SCORE_CEILING } from "@/lib/duel/roundMax";
import { STAR_SCORE } from "@/lib/practice/progressRules";

/** The arc's sweep in degrees, and where it starts (SVG angles: 0° points right, clockwise). */
export const ARC_SWEEP = 270;
export const ARC_START = 135;

export type MeterMark = { at: number; star: boolean };
/** The marks on the scale: faint at 150 and 190, the ★ at 175 and 200. */
export const METER_MARKS: readonly MeterMark[] = [
  { at: 150, star: false },
  { at: STAR_SCORE, star: true },
  { at: 190, star: false },
  { at: SCORE_CEILING, star: true },
];

/** A score as a share of the arc, 0–1 (clamped to the scale). */
export function meterShare(score: number | null | undefined): number {
  if (score === null || score === undefined || !Number.isFinite(score)) return 0;
  return Math.max(0, Math.min(1, score / SCORE_CEILING));
}

/** The arc's geometry for a box `size` wide: radius, centre, height, the circle's length and the arc's. */
export function meterGeometry(size: number, margin = 20): { r: number; cx: number; cy: number; height: number; circumference: number; length: number } {
  const r = size / 2 - margin;
  const cx = size / 2;
  const cy = size / 2;
  const height = Math.ceil(cy + r * Math.SQRT1_2 + (margin === 20 ? 16 : margin));
  const circumference = 2 * Math.PI * r;
  return { r, cx, cy, height, circumference, length: (circumference * ARC_SWEEP) / 360 };
}

/** The point on the scale at `score`, `radius` from the centre. */
export function meterPoint(size: number, score: number, radius: number): { x: number; y: number } {
  const cx = size / 2;
  const cy = size / 2;
  const a = ((ARC_START + ARC_SWEEP * meterShare(score)) * Math.PI) / 180;
  return { x: cx + radius * Math.cos(a), y: cy + radius * Math.sin(a) };
}

export type MeterPlace = "practice" | "room" | "daily";

/**
 * The line under the arc, or null. Practice: "N off a star" only when close (165–174; Joe, 30 Nov 2026); its "Star
 * earned" and "New best" stay the payoff row's. Rooms and the Daily: "N off your best" within 10 of a best this
 * device knows for the game.
 */
export function meterLine(place: MeterPlace, score: number | null, best: number | null): string | null {
  if (score === null || !Number.isFinite(score)) return null;
  if (place === "practice") {
    const off = STAR_SCORE - score;
    return off > 0 && off <= 10 ? `${off} off a star` : null;
  }
  if (best === null || !Number.isFinite(best)) return null;
  const off = best - score;
  return off > 0 && off <= 10 ? `${off} off your best` : null;
}

/**
 * The inline dial's geometry (a puzzle's answer reveal, stage 4 PR 4.1): drawn in a 100-unit box with a 6-unit margin,
 * scaled by CSS to the verdict mark's height, so the verdict row is never taller than it was before the meter.
 */
export const INLINE_METER_SIZE = 100;
export const INLINE_METER_MARGIN = 6;

/**
 * The answer reveal's band arc (answer reveal redesign, Joe's "A with arc", 4 Dec 2026): a 10 px arc in the score's own
 * colour (arcColour.ts), 16 px in from its box, the big number in its centre. Its box is as tall as the arc's ends reach
 * (their round caps included), so the band above the board is never taller than it must be.
 */
export const BAND_ARC_STROKE = 10;
export const BAND_ARC_INSET = 16;
/** The band arc's sizes: full on a short phone (375 × 667) and a taller one, and the compact step of the fit rule. */
export const BAND_ARC_SHORT = 150;
export const BAND_ARC_TALL = 164;
export const BAND_ARC_COMPACT = 112;

/** The slim arc (the fit rule's last step, smaller than the compact one): a 7 px stroke 8 px in, no marks. */
export const BAND_ARC_SLIM_STROKE = 7;
export const BAND_ARC_SLIM_INSET = 8;
/** True for a band arc drawn slim (any size under the compact one). */
export function bandArcSlim(size: number): boolean {
  return size < BAND_ARC_COMPACT;
}

/** The band arc's geometry for a box `size` wide (r is the stroke's centre line). */
export function bandArcGeometry(size: number): { r: number; cx: number; cy: number; height: number; circumference: number; length: number } {
  const slim = bandArcSlim(size);
  const r = size / 2 - (slim ? BAND_ARC_SLIM_INSET : BAND_ARC_INSET);
  const cx = size / 2;
  const cy = size / 2;
  const height = Math.ceil(cy + r * Math.SQRT1_2 + (slim ? BAND_ARC_SLIM_STROKE : BAND_ARC_STROKE) / 2 + 2);
  const circumference = 2 * Math.PI * r;
  return { r, cx, cy, height, circumference, length: (circumference * ARC_SWEEP) / 360 };
}
