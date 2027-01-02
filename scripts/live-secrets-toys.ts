/**
 * Small games with something to hide, for live-secrets-check and live-secrets-room-check: dice under cups for two, the same
 * for a whole room with everything a table of Bluff needs, and a crowd of figures where nobody may learn which one is whose.
 * Small enough to read as examples (docs/live/server-plan.md section 24); never dealt, and in no registry.
 */
import { rngBelow } from "../src/lib/arcade/engine";
import { CROWD_SEATS, type CrowdGame } from "../src/lib/live/crowd/game";
import { CrowdPhone } from "../src/lib/live/crowd/phone";
import type { FieldGame } from "../src/lib/live/field/game";
import { FieldPhone } from "../src/lib/live/field/phone";
import type { SecretAsk } from "../src/lib/live/match/secrets";
import type { CrowdBot } from "./live-crowd-sim";
import { simRandom, type SimBot } from "./live-field-sim";

/** A bid, a challenge, and a call open to those not in the turn. */
export const BID = 1;
export const CALL = 2;
export const EXACT = 3;
const RANGES = [{ k: BID, a: [1, 9_999], b: [0, 0], c: [0, 0], d: [0, 0] }, { k: CALL, a: [0, 0], b: [0, 0], c: [0, 0], d: [0, 0] }, { k: EXACT, a: [0, 0], b: [0, 0], c: [0, 0], d: [0, 0] }] as const;
/** From the call to the cups coming off, always; how long they stay off; the clock; the soonest answer. Ticks. */
export const PAUSE = 90;
const SHOWN = 90;
const CLOCK = 300;
export const SOONEST = 90;
const HANDS = 6;

/** One table, for two or for sixteen. `cups[seat]`: how many dice they have in this hand, unseen. */
export interface Cups {
  tick: number;
  hand: number;
  phase: "play" | "called" | "shown";
  /** The tick the phase, or the turn in it, began. */
  since: number;
  spot: number;
  bid: number;
  bidder: number;
  caller: number;
  exact: number;
  cups: number[];
  here: number[];
  away: number[];
  points: number[];
  shown: number[][];
}

const seatsOf = (s: Cups): number[] => s.here.flatMap((h, seat) => (h ? [seat] : []));
const asks = (s: Cups, of: number): SecretAsk[] => s.cups.flatMap((n, seat) => (n ? [{ hand: s.hand, seat, n, of }] : []));
/** The next seat round the table that is there to answer. */
function after(s: Cups, seat: number): number {
  for (let i = 1; i <= s.here.length; i++) {
    const next = (seat + i) % s.here.length;
    if (s.here[next] && !s.away[next] && s.cups[next]) return next;
  }
  return -1;
}
const deal = (s: Cups): void => {
  Object.assign(s, { hand: s.hand + 1, phase: "play", since: s.tick, bid: 0, bidder: -1, caller: -1, exact: 0, shown: [], cups: s.here.map((h) => (h ? 3 : 0)) });
  s.spot = after(s, s.spot);
};
const table = (seats: number): Cups => ({ tick: 0, hand: -1, phase: "play", since: 0, spot: 0, bid: 0, bidder: -1, caller: -1, exact: 0, cups: Array(seats).fill(0), here: Array(seats).fill(0), away: Array(seats).fill(0), points: Array(seats).fill(0), shown: [] });

function play(prev: Cups, inputs: readonly ({ k: number; a: number } | null)[], opened: number[][] | null): Cups {
  const s: Cups = { ...prev, tick: prev.tick + 1, cups: [...prev.cups], here: [...prev.here], away: [...prev.away], points: [...prev.points] };
  const at = s.tick - s.since;
  if (s.phase === "called") {
    // Until it is told what was under the cups, it waits.
    if (!opened) return s;
    Object.assign(s, { phase: "shown", since: s.tick, shown: opened });
    const total = opened.flat().reduce((a, b) => (a + b) % 10_000, 0);
    const right = s.exact ? total === s.bid : total < s.bid;
    s.points[right ? s.caller : s.bidder]!++;
    return s;
  }
  if (s.phase === "shown") {
    if (at >= SHOWN && s.hand < HANDS - 1) deal(s);
    return s;
  }
  if (s.hand < 0 || seatsOf(s).length < 1) return s;
  const call = (seat: number, exact: number): Cups => Object.assign(s, { phase: "called", since: s.tick, caller: seat, exact });
  // The open call first; two on one tick: the one who comes first after the seat on the spot.
  for (let i = 1; i <= s.here.length; i++) {
    const seat = (Math.max(0, s.spot) + i) % s.here.length;
    if (inputs[seat]?.k === EXACT) return call(seat, 1);
  }
  const e = s.spot >= 0 ? inputs[s.spot] : null;
  if (e?.k === CALL) return call(s.spot, 0);
  if (e?.k === BID) return Object.assign(s, { bid: Math.max(s.bid + 1, e.a), bidder: s.spot, spot: after(s, s.spot), since: s.tick });
  // Gone: passed over at once. Out of time: a challenge, or with nothing to challenge the lowest bid.
  if (s.spot < 0 || !s.here[s.spot] || s.away[s.spot]) return Object.assign(s, { spot: after(s, Math.max(0, s.spot)), since: s.tick });
  if (at >= CLOCK) return s.bid ? call(s.spot, 0) : Object.assign(s, { bid: 1, bidder: s.spot, spot: after(s, s.spot), since: s.tick });
  return s;
}

