/**
 * The rules every whole-room find-it-first game shares (docs/live/versus/room.md): a match is a run of deals, a deal holds fewer
 * answers than there are players, and **each player may take one of them**. So the quickest has one and is done, and the field is
 * left to the rest. The first to take an answer in a deal has 3 points, the next 2, everybody after them 1; the last deals count
 * double and triple; a wrong claim costs points (as the deal counts) and a few seconds, and a second in the same deal ends it for that player; claims on one tick are a dead heat.
 *
 * A game gives its deals and says what a claim comes to (`PartyContent`). Whole numbers only; no rule here knows one seat from another.
 */
import { TICKS_PER_SECOND, type ArcadeInputEvent, type InputRange } from "@/lib/arcade/engine";
import { LEVELS, type Level } from "@/lib/levels/levels";
import { CROWD_SEATS, type CrowdGame } from "../../crowd/game";

const SEED_MASK = 0x3fffffff;

export interface PartyTuning {
  /** What each deal's points are multiplied by: as long as the match has deals. */
  times: readonly number[];
  /** The longest a deal lasts, ticks. */
  cap: number;
  /** The most answers a deal has, however many play. */
  most: number;
  lock: number;
  /** What a wrong claim costs, times the deal's own multiple. */
  cost: number;
  /** Wrong claims that end a deal for a player. */
  misses: number;
  /** A claim on an answer taken this few ticks ago was late, not wrong. */
  late: number;
  /** Ticks: before the first deal, and between two. */
  first: number;
  gap: number;
  /** The points a full 100 for finds takes. */
  par: number;
  delayTicks: number;
}

/** What a claim comes to on a deal: an answer by its number, a wrong one, one taken already, or nothing at all. */
export type PartyClaim = { answer: number } | "wrong" | "late" | null;
export interface PartyContent<C> {
  id: string;
  rev: number;
  inputRanges: readonly InputRange[];
  /** Deal `n` with (at least) `answers` to find. */
  deal(seed: number, n: number, level: Level, answers: number, at: number): C;
  /** `taken`: by answer, the tick it went, or 0. */
  judge(c: C, e: ArcadeInputEvent, n: number, tick: number, taken: readonly number[], late: number): PartyClaim;
  /** The table once `answers` have gone; left out where nothing on it changes. */
  after?(c: C, answers: readonly number[], tick: number): C;
  /** How many answers there are to find. */
  count(c: C): number;
  sums(c: C): number[];
}

export interface PartyPlayer {
  here: number;
  points: number;
  /** The answer taken in this deal, or -1. */
  got: number;
  locked: number;
  /** Wrong claims in this deal. */
  misses: number;
  /** Over the match: answers taken, firsts, wrong claims. */
  took: number;
  firsts: number;
  wrongs: number;
  /** The ticks of the last wrong and the last late claim, and what the claim was. */
  wrong: number;
  late: number;
  said: readonly number[];
}
export interface PartyTake {
  t: number;
  answer: number;
  seats: readonly number[];
  points: number;
}
export interface PartyState<C> {
  tick: number;
  seed: number;
  level: number;
  /** The deal being played, from 0; how many of its answers may be taken; the tick it opened and the one it shuts on. */
  n: number;
  answers: number;
  from: number;
  until: number;
  /** When the next deal is laid, or the match ends (0: this one is still played). */
  turn: number;
  c: C;
  /** By answer, the tick it went, or 0. */
  taken: readonly number[];
  takes: readonly PartyTake[];
  players: readonly (PartyPlayer | null)[];
  over: number;
}
export const PARTY_POINTS = [3, 2, 1] as const;
/** Fewer answers than players, so that every deal has somebody to beat; about half of a big room. */
export const partyAnswers = (players: number, most: number): number => Math.max(1, Math.min(most, Math.floor(players / 2) + 1, players - 1));

