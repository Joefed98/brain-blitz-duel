/**
 * Going Up: four lifts, and everybody picks one in secret. When the doors shut, the lift with the fewest people in it climbs
 * highest and the fullest goes nowhere. Then everybody picks again. First to the eighth floor (docs/live/party-games.md; signed:
 * docs/design/mockups-dec-2026/party-games, tv-round, `up`).
 *
 * The secret is kept by not being told: a phone holds its player's pick and sends it only as the doors shut (part 2), so until
 * then no screen and no other phone has it to show.
 */
import { chance, emptySeats, happened, newPad, onItsOwn, padSums, partySim, partyTurn, placeWorth, seconds, type PartySeat, type PartyState } from "./kit";

export const UP = {
  lifts: 4,
  floors: 8,
  readyTicks: seconds(4),
  /** To choose, and a little longer the first time. */
  chooseTicks: seconds(4.6),
  firstTicks: seconds(6.4),
  /** The doors: picks come in now. Long enough for a slow phone. */
  doorTicks: seconds(1.3),
  rideTicks: seconds(3.9),
  /** When in the ride the floors are reached. */
  arriveAt: seconds(2.1),
  cheerTicks: seconds(4.5),
  most: 9,
  /** From this go every lift that climbs climbs one floor more. */
  expressFrom: 4,
  /** Floors for the emptiest lift, and for any between it and the fullest. */
  top: 3,
  mid: 1,
} as const;
export const UP_EVENT = { open: 1, shut: 2, off: 3, arrive: 4, end: 5 } as const;

export interface Rider extends PartySeat {
  /** The lift they are in, or were last; -1 before the first. */
  lift: number;
  floor: number;
  /** The floors this go has given them, and the goes in the lift that climbed highest. */
  climb: number;
  best: number;
  place: number;
}
export interface UpState extends PartyState<Rider> {
  /** 0 ready, 1 choose, 2 the doors shut, 3 the ride, 4 cheer. */
  part: 0 | 1 | 2 | 3 | 4;
  at: number;
  go: number;
  /** How many are in each lift and how far each climbs, this go. */
  full: number[];
  climbs: number[];
}
const fresh = (s: UpState): Rider => ({ ...newPad(), lift: -1, floor: Math.min(UP.floors, ...s.seats.flatMap((p) => (p ? [p.floor] : []))) % UP.floors, climb: 0, best: 0, place: 0 });

/** How far each lift climbs, from how many are in it. Everybody in one lift, and it goes nowhere. */
export function climbsOf(full: readonly number[], express: boolean): number[] {
  const used = full.filter(Boolean);
  const [least, most] = [Math.min(...used), Math.max(...used)];
  return full.map((n) => {
    const climb = !n || used.length < 2 ? 0 : least === most ? UP.mid : n === least ? UP.top : n === most ? 0 : UP.mid;
    return climb && express ? climb + 1 : climb;
  });
}
export const chooseFor = (go: number): number => (go ? UP.chooseTicks : UP.firstTicks);

const LENGTH = UP.readyTicks + UP.firstTicks + (UP.most - 1) * UP.chooseTicks + UP.most * (UP.doorTicks + UP.rideTicks) + UP.cheerTicks;
export const goingUp = partySim<UpState>({
  id: "goingup",
  rev: 1,
  runTicks: LENGTH,
  enterTicks: LENGTH - seconds(30),
  init: (seed) => ({ tick: 0, rng: seed | 0, n: 2, seats: emptySeats(), events: [], part: 0, at: 0, go: 0, full: [0, 0, 0, 0], climbs: [0, 0, 0, 0] }),
  step(prev, turn) {
    const { s } = partyTurn<Rider, UpState>(prev, turn, fresh);
    s.at++;
    const next = (part: UpState["part"], kind: number): void => {
      Object.assign(s, { part, at: 0 });
      happened(s, kind, -1);
    };
    if (s.part === 0) {
      if (s.at >= UP.readyTicks) next(1, UP_EVENT.open);
      return s;
    }
    if (s.part === 1) {
      if (s.at >= chooseFor(s.go)) next(2, UP_EVENT.shut);
      return s;
    }
    if (s.part === 2) {
      for (const p of s.seats) if (p?.here && p.pick > 0 && p.pick <= UP.lifts) p.lift = p.pick - 1;
      if (s.at < UP.doorTicks) return s;
      // A player who is there and has said nothing stays where they were. One whose line is down follows the crowd.
      for (const p of s.seats) if (p?.here && !onItsOwn(p) && p.lift < 0) p.lift = chance(s, UP.lifts);
      const count = s.full.map((_, i) => s.seats.filter((p) => p?.here && !onItsOwn(p) && p.lift === i).length);
      for (const p of s.seats) if (p?.here && onItsOwn(p)) p.lift = count.indexOf(Math.max(...count));
      s.full = s.full.map((_, i) => s.seats.filter((p) => p?.here && p.lift === i).length);
      s.climbs = climbsOf(s.full, s.go >= UP.expressFrom);
      for (const p of s.seats) if (p) p.climb = 0;
      next(3, UP_EVENT.off);
      return s;
    }
    if (s.part === 4) return s;
    if (s.at === UP.arriveAt) {
      const top = Math.max(...s.climbs);
      for (const p of s.seats) {
        if (!p?.here) continue;
        // To the top and no further.
        p.climb = Math.min(UP.floors - p.floor, s.climbs[p.lift] ?? 0);
        p.floor += p.climb;
        if (top > 0 && s.climbs[p.lift] === top) p.best++;
      }
      happened(s, UP_EVENT.arrive, -1, 0, 0, top);
    }
    if (s.at < UP.rideTicks) return s;
    const done = s.go + 1 >= UP.most || s.seats.some((p) => p && p.floor >= UP.floors);
    if (!done) {
      s.go++;
      next(1, UP_EVENT.open);
      return s;
    }
    const all = s.seats.flatMap((p) => (p ? [p] : []));
    for (const p of all) p.place = placeWorth(1 + all.filter((q) => q.floor > p.floor).length, all.length, 80);
    next(4, UP_EVENT.end);
    return s;
  },
  isOver: (s) => s.part === 4 && s.at >= UP.cheerTicks,
  won: (s) => s.part === 4,
  marks: (s) => [s.part, s.go, ...s.seats.map((p) => (p ? p.floor * 10 + p.best : -1))],
  parts(s, seat) {
    const p = s.seats[seat]!;
    return [
      { name: "Floors", points: p.floor * 10, most: 80 },
      { name: "Places", points: p.place, most: 80 },
      { name: "In the emptiest lift", points: Math.min(40, p.best * 10), most: 40 },
    ];
  },
  sums: (s) => [s.tick, s.rng, s.n, s.part, s.at, s.go, ...s.full, ...s.climbs, ...s.seats.flatMap((p) => (p ? [...padSums(p), p.lift, p.floor, p.climb, p.best, p.place] : [-1]))],
});