/** Whose press counts: the one on the spot, not before a bid has stood a second and a half; and the open call from the rest. */
function hears(s: Cups, seat: number, k: number, made: number): boolean {
  if (s.phase !== "play" || s.hand < 0) return false;
  const two = seatsOf(s).filter((x) => s.cups[x]).length === 2;
  if (k === EXACT) return s.bid > 0 && seat !== s.bidder && !!s.cups[seat] && (two || seat !== s.spot);
  return seat === s.spot && made > s.since && (k === BID ? !s.bid || s.tick + 1 - s.since >= SOONEST : s.bid > 0 && s.tick + 1 - s.since >= SOONEST);
}
const sums = (s: Cups): number[] => [s.tick, s.hand, s.phase.length, s.since, s.spot, s.bid, s.bidder, s.caller, s.exact, ...s.cups, ...s.here, ...s.away, ...s.points, ...s.shown.flat()];
const rules = (of: number) => ({
  held: (s: Cups) => (s.phase === "shown" ? [] : asks(s, of)),
  opens: (s: Cups) => (s.phase === "called" && s.tick + 1 - s.since >= PAUSE ? asks(s, of) : []),
});
const ended = (s: Cups): boolean => s.tick >= 60 * 60 || (s.hand === HANDS - 1 && s.phase === "shown" && s.tick - s.since >= SHOWN);

/** `of`: the faces. Six for a game; for a check, so many that a number can be looked for in every message. */
export const cupsForTwo = (of = 6): FieldGame<Cups> => ({
  id: "toycups", rev: 1, seats: 2, runTicks: 60 * 60, delayTicks: 15, late: "queue", sendMs: 250, inputRanges: RANGES,
  init: () => {
    const s = { ...table(2), here: [1, 1] };
    deal(s);
    return s;
  },
  step: (s, inputs, opened = null) => play(s, inputs, opened),
  counts: (s, seat, e, made) => hears(s, seat, e.k, made),
  isOver: ended,
  standing: ({ points }) => ({ points: [...points], winner: points[0] === points[1] ? null : points[0]! > points[1]! ? 0 : 1 }),
  score: (r, seat) => Math.min(200, 30 * r.points[seat]!),
  sums, secrets: rules(of),
});

export const cupsForRoom = (of = 6): CrowdGame<Cups> => ({
  id: "toytable", rev: 1, runTicks: 60 * 60, enterTicks: 40 * 60, delayTicks: 15, late: "queue", inputRanges: RANGES, minds: true,
  init: () => table(CROWD_SEATS),
  step: (prev, { inputs, enter, leave, away = [], back = [], opened = null }) => {
    const before = { ...prev, here: [...prev.here], away: [...prev.away] };
    for (const seat of enter) [before.here[seat], before.away[seat]] = [1, 0];
    for (const seat of leave) [before.here[seat], before.away[seat]] = [0, 0];
    for (const seat of away) before.away[seat] = 1;
    for (const seat of back) before.away[seat] = 0;
    const s = play(before, inputs, opened);
    if (s.hand < 0) deal(s);
    return s;
  },
  counts: (s, seat, e, made) => hears(s, seat, e.k, made),
  isOver: ended,
  standing: (s) => ({ points: [...s.points], places: s.points.map((p, seat) => (s.here[seat] || s.cups[seat] || p ? 1 + s.points.filter((o) => o > p).length : 0)) }),
  marks: (s) => [...s.points, s.shown.length],
  sums, secrets: rules(of),
});

