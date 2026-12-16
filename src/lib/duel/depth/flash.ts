/**
 * Flash depth (25 Oct 2026, `tapRev: 5`; docs/depth/d3-speed-attention.md): STRETCH plus the steady-hand bonus.
 * Shared by the phone (live summary, reveal, effects) and the server grader (flash.server.ts).
 *
 *   score = curve(average reaction) + steady hand − false starts, 0 to 200
 *
 *   - the curve is tapRev 4's from 165 ms down (FLASH_REV4_CURVE), stretched above: 150 ms now 155 (it was the
 *     150 plateau), 135 ms 170, 120 ms or faster 185;
 *   - steady hand: every flash hit (no miss) with no false start, and every credited reaction within
 *     FLASH_STEADY_TIGHT_MS of each other (fastest to slowest) +15, within FLASH_STEADY_LOOSE_MS +8;
 *   - false starts cost as tapRev 2–4 (8, 8, then 11 each); misses count 1,200 ms; tapRev 4's decoy cut stays.
 */
import { knots, depthClamp } from "../depth200";
import { reactionFalseStartCost } from "../scoring";
import { REACTION_MISS_MS } from "../types";
import { dealPinned } from "../dealEra";
import { TAP_REV_DEPTH, TAP_REV_FLASH_FAST, TAP_REV_FLASH_GALLERY, TAP_REV_PER_ITEM, TAP_REV_TOPUP } from "../tapLog";

export const FLASH_DEPTH_REV = TAP_REV_DEPTH;
/**
 * The puzzle top-up (26 Oct 2026, tapRev 6; docs/depth/topup-oct-2026.md): the same steady hand and false starts on a
 * curve a little higher from 180 ms down (today's near-perfect 160 ms average about 165 with a steady hand), and
 * partial credit: never below FLASH_PARTIAL_PER_HIT per flash hit within FLASH_PARTIAL_HIT_MS (so a player who hit
 * every flash but tapped decoys never scores 0; tapping every decoy credits no reaction, so spam stays 0).
 */
export const FLASH_TOPUP_REV = TAP_REV_TOPUP;
export const FLASH_REV6_CURVE = [[120, 186], [135, 178], [150, 168], [165, 155], [180, 140], [200, 120], [300, 110], [450, 80], [600, 20], [800, 0]] as const;
/**
 * 7 Nov 2026 (tapRev 7, speedPipesNov7.ts): each flash scores on FLASH_REV6_CURVE by its own credited reaction (a miss
 * 0) and the curve part is the average of those points, so half the flashes hit scores about half; the steady hand,
 * false starts and the floor are tapRev 6's.
 */
export const FLASH_PER_ITEM_REV = TAP_REV_PER_ITEM;
/**
 * D3 (22 Nov 2026, tapRev 8; Joe: "200 by 0.24 s, 0.26 s 188, 0.32 s 150"): tapRev 7's per-flash scoring on a curve a
 * player at the human limits (about 0.25 s to react) can fill, so a steady, clean run reaches 200. Below 320 ms it is
 * new; from 450 ms it is tapRev 6's tail. Level deals may carry their own curve (`flashCurve`, stamped at the deal).
 */
export const FLASH_FAST_REV = TAP_REV_FLASH_FAST;
export const FLASH_REV8_CURVE = [[240, 200], [260, 188], [320, 150], [450, 80], [600, 20], [800, 0]] as const;
export type FlashCurve = readonly (readonly [number, number])[];
export const FLASH_PARTIAL_PER_HIT = 2;
export const FLASH_PARTIAL_HIT_MS = 800;

/** tapRev 5's curve: [average ms, points], falling; below 165 ms it is tapRev 4's exactly. */
export const FLASH_REV5_CURVE = [[120, 185], [135, 170], [150, 155], [165, 140], [200, 120], [300, 110], [450, 80], [600, 20], [800, 0]] as const;
export const FLASH_STEADY_TIGHT_MS = 50;
export const FLASH_STEADY_TIGHT_POINTS = 15;
export const FLASH_STEADY_LOOSE_MS = 80;
export const FLASH_STEADY_LOOSE_POINTS = 8;

export function usesFlashDepth(puzzle: unknown): boolean {
  const p = puzzle as { type?: string; tapRev?: number } | null;
  return p?.type === "reaction" && (p.tapRev === FLASH_DEPTH_REV || p.tapRev === FLASH_TOPUP_REV || p.tapRev === FLASH_PER_ITEM_REV || p.tapRev === FLASH_FAST_REV || p.tapRev === TAP_REV_FLASH_GALLERY);
}

/** A tapRev 8 curve read from a stored puzzle's `flashCurve` (a level deal's), when it is a well-formed falling table. */
function storedCurve(puzzle: unknown): FlashCurve | null {
  const c = (puzzle as { flashCurve?: unknown } | null)?.flashCurve;
  if (!Array.isArray(c) || c.length < 2 || c.length > 12) return null;
  const ok = c.every((k, i) => Array.isArray(k) && k.length === 2 && Number.isFinite(k[0]) && Number.isFinite(k[1]) && (i === 0 || k[0] > c[i - 1][0]));
  return ok ? (c as FlashCurve) : null;
}

