/**
 * Round results' margins (stage 4 PR 4.4, display only; Joe's approved rule 4, 30 Nov 2026: "Margins only within 5").
 * A margin shows only when it matters:
 *  - the round's winner says "by N" when 2nd is within MARGIN_WITHIN points;
 *  - my own row says "N behind Sam" when the player just above me is within MARGIN_WITHIN;
 *  - a row level on its round score with another row says "Level" (never on 0: an unplayed start is not news).
 * Nothing here ranks anyone: the rows arrive in the screen's own order (resultPresentation.ts roundResultOrder).
 */

/** The widest gap a margin is drawn for, points. */
export const MARGIN_WITHIN = 5;

export interface MarginRow {
  slot: number;
  name: string;
  score: number;
}

/** Each row's margin text by slot (rows with none are absent). `rows` are in the screen's order, best first. */
export function roundMargins(rows: readonly MarginRow[], mySlot: number | null): Map<number, string> {
  const out = new Map<number, string>();
  if (rows.length < 2) return out;
  const level = (row: MarginRow) => row.score > 0 && rows.some((other) => other.slot !== row.slot && other.score === row.score);
  for (const row of rows) if (level(row)) out.set(row.slot, "Level");
  const [first, second] = rows;
  if (first && second && !out.has(first.slot)) {
    const by = first.score - second.score;
    if (by > 0 && by <= MARGIN_WITHIN) out.set(first.slot, `by ${by}`);
  }
  const at = rows.findIndex((row) => row.slot === mySlot);
  if (at > 0) {
    const mine = rows[at]!;
    const above = rows[at - 1]!;
    const gap = above.score - mine.score;
    if (!out.has(mine.slot) && gap > 0 && gap <= MARGIN_WITHIN) out.set(mine.slot, `${gap} behind ${above.name}`);
  }
  return out;
}
