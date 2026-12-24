/**
 * Curl Champ live, curlChampLiveRev 1 (24 Dec 2026; docs/gameplay/games/curling.md "Live" and docs/live/games/curl-champ.md):
 * two ends of curling on one sheet, the two players throwing in turn. Only the player whose stone it is is heard, for the
 * delivery and for the brushing after it; the server plays the stone and both phones see the same one.
 *
 * The ice and the delivery are solo Curl Champ's (./sheet.ts), which is untouched. What a second player brings:
 *
 *  - An opening stone each decides who chooses the order. The player throwing second has the
 *    end's last stone. The other player throws first in the second end, so each has the last stone once.
 *  - Three stones each an end, one at a time. A stone not let go on the shot clock is lost, and the turn passes.
 *  - The end is scored as curling scores it: the side nearest the centre gets one for each stone nearer than the other
 *    side's nearest. An empty house, or an exact tie, scores nothing. Its count stays up a moment before the ice is cleared.
 *  - More points over the ends wins; level is a draw. In a decider that is thrown off, one more stone each on clear ice, the
 *    other player going first each time.
 */
import { CURL7_SLIDE_TICKS, CURL_TRAVEL_CAP, CURLING_INPUT_RANGES_V7, type CurlingState } from "@/lib/arcade/curling";
import { inputRange } from "@/lib/arcade/engine";
import type { Level } from "@/lib/levels/levels";
import type { FieldGame } from "../../field/game";
import { openedTurnsGame, type OpenedState } from "../opener";
import { CURL_CHAMP_INPUT_ORDER, curlOpener, type CurlOpener } from "./opener";
import { clearSheet, curlCount, handsOff, sheetAtRest, sheetSums, stepSheet } from "./sheet";
import { CURL_CHAMP_LIVE_TUNING, type CurlChampLiveTuning } from "./tuning";

export const CURL_CHAMP_LIVE_REV = 1;

export interface CurlTable {
  tick: number;
  level: Level;
  decider: boolean;
  sheet: CurlingState;
  /** Whose each stone on the sheet is, in the order they were thrown. */
  owner: readonly number[];
  /** The stones each seat still has to throw, the one on its way included. */
  left: readonly number[];
  /** Who threw the first stone of this end (-1 before it), the ends finished before it, and the extra ones among them. */
  began: number;
  ends: number;
  extras: number;
  /** Each side's points from the ends before, and with this end as it stood when everything last stopped. */
  banked: readonly [number, number];
  points: readonly [number, number];
  /** The tick the finished end still on the ice is cleared on; 0 while an end is being played. */
  clearAt: number;
  /** The match is over. */
  over: boolean;
  /** What the last turn came to: a stone thrown, one lost to the clock, or the last of an end, with another end to come or one more stone each. */
  call: { seat: number; what: "thrown" | "timeout" | "end" | "extra"; tick: number } | null;
}

export function curlChampLiveWith(t: CurlChampLiveTuning): FieldGame<CurlChampLiveState> {
  const turnTicks = t.shotSeconds * 60 + t.graceTicks;
  const countTicks = t.countSeconds * 60;
  return openedTurnsGame<CurlOpener, CurlTable>(curlOpener(t), {
    id: "curlchamp",
    rev: CURL_CHAMP_LIVE_REV,
    turnTicks,
    runTicks: 2 * (t.stones * t.ends + t.extras) * (turnTicks + CURL7_SLIDE_TICKS + CURL_TRAVEL_CAP + 2) + (t.ends - 1 + t.extras) * (countTicks + 1) + 2,
    inputRanges: [...CURLING_INPUT_RANGES_V7, inputRange(CURL_CHAMP_INPUT_ORDER, [0, 1])],
    init: (seed, { level, decider }) => ({ tick: 0, level, decider, sheet: clearSheet(seed), owner: [], left: [t.stones, t.stones], began: -1, ends: 0, extras: 0, banked: [0, 0], points: [0, 0], clearAt: 0, over: false, call: null }),
    step: (prev, input, seat) => {
      if (prev.over) return prev;
      const tick = prev.tick + 1;
      if (prev.clearAt) return tick < prev.clearAt ? { ...prev, tick } : { ...prev, tick, sheet: clearSheet(prev.sheet.seed + 1), owner: [], clearAt: 0 };
      const sheet = stepSheet(prev.sheet, input);
      const owner = sheet.x.length > prev.owner.length ? [...prev.owner, seat] : prev.owner;
      return { ...prev, tick, sheet, owner, began: prev.began < 0 ? seat : prev.began };
    },
    resting: (table) => table.clearAt === 0 && sheetAtRest(table.sheet),
    settle: (table, seat, ranOut) => {
      // Not a stone but the ice just cleared: the same player's turn, and its clock, begin now.
      if (table.sheet.tick === 0) return { table, next: seat };
      const other = 1 - seat;
      const left = table.left.map((n, i) => (i === seat ? n - 1 : n));
      const end = curlCount(table.sheet, table.owner).points;
      const points = [table.banked[0] + end[0], table.banked[1] + end[1]] as const;
      const next: CurlTable = { ...table, sheet: handsOff(table.sheet), left, points, call: { seat, what: ranOut ? "timeout" : "thrown", tick: table.tick } };
      if (left[other]! > 0) return { table: next, next: other };
      const ends = table.ends + 1;
      const extra = ends >= t.ends;
      if (extra && (!table.decider || points[0] !== points[1] || table.extras >= t.extras)) return { table: { ...next, over: true }, next: seat };
      const first = 1 - table.began;
      const stones = extra ? 1 : t.stones;
      return {
        table: { ...next, clearAt: table.tick + countTicks, left: [stones, stones], began: first, ends, extras: table.extras + (extra ? 1 : 0), banked: points, call: { seat, what: extra ? "extra" : "end", tick: table.tick } },
        next: first,
      };
    },
    isOver: (table) => table.over,
    standing: ({ points }) => ({ points: [...points], winner: points[0] === points[1] ? null : points[0] > points[1] ? 0 : 1 }),
    score: (result, seat) => Math.min(200, result.points[seat]! * t.stoneScore),
    sums: (table) => [table.tick, ...table.left, table.began, table.ends, table.extras, table.clearAt, table.over ? 1 : 0, ...table.banked, ...table.points, ...table.owner, ...sheetSums(table.sheet)],
  });
}

export type CurlChampLiveState = OpenedState<CurlOpener, CurlTable>;
export const curlChampLiveGame: FieldGame<CurlChampLiveState> = curlChampLiveWith(CURL_CHAMP_LIVE_TUNING);
