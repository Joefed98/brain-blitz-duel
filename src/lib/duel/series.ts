/**
 * The friendly best of 3 (stage 8 PR 10; Joe's plan v5, "as approved in v2"), shared by the phone and the server.
 *
 * Rooms of exactly two players only. From the two-player final either player picks One game or Best of 3 (pre-selected)
 * and taps Rematch; Best of 3 sends an offer the other player has 15 s to answer ("Not now" costs nothing). It is fair to
 * the loser of game 1 (the game just played):
 * - only that game's loser can make it count. A winner's offer asks the loser "Game 1 counts" (the series opens 1–0)
 *   or "Start level" (0–0); a loser's own offer carries the start they picked, and the winner only accepts or not;
 * - a game 1 with no winner (a dead level) always starts level.
 * The first to two wins takes the series. Friendly and unrated: rooms are never rated, and a rated room never offers it.
 *
 * Stored on the room as `duels.series` (20261204130000_room_series.sql), written only by the server and read by both
 * phones with the room (its realtime update is the offer's delivery). It names seats by player slot, never an account.
 */

export const SERIES_OFFER_MS = 15_000;
/** First to this many wins takes the series. */
export const SERIES_WINS = 2;
export const SERIES_LENGTH = 3;
/**
 * At most this many games after game 1 (dead levels don't count): a series that runs out of games ends level. A dead
 * level (same total and the same tie-break time) is rare; this only keeps a run of them from going on for ever.
 */
export const SERIES_MAX_GAMES = 5;

export type SeriesStart = "counts" | "level";

export type SeriesState =
  /** Offered; waiting for the other player until `until`. */
  | "offered"
  /** Accepted: games are being played. */
  | "active"
  /** Someone reached SERIES_WINS (or the games ran out, `winner` null). */
  | "done"
  /** Turned down ("Not now"). */
  | "declined"
  /** A player left the room before the series was decided: it counts for nothing. */
  | "ended";

export interface SeriesGame {
  /** The room's game index (tournament_history's length while it was played). */
  game: number;
  /** The game's winner by slot; null for a dead level (it doesn't count). */
  winner: number | null;
}

export interface RoomSeries {
  v: 1;
  state: SeriesState;
  /** The two seats, the offering player's first. */
  slots: [number, number];
  by: number;
  to: number;
  /** When it was offered, and the end of the answer window (ms). */
  at: number;
  until: number;
  /** Game 1: the game just played when it was offered (its game index and winner). */
  first: SeriesGame;
  /** true: game 1 counts (the series opens 1–0); false: start level; null: game 1's loser hasn't chosen yet. */
  counts: boolean | null;
  /** The games played in the series after game 1, in order. */
  games: SeriesGame[];
  /** The series' winner by slot once done (null when it ran out of games level). */
  winner: number | null;
}

/** A stored value, if it is a series this code can read; anything else is no series. */
export function readSeries(value: unknown): RoomSeries | null {
  if (!value || typeof value !== "object") return null;
  const s = value as Partial<RoomSeries>;
  if (s.v !== 1 || !Array.isArray(s.slots) || s.slots.length !== 2 || !s.first || !Array.isArray(s.games)) return null;
  return s as RoomSeries;
}

/** An offer still waiting at `now` (an offer past its window reads as no offer). */
export function offerOpen(series: RoomSeries | null, now: number): series is RoomSeries {
  return !!series && series.state === "offered" && now < series.until;
}

/** The ms left on an open offer (0 once it has run out). */
export function offerLeftMs(series: RoomSeries | null, now: number): number {
  return offerOpen(series, now) ? series.until - now : 0;
}

/** A series being played (accepted, not yet decided). */
export function seriesActive(series: RoomSeries | null): boolean {
  return !!series && series.state === "active";
}

/**
 * The offer `by` makes after game 1 (`firstWinner` its winner, null for a dead level). The loser picks the start in their
 * own offer; a winner's offer leaves it to the loser (`counts` null); a dead level always starts level.
 */
