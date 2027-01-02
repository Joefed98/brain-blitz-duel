/**
 * A room's match as scores (Joe, 25 Dec 2026: finishing order). Everybody is graded on their own play, then the scores are
 * handed out in the order they came: the highest to first, the next to second. So nobody who finished behind ends the round
 * with more points than somebody ahead of them. A shared place shares the higher score. It is the rule two-seat matches have
 * (`liveScores` in ../field/round.ts), for a whole room, and for every game on one field. Pure.
 */
import { placeFactOf } from "@/lib/duel/placeRule";

/** `own` and `places` by player, in the same order; the scores come back in it too. */
export function scoresInOrder(own: readonly number[], places: readonly number[]): number[] {
  const sorted = [...own].sort((a, b) => b - a);
  // As many as finished ahead of a player got theirs first: level players all get the same.
  return places.map((mine) => sorted[places.filter((other) => other < mine).length]!);
}

/**
 * What a row of a room's race shows beside its score: the final time, the dip in it, or how far a racer got (a game with
 * no metres of its own: its share of the course). Null for a
 * round that wasn't run together. Two times that differ never read alike: then all are given to the thousandth.
 */
export function raceMarks(extras: readonly unknown[]): (string | null)[] {
  const rows = extras.map((extra) => {
    const x = (extra ?? {}) as { crowd?: { points?: unknown }; distanceMm?: unknown; race?: unknown };
    const fact = placeFactOf(extra);
    return x.crowd && fact?.by === "race" ? { at: fact.at, mm: typeof x.distanceMm === "number" && !x.race ? x.distanceMm : null, share: x.race && typeof x.crowd.points === "number" ? x.crowd.points : null } : null;
  });
  const times = [...new Set(rows.flatMap((r) => r?.at ?? []))];
  const close = new Set(times.map((ms) => (ms / 1000).toFixed(2))).size < times.length;
  return rows.map((r) => (!r ? null : r.at !== null ? `${(r.at / 1000).toFixed(close ? 3 : 2)} s` : r.mm !== null ? `${Math.floor(r.mm / 1000)} m` : r.share !== null ? `${r.share}%` : null));
}
