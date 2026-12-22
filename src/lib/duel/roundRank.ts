/**
 * What places a round before its score (22 Dec 2026; docs/gameplay/games/storm.md). The Storm from stormRev 2 is last
 * player standing: the longest verified survival places first (all 90 seconds beats any elimination), equal survival
 * compares the scores, and equal survival with an equal score is a draw, whatever the clocks said. Survival is the
 * server's own replay's ticks (the stored grade's `extra.survived`), never a phone's time. Every other round, an older
 * Storm round included, has none and places on its score exactly as before.
 *
 * Places only: the round's score out of 200, the totals and a Total score room's winner never read this.
 */
interface RankedRow {
  score: number;
  extra?: unknown;
}

/** A stored round row's ticks survived when survival places it (0 for a run that never played), else undefined. */
export function survivalRank(row: RankedRow | null | undefined): number | undefined {
  const extra = row?.extra as { stormRev?: unknown; survived?: unknown } | null | undefined;
  if (!row || !extra || typeof extra !== "object") return undefined;
  if (typeof extra.stormRev !== "number" || extra.stormRev < 2 || typeof extra.survived !== "number") return undefined;
  return row.score > 0 ? extra.survived : 0;
}

/** True when a round places on survival: any of its rows carries it (a player with no answer survived 0). */
export function survivalRound(rows: readonly { survived?: number | undefined }[]): boolean {
  return rows.some((row) => row.survived !== undefined);
}

/** Above 0 when `a` places ahead of `b` on survival, then score; 0 is a draw. */
export function survivalAhead(a: { survived?: number | undefined; score: number }, b: { survived?: number | undefined; score: number }): number {
  return (a.survived ?? 0) - (b.survived ?? 0) || a.score - b.score;
}

/** The round's winner, or everyone level at the top: best score, or best survival then score. Nobody on 0 wins one. */
export function roundTopSlots(rows: readonly { slot: number; roundScore: number; roundSurvived?: number | undefined }[]): number[] {
  const ranked = rows.map((row) => ({ slot: row.slot, survived: row.roundSurvived, score: row.roundScore }));
  const survival = survivalRound(ranked);
  const ahead = (a: (typeof ranked)[number], b: (typeof ranked)[number]) => (survival ? survivalAhead(a, b) : a.score - b.score);
  return ranked.filter((row) => row.score > 0 && ranked.every((other) => ahead(other, row) <= 0)).map((row) => row.slot);
}
