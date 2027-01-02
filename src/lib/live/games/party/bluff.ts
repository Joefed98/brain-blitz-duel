/**
 * Bluff: your dice are under a cup, and only your own phone shows you them. Go round the table saying how many of a number there are
 * under all the cups together, each time more than the last, until somebody calls it a lie (docs/live/party-games.md; signed:
 * docs/design/mockups-dec-2026/party-games, tv-round, `bluff`). A bolt counts as any number.
 *
 * Whoever is right in the call takes three chips. Everybody else backs a side of it with a white or a red counter, for one chip. So
 * nobody is ever out, and nobody only watches: a hand always begins with whoever has the fewest chips, and the last ones pay double.
 *
 * The state never holds a hidden die. It says whose there are, and the live server tells each phone its own (../../match/secrets.ts).
 */
import type { SecretAsk } from "../../match/secrets";
import { chance, emptySeats, happened, newPad, onItsOwn, padSums, PAD_REACH, partySim, partyTurn, placeWorth, seconds, type PartySeat, type PartyState } from "./kit";

export const BLUFF = {
  readyTicks: seconds(5),
  /** No hand begins after this, and in the one being played nobody raises any more. */
  runTicks: seconds(112),
  /** A hand begun after this pays double. */
  doubleAt: seconds(62),
  cheerTicks: seconds(5),
  /** How long there is to answer, in the first hand and after it. */
  turnTicks: [seconds(12), seconds(7)] as const,
  /** No answer before the bid has stood this long: everybody hears it. */
  soonest: 50,
  /** From the call to the cups coming off, always the same: the time there is to back a side. */
  pauseTicks: seconds(3.5),
  /** The cups come off, the dice that count light up, and then it is said who was right. */
  liftTicks: 36,
  tallyTicks: 80,
  saidTicks: 105,
  /** The dice shaken and the cups put down. */
  dealTicks: 60,
  callChips: 3,
  sideChips: 1,
  chipPoints: 10,
} as const;
/** Dice each, as signed. */
export const diceFor = (n: number): number => (n <= 2 ? 5 : n <= 4 ? 4 : n <= 6 ? 3 : n <= 9 ? 2 : 1);
export const BLUFF_EVENT = { deal: 1, bid: 2, lie: 3, side: 4, lift: 5, pip: 6, win: 7, chip: 8, pass: 9, double: 10, last: 11, go: 12, end: 13 } as const;
/** What a press says, in the pad's pick. A bid's number is the stick's x and its face the y (`bidPad`). */
export const BLUFF_SAY = { bid: 1, lie: 2, holds: 3, liar: 4 } as const;
export const bidPad = (count: number, face: number): { x: number; y: number } => ({ x: count - PAD_REACH, y: face });

/** So many dice of a face, 2 to 6. A one is the bolt, and nobody bids on it. */
export type Bid = readonly [count: number, face: number];
/** The fewest there can be said of `face` after `last`: more than that, or as many of a higher number. */
export const fewest = (last: Bid | null, face: number): number => (!last ? 1 : face > last[1] ? last[0] : last[0] + 1);
export const canBid = (last: Bid | null, [n, f]: Bid, dice: number): boolean => f >= 2 && f <= 6 && n <= dice && n >= fewest(last, f);
export const BOLT = 1;
export const counts = (die: number, face: number): boolean => die === face || die === BOLT;

export interface Bluffer extends PartySeat {
  chips: number;
  /** Dice under the cup in this hand. */
  cup: number;
  /** The side backed in this call: 1 it holds, 2 it doesn't. */
  side: number;
  /** Calls won, by calling or by being called, and right sides. */
  calls: number;
  sides: number;
  /** Chips won in the call just shown. */
  won: number;
}
export interface BluffState extends PartyState<Bluffer> {
  /** 0 find yourself, 1 the dice go round, 2 bids, 3 called, 4 cups off, 5 over. */
  part: 0 | 1 | 2 | 3 | 4 | 5;
  at: number;
  /** Ticks since the first hand. */
  clock: number;
  hand: number;
  spot: number;
  /** When the one on the spot was put on it. */
  since: number;
  bid: [number, number] | null;
  bidder: number;
  caller: number;
  /** This hand pays double. */
  double: 0 | 1;
  /** Nobody may raise now. */
  last: 0 | 1;
  /** Once the cups are off: what was under each seat's, 1 to 6, and how many counted. */
  shown: number[][];
  count: number;
}

