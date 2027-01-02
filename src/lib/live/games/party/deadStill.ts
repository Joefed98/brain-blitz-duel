/**
 * Dead Still: hold to run for the diamond, let go to freeze. If the searchlight catches you moving, back you go. One player
 * turns the light, and whoever reaches the diamond takes it over, and everybody starts again (docs/live/party-games.md; signed:
 * docs/design/mockups-dec-2026/party-games, tv-round, `still`).
 *
 * Nobody keeps the light for ever: after a while it goes to whoever has the fewest points. Each run, whoever is further behind
 * starts further up the yard, and before the train goes the leader is put on the light, with the diamond worth two: so nobody is ever
 * out of it. Still running when the light touches you, and stopped before it has you, is worth something by itself: that is what
 * there is to be good at.
 */
import { chance, clamp, emptySeats, far, happened, newPad, onItsOwn, padSums, part, partySim, partyTurn, perSecond, seconds, shuffled, UNIT, wanted, type PartyPart, type PartySeat, type PartyState } from "./kit";

export const STILL = {
  readyTicks: seconds(5),
  runTicks: seconds(78),
  cheerTicks: seconds(4.5),
  /** From the start line to the diamond. */
  long: 19 * UNIT,
  /** With more to catch, everybody is slower: the light has to have a chance. */
  run: [perSecond(3.7), perSecond(3.2)] as const,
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
  keepTicks: seconds(12),
  swapTicks: 70,
  diamondPoints: 20,
  /** Whoever is furthest behind the leader starts this much further up, if it is by this many points; the rest in between. */
  aheadMost: 8 * UNIT,
  aheadFor: 48,
  /** From here the leader has the light until somebody takes it, and the diamond is worth two. */
  lastAt: seconds(54),
  /** Running when the light touched them, and stopped in it this long: a close one. The light has to leave before the next. */
  closeHold: 10,
  closePoints: 5,
  catchPoints: 6,
} as const;
export const runOf = (n: number): number => STILL.run[0] - part(STILL.run[0] - STILL.run[1], Math.min(16, n) - 3, 13);
/** Half the yard's width, and the light's reach. */
export const yardOf = (n: number): number => Math.round((3.2 + 0.19 * Math.min(16, n)) * UNIT);
export const lightOf = (n: number): number => Math.round((1.5 + 0.14 * n) * UNIT);
export const STILL_EVENT = { caught: 1, diamond: 2, hands: 3, go: 4, end: 5, close: 6, last: 7 } as const;

