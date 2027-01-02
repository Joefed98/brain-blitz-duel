/**
 * Deflect: everyone guards one stretch of the rim. Slide your shield, send the ball back at somebody. The balls get faster and
 * there are more of them as it goes on (docs/live/party-games.md; signed: docs/design/mockups-dec-2026/party-games, tv-round,
 * `deflect`).
 *
 * Out of lamps, your stretch is sealed, but the shield still counts: two saves running and you are back with a lamp.
 *
 * Met with the middle of the shield, a ball goes back burning: half as fast again, and if it beats somebody, their lamp is yours.
 * The ends of the shield send it off at an angle. So there is something to be good at in every save, and a way back from nothing.
 */
import { iatan2, icos, isin, TRIG_ONE } from "@/lib/arcade/trig";
import { chance, clamp, emptySeats, far, happened, newPad, onItsOwn, padSums, part, partySim, partyTurn, perSecond, placeWorth, seconds, shuffled, turnOf, UNIT, type PartySeat, type PartyState } from "./kit";

export const DEFLECT = {
  readyTicks: seconds(4),
  runTicks: seconds(74),
  cheerTicks: seconds(4.5),
  lamps: 3,
  ball: Math.round(0.42 * UNIT),
  /** A ball's speed when it is new, what each save adds, and the most, early and late. */
  slow: perSecond(5.6),
  faster: perSecond(0.35),
  fast: [perSecond(8), perSecond(12)] as const,
  /** A burning ball: how much faster, per cent, and how much of the shield's middle lights one. */
  burns: 150,
  sweet: 36,
  /** The shield's length, and how fast it slides; and the most of a stretch it covers, per cent. */
  shield: Math.round(3.3 * UNIT),
  covers: 40,
  slide: perSecond(17),
  /** How far off straight back the very end of a shield sends a ball, in 65,536ths of a turn. */
  steer: 10_500,
  againTicks: 66,
  safeTicks: 50,
  backAfter: 2,
  lastStretch: seconds(58),
} as const;
export const rimOf = (n: number): number => Math.round((5.6 + 0.29 * Math.min(16, n)) * UNIT);
export const ballsFor = (n: number, at: number): number => 1 + Math.floor(n / 4) + (at > seconds(20) ? 1 + Math.floor(n / 12) : 0) + (at > seconds(40) ? 1 + Math.floor(n / 12) : 0);
export const DEFLECT_EVENT = { save: 1, past: 2, out: 3, back: 4, ball: 5, go: 6, end: 7, wall: 8, burn: 9, take: 10 } as const;

export interface Ball {
  x: number;
  y: number;
  /** The way it goes and how fast. */
  turn: number;
  fast: number;
  by: number;
  /** 1 while it burns. */
  hot: number;
  /** Ticks until it comes up in the middle. */
  wait: number;
}
export interface Keeper extends PartySeat {
  /** The middle of their stretch, 0 up to 65,535, and where the shield is on it: -1,024 to 1,024. */
  spot: number;
  at: number;
  lamps: number;
  safe: number;
  saves: number;
  run: number;
  past: number;
  out: number;
  lasted: number;
  place: number;
  /** The tick of the last save, for the picture. */
  hitAt: number;
}
export interface DeflectState extends PartyState<Keeper> {
  part: 0 | 1 | 2;
  at: number;
  balls: Ball[];
  /** How many stretches the rim is cut in. */
  cuts: number;
}
const fresh = (): Keeper => ({ ...newPad(), spot: 0, at: 0, lamps: DEFLECT.lamps, safe: 60, saves: 0, run: 0, past: 0, out: 0, lasted: 0, place: 0, hitAt: -999 });
/** A length along the rim as a turn. 10,430 is a turn's 65,536 over two pi. */
const asTurn = (n: number, along: number): number => part(along, 10_430, rimOf(n));
/** Half a shield, as a turn: never more than its share of the stretch. */
export const halfShield = (s: DeflectState): number => Math.min(asTurn(s.n, DEFLECT.shield >> 1), part(65_536, DEFLECT.covers, 200 * s.cuts));
/** How far the shield's middle can go from the stretch's. */
const swing = (s: DeflectState): number => Math.floor(65_536 / (2 * s.cuts)) - halfShield(s);
/** Right on the phone is right on the TV, for those on the near side and the far one. */
export const wayOf = (p: Keeper): number => (isin(p.spot) >= -TRIG_ONE / 50 ? -1 : 1);
export const shieldAt = (s: DeflectState, p: Keeper): number => (p.spot + part(swing(s), p.at, 1_024) + 65_536) % 65_536;