export function makeOffer(args: {
  by: number;
  to: number;
  game: number;
  firstWinner: number | null;
  start?: SeriesStart | null;
  now: number;
}): RoomSeries {
  const { by, to, game, firstWinner, now } = args;
  const counts = firstWinner === null ? false : firstWinner === by ? null : args.start === "counts";
  return {
    v: 1,
    state: "offered",
    slots: [by, to],
    by,
    to,
    at: now,
    until: now + SERIES_OFFER_MS,
    first: { game, winner: firstWinner },
    counts,
    games: [],
    winner: null,
  };
}

/** Whether `slot`'s offer has to carry a start: only game 1's loser picks it in their own offer. */
export function offerNeedsStart(slot: number, firstWinner: number | null): boolean {
  return firstWinner !== null && firstWinner !== slot;
}

/** Whether the answer to this offer has to carry a start (the winner offered: the loser decides whether game 1 counts). */
export function answerNeedsStart(series: RoomSeries): boolean {
  return series.counts === null;
}

/** The offer accepted (with the loser's start where they choose it). */
export function acceptOffer(series: RoomSeries, start?: SeriesStart | null): RoomSeries {
  return { ...series, state: "active", counts: series.counts ?? start === "counts" };
}

/** Wins per slot so far: game 1's when it counts, then each later game with a winner. */
export function seriesScore(series: RoomSeries): Record<number, number> {
  const score: Record<number, number> = { [series.slots[0]]: 0, [series.slots[1]]: 0 };
  const counted = [...(series.counts && series.first.winner !== null ? [series.first] : []), ...series.games];
  for (const g of counted) if (g.winner !== null && g.winner in score) score[g.winner]!++;
  return score;
}

/** "2–1": `slot`'s wins first. */
export function seriesScoreLine(series: RoomSeries, slot: number): string {
  const score = seriesScore(series);
  const other = series.slots[0] === slot ? series.slots[1] : series.slots[0];
  return `${score[slot] ?? 0}–${score[other] ?? 0}`;
}

/**
 * The series after a game (`game` its index, `winner` its winner slot or null), once: a game already recorded, game 1
 * itself, or a series not being played is returned unchanged.
 */
export function recordGame(series: RoomSeries, game: number, winner: number | null): RoomSeries {
  if (series.state !== "active" || game <= series.first.game || series.games.some((g) => g.game === game)) return series;
  const next: RoomSeries = { ...series, games: [...series.games, { game, winner }] };
  const score = seriesScore(next);
  const champion = series.slots.find((s) => (score[s] ?? 0) >= SERIES_WINS) ?? null;
  if (champion !== null) return { ...next, state: "done", winner: champion };
  if (next.games.length >= SERIES_MAX_GAMES) return { ...next, state: "done", winner: null };
  return next;
}

/** The series ended because a player left before it was decided. */
export function endSeries(series: RoomSeries): RoomSeries {
  return series.state === "active" ? { ...series, state: "ended" } : series;
}

/**
 * "Game n of 3" for the room's game `game` while the series is being played: the games decided so far (game 1 when it
 * counts, then each later game with a winner) plus one. A dead level is replayed under the same number.
 */
export function seriesGameNumber(series: RoomSeries, game: number): number {
  const before = series.games.filter((g) => g.game < game && g.winner !== null).length;
  const first = series.counts && series.first.winner !== null ? 1 : 0;
  return Math.min(SERIES_LENGTH, first + before + 1);
}

/** "Game 2 of 3". */
export function seriesGameLine(series: RoomSeries, game: number): string {
  return `Game ${seriesGameNumber(series, game)} of ${SERIES_LENGTH}`;
}

/** The pips for the series card and the final screen: each counted game, true where `slot` won it. */
export function seriesPips(series: RoomSeries, slot: number): boolean[] {
  const counted = [...(series.counts && series.first.winner !== null ? [series.first] : []), ...series.games];
  return counted.filter((g) => g.winner !== null).map((g) => g.winner === slot);
}