const fresh = (): Bluffer => ({ ...newPad(), chips: 0, cup: 0, side: 0, calls: 0, sides: 0, won: 0 });
export const diceOut = (s: BluffState): number => s.seats.reduce((sum, p) => sum + (p?.cup ?? 0), 0);
export const turnOfTable = (s: BluffState): number => BLUFF.turnTicks[s.hand ? 1 : 0];
/** Whether this seat backs a side of the call. */
export const maySide = (s: BluffState, seat: number): boolean => s.part === 3 && !!s.seats[seat]?.here && seat !== s.caller && seat !== s.bidder;
/** How many of the dice shown have been counted out, `at` ticks after the cups came off. */
export function tallied(s: BluffState, at = s.at): number {
  return at < BLUFF.liftTicks ? 0 : Math.min(s.count, 1 + Math.floor(((at - BLUFF.liftTicks) * s.count) / BLUFF.tallyTicks));
}
export const SAID_AT = BLUFF.liftTicks + BLUFF.tallyTicks;
/** What was bid is so. */
export const holds = (s: BluffState): boolean => s.count >= s.bid![0];

/** The next round the table who is there to answer; whoever it is when nobody else is. */
function after(s: BluffState, seat: number, can: (p: Bluffer) => boolean = (p) => !!p.cup): number {
  let any = -1;
  for (let i = 1; i <= s.seats.length; i++) {
    const next = (seat + i + s.seats.length) % s.seats.length;
    const p = s.seats[next];
    if (!p?.here || !can(p)) continue;
    if (any < 0) any = next;
    if (!onItsOwn(p)) return next;
  }
  return any;
}
const onSpot = (s: BluffState, seat: number): void => void Object.assign(s, { spot: seat, since: s.tick });
/** Whoever has the fewest chips begins; of those level, the next round the table. */
function deal(s: BluffState): void {
  const there = s.seats.flatMap((p) => (p?.here ? [p] : []));
  const ready = there.filter((p) => !onItsOwn(p));
  const least = Math.min(...(ready.length ? ready : there).map((p) => p.chips));
  for (const p of s.seats) if (p) Object.assign(p, { cup: p.here ? diceFor(s.n) : 0, side: 0, won: 0 });
  const first = s.hand < 0 ? s.spot : after(s, s.spot, (p) => p.chips === least);
  const double = s.clock >= BLUFF.doubleAt ? 1 : 0;
  if (double && !s.double) happened(s, BLUFF_EVENT.double, -1);
  Object.assign(s, { part: 1, at: 0, hand: s.hand + 1, spot: first, since: s.tick, bid: null, bidder: -1, caller: -1, double, shown: [], count: 0 });
  happened(s, BLUFF_EVENT.deal, first, diceOut(s));
}
function call(s: BluffState): void {
  Object.assign(s, { part: 3, at: 0, caller: s.spot });
  happened(s, BLUFF_EVENT.lie, s.spot, 0, 0, s.bidder);
}
function say(s: BluffState, bid: [number, number]): void {
  happened(s, BLUFF_EVENT.bid, s.spot, bid[0], bid[1]);
  Object.assign(s, { bid, bidder: s.spot });
  onSpot(s, after(s, s.spot));
}

function bids(s: BluffState, pressed: readonly boolean[]): void {
  const p = s.seats[s.spot];
  const age = s.tick - s.since;
  if (!p?.here || onItsOwn(p)) {
    // Passed over at once, unless nobody else is left to answer.
    const next = after(s, s.spot);
    if (next >= 0 && next !== s.spot && next !== s.bidder) {
      happened(s, BLUFF_EVENT.pass, s.spot);
      return onSpot(s, next);
    }
  } else if (pressed[s.spot] && (!s.bid || age >= BLUFF.soonest)) {
    if (p.pick === BLUFF_SAY.lie && s.bid) return call(s);
    const bid: [number, number] = [p.px + PAD_REACH, p.py];
    if (p.pick === BLUFF_SAY.bid && !(s.last && s.bid) && canBid(s.bid, bid, diceOut(s))) return say(s, bid);
  }
  if (age < turnOfTable(s)) return;
  // Out of time: a lie; or, with nothing said yet, the least there is to say.
  if (s.bid) call(s);
  else say(s, [1, 2]);
}

function lift(s: BluffState, opened: readonly number[][]): void {
  const seats = s.seats.flatMap((p, i) => (p?.cup ? [i] : []));
  s.shown = s.seats.map(() => []);
  seats.forEach((seat, i) => (s.shown[seat] = opened[i]!.map((v) => v + 1)));
  s.count = s.shown.flat().filter((die) => counts(die, s.bid![1])).length;
  Object.assign(s, { part: 4, at: 0 });
  happened(s, BLUFF_EVENT.lift, s.caller, s.count);
}
/** The chips, as it is said who was right. */
function pay(s: BluffState): void {
  const right = holds(s);
  const times = s.double + 1;
  s.seats.forEach((p, i) => {
    if (!p) return;
    const inCall = i === (right ? s.bidder : s.caller);
    const backed = !!p.side && (p.side === 1) === right;
    p.won = (inCall ? BLUFF.callChips : backed ? BLUFF.sideChips : 0) * times;
    if (!p.won) return;
    p.chips += p.won;
    if (inCall) p.calls++;
    else p.sides++;
    happened(s, inCall ? BLUFF_EVENT.win : BLUFF_EVENT.chip, i, p.won);
  });
}