/** Thinks, then bids a little more or calls. `own`: everything its phone was ever told was its. */
export class CupsBot implements SimBot<Cups>, CrowdBot<Cups> {
  readonly phone: FieldPhone<Cups> & CrowdPhone<Cups>;
  readonly own = new Map<number, string>();
  /** Two different answers for one hand, which there must never be. */
  changed = 0;
  private readonly below: (n: number) => number;
  private for = "";
  private wait = 0;
  private last = 0;
  constructor(phone: FieldPhone<Cups> | CrowdPhone<Cups>, seed: number, private readonly pace = 1) {
    this.phone = phone as FieldPhone<Cups> & CrowdPhone<Cups>;
    this.below = simRandom(seed);
  }
  frame(now: number): void {
    const { phone } = this;
    const dt = Math.min(100, now - this.last);
    this.last = now;
    for (const [hand, values] of phone.own) {
      const text = values.join();
      if ((this.own.get(hand) ?? text) !== text) this.changed++;
      this.own.set(hand, text);
    }
    const s = phone.phase === "playing" ? phone.frames(now).at(-1) : undefined;
    if (!s || s.phase !== "play" || s.hand < 0) return;
    const turn = `${s.hand}.${s.spot}.${s.bid}`;
    if (turn !== this.for) {
      this.for = turn;
      this.wait = (1_600 + this.below(900)) * this.pace;
    }
    if (this.wait === Infinity || (this.wait -= dt) > 0) return;
    this.wait = Infinity;
    if (s.spot === phone.seat) {
      if (s.bid && this.below(3) === 0) phone.input(CALL, [], now);
      else phone.input(BID, [Math.min(9_999, s.bid + 1 + this.below(4))], now);
    } else if (s.bid && this.below(14) === 0) phone.input(EXACT, [], now);
  }
}

/* A room of figures, most of them nobody's. Each player has one and only their own phone says which. */

const FIGURES = 24;
const WIDE = 1_000;
export interface Hall {
  tick: number;
  /** The game's own chances, which a phone must not know either: with them it could tell the crowd from the players. */
  rng: number;
  /** Which figure each seat has (-1: unknown to whoever looks). */
  who: number[];
  at: { x: number; to: number }[];
  here: number[];
  points: number[];
}
export const hallGame: CrowdGame<Hall> = {
  id: "toyhall", rev: 1, runTicks: 30 * 60, enterTicks: 15 * 60, delayTicks: 12, late: "latest",
  inputRanges: [{ k: 1, a: [0, WIDE], b: [0, 0], c: [0, 0], d: [0, 0] }],
  init: () => ({ tick: 0, rng: 0, who: Array(CROWD_SEATS).fill(-1), at: [], here: Array(CROWD_SEATS).fill(0), points: Array(CROWD_SEATS).fill(0) }),
  secrets: {
    held: () => [],
    opens: (s) => (s.tick === 0 ? [{ hand: 0, seat: -1, n: 1, of: 0x7fffffff }, ...Array.from({ length: CROWD_SEATS }, (_, seat): SecretAsk => ({ hand: 0, seat, n: 1, of: FIGURES, pack: true }))] : []),
  },
  step: (prev, { inputs, enter, leave, opened }) => {
    const s: Hall = { ...prev, tick: prev.tick + 1, here: [...prev.here], points: [...prev.points], at: prev.at.map((f) => ({ ...f })) };
    for (const seat of enter) s.here[seat] = 1;
    for (const seat of leave) s.here[seat] = 0;
    const roll = (n: number): number => {
      const r = rngBelow(s.rng, n);
      s.rng = r.state;
      return r.value;
    };
    if (opened) {
      const [[rng = 0] = [], ...who] = opened;
      Object.assign(s, { rng, who: who.map(([f = -1]) => f) });
      s.at = Array.from({ length: FIGURES }, () => ({ x: roll(WIDE), to: roll(WIDE) }));
    }
    s.at.forEach((f, i) => {
      const seat = s.who.indexOf(i);
      const e = seat >= 0 ? inputs[seat] : null;
      if (e) f.to = e.a;
      else if (!(seat >= 0 && s.here[seat]) && roll(90) === 0) f.to = roll(WIDE);
      f.x += Math.sign(f.to - f.x) * Math.min(3, Math.abs(f.to - f.x));
      if (seat >= 0 && s.here[seat] && f.x > 900 && s.tick % 60 === 0) s.points[seat]!++;
    });
    return s;
  },
  isOver: (s) => s.tick >= 30 * 60,
  standing: (s) => ({ points: [...s.points], places: s.points.map((p) => 1 + s.points.filter((o) => o > p).length) }),
  // What everybody may see while it runs: nothing that says who is doing well.
  marks: (s) => [s.at.length],
  sums: (s) => [s.tick, s.rng, ...s.who, ...s.at.flatMap((f) => [f.x, f.to]), ...s.here, ...s.points],
  view: (s, seat) => ({ ...s, rng: 0, who: s.who.map((f, i) => (i === seat ? f : -1)), at: s.at.map(({ x }) => ({ x, to: 0 })), points: s.points.map(() => 0), here: s.here.map(() => 0) }),
};
export class HallBot implements CrowdBot<Hall> {
  readonly phone = new CrowdPhone(hallGame);
  private readonly below: (n: number) => number;
  private next = 0;
  constructor(seed: number) {
    this.below = simRandom(seed);
  }
  frame(now: number): void {
    if (this.phone.phase !== "playing" || !this.phone.playing || now < this.next) return;
    this.next = now + 300 + this.below(1_500);
    this.phone.input(1, [this.below(WIDE + 1)], now);
  }
}
