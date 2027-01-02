/** Common Ground for a whole room (docs/live/versus/common-room.md): one big card, three small ones out at a time, and one find each a deal. */
import { inputRange } from "@/lib/arcade/engine";
import { COMMON_GROUND_GLYPHS } from "@/lib/duel/commonGroundCount";
import type { Level } from "@/lib/levels/levels";
import { partyGame, type PartyContent, type PartyState, type PartyTuning } from "../party/party";
import { cgGround, type CgGround } from "./deal";
import { cgCardOf, type CgPlace } from "./game";

/** Trial values: a change after the first live match needs a new rev. */
export const COMMON_ROOM_TUNING: PartyTuning = { times: [1, 1, 1, 1, 1, 2, 2, 3], cap: 720, most: 8, lock: 180, cost: 2, misses: 2, late: 90, first: 30, gap: 108, par: 20, delayTicks: 18 };
/** Pictures on a small card. The ground has twelve, however hard: with sixteen looking, eight of them may be answers. */
const CARD: Readonly<Record<Level, number>> = { easy: 4, normal: 5, hard: 6, expert: 6 };
export const COMMON_ROOM_GROUND = 12;
const OUT = 3;
const AGAIN = 36;
export const COMMON_ROOM_TAP = 1;

export interface CommonRoomDeal {
  ground: CgGround;
  places: readonly CgPlace[];
}
export type CommonRoomState = PartyState<CommonRoomDeal>;

export const commonRoomContent: PartyContent<CommonRoomDeal> = {
  id: "commonparty", rev: 1,
  inputRanges: [inputRange(COMMON_ROOM_TAP, [0, COMMON_GROUND_GLYPHS - 1], [0, 63])],
  deal: (seed, n, level, answers, at) => ({ ground: cgGround(seed, n, [COMMON_ROOM_GROUND, CARD[level]], answers), places: Array.from({ length: OUT }, (_, k) => ({ card: k < answers ? k : -1, at })) }),
  judge({ ground, places }, e, n, tick, taken, late) {
    if (e.k !== COMMON_ROOM_TAP || e.b !== n) return null;
    const card = cgCardOf(ground, e.a);
    if (card >= 0 && taken[card]) return tick - taken[card] <= late ? "late" : null;
    if (card >= 0 && places.some((p) => p.card === card && tick >= p.at)) return { answer: card };
    return "wrong";
  },
  after({ ground, places }, answers, tick) {
    let next = Math.max(...places.map((p) => p.card), ...answers) + 1;
    return { ground, places: places.map((p) => (!answers.includes(p.card) ? p : next < ground.cards.length ? { card: next++, at: tick + AGAIN } : { card: -1, at: tick })) };
  },
  count: ({ ground }) => ground.cards.length,
  sums: ({ ground, places }) => [ground.n, ...ground.pics.slice(0, 3), ...places.flatMap((p) => [p.card, p.at])],
};
export const commonRoomGame = partyGame(commonRoomContent, COMMON_ROOM_TUNING);
