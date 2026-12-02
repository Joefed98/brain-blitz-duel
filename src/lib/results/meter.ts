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
