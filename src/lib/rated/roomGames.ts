/**
 * A live rated 1v1 in its room, by games won (rated audit F4, 24 Dec 2026). The room itself is a Total score room, so
 * its own standings order the two players by points; a rated match is won on games, and level on games is a draw however
 * the points stand (docs/rated/README.md). The match header's count and the winner reveal take these, so the room names
 * the player the rating does. Display only.
 */
import type { Standing } from "@/lib/duel/scoring";
import type { RoundResultRow } from "@/lib/duel/types";

import { gamePlaces, gameWinner } from "./matchmaking";

type StoredGame = Pick<RoundResultRow, "player_slot" | "round_number" | "score" | "extra">;

/** Games won by each slot through game `through`, by the match's own game rule (matchmaking.ts gameWinner). */
export function gamesWonInRoom(results: readonly StoredGame[], slotA: number, slotB: number, through: number): { a: number; b: number } {
  const won = { a: 0, b: 0 };
  for (let round = 1; round <= through; round++) {
    const [ra, rb] = [slotA, slotB].map((slot) => results.find((r) => r.player_slot === slot && r.round_number === round));
    const winner = gameWinner({ a: ra?.score ?? 0, b: rb?.score ?? 0, aTimeMs: 0, bTimeMs: 0, ...gamePlaces(ra?.extra, rb?.extra) });
    if (winner !== "draw") won[winner] += 1;
  }
  return won;
}

/** The winner reveal's two rows by games won, each showing its games won; anything but two rows as it came. */
export function ratedSceneRows(rows: readonly Standing[], results: readonly StoredGame[], through: number): Standing[] {
  const [x, y] = rows;
  if (rows.length !== 2 || !x || !y) return [...rows];
  const won = gamesWonInRoom(results, x.slot, y.slot, through);
  const seats = [
    { ...x, points: won.a, position: won.a >= won.b ? 1 : 2 },
    { ...y, points: won.b, position: won.b >= won.a ? 1 : 2 },
  ];
  return seats.sort((p, q) => p.position - q.position);
}
