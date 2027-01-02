/** Trio for a whole room (docs/live/versus/trio-room.md): one table of twelve that doesn't change while it is played, and one trio each. */
import { inputRange } from "@/lib/arcade/engine";
import { isTrio, TRIO_CODES } from "@/lib/duel/trio";
import { partyGame, type PartyState, type PartyTuning } from "../party/party";
import { TRIO_TILES, trioFill, trioSeed, triosOn, trioWays } from "./deal";

/** Trial values: a change after the first live match needs a new rev. */
export const TRIO_ROOM_TUNING: PartyTuning = { times: [1, 1, 1, 2, 3], cap: 1_200, most: 8, lock: 180, cost: 1, misses: 2, late: 120, first: 30, gap: 132, par: 12, delayTicks: 18 };
export const TRIO_ROOM_CLAIM = 1;

export interface TrioRoomDeal {
  table: readonly number[];
  /** Every trio on it, each an answer. */
  trios: readonly (readonly [number, number, number])[];
}
export type TrioRoomState = PartyState<TrioRoomDeal>;

export const trioRoomGame = partyGame<TrioRoomDeal>(
  {
    id: "trioparty", rev: 1,
    inputRanges: [inputRange(TRIO_ROOM_CLAIM, [0, TRIO_CODES - 1], [0, TRIO_CODES - 1], [0, TRIO_CODES - 1], [0, 63])],
    // One more trio than may be taken, so that the last one isn't a hunt for the only one left.
    deal(seed, n, level, answers) {
      const ways = trioWays(level);
      const table = trioFill(trioSeed(seed, n + 300), Array.from({ length: TRIO_TILES }, () => -1), ways, Math.max(ways === 3 ? 4 : 2, answers + 1));
      return { table, trios: triosOn(table) };
    },
    judge({ table, trios }, e, n, _tick, taken) {
      if (e.k !== TRIO_ROOM_CLAIM || e.d !== n) return null;
      const tiles = [e.a, e.b, e.c];
      if (new Set(tiles).size < 3 || tiles.some((c) => !table.includes(c))) return null;
      if (!isTrio(e.a, e.b, e.c)) return "wrong";
      const answer = trios.findIndex((t) => tiles.every((c) => t.includes(c)));
      // One that has been taken stays on the table with its taker's face: naming it again is a slip, never a fault.
      return taken[answer] ? "late" : { answer };
    },
    count: ({ trios }) => trios.length,
    sums: ({ table }) => [...table],
  },
  TRIO_ROOM_TUNING,
);
