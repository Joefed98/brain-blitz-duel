/**
 * Common Ground for two on one table (docs/live/versus/common.md): a tap names a picture; if a small card that is out shares it with
 * the ground, the card is that player's. Whole numbers only, and nothing here knows one seat from the other.
 */
import { inputRange, TICKS_PER_SECOND, type ArcadeInputEvent } from "@/lib/arcade/engine";
import { COMMON_GROUND_GLYPHS } from "@/lib/duel/commonGroundCount";
import { fieldChecksum, type FieldGame, type FieldSetup } from "../../field/game";
import { CG_LEVELS, cgGround, type CgGround } from "./deal";
import { COMMON_LIVE_TUNING, type CommonLiveTuning } from "./tuning";

export const COMMON_LIVE_REV = 1;
/** A tap: the picture, and the ground it was made on. */
export const COMMON_LIVE_TAP = 1;
const SEED_MASK = 0x3fffffff;

/** A small card taken: by seat 0 (1), seat 1 (2) or both on one tick (3), and when. */
export interface CgTaken {
  by: number;
  t: number;
}
/** A place above the ground. */
export interface CgPlace {
  /** The ground's card in it, or -1. */
  card: number;
  /** The tick it is out from. */
  at: number;
}
export interface CommonNews {
  take: { t: number; pic: number; card: number; n: number; points: number; both: boolean } | null;
  wrong: { t: number; pic: number; cost: number } | null;
  late: { t: number; pic: number } | null;
}
export interface CommonLiveState {
  tick: number;
  seed: number;
  decider: number;
  shape: readonly [number, number];
  ground: CgGround;
  /** By card of the ground. */
  taken: readonly (CgTaken | null)[];
  places: readonly CgPlace[];
  /** The last time anything was found or dealt, and when the next ground is down (0: this one is still played). */
  quiet: number;
  turn: number;
  /** The ground that has just gone, for the picture. */
  was: { ground: CgGround; t: number } | null;
  locked: readonly [number, number];
  points: readonly [number, number];
  news: readonly [CommonNews, CommonNews];
}

export const cgIsGold = (s: Pick<CommonLiveState, "ground">, card: number): boolean => card === s.ground.cards.length - 1;
/** The small card whose answer `pic` is, or -1. */
export const cgCardOf = (ground: CgGround, pic: number): number => ground.cards.findIndex((c) => c.answer === pic);

