/**
 * The score band's fit rule (answer reveal redesign, 4 Dec 2026; Joe's hard rule: no answer board smaller than main's).
 * Pure (no DOM): AnswerReveal reads it and results-meter-check proves it.
 *
 * On main the answer board grows into whatever height the rows above it leave (useRevealFit, up to 1.8×), so the band
 * may take exactly the height main's rows took for the same reveal and no more: the Captain's strip (when the score
 * earns his moment), the verdict card, the stored-parts line, practice's best and stars, and the near miss, each with
 * the 10 px gap between them (measured on main a76405ca, answer-board-size-check). Within that budget the band draws
 * the largest arc it can: the full arc, the compact one (112 px), or a slim arc sized to the budget. The arc always stays.
 */
import { BAND_ARC_COMPACT, BAND_ARC_SHORT, BAND_ARC_TALL, bandArcGeometry } from "@/lib/results/meter";

/** Main's rows above a puzzle's answer, px: on a short phone (720 px tall or less) and a taller one. */
export const MAIN_ROWS = {
  short: { hero: 64, verdict: 56, scoreLine: 21, best: 18, payoff: 0, nearMiss: 20 },
  tall: { hero: 64, verdict: 68, scoreLine: 21, best: 18, payoff: 32, nearMiss: 20 },
} as const;
/** Main's verdict card on a taller phone without its 44 px mark (the finish-only games): its two lines and padding. */
export const MAIN_VERDICT_NO_MARK_TALL = 64;
/** The gap between main's rows. */
export const MAIN_ROW_GAP = 10;
/** The slim arc's smallest size (its number still reads at 16 px). */
export const BAND_ARC_SLIM_MIN = 56;

export interface BandRows {
  short: boolean;
  /** Main drew the verdict mark (every game but the finish-only ones). */
  mark: boolean;
  hero: boolean;
  scoreLine: boolean;
  best: boolean;
  payoff: boolean;
  nearMiss: boolean;
}

/** The height main's rows took for this reveal (the band's budget), px. */
export function bandBudget(rows: BandRows): number {
  const m = rows.short ? MAIN_ROWS.short : MAIN_ROWS.tall;
  let h = !rows.short && !rows.mark ? MAIN_VERDICT_NO_MARK_TALL : m.verdict;
  for (const key of ["hero", "scoreLine", "best", "nearMiss"] as const) if (rows[key]) h += m[key] + MAIN_ROW_GAP;
  // Short phones drew practice's stars inside the lines' block, so they added nothing of their own there.
  if (rows.payoff && m.payoff > 0) h += m.payoff + MAIN_ROW_GAP;
  return h;
}

export type BandMode = "full" | "compact" | "slim";

/** The largest band arc no taller than `budget`: full, then compact, then the slim arc that fits. */
export function bandArcFor(budget: number, short: boolean): { mode: BandMode; size: number } {
  const full = short ? BAND_ARC_SHORT : BAND_ARC_TALL;
  if (bandArcGeometry(full).height <= budget) return { mode: "full", size: full };
  if (bandArcGeometry(BAND_ARC_COMPACT).height <= budget) return { mode: "compact", size: BAND_ARC_COMPACT };
  let size = BAND_ARC_COMPACT - 2;
  while (size > BAND_ARC_SLIM_MIN && bandArcGeometry(size).height > budget) size -= 2;
  return { mode: "slim", size };
}

/** The next smaller step when the band's words still ran past the budget (full → compact → slim; slim stays). */
export function bandStepDown(mode: BandMode): BandMode {
  return mode === "full" ? "compact" : "slim";
}
