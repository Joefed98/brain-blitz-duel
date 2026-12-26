/**
 * What places a round before its score (22 Dec 2026; docs/gameplay/games/storm.md). The Storm on stormRev 2 is last
 * player standing: the longest verified survival places first (all 90 seconds beats any elimination), equal survival
 * compares the scores, and equal survival with an equal score is a draw, whatever the clocks said. Survival is the
 * server's own replay's ticks (the stored grade's `extra.survived`), never a phone's time. Every other round, an older
 * Storm round included, has none and places on its score exactly as before.
 *
 * stormRev 3 (26 Dec 2026, three storms with a shared return) has no last player standing: its rounds place on the score, then
 * the longer survival (`stormTieAt`, stored as the placing fact's tie-break by placeFact.server.ts), then a draw.
 *
 * Places only: the round's score out of 200, the totals and a Total score room's winner never read this.
 */
import { placeAhead, placeRound, type PlaceFact } from "./placeRule";

interface RankedRow {
  score: number;
  extra?: unknown;
}

/** A stored round row's ticks survived when survival places it (0 for a run that never played), else undefined. */
export function survivalRank(row: RankedRow | null | undefined): number | undefined {
  const extra = row?.extra as { stormRev?: unknown; survived?: unknown } | null | undefined;
  if (!row || !extra || typeof extra !== "object") return undefined;
  if (typeof extra.stormRev !== "number" || extra.stormRev !== 2 || typeof extra.survived !== "number") return undefined;
  return row.score > 0 ? extra.survived : 0;
}

/**
 * What splits players level on score in a stormRev 3 round, as the placing rule reads a time (the smaller is ahead): the
 * ticks not survived, so outlasting everything is 0. Undefined for any other round and for a run that scored nothing.
 */
export function stormTieAt(row: RankedRow | null | undefined): number | undefined {
  const extra = row?.extra as { stormRev?: unknown; survived?: unknown } | null | undefined;
  if (!row || row.score <= 0 || !extra || typeof extra !== "object") return undefined;
  if (typeof extra.stormRev !== "number" || extra.stormRev < 3 || typeof extra.survived !== "number") return undefined;
  return Math.max(0, STORM_ROUND_TICKS - extra.survived);
}
/** The Storm's 90 s in ticks (storm.ts STORM_RUN_TICKS; this file never loads the sim). */
const STORM_ROUND_TICKS = 5400;

/** True when a round places on survival: any of its rows carries it (a player with no answer survived 0). */
export function survivalRound(rows: readonly { survived?: number | undefined }[]): boolean {
  return rows.some((row) => row.survived !== undefined);
}

/** Above 0 when `a` places ahead of `b` on survival, then score; 0 is a draw. */
export function survivalAhead(a: { survived?: number | undefined; score: number }, b: { survived?: number | undefined; score: number }): number {
  return (a.survived ?? 0) - (b.survived ?? 0) || a.score - b.score;
}

/** A round row as it is ranked: its score, its survival (The Storm) and its placing fact (placeRule.ts, newer rooms). */
export interface RankKey {
  score: number;
  survived?: number | undefined;
  place?: PlaceFact | undefined;
}

/**
 * How a round compares two of its rows (above 0: `a` is ahead): the placing rule where any row carries its fact
 * (placeRule.ts), else survival for The Storm, else the score alone. An older room's rows carry no fact.
 */
export function roundAhead(rows: readonly RankKey[]): (a: RankKey, b: RankKey) => number {
  if (placeRound(rows)) return placeAhead;
  return survivalRound(rows) ? survivalAhead : (a, b) => a.score - b.score;
}

/** The round's winner, or everyone level at the top. Nobody on 0 wins one. */
export function roundTopSlots(rows: readonly RoundRow[]): number[] {
  const ranked = rows.map(rankKeyOf);
  // placeRev 2 Placings: the round's own places, which count anyone who scored and has left since (scoring.ts Standing).
  if (rows.some((row) => row.roundSeats !== undefined)) return rows.filter((row) => row.roundScore > 0 && row.roundPlace === 1).map((row) => row.slot);
  const ahead = roundAhead(ranked);
  return ranked.filter((row) => row.score > 0 && ranked.every((other) => ahead(other, row) <= 0)).map((row) => row.slot);
}

/** A standings row's round (scoring.ts Standing). */
export interface RoundRow {
  slot: number;
  roundScore: number;
  roundSurvived?: number | undefined;
  roundFact?: PlaceFact | undefined;
  /** `placeRev: 2` Placings rooms: the round's place as its points were given (none: a score of 0). */
  roundPlace?: number | undefined;
  roundSeats?: number | undefined;
}

export const rankKeyOf = (row: RoundRow): RankKey & { slot: number } => ({ slot: row.slot, score: row.roundScore, survived: row.roundSurvived, place: row.roundFact });

/** True when something other than the score separates two rows of the round: a margin in points would mislead. */
export function placedOffScore(rows: readonly RoundRow[]): boolean {
  const ranked = rows.map(rankKeyOf);
  if (!placeRound(ranked)) return survivalRound(ranked);
  return ranked.some((a) => ranked.some((b) => placeAhead(a, b) > 0 && a.score <= b.score));
}