export function commonLiveWith(T: CommonLiveTuning): FieldGame<CommonLiveState> {
  const endTick = T.seconds * TICKS_PER_SECOND;
  const runTicks = endTick + T.extraSeconds * TICKS_PER_SECOND;
  /** The ground's first cards, out from tick `at`. */
  const lay = (at: number): CgPlace[] => Array.from({ length: T.out }, (_, k) => ({ card: k, at }));

  const init = (rawSeed: number, { level, decider }: FieldSetup): CommonLiveState => {
    const seed = rawSeed & SEED_MASK;
    const ground = cgGround(seed, 0, CG_LEVELS[level], T.cards);
    const none: CommonNews = { take: null, wrong: null, late: null };
    return { tick: 0, seed, decider: decider ? 1 : 0, shape: CG_LEVELS[level], ground, taken: ground.cards.map(() => null), places: lay(T.first), quiet: T.first, turn: 0, was: null, locked: [0, 0], points: [0, 0], news: [none, none] };
  };
  const isOver = ({ tick, points: [a, b], decider }: CommonLiveState): boolean => (a !== b && Math.max(a, b) >= T.target) || (tick >= endTick && (a !== b || !decider)) || tick >= runTicks;

  const step = (was: CommonLiveState, inputs: readonly (ArcadeInputEvent | null)[]): CommonLiveState => {
    const tick = was.tick + 1;
    let s: CommonLiveState = { ...was, tick };
    if (s.turn && tick >= s.turn) {
      const ground = cgGround(s.seed, s.ground.n + 1, s.shape, T.cards);
      s = { ...s, was: { ground: s.ground, t: tick }, ground, taken: ground.cards.map(() => null), places: lay(tick), quiet: tick, turn: 0 };
    }
    // Both taps are judged on the same table.
    const before = s;
    const points: [number, number] = [...s.points];
    const locked: [number, number] = [...s.locked];
    const news: [CommonNews, CommonNews] = [...s.news];
    const takers = new Map<number, number>();
    for (const seat of [0, 1] as const) {
      const e = inputs[seat];
      if (!e || e.k !== COMMON_LIVE_TAP || e.b !== (before.ground.n & 255) || tick <= locked[seat]) continue;
      const card = cgCardOf(before.ground, e.a);
      const place = before.places.find((p) => p.card === card && p.card >= 0);
      if (card >= 0 && place && tick >= place.at && !before.taken[card]) takers.set(card, (takers.get(card) ?? 0) | (seat + 1));
      else if (card >= 0 && before.taken[card] && tick - before.taken[card]!.t <= T.late) news[seat] = { ...news[seat], late: { t: tick, pic: e.a } };
      else if (!before.turn && tick >= T.first && before.places.some((p) => p.card >= 0 && tick >= p.at)) {
        const cost = Math.min(points[seat], T.wrong);
        points[seat] -= cost;
        locked[seat] = tick + T.lock;
        news[seat] = { ...news[seat], wrong: { t: tick, pic: e.a, cost } };
      }
    }
    if (takers.size) {
      const taken = [...s.taken];
      let places = [...s.places];
      for (const [card, by] of takers) {
        taken[card] = { by, t: tick };
        const worth = cgIsGold(s, card) ? T.gold : T.card;
        for (const seat of [0, 1] as const) {
          if (!(by & (seat + 1))) continue;
          points[seat] += worth;
          news[seat] = { ...news[seat], take: { t: tick, pic: s.ground.cards[card]!.answer, card, n: s.ground.n, points: worth, both: by === 3 } };
        }
      }
      const gold = T.cards - 1;
      // The next plain card takes the emptied place; once all the plain ones are taken, the gold one comes in the middle.
      let next = Math.max(...places.map((p) => (p.card === gold ? -1 : p.card)), ...taken.map((q, card) => (q && card < gold ? card : -1))) + 1;
      places = places.map((p) => (p.card >= 0 && taken[p.card] ? (next < gold ? { card: next++, at: tick + T.again } : { card: -1, at: tick }) : p));
      if (taken.slice(0, gold).every(Boolean) && !taken[gold] && !places.some((p) => p.card === gold)) places = places.map((p, k) => (k === Math.floor(T.out / 2) ? { card: gold, at: tick + T.pause } : p));
      s = { ...s, taken, places, quiet: tick, turn: taken[gold] ? tick + T.next : 0 };
    }
    if (!s.turn && tick - s.quiet >= T.stuck) s = { ...s, turn: tick + T.next, places: s.places.map(() => ({ card: -1, at: tick })) };
    return { ...s, points, locked, news };
  };

  return {
    id: "commonlive", rev: COMMON_LIVE_REV, seats: 2, runTicks, delayTicks: T.delayTicks, late: "queue", sendMs: 200,
    inputRanges: [inputRange(COMMON_LIVE_TAP, [0, COMMON_GROUND_GLYPHS - 1], [0, 255])],
    init, step, isOver,
    standing: ({ points: [a, b] }) => ({ points: [a, b], winner: a === b ? null : a > b ? 0 : 1 }),
    score: (result, seat) => Math.trunc((200 * Math.min(T.target, result.points[seat]!)) / T.target),
    sums: (s) => [s.tick, s.decider, s.seed, ...s.points, ...s.locked, s.ground.n, fieldChecksum(s.ground.pics), ...s.taken.flatMap((q) => (q ? [q.by, q.t] : [0])), ...s.places.flatMap((p) => [p.card, p.at]), s.quiet, s.turn],
  };
}
export const commonLiveGame = commonLiveWith(COMMON_LIVE_TUNING);

/** The same match from the other seat: only whose is whose changes. */
export function commonLiveTurn(s: CommonLiveState): CommonLiveState {
  return { ...s, taken: s.taken.map((q) => q && { ...q, by: q.by === 3 ? 3 : 3 - q.by }), locked: [s.locked[1], s.locked[0]], points: [s.points[1], s.points[0]], news: [s.news[1], s.news[0]] };
}