function serve(s: DeflectState, b: Ball): void {
  // At whoever has the most lamps, and not at whoever had the last one: the way in front is the hard one.
  const lit = s.seats.flatMap((p, i) => (p?.here && !p.out && i !== b.by ? [i] : []));
  const most = Math.max(...lit.map((i) => s.seats[i]!.lamps));
  const can = lit.filter((i) => s.seats[i]!.lamps === most);
  const to = can.length ? s.seats[can[chance(s, can.length)]!]! : null;
  const arc = Math.floor(65_536 / s.cuts);
  const turn = to ? to.spot + chance(s, arc) - (arc >> 1) : chance(s, 65_536);
  Object.assign(b, { x: 0, y: 0, turn: (turn + 65_536) % 65_536, fast: DEFLECT.slow, by: -1, hot: 0, wait: 0 });
  happened(s, DEFLECT_EVENT.ball, -1);
}

function play(s: DeflectState): void {
  const rim = rimOf(s.n) - DEFLECT.ball;
  const swung = Math.max(1, swing(s));
  for (const p of s.seats) {
    if (!p?.here) continue;
    if (p.safe) p.safe--;
    let want = part(p.px * wayOf(p), 1_024, 16);
    if (onItsOwn(p)) {
      // It follows the nearest ball, slowly.
      const near = s.balls.filter((b) => !b.wait).sort((a, b) => far(b.x, b.y) - far(a.x, a.y))[0];
      want = near ? clamp(part(turnOf(p.spot, iatan2(near.y, near.x)), 1_024, swung), -1_024, 1_024) : 0;
    }
    const most = Math.max(1, part(asTurn(s.n, DEFLECT.slide), onItsOwn(p) ? 300 : 1_024, swung));
    p.at += clamp(want - p.at, -most, most);
  }
  if (s.part !== 1) return;
  while (s.balls.length < ballsFor(s.n, s.at)) s.balls.push({ x: 0, y: 0, turn: 0, fast: 0, by: -1, hot: 0, wait: 1 + s.balls.length * 40 });
  const arc = Math.floor(65_536 / s.cuts);
  const most = DEFLECT.fast[0] + part(DEFLECT.fast[1] - DEFLECT.fast[0], Math.min(s.at, DEFLECT.runTicks), DEFLECT.runTicks);
  for (const b of s.balls) {
    if (b.wait) {
      if (--b.wait === 0) serve(s, b);
      continue;
    }
    const fast = b.hot ? part(b.fast, DEFLECT.burns, 100) : b.fast;
    b.x += part(icos(b.turn), fast, TRIG_ONE);
    b.y += part(isin(b.turn), fast, TRIG_ONE);
    if (far(b.x, b.y) < rim) continue;
    const at = (iatan2(b.y, b.x) + 65_536) % 65_536;
    // On its way in already.
    if (Math.abs(turnOf(at, b.turn)) > 16_384) continue;
    const seat = s.seats.findIndex((p) => p?.here && Math.abs(turnOf(p.spot, at)) <= (arc >> 1) + 1);
    const p = s.seats[seat];
    const off = p ? turnOf(shieldAt(s, p), at) : 0;
    const half = halfShield(s);
    const saved = !!p && Math.abs(off) <= half + asTurn(s.n, DEFLECT.ball);
    // Straight back the way a mirror would, and steered by where on the shield it landed.
    const mirror = turnOf(b.turn, at);
    const bounce = (steer: number): void => {
      b.turn = (at + 32_768 + steer + 131_072) % 65_536;
      b.x = part(icos(at), rim - 64, TRIG_ONE);
      b.y = part(isin(at), rim - 64, TRIG_ONE);
    };
    if (p && saved) {
      bounce(clamp(part(mirror, 2, 5) - part(off, DEFLECT.steer, half), -14_000, 14_000));
      b.fast = Math.min(most, b.fast + DEFLECT.faster);
      b.by = seat;
      // Nobody's own doing when nobody is at the shield.
      b.hot = !onItsOwn(p) && Math.abs(off) <= part(half, DEFLECT.sweet, 100) ? 1 : 0;
      if (b.hot) b.fast = Math.max(b.fast, part(most, 3, 4));
      p.saves++;
      p.run++;
      p.hitAt = s.tick;
      happened(s, b.hot ? DEFLECT_EVENT.burn : DEFLECT_EVENT.save, seat, b.x, b.y);
      if (p.out && p.run >= DEFLECT.backAfter && s.at < DEFLECT.lastStretch) {
        Object.assign(p, { out: 0, lamps: 1, run: 0, safe: DEFLECT.safeTicks });
        happened(s, DEFLECT_EVENT.back, seat, b.x, b.y);
      }
      continue;
    }
    if (!p || p.out || p.safe) {
      // A sealed stretch, or nobody's.
      if (p) p.run = 0;
      bounce(clamp(mirror + chance(s, 2_000) - 1_000, -14_000, 14_000));
      happened(s, DEFLECT_EVENT.wall, seat, b.x, b.y);
      continue;
    }
    const by = b.by >= 0 && b.by !== seat ? s.seats[b.by] : null;
    if (by?.here) by.past++;
    Object.assign(p, { lamps: p.lamps - 1, run: 0, safe: DEFLECT.safeTicks });
    happened(s, DEFLECT_EVENT.past, seat, b.x, b.y, b.by);
    if (!p.lamps) {
      Object.assign(p, { out: 1, lasted: s.at });
      happened(s, DEFLECT_EVENT.out, seat, b.x, b.y);
    }
    if (b.hot && by?.here) {
      happened(s, DEFLECT_EVENT.take, b.by, b.x, b.y, seat);
      if (by.out) {
        Object.assign(by, { out: 0, lamps: 1, run: 0, safe: DEFLECT.safeTicks });
        happened(s, DEFLECT_EVENT.back, b.by, 0, 0);
      } else by.lamps = Math.min(DEFLECT.lamps, by.lamps + 1);
    }
    Object.assign(b, { wait: DEFLECT.againTicks, by: seat, hot: 0 });
  }
}

