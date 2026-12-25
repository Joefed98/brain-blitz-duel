/**
 * Crowns on its agreed rules (queensRev 2, 22 Dec 2026; docs/gameplay/games/queens.md): the numbers Joe tunes, the
 * conflict count and the words. The board, its rules and the answer format are queens.ts's, unchanged.
 */
import { decodeQueens, encodeQueens, queensClashes, queensUnits, QUEENS_QUEEN, QUEENS_LEVEL_RULES, type QueensPuzzleData } from "../queens";
import type { PuzzleInstructions } from "../instructions";
import { puzzleScoreList } from "../scoreList";
import type { TimedDraft } from "../standard/timeline";
import { ownChanges } from "./changes";

export const QUEENS_REV_AGREED = 2;

/** Trial values, for Joe's tuning (the clocks, sizes and full-speed times are QUEENS_LEVEL_RULES). */
export const QUEENS_AGREED = {
  /** Speed points, full by the level's own time (20 / 40 / 60 / 90 s), nothing at the buzzer. */
  speed: 30,
  /** The clean bonus, and what each crown placed into a visible conflict takes off it. */
  clean: 20,
  perConflict: 5,
  /** Unfinished: this many points by (right crowns − wrong ones) ÷ the crowns needed. */
  unfinished: 130,
  /** Hard: at most this many crowns that plain deduction places from the empty board. */
  hardForcedStarts: 2,
} as const;

export function usesQueensAgreed(p: { type?: string; queensRev?: number } | null | undefined): boolean {
  return p?.type === "queens" && (p.queensRev ?? 1) >= QUEENS_REV_AGREED;
}

/** Crowns placed straight into a visible conflict: one placement, one charge; exclusions, clears and Undo are free. */
export function queensConflictPlacements(p: Pick<QueensPuzzleData, "size" | "perLine" | "regions">, drafts: readonly TimedDraft[]): number {
  const crowns = (draft: string) => decodeQueens(draft, p.size).flatMap((s, c) => (s === QUEENS_QUEEN ? [c] : []));
  let n = 0;
  for (const ch of ownChanges(drafts, (d) => encodeQueens(decodeQueens(d, p.size)))) {
    const before = new Set(crowns(ch.from));
    const after = crowns(ch.to);
    const clashes = queensClashes(p, after);
    for (const c of after) if (!before.has(c) && clashes.has(c)) n++;
  }
  return n;
}

/** The crowns in a square's row, column and region (the live counts beside the quota). */
export function queensCounts(p: Pick<QueensPuzzleData, "size" | "regions">, crowns: readonly number[], cell: number): { row: number; column: number; region: number } {
  const units = queensUnits(p.size, p.regions);
  const set = new Set(crowns);
  const at = (u: number) => units[u]!.filter((c) => set.has(c)).length;
  return { row: at(Math.floor(cell / p.size)), column: at(p.size + (cell % p.size)), region: at(2 * p.size + p.regions[cell]!) };
}

export const QUEENS_AGREED_INTRO = "Place every crown; bonuses for speed and no clashes. Up to 200.";

export function queensAgreedInstructions(): PuzzleInstructions {
  const { easy, normal, hard, expert } = QUEENS_LEVEL_RULES;
  const s = (ms: number) => `${ms / 1000} seconds`;
  return {
    goal: "Give every row, column and region its crowns.",
    how: [
      { action: "Tap a square", detail: "once for ✕, twice for a crown, again to clear." },
      { action: "No two crowns touch,", detail: "not even at a corner." },
      { action: "Crowns that break a rule", detail: "turn red. Placing one that clashes costs 5; a ✕ is only your note.", helpOnly: true },
      { action: "The line under the board", detail: "shows how many crowns each row, column and region needs, and counts them for the square you tapped last.", helpOnly: true },
      { action: "To take off your last ✕,", detail: `press Undo: tapping it again places a crown, and that costs ${QUEENS_AGREED.perConflict} if it clashes.`, helpOnly: true },
      { action: "Pattern", detail: "draws the regions’ edges in high contrast.", helpOnly: true },
      { action: "Undo and Reset", detail: "are free, but the clock runs on and a clash already made still counts.", helpOnly: true },
      { action: "Levels:", detail: `Easy is ${easy.size} × ${easy.size}, ${s(easy.timeLimitMs)}; Normal ${normal.size} × ${normal.size}, ${s(normal.timeLimitMs)}; Hard ${hard.size} × ${hard.size}, ${s(hard.timeLimitMs)}; Expert ${expert.size} × ${expert.size} with two crowns in every row, column and region, ${s(expert.timeLimitMs)}. Two crowns may share a row if they don’t touch.`, helpOnly: true },
    ],
    score: puzzleScoreList({
      finish: "place every crown",
      speed: { max: QUEENS_AGREED.speed, fullByS: normal.fullByS, note: `Easy ${easy.fullByS} s, Hard ${hard.fullByS} s, Expert ${expert.fullByS} s` },
      bonuses: [{ label: "Clean board", how: `no crown placed where it clashes, ${QUEENS_AGREED.perConflict} less for each`, max: QUEENS_AGREED.clean }],
      unfinished: "the share of crowns on the right squares, less crowns on wrong ones",
      total: 200,
    }),
  };
}
