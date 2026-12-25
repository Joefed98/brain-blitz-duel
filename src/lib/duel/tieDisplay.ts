/**
 * How ties are shown (Polish batch R, 25 Oct 2026, display only; docs/polish-batches/room-screens.md).
 *
 * The ranking never changes here. Rooms already break a tie on points by the time used
 * (scoring.ts `rank`: the quicker combined answer time, tieBreak.ts), and players still level on both
 * share a position. So a row level on points with someone:
 *  - who is placed apart by time says so: "Level on 230 · ahead on time" (the quicker) or
 *    "· behind on time";
 *  - who shares the place (level on points and time) shows "=1", the same medal and "Level on 230".
 * A row on its own points has no note. Level on 0 shares the place but gets no note (an unplayed start
 * is not news).
 */
import { placeRound } from "./placeRule";
import { rankKeyOf, roundAhead, survivalRound, type RoundRow } from "./roundRank";

export interface TieMark {
  /** "1", or "=1" for a shared place. */
  label: string;
  shared: boolean;
  note: string | null;
}

export interface Placed {
  slot: number;
  points: number;
  position: number;
  /**
   * Placings rooms (scoringMode.ts): `points` are placing points and this is the total score, the first
   * tie-break, so a row placed apart from one level on points says "on score" when their scores differ.
   */
  score?: number;
}

export function tieMarks(rows: readonly Placed[]): Map<number, TieMark> {
  const out = new Map<number, TieMark>();
  for (const row of rows) {
    const level = rows.filter((other) => other.points === row.points);
    const shared = rows.filter((other) => other.position === row.position).length > 1;
    let note: string | null = null;
    if (level.length > 1 && row.points !== 0) {
      const best = Math.min(...level.map((other) => other.position));
      const apart = level.filter((other) => other.position !== row.position);
      const split = apart.length > 0;
      const placings = row.score !== undefined;
      const by = placings && apart.some((other) => other.score !== row.score) ? "score" : "time";
      note = `Level on ${row.points}${placings ? " pts" : ""}${split ? (row.position === best ? `, ahead on ${by}` : `, behind on ${by}`) : ""}`;
    }
    out.set(row.slot, { label: `${shared ? "=" : ""}${row.position}`, shared, note });
  }
  return out;
}

/**
 * A round's places (the round results screen and the room TV): its order is the round score, then the time used
 * (resultPresentation.ts roundResultOrder); players level on both share the place. Players on 0 all share one place
 * whatever their times (the rooms audit's F7, Dec 2026: a time says nothing about a round that scored nothing), and get
 * no medal (RoundResultsTable, the TV).
 */
export function roundPlaces(
  rows: readonly RoundRow[],
  times: ReadonlyMap<number, number | null>,
): Placed[] {
  // Rooms dealt with the placing rule (placeRule.ts), and The Storm in every room: their own order; level there is a
  // draw, whatever the times.
  const ranked = rows.map(rankKeyOf);
  // placeRev 2 Placings: the places the points were given for; no answer goes after everyone who answered.
  if (rows.some((row) => row.roundSeats !== undefined)) {
    const last = 1 + Math.max(0, ...rows.map((row) => row.roundPlace ?? 0));
    return rows.map((row) => ({ slot: row.slot, points: row.roundScore, position: row.roundPlace ?? last }));
  }
  if (placeRound(ranked) || survivalRound(ranked)) {
    const ahead = roundAhead(ranked);
    return ranked.map((row) => ({ slot: row.slot, points: row.score, position: 1 + ranked.filter((other) => ahead(other, row) > 0).length }));
  }
  const time = (slot: number) => times.get(slot) ?? Number.POSITIVE_INFINITY;
  return rows.map((row) => ({
    slot: row.slot,
    points: row.roundScore,
    position:
      1 +
      rows.filter(
        (other) =>
          other.roundScore > row.roundScore ||
          (other.roundScore === row.roundScore && row.roundScore !== 0 && time(other.slot) < time(row.slot)),
      ).length,
  }));
}