const LENGTH = DEFLECT.readyTicks + DEFLECT.runTicks + DEFLECT.cheerTicks;
export const deflect = partySim<DeflectState>({
  id: "deflect",
  rev: 1,
  runTicks: LENGTH,
  enterTicks: DEFLECT.readyTicks + DEFLECT.lastStretch,
  init: (seed) => ({ tick: 0, rng: seed | 0, n: 2, seats: emptySeats(), events: [], part: 0, at: 0, balls: [], cuts: 2 }),
  step(prev, turn) {
    const { s, news } = partyTurn<Keeper, DeflectState>(prev, turn, fresh);
    s.balls = s.balls.map((b) => ({ ...b }));
    if (s.tick === 1) {
      const seats = shuffled(s, news.fresh);
      s.cuts = Math.max(3, seats.length);
      // The cut between two stretches is at the front, so nobody has their back to the sofa.
      seats.forEach((seat, i) => (s.seats[seat]!.spot = (16_384 + Math.floor((65_536 * (2 * i + 1)) / (2 * s.cuts))) % 65_536));
    } else if (news.fresh.length) {
      // A latecomer: the rim is cut again, in the same order.
      const seats = s.seats.flatMap((p, i) => (p ? [i] : [])).sort((a, b) => (news.fresh.includes(a) ? 1 : 0) - (news.fresh.includes(b) ? 1 : 0) || ((s.seats[a]!.spot - 16_384 + 65_536) % 65_536) - ((s.seats[b]!.spot - 16_384 + 65_536) % 65_536));
      s.cuts = Math.max(3, seats.length);
      seats.forEach((seat, i) => Object.assign(s.seats[seat]!, { spot: (16_384 + Math.floor((65_536 * (2 * i + 1)) / (2 * s.cuts))) % 65_536, safe: Math.max(s.seats[seat]!.safe, 90) }));
      for (const seat of news.fresh) s.seats[seat]!.lamps = 2;
    }
    for (const seat of news.back) s.seats[seat]!.safe = 90;
    s.at++;
    play(s);
    if (s.part === 0) {
      if (s.at >= DEFLECT.readyTicks) {
        Object.assign(s, { part: 1, at: 0 });
        happened(s, DEFLECT_EVENT.go, -1);
      }
      return s;
    }
    if (s.part === 2) return s;
    const all = s.seats.flatMap((p) => (p ? [p] : []));
    const left = all.filter((p) => p.here && !p.out).length;
    if (s.at >= DEFLECT.runTicks || (s.at > DEFLECT.lastStretch && left <= 1)) {
      const until = all.map((p) => (p.here && !p.out ? 1_000_000 + p.lamps : p.lasted));
      all.forEach((p, i) => (p.place = placeWorth(1 + until.filter((u) => u > until[i]!).length, all.length, 50)));
      Object.assign(s, { part: 2, at: 0, balls: [] });
      happened(s, DEFLECT_EVENT.end, -1);
    }
    return s;
  },
  isOver: (s) => s.part === 2 && s.at >= DEFLECT.cheerTicks,
  won: (s) => s.part === 2,
  marks: (s) => [s.part, s.balls.length, ...s.seats.map((p) => (p ? p.saves * 10 + p.lamps : -1))],
  parts(s, seat) {
    const p = s.seats[seat]!;
    return [
      { name: "Lamps left", points: p.lamps * 20, most: 60 },
      { name: "Lasting", points: p.place, most: 50 },
      { name: "Saves", points: Math.min(40, p.saves * 2), most: 40 },
      { name: "Past somebody", points: Math.min(50, p.past * 10), most: 50 },
    ];
  },
  sums: (s) => [
    s.tick, s.rng, s.n, s.part, s.at, s.cuts, ...s.balls.flatMap((b) => [b.x, b.y, b.turn, b.fast, b.by, b.hot, b.wait]),
    ...s.seats.flatMap((p) => (p ? [...padSums(p), p.spot, p.at, p.lamps, p.safe, p.saves, p.run, p.past, p.out, p.lasted, p.place] : [-1])),
  ],
});
