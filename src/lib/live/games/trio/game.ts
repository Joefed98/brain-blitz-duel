/** Trio for two on one table (docs/live/versus/trio.md): a claim names three tiles. Whole numbers only, and nothing here knows one seat from the other. */
import { inputRange, TICKS_PER_SECOND, type ArcadeInputEvent } from "@/lib/arcade/engine";
import { isTrio, TRIO_CODES } from "@/lib/duel/trio";
import { fieldChecksum, type FieldGame, type FieldSetup } from "../../field/game";
import { TRIO_TILES, trioFill, trioFull, trioSeed, trioWays } from "./deal";
import { TRIO_LIVE_TUNING, type TrioLiveTuning } from "./tuning";

export const TRIO_LIVE_REV = 1;
/** A claim: three tiles. */
export const TRIO_LIVE_CLAIM = 1;
const SEED_MASK = 0x3fffffff;
export type Trio = readonly [number, number, number];

export interface TrioNews {
  take: { t: number; tiles: Trio; places: Trio; points: number; both: boolean } | null;
  wrong: { t: number; tiles: Trio; cost: number } | null;
  late: { t: number } | null;
}
export interface TrioLiveState {
  tick: number;
  seed: number;
  decider: number;
  ways: number;
  /** The tile in each place; -1 while it is empty. */
  table: readonly number[];
  /** When each place was last filled, for the picture. */
  laid: readonly number[];
  /** When the empty places are filled (0: none are), and how often that has been. */
  fill: number;
  fills: number;
  /** Tiles that went lately, each with its tick. */
  gone: readonly (readonly [tile: number, tick: number])[];
  locked: readonly [number, number];
  points: readonly [number, number];
  news: readonly [TrioNews, TrioNews];
}

export function trioLiveWith(T: TrioLiveTuning): FieldGame<TrioLiveState> {
  const endTick = T.seconds * TICKS_PER_SECOND;
  const runTicks = endTick + T.extraSeconds * TICKS_PER_SECOND;
  const empty = Array.from({ length: TRIO_TILES }, () => -1);

  const init = (rawSeed: number, { level, decider }: FieldSetup): TrioLiveState => {
    const seed = rawSeed & SEED_MASK;
    const ways = trioWays(level);
    const none: TrioNews = { take: null, wrong: null, late: null };
    return { tick: 0, seed, decider: decider ? 1 : 0, ways, table: trioFill(trioSeed(seed, 0), empty, ways, T.least + 1, true), laid: empty.map(() => T.first), fill: 0, fills: 1, gone: [], locked: [0, 0], points: [0, 0], news: [none, none] };
  };
  const isOver = ({ tick, points: [a, b], decider }: TrioLiveState): boolean => (a !== b && Math.max(a, b) >= T.target) || (tick >= endTick && (a !== b || !decider)) || tick >= runTicks;

  const step = (was: TrioLiveState, inputs: readonly (ArcadeInputEvent | null)[]): TrioLiveState => {
    const tick = was.tick + 1;
    let s: TrioLiveState = { ...was, tick };
    if (s.fill && tick >= s.fill) {
      s = { ...s, table: trioFill(trioSeed(s.seed, s.fills), s.table, s.ways, T.least, true), laid: s.table.map((c, i) => (c < 0 ? tick : s.laid[i]!)), fill: 0, fills: s.fills + 1 };
    }
    if (tick < T.first || (!inputs[0] && !inputs[1])) return s;
    const points: [number, number] = [...s.points];
    const locked: [number, number] = [...s.locked];
    const news: [TrioNews, TrioNews] = [...s.news];
    const claims: { seat: 0 | 1; tiles: Trio }[] = [];
    // Both claims are judged on the same table.
    for (const seat of [0, 1] as const) {
      const e = inputs[seat];
      if (!e || e.k !== TRIO_LIVE_CLAIM || tick <= locked[seat]) continue;
      const tiles: Trio = [e.a, e.b, e.c];
      if (new Set(tiles).size < 3) continue;
      if (tiles.some((c) => !s.table.includes(c))) {
        if (tiles.every((c) => s.table.includes(c) || s.gone.some(([tile]) => tile === c))) news[seat] = { ...news[seat], late: { t: tick } };
      } else if (isTrio(...tiles)) claims.push({ seat, tiles });
      else {
        const cost = Math.min(points[seat], T.wrong);
        points[seat] -= cost;
        locked[seat] = tick + T.lock;
        news[seat] = { ...news[seat], wrong: { t: tick, tiles, cost } };
      }
    }
    if (claims.length) {
      const both = claims.length === 2 && claims[0]!.tiles.every((c) => claims[1]!.tiles.includes(c));
      const table = [...s.table];
      const gone = s.gone.filter(([, t]) => tick - t <= T.late);
      for (const { seat, tiles } of claims) {
        const worth = trioFull(tiles, s.ways) ? T.full : T.trio;
        points[seat] += worth;
        news[seat] = { ...news[seat], take: { t: tick, tiles, places: tiles.map((c) => s.table.indexOf(c)) as unknown as Trio, points: worth, both } };
        for (const c of tiles) {
          const i = table.indexOf(c);
          if (i >= 0) {
            table[i] = -1;
            gone.push([c, tick]);
          }
        }
      }
      s = { ...s, table, gone, fill: tick + T.again };
    }
    return { ...s, points, locked, news };
  };

  return {
    id: "triolive", rev: TRIO_LIVE_REV, seats: 2, runTicks, delayTicks: T.delayTicks, late: "queue", sendMs: 200,
    inputRanges: [inputRange(TRIO_LIVE_CLAIM, [0, TRIO_CODES - 1], [0, TRIO_CODES - 1], [0, TRIO_CODES - 1])],
    init, step, isOver,
    standing: ({ points: [a, b] }) => ({ points: [a, b], winner: a === b ? null : a > b ? 0 : 1 }),
    score: (result, seat) => Math.trunc((200 * Math.min(T.target, result.points[seat]!)) / T.target),
    sums: (s) => [s.tick, s.decider, s.seed, s.ways, ...s.points, ...s.locked, fieldChecksum(s.table), fieldChecksum(s.laid), s.fill, s.fills, ...s.gone.flat()],
  };
}
export const trioLiveGame = trioLiveWith(TRIO_LIVE_TUNING);

/** The same match from the other seat: only whose is whose changes. */
export function trioLiveTurn(s: TrioLiveState): TrioLiveState {
  return { ...s, locked: [s.locked[1], s.locked[0]], points: [s.points[1], s.points[0]], news: [s.news[1], s.news[0]] };
}