/** The curve new Normal deals score on (tapRev 8's, or tapRev 6's while a check pins the stamps before D3). */
export function liveFlashCurve(): FlashCurve {
  return dealPinned("preD3Speed") || dealPinned("preNov7") ? FLASH_REV6_CURVE : FLASH_REV8_CURVE;
}
/** Two reaction times the intro example names beside the top: tapRev 8's 260 and 320 ms, tapRev 6's 150 and 200 ms. */
export function liveFlashCurveAt(): readonly [number, number] {
  return liveFlashCurve() === FLASH_REV8_CURVE ? [260, 320] : [150, 200];
}

/** The per-flash curve a stored Flash puzzle scores on: tapRev 8's (a level deal's own where stamped), else tapRev 6's. */
export function flashCurveOf(puzzle: unknown): FlashCurve {
  const rev = (puzzle as { tapRev?: number } | null)?.tapRev ?? 0;
  if (rev >= FLASH_FAST_REV) return storedCurve(puzzle) ?? FLASH_REV8_CURVE;
  return FLASH_REV6_CURVE;
}

/** Fastest to slowest credited reaction, or null while any flash is missed or still to come. */
export function flashSpread(times: readonly (number | null)[]): number | null {
  if (times.length === 0 || times.some((t) => t === null || t >= REACTION_MISS_MS)) return null;
  const xs = times as number[];
  return Math.max(...xs) - Math.min(...xs);
}

/** The steady-hand bonus for a finished run: 15, 8 or 0. */
export function flashSteadyBonus(times: readonly (number | null)[], falseStarts: number): number {
  const spread = flashSpread(times);
  if (spread === null || falseStarts > 0) return 0;
  if (spread <= FLASH_STEADY_TIGHT_MS) return FLASH_STEADY_TIGHT_POINTS;
  if (spread <= FLASH_STEADY_LOOSE_MS) return FLASH_STEADY_LOOSE_POINTS;
  return 0;
}

export interface FlashDepthScore {
  score: number;
  /** The curve's points for the average (tapRev 7: the average of each flash's points). */
  curve: number;
  /** tapRev 7: each flash's points on the curve (a miss 0). */
  each?: number[];
  steady: number;
  spread: number | null;
  falseStartCost: number;
  /** tapRev 6: the partial-credit floor (2 per flash hit within 800 ms). */
  floor?: number;
}

/** A run's tapRev 5 (or 6) score from its credited reactions (misses as 1,200 ms) and false starts. */
/**
 * D3's levels (tapRev 8 level deals only): false starts a level forgives (`flashFree`): they cost nothing and keep the
 * steady hand. Absent (Normal, every older round): none.
 */
export function flashFreeOf(puzzle: unknown): number {
  const rev = (puzzle as { tapRev?: number } | null)?.tapRev ?? 0;
  const own = (puzzle as { flashFree?: unknown } | null)?.flashFree;
  return rev >= FLASH_FAST_REV && typeof own === "number" && Number.isInteger(own) && own > 0 && own <= 20 ? own : 0;
}

export function scoreFlashDepth(timesIn: readonly (number | null)[], falseStartsIn: number, flashCount = timesIn.length, tapRev = FLASH_DEPTH_REV, curveIn?: FlashCurve, free = 0): FlashDepthScore {
  const times = timesIn;
  // A D3 level's forgiven false starts (flashFreeOf): only those beyond them count, for the cost and the steady hand.
  const falseStarts = Math.max(0, falseStartsIn - free);
  const count = Math.max(1, flashCount);
  let total = 0;
  for (let i = 0; i < count; i++) total += Math.min(REACTION_MISS_MS, Math.max(1, times[i] ?? REACTION_MISS_MS));
  const average = Math.round(total / count);
  const filled = Array.from({ length: count }, (_, i) => times[i] ?? null);
  const topup = tapRev >= FLASH_TOPUP_REV;
  // tapRev 8: Joe's curve (or a level deal's own); tapRev 7: tapRev 6's.
  const perFlash = tapRev >= FLASH_FAST_REV ? (curveIn ?? FLASH_REV8_CURVE) : FLASH_REV6_CURVE;
  const each = tapRev >= FLASH_PER_ITEM_REV ? filled.map((t) => (t === null || t >= REACTION_MISS_MS ? 0 : knots(perFlash, Math.max(1, t)))) : null;
  const curve = each ? Math.round(each.reduce((a, b) => a + b, 0) / count) : knots(topup ? FLASH_REV6_CURVE : FLASH_REV5_CURVE, average);
  const steady = flashSteadyBonus(filled, falseStarts);
  const falseStartCost = reactionFalseStartCost(falseStarts, FLASH_DEPTH_REV);
  if (!topup) return { score: depthClamp(curve + steady - falseStartCost), curve, steady, spread: flashSpread(filled), falseStartCost };
  const floor = FLASH_PARTIAL_PER_HIT * filled.filter((t) => t !== null && t < FLASH_PARTIAL_HIT_MS).length;
  return { score: depthClamp(Math.max(floor, curve + steady - falseStartCost)), curve, steady, spread: flashSpread(filled), falseStartCost, floor, ...(each ? { each } : {}) };
}