export interface Creeper extends PartySeat {
  /** Along the yard, 0 at the start; and across it. */
  x: number;
  y: number;
  vx: number;
  seen: number;
  /** Ticks left of being sent back. */
  back: number;
  from: number;
  /** Where this run started for them. */
  start: number;
  diamonds: number;
  catches: number;
  caught: number;
  /** The furthest they got, each run added up; and this run. */
  ground: number;
  best: number;
  /** Ticks stopped in the light, -1 once it has counted or can't; and how many close ones. */
  frozen: number;
  close: number;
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
const fresh = (): Creeper => ({ ...newPad(), x: 0, y: 0, vx: 0, seen: 0, back: 0, from: 0, start: 0, diamonds: 0, catches: 0, caught: 0, ground: 0, best: 0, frozen: 0, close: 0 });
export const pointsOf = (p: Creeper): number => p.diamonds * STILL.diamondPoints + p.catches * STILL.catchPoints + p.close * STILL.closePoints;

/** How far up the yard somebody has been this run, if they have gone at all. */
const covered = (p: Creeper): number => (p.best > p.start ? p.best : 0);
const furthest = (s: StillState): number => Math.max(0, ...s.seats.map((p) => (p ? covered(p) : 0)));
export const worthNow = (s: StillState): number => (s.at >= STILL.lastAt ? 2 : 1);

function hands(s: StillState, to: number): void {
  const old = to === s.keeper ? null : s.seats[s.keeper];
  if (old) Object.assign(old, { x: 0, vx: 0, seen: 0, back: 0 });
  Object.assign(s, { keeper: to, since: 0, swap: STILL.swapTicks, x: part(STILL.long, 1, 4), y: 0, vx: 0, vy: 0, red: 0 });
  s.runs += furthest(s);
  // A new run, with what they had covered counted: whoever is further behind starts further up.
  const most = Math.max(...s.seats.map((p) => (p ? pointsOf(p) : 0)));
  const gap = Math.max(STILL.aheadFor, ...s.seats.map((p) => (p?.here ? most - pointsOf(p) : 0)));
  for (const p of s.seats) {
    if (!p) continue;
    p.ground += (covered(p) + (p.x > p.start ? p.x : 0)) >> 1;
    const start = Math.min(STILL.aheadMost, part(STILL.aheadMost, most - pointsOf(p), gap));
    Object.assign(p, { from: p.x, back: p.here ? STILL.backTicks : 0, start, vx: 0, seen: 0, best: start, frozen: 0 });
  }
  Object.assign(s.seats[to]!, { x: 0, start: 0, best: 0, back: 0 });
  happened(s, STILL_EVENT.hands, to, 0, 0, s.keeper);
}
function partsOf(s: StillState, seat: number): PartyPart[] {
  const p = s.seats[seat]!;
  return [
    { name: "Diamonds", points: Math.min(80, p.diamonds * STILL.diamondPoints), most: 80 },
    { name: "Caught", points: Math.min(48, p.catches * STILL.catchPoints), most: 48 },
    { name: "Close ones", points: Math.min(40, p.close * STILL.closePoints), most: 40 },
    { name: "Ground covered", points: Math.min(32, part(32, p.ground + covered(p), Math.max(STILL.long, s.runs))), most: 32 },
  ];
}
const totalOf = (s: StillState, seat: number): number => partsOf(s, seat).reduce((sum, p) => sum + p.points, 0);
/** Who has it next when nobody has earned it: the fewest points of those here, never the same hands again. At the last, the most. */
function nextHands(s: StillState, last = false): number {
  const can = shuffled(s, s.seats.flatMap((p, i) => (p?.here && (last || i !== s.keeper) && !onItsOwn(p) ? [i] : [])));
  const worth = (i: number): number => (last ? -totalOf(s, i) : pointsOf(s.seats[i]!));
  return can.length ? can.reduce((a, b) => (worth(b) < worth(a) ? b : a)) : -1;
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
      p.x = p.back > 14 ? p.start + part(p.from - p.start, p.back - 14, STILL.backTicks - 14) : p.start;
      continue;
    }
    // On its own it goes a little at a time, when the light is elsewhere.
    const goes = onItsOwn(p) ? far(p.x - s.x, p.y - s.y) > 3 * reach && s.tick % 120 < 50 : p.held === 1;
    p.vx = clamp(p.vx + (goes ? STILL.goes : -STILL.stops), 0, runOf(s.n));
    p.x += p.vx;
    p.best = Math.max(p.best, p.x);
    const lit = !s.swap && far(p.x - s.x, p.y - s.y) < reach;
    if (!lit) p.frozen = 0;
    else if (p.frozen >= 0) {
      // Already standing when it came: nothing to be proud of.
      if (!p.frozen && !p.seen && p.vx === 0) p.frozen = -1;
      else if (p.vx === 0 && ++p.frozen >= STILL.closeHold) {
        p.frozen = -1;
        if (!onItsOwn(p)) {
          p.close++;
          happened(s, STILL_EVENT.close, i, p.x, p.y, s.keeper);
        }
      }
    }
    if (!lit) p.seen = Math.max(0, p.seen - 1);
    else if (p.vx > perSecond(0.5) && ++p.seen >= STILL.seenTicks) {
      Object.assign(p, { back: STILL.backTicks, from: p.x, vx: 0, seen: 0, frozen: 0, caught: p.caught + 1 });
      if (keeper) keeper.catches++;
      s.red = STILL.redTicks;
      happened(s, STILL_EVENT.caught, i, p.x, p.y, s.keeper);
      continue;
    }
    if (p.x >= STILL.long) {
      p.diamonds += worthNow(s);
      happened(s, STILL_EVENT.diamond, i, p.x, p.y, s.keeper);
      hands(s, i);
      return;
    }
  }
  if ((++s.since > STILL.keepTicks && s.at < STILL.lastAt) || !keeper?.here || (onItsOwn(keeper) && s.since > 180)) {
    const to = nextHands(s);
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
    if (s.at === STILL.lastAt) {
      const to = nextHands(s, true);
      if (to >= 0) hands(s, to);
      happened(s, STILL_EVENT.last, to);
    }
    if (s.at >= STILL.runTicks) {
      s.runs += furthest(s);
      for (const p of s.seats) if (p) Object.assign(p, { vx: 0, ground: p.ground + covered(p), best: 0, start: 0 });
      Object.assign(s, { part: 2, at: 0 });
      happened(s, STILL_EVENT.end, -1);
    }
    return s;
  },
  isOver: (s) => s.part === 2 && s.at >= STILL.cheerTicks,
  won: (s) => s.part === 2,
  marks: (s) => [s.part, s.keeper, ...s.seats.map((p) => (p ? p.diamonds * 100 + p.catches : -1))],
  parts: partsOf,
  sums: (s) => [
    s.tick, s.rng, s.n, s.part, s.at, s.keeper, s.since, s.swap, s.x, s.y, s.vx, s.vy, s.red, s.runs,
    ...s.seats.flatMap((p) => (p ? [...padSums(p), p.x, p.y, p.vx, p.seen, p.back, p.from, p.start, p.diamonds, p.catches, p.caught, p.ground, p.best, p.frozen, p.close] : [-1])),
  ],
});
