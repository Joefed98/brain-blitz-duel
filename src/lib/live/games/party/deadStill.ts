/**
 * Dead Still: hold to run for the diamond, let go to freeze. If the searchlight catches you moving, back you go. One player
 * turns the light, and whoever reaches the diamond takes it over, and everybody starts again (docs/live/party-games.md; signed:
 * docs/design/mockups-dec-2026/party-games, tv-round, `still`).
 *
 * Nobody keeps the light for ever: after a while it goes to whoever has the fewest points.
 */
import { chance, clamp, emptySeats, far, happened, newPad, onItsOwn, padSums, part, partySim, partyTurn, perSecond, seconds, shuffled, UNIT, wanted, type PartySeat, type PartyState } from "./kit";

export const STILL = {
  readyTicks: seconds(5),
  runTicks: seconds(78),
  cheerTicks: seconds(4.5),
  /** From the start line to the diamond. */
  long: 19 * UNIT,
  run: perSecond(3.7),
  /** Up to speed, and to a stop, a tick. */
  goes: perSecond(0.4),
  stops: perSecond(0.5),
  /** The light: how fast it can be turned, and how soon it is at that. */
  light: perSecond(8.2),
  lightGrip: 62,
  /** Moving in the light for this long in all, and you are caught. */
  seenTicks: 11,
  /** Knocked back: on the way to the start, then a breath. */
  backTicks: 50,
  redTicks: 40,
  /** The light in one pair of hands at the most this long, and the pause as it changes. */
  keepTicks: seconds(15),
  swapTicks: 70,
  diamondPoints: 30,
  catchPoints: 6,
} as const;
/** Half the yard's width, and the light's reach. */
export const yardOf = (n: number): number => Math.round((3.2 + 0.19 * Math.min(16, n)) * UNIT);
export const lightOf = (n: number): number => Math.round((1.7 + 0.075 * n) * UNIT);
export const STILL_EVENT = { caught: 1, diamond: 2, hands: 3, go: 4, end: 5 } as const;

export interface Creeper extends PartySeat {
  /** Along the yard, 0 at the start; and across it. */
  x: number;
  y: number;
  vx: number;
  seen: number;
  /** Ticks left of being sent back. */
  back: number;
  from: number;
  diamonds: number;
  catches: number;
  caught: number;
  /** The furthest they got, each run added up; and this run. */
  ground: number;
  best: number;
}
export interface StillState extends PartyState<Creeper> {
  part: 0 | 1 | 2;
  at: number;
  /** Who has the light, since when, and the pause as it changes. */
  keeper: number;
  since: number;
  swap: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  red: number;
  /** How far the furthest got, each run added up. */
  runs: number;
}
const fresh = (): Creeper => ({ ...newPad(), x: 0, y: 0, vx: 0, seen: 0, back: 0, from: 0, diamonds: 0, catches: 0, caught: 0, ground: 0, best: 0 });
export const pointsOf = (p: Creeper): number => p.diamonds * STILL.diamondPoints + p.catches * STILL.catchPoints;

function hands(s: StillState, to: number): void {
  const old = s.seats[s.keeper];
  if (old) Object.assign(old, { x: 0, vx: 0, seen: 0, back: 0 });
  Object.assign(s, { keeper: to, since: 0, swap: STILL.swapTicks, x: part(STILL.long, 1, 4), y: 0, vx: 0, vy: 0, red: 0 });
  s.runs += Math.max(0, ...s.seats.map((p) => (p ? p.best : 0)));
  // A new run: everybody from the line again, with what they had covered counted.
  for (const p of s.seats) {
    if (!p) continue;
    p.ground += (p.best + p.x) >> 1;
    Object.assign(p, { from: p.x, back: p.here && p.x > UNIT ? STILL.backTicks : 0, x: p.here && p.x > UNIT ? p.x : 0, vx: 0, seen: 0, best: 0 });
  }
  Object.assign(s.seats[to]!, { x: 0, back: 0 });
  happened(s, STILL_EVENT.hands, to, 0, 0, s.keeper);
}
/** Who has it next when nobody has earned it: the fewest points of those here, never the same hands again. */
function lowest(s: StillState): number {
  const can = shuffled(s, s.seats.flatMap((p, i) => (p?.here && i !== s.keeper && !onItsOwn(p) ? [i] : [])));
  return can.length ? can.reduce((a, b) => (pointsOf(s.seats[b]!) < pointsOf(s.seats[a]!) ? b : a)) : -1;
}