export function partyGame<C>(content: PartyContent<C>, T: PartyTuning): CrowdGame<PartyState<C>> & { tuning: PartyTuning } {
  type S = PartyState<C>;
  const deals = T.times.length;
  const runTicks = T.first + deals * (T.cap + T.gap);
  const present = (players: S["players"]): number => players.filter((p) => p?.here).length;

  const lay = (s: S, n: number, at: number, players: S["players"]): S => {
    const answers = partyAnswers(present(players), T.most);
    const c = content.deal(s.seed, n, LEVELS[s.level]!, answers, at);
    return { ...s, n, answers, from: at, until: at + T.cap, turn: 0, c, taken: Array.from({ length: content.count(c) }, () => 0), takes: [], players: players.map((p) => p && { ...p, got: -1, misses: 0, locked: 0 }) };
  };

  return {
    tuning: T,
    id: content.id, rev: content.rev, runTicks, delayTicks: T.delayTicks, late: "queue", inputRanges: content.inputRanges,
    // Somebody new may still come in for the second half's first deal.
    enterTicks: T.first + Math.floor(deals / 2) * T.cap,
    init(rawSeed, { level }) {
      const seed = rawSeed & SEED_MASK;
      const blank: S = { tick: 0, seed, level: LEVELS.indexOf(level), n: 0, answers: 1, from: T.first, until: T.first + T.cap, turn: 0, c: content.deal(seed, 0, level, 1, T.first), taken: [0], takes: [], players: Array.from({ length: CROWD_SEATS }, () => null), over: 0 };
      return blank;
    },
    step(was, { inputs, enter, leave }) {
      const tick = was.tick + 1;
      let s: S = { ...was, tick };
      if (enter.length || leave.length) {
        const players = s.players.map((p, seat): PartyPlayer | null => {
          if (enter.includes(seat)) return p ? { ...p, here: 1 } : { here: 1, points: 0, got: -1, locked: 0, misses: 0, took: 0, firsts: 0, wrongs: 0, wrong: 0, late: 0, said: [] };
          return p && leave.includes(seat) ? { ...p, here: 0 } : p;
        });
        s = { ...s, players };
      }
      // The first deal is laid for those who are there as it opens, every other for those there as it is laid.
      if (tick === T.first) s = lay(s, 0, tick, s.players);
      else if (s.turn && tick >= s.turn) s = s.n + 1 >= deals ? { ...s, over: 1 } : lay(s, s.n + 1, tick, s.players);
      if (s.over || s.turn || tick < T.first) return s;

      const claims = new Map<number, number[]>();
      let players: (PartyPlayer | null)[] | null = null;
      const change = (seat: number, to: Partial<PartyPlayer>): void => {
        players ??= [...s.players];
        players[seat] = { ...players[seat]!, ...to };
      };
      for (let seat = 0; seat < CROWD_SEATS; seat++) {
        const e = inputs[seat];
        const p = s.players[seat];
        if (!e || !p?.here || p.got >= 0 || p.misses >= T.misses || tick <= p.locked) continue;
        const claim = content.judge(s.c, e, s.n, tick, s.taken, T.late);
        const said = [e.a, e.b, e.c];
        if (claim === "late") change(seat, { late: tick, said });
        else if (claim === "wrong") change(seat, { wrong: tick, said, locked: tick + T.lock, misses: p.misses + 1, wrongs: p.wrongs + 1, points: Math.max(0, p.points - T.cost * T.times[s.n]!) });
        else if (claim) claims.set(claim.answer, [...(claims.get(claim.answer) ?? []), seat]);
      }
      if (claims.size) {
        const taken = [...s.taken];
        const before = s.takes.length;
        const worth = PARTY_POINTS[Math.min(before, PARTY_POINTS.length - 1)]! * T.times[s.n]!;
        const takes = [...s.takes];
        for (const [answer, seats] of claims) {
          taken[answer] = tick;
          takes.push({ t: tick, answer, seats, points: worth });
          for (const seat of seats) {
            const p = s.players[seat]!;
            change(seat, { got: answer, points: p.points + worth, took: p.took + 1, firsts: p.firsts + (before === 0 ? 1 : 0) });
          }
        }
        s = { ...s, taken, takes, c: content.after ? content.after(s.c, [...claims.keys()], tick) : s.c };
      }
      if (players) s = { ...s, players };
      const done = s.takes.length >= s.answers || tick >= s.until || s.players.every((p) => !p?.here || p.got >= 0 || p.misses >= T.misses);
      return done ? { ...s, turn: tick + T.gap } : s;
    },
    isOver: (s) => s.over === 1 || s.tick >= runTicks,
    standing({ players }) {
      const points = players.map((p) => p?.points ?? 0);
      return { points, places: players.map((p) => (p ? 1 + players.filter((q) => q && q.points > p.points).length : 0)) };
    },
    // Nobody is told of an answer that could still be untold.
    marks: (s) => [s.n, s.over, ...s.players.map((p) => p?.took ?? 0)],
    sums: (s) => [s.tick, s.seed, s.n, s.answers, s.from, s.until, s.turn, s.over, ...s.taken, ...content.sums(s.c), ...s.players.flatMap((p) => (p ? [p.here, p.points, p.got, p.locked, p.misses, p.took, p.firsts, p.wrongs] : [-1]))],
  };
}

/**
 * A seat's own score for the round, 0 to 200, whole: a half for its points (`par` is all of it), a half for the share of the room it
 * beat. The round then hands the scores out in the order they came (../../crowd/scores.ts), which these already are in.
 */
export function partyScore(points: readonly number[], seats: readonly number[], seat: number, par: number): number {
  const mine = points[seat]!;
  const others = seats.filter((s) => s !== seat);
  const beaten = others.reduce((n, s) => n + (points[s]! < mine ? 2 : points[s]! === mine ? 1 : 0), 0);
  const share = !others.length ? 0 : mine === 0 ? 0 : Math.trunc((100 * beaten) / (2 * others.length));
  return Math.trunc((100 * Math.min(par, mine)) / par) + share;
}
export const partySeconds = (T: PartyTuning): number => Math.ceil((T.first + T.times.length * (T.cap + T.gap)) / TICKS_PER_SECOND);