const asks = (s: BluffState): SecretAsk[] => s.seats.flatMap((p, seat) => (p?.cup ? [{ hand: s.hand, seat, n: p.cup, of: 6 }] : []));
/** The longest the last hand can take after nobody may raise: a turn to open it, a turn to answer, and the cups. */
const TAIL = BLUFF.dealTicks + 2 * BLUFF.turnTicks[0] + BLUFF.pauseTicks + SAID_AT + BLUFF.saidTicks + 10;
const LENGTH = BLUFF.readyTicks + BLUFF.runTicks + TAIL + BLUFF.cheerTicks;

export const bluff = partySim<BluffState>({
  id: "bluff",
  rev: 1,
  runTicks: LENGTH,
  enterTicks: BLUFF.readyTicks + BLUFF.doubleAt,
  init: (seed) => ({ tick: 0, rng: seed | 0, n: 2, seats: emptySeats(), events: [], part: 0, at: 0, clock: 0, hand: -1, spot: -1, since: 0, bid: null, bidder: -1, caller: -1, double: 0, last: 0, shown: [], count: 0 }),
  secrets: {
    held: (s) => (s.part >= 1 && s.part <= 3 ? asks(s) : []),
    opens: (s) => (s.part === 3 && s.at >= BLUFF.pauseTicks ? asks(s) : []),
  },
  step(prev, turn) {
    const { s, news } = partyTurn<Bluffer, BluffState>(prev, turn, fresh);
    // Somebody new has as many chips as whoever has the fewest.
    if (s.tick > 1 && news.fresh.length) {
      const least = Math.min(...s.seats.flatMap((p, i) => (p && !news.fresh.includes(i) ? [p.chips] : [])));
      for (const seat of news.fresh) s.seats[seat]!.chips = Number.isFinite(least) ? least : 0;
    }
    s.at++;
    if (s.part && s.part < 5) s.clock++;
    if (s.part && s.clock === BLUFF.runTicks) {
      s.last = 1;
      happened(s, BLUFF_EVENT.last, -1);
    }
    if (s.part === 0) {
      if (s.at < BLUFF.readyTicks) return s;
      const seats = s.seats.flatMap((p, i) => (p?.here ? [i] : []));
      if (!seats.length) return s;
      s.spot = seats[chance(s, seats.length)]!;
      happened(s, BLUFF_EVENT.go, -1);
      deal(s);
    } else if (s.part === 1) {
      if (s.at >= BLUFF.dealTicks) {
        Object.assign(s, { part: 2, at: 0 });
        onSpot(s, s.spot);
      }
    } else if (s.part === 2) bids(s, news.pressed);
    else if (s.part === 3) {
      s.seats.forEach((p, i) => {
        if (!p || !news.pressed[i] || !maySide(s, i) || (p.pick !== BLUFF_SAY.holds && p.pick !== BLUFF_SAY.liar)) return;
        p.side = p.pick - BLUFF_SAY.holds + 1;
        happened(s, BLUFF_EVENT.side, i);
      });
      if (turn.opened) lift(s, turn.opened);
    } else if (s.part === 4) {
      if (tallied(s) > tallied(s, s.at - 1)) happened(s, BLUFF_EVENT.pip, -1, tallied(s));
      if (s.at === SAID_AT) pay(s);
      if (s.at < SAID_AT + BLUFF.saidTicks) return s;
      if (!s.last && s.seats.some((p) => p?.here)) return deal(s), s;
      Object.assign(s, { part: 5, at: 0 });
      happened(s, BLUFF_EVENT.end, -1);
    }
    return s;
  },
  isOver: (s) => s.part === 5 && s.at >= BLUFF.cheerTicks,
  won: (s) => s.part === 5,
  marks: (s) => [s.part, s.hand, s.spot, ...(s.bid ?? [0, 0]), s.bidder, s.caller, ...s.seats.map((p) => p?.chips ?? -1)],
  parts(s, seat) {
    // Of those with as many chips, whoever won more of them in a call is ahead.
    const worth = s.seats.map((p) => (p ? p.chips * 100 + p.calls : -1));
    const all = worth.filter((v) => v >= 0);
    const p = s.seats[seat]!;
    return [
      { name: "Chips", points: Math.min(120, p.chips * BLUFF.chipPoints), most: 120 },
      { name: "Your place", points: s.hand < 1 && s.part < 5 ? 0 : placeWorth(1 + all.filter((v) => v > worth[seat]!).length, all.length, 80), most: 80 },
    ];
  },
  sums: (s) => [
    s.tick, s.rng, s.n, s.part, s.at, s.clock, s.hand, s.spot, s.since, ...(s.bid ?? [0, 0]), s.bidder, s.caller, s.double, s.last, s.count, ...s.shown.flat(),
    ...s.seats.flatMap((p) => (p ? [...padSums(p), p.chips, p.cup, p.side, p.calls, p.sides, p.won] : [-1])),
  ],
});