function yard(s: StillState): void {
  const keeper = s.seats[s.keeper];
  const reach = lightOf(s.n);
  const half = yardOf(s.n);
  if (s.swap) s.swap--;
  else if (keeper) {
    // Left alone, the light wanders up and down the yard.
    const roam = [part(STILL.light, (s.at >> 7) % 2 ? 1 : -1, 3), part(STILL.light, (s.at >> 6) % 2 ? 1 : -1, 5)] as const;
    const [gx, gy] = onItsOwn(keeper) ? roam : wanted(keeper, STILL.light);
    s.vx += part(gx - s.vx, STILL.lightGrip, 1_024);
    s.vy += part(gy - s.vy, STILL.lightGrip, 1_024);
    s.x = clamp(s.x + s.vx, 0, STILL.long);
    s.y = clamp(s.y + s.vy, -half, half);
  }
  if (s.red) s.red--;
  for (const [i, p] of s.seats.entries()) {
    if (!p?.here || i === s.keeper) continue;
    if (p.back) {
      p.back--;
      p.x = p.back > 14 ? part(p.from, p.back - 14, STILL.backTicks - 14) : 0;
      continue;
    }
    // On its own it goes a little at a time, when the light is elsewhere.
    const goes = onItsOwn(p) ? far(p.x - s.x, p.y - s.y) > 3 * reach && s.tick % 120 < 50 : p.held === 1;
    p.vx = clamp(p.vx + (goes ? STILL.goes : -STILL.stops), 0, STILL.run);
    p.x += p.vx;
    p.best = Math.max(p.best, p.x);
    const lit = !s.swap && far(p.x - s.x, p.y - s.y) < reach;
    if (!lit) p.seen = Math.max(0, p.seen - 1);
    else if (p.vx > perSecond(0.5) && ++p.seen >= STILL.seenTicks) {
      Object.assign(p, { back: STILL.backTicks, from: p.x, vx: 0, seen: 0, caught: p.caught + 1 });
      if (keeper) keeper.catches++;
      s.red = STILL.redTicks;
      happened(s, STILL_EVENT.caught, i, p.x, p.y, s.keeper);
      continue;
    }
    if (p.x >= STILL.long) {
      p.diamonds++;
      happened(s, STILL_EVENT.diamond, i, p.x, p.y, s.keeper);
      hands(s, i);
      return;
    }
  }
  if (++s.since > STILL.keepTicks || !keeper?.here || (onItsOwn(keeper) && s.since > 180)) {
    const to = lowest(s);
    if (to >= 0) hands(s, to);
    else s.since = 0;
  }
}

const LENGTH = STILL.readyTicks + STILL.runTicks + STILL.cheerTicks;
export const deadStill = partySim<StillState>({
  id: "deadstill",
  rev: 1,
  runTicks: LENGTH,
  enterTicks: LENGTH - seconds(20),
  init: (seed) => ({ tick: 0, rng: seed | 0, n: 2, seats: emptySeats(), events: [], part: 0, at: 0, keeper: -1, since: 0, swap: 0, x: part(STILL.long, 1, 2), y: 0, vx: 0, vy: 0, red: 0, runs: 0 }),
  step(prev, turn) {
    const { s, news } = partyTurn<Creeper, StillState>(prev, turn, fresh);
    if (s.tick === 1) {
      const seats = shuffled(s, news.fresh);
      const half = yardOf(s.n);
      seats.forEach((seat, i) => (s.seats[seat]!.y = part(half, 90 * (2 * i + 1 - seats.length), 100 * seats.length)));
      s.keeper = seats[0]!;
    } else for (const seat of news.fresh) s.seats[seat]!.y = chance(s, 2 * yardOf(s.n)) - yardOf(s.n);
    for (const seat of news.back) Object.assign(s.seats[seat]!, { vx: 0, seen: 0 });
    s.at++;
    if (s.part === 0) {
      if (s.at >= STILL.readyTicks) {
        Object.assign(s, { part: 1, at: 0 });
        happened(s, STILL_EVENT.go, -1);
      }
      return s;
    }
    if (s.part === 2) return s;
    yard(s);
    if (s.at >= STILL.runTicks) {
      s.runs += Math.max(0, ...s.seats.map((p) => (p ? p.best : 0)));
      for (const p of s.seats) if (p) Object.assign(p, { vx: 0, ground: p.ground + p.best, best: 0 });
      Object.assign(s, { part: 2, at: 0 });
      happened(s, STILL_EVENT.end, -1);
    }
    return s;
  },
  isOver: (s) => s.part === 2 && s.at >= STILL.cheerTicks,
  won: (s) => s.part === 2,
  marks: (s) => [s.part, s.keeper, ...s.seats.map((p) => (p ? p.diamonds * 100 + p.catches : -1))],
  parts(s, seat) {
    const p = s.seats[seat]!;
    return [
      { name: "Diamonds", points: Math.min(90, p.diamonds * STILL.diamondPoints), most: 90 },
      { name: "Caught", points: Math.min(48, p.catches * STILL.catchPoints), most: 48 },
      { name: "Ground covered", points: Math.min(62, part(62, p.ground + p.best, Math.max(STILL.long, s.runs))), most: 62 },
    ];
  },
  sums: (s) => [
    s.tick, s.rng, s.n, s.part, s.at, s.keeper, s.since, s.swap, s.x, s.y, s.vx, s.vy, s.red, s.runs,
    ...s.seats.flatMap((p) => (p ? [...padSums(p), p.x, p.y, p.vx, p.seen, p.back, p.from, p.diamonds, p.catches, p.caught, p.ground, p.best] : [-1])),
  ],
});
