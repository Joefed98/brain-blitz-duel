/**
 * Ring Out: hold, let go, and you go through somebody. A longer hold shoves harder, and all that while you are slow and everybody
 * can see it coming. The floor falls away in red plates from the outside in; whoever goes over is back in four seconds, until only
 * the middle is left and off is off (docs/live/party-games.md; signed: docs/design/mockups-dec-2026/party-games, tv-round, `ring`).
 *
 * Nobody can walk off the edge: a player goes over because they were shoved, missed a shove of their own, or stood on red.
 */
import { iatan2, icos, isin, TRIG_ONE } from "@/lib/arcade/trig";
import { along, chance, edgeApart, emptySeats, far, happened, newPad, onItsOwn, padSums, part, partySim, partyTurn, perSecond, placeWorth, seconds, shuffled, turnOf, UNIT, wanted, within, type PartySeat, type PartyState } from "./kit";

export const RING = {
  readyTicks: seconds(4),
  /** The first red plates, and how often the next pair: the outer ring, then the inner. */
  firstTicks: seconds(16),
  outerTicks: seconds(4.4),
  innerTicks: seconds(4),
  warnTicks: 156,
  /** The last stand on the middle, and how much of it is left at the end, per cent. */
  standTicks: seconds(20),
  standLeft: 42,
  cheerTicks: seconds(4.5),
  wedges: 12,
  run: perSecond(5.6),
  grip: 150,
  /** Winding up: this slow (per cent), and full after this long. */
  slow: 34,
  chargeTicks: 52,
  /** A shove: how fast and how long it carries, with nothing held and with a full one. */
  dash: [perSecond(10), perSecond(21)] as const,
  dashTicks: [11, 17] as const,
  againTicks: 48,
  /** What it does to whoever it meets: the speed they leave at, and how long before they have their feet again. */
  knock: [perSecond(4.5), perSecond(16)] as const,
  reelTicks: [24, 46] as const,
  slide: 18,
  body: Math.round(0.66 * UNIT),
  /** Two who shove each other this close together in time clash, and both fly. */
  clashTicks: 9,
  /** A shove leans this far toward whoever is nearly in front, 65,536ths of a turn. */
  aim: 2_600,
  aimReach: Math.round(6 * UNIT),
  blameTicks: 200,
  backTicks: seconds(4),
  safeTicks: 80,
  push: 6,
} as const;

export const ringRadius = (n: number): number => Math.round((5.7 + 0.33 * Math.min(16, n)) * UNIT);
/** The middle's edge and the inner ring's, per cent of the whole. */
export const RING_EDGES = [43, 72] as const;
export const RING_PLATES = RING.wedges * 2;
/** When each pair starts to glow, ticks into the fight: six outer pairs, then six inner. */
export const pairAt = (i: number): number => RING.firstTicks + (i < 6 ? i * RING.outerTicks : 6 * RING.outerTicks + (i - 6) * RING.innerTicks);
/** When the last plates have gone, and the last stand begins. */
export const STAND_AT = pairAt(11) + RING.warnTicks;
export const RING_EVENT = { shove: 1, hit: 2, clash: 3, over: 4, plate: 5, back: 6, go: 7, stand: 8, end: 9, credit: 10 } as const;

export interface Shover extends PartySeat {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Which way they face. */
  face: number;
  /** Ticks held so far. */
  charge: number;
  /** A shove under way: ticks left, and how hard it was, 0 to 100. */
  dash: number;
  power: number;
  wait: number;
  reel: number;
  /** Ticks until they are back on the floor; 0 on it. */
  out: number;
  /** Nobody can shove them yet. */
  safe: number;
  /** Who shoved them last, and when. */
  by: number;
  byAt: number;
  /** When they went in the last stand; 0 while they are in it. */
  last: number;
  pushes: number;
  /** Points for pushes, ticks on the floor, and the last stand's points. */
  points: number;
  floor: number;
  place: number;
}
export interface RingState extends PartyState<Shover> {
  /** 0 ready, 1 the fight, 2 the last stand, 3 the cheer. */
  part: 0 | 1 | 2 | 3;
  at: number;
  /** Outer plates 12 to 23, inner 0 to 11: 0 there, 1 glowing red, 2 gone. */
  plates: number[];
  /** The pairs in the order they go, each by its first plate. */
  order: number[];
  /** Whoever has the most pushes, alone: worth double. -1 for nobody. */
  crown: number;
  /** How long the last stand went on: the middle stays as it was left. */
  stood: number;
}

const fresh = (): Shover => ({ ...newPad(), x: 0, y: 0, vx: 0, vy: 0, face: 16_384, charge: 0, dash: 0, power: 0, wait: 0, reel: 0, out: 0, safe: 0, by: -1, byAt: -9_999, last: 0, pushes: 0, points: 0, floor: 0, place: 0 });

/** The middle's radius now: whole until the last stand, which wears it down. */
export function middleOf(s: RingState): number {
  const whole = part(ringRadius(s.n), RING_EDGES[0], 100);
  return s.part < 2 ? whole : part(whole, 100 * RING.standTicks - (100 - RING.standLeft) * Math.min(s.part === 2 ? s.at : s.stood, RING.standTicks), 100 * RING.standTicks);
}
/** The plate at a place: -1 the middle, -2 off the edge of everything. */
export function plateAt(s: RingState, x: number, y: number): number {
  const out = far(x, y);
  const R = ringRadius(s.n);
  if (out <= middleOf(s)) return -1;
  if (out > R || s.part >= 2) return -2;
  const wedge = (((iatan2(y, x) + 65_536) % 65_536) * RING.wedges) >> 16;
  return (out * 100 > R * RING_EDGES[1] ? RING.wedges : 0) + wedge;
}
export const isFloor = (s: RingState, x: number, y: number): boolean => {
  const plate = plateAt(s, x, y);
  return plate === -1 || (plate >= 0 && s.plates[plate]! < 2);
};
const between = ([a, b]: readonly [number, number], power: number): number => a + part(b - a, power, 100);

function place(s: RingState, seat: number, at: readonly [number, number]): void {
  Object.assign(s.seats[seat]!, { x: at[0], y: at[1], vx: 0, vy: 0, charge: 0, dash: 0, reel: 0, wait: 0, out: 0, by: -1, byAt: -9_999 });
}
const onRing = (angle: number, out: number): [number, number] => [part(icos(angle & 65_535), out, TRIG_ONE), part(isin(angle & 65_535), out, TRIG_ONE)];

/** Back on the floor: in the middle, as far from everybody as there is. */
function comeBack(s: RingState, seat: number): void {
  const turn = chance(s, 65_536);
  const others = s.seats.flatMap((p, i) => (p?.here && !p.out && i !== seat ? [p] : []));
  const spots = Array.from({ length: 10 }, (_, i) => onRing(turn + i * 6_553, part(middleOf(s), i % 2 ? 72 : 38, 100)));
  const room = (spot: readonly [number, number]): number => Math.min(1e9, ...others.map((p) => far(p.x - spot[0], p.y - spot[1])));
  place(s, seat, spots.reduce((a, b) => (room(b) > room(a) ? b : a)));
  s.seats[seat]!.safe = RING.safeTicks;
  happened(s, RING_EVENT.back, seat, s.seats[seat]!.x, s.seats[seat]!.y);
}
function setOut(s: RingState): void {
  const seats = shuffled(s, s.seats.flatMap((p, i) => (p?.here ? [i] : [])));
  const turn = chance(s, 65_536);
  seats.forEach((seat, i) => {
    place(s, seat, onRing(turn + Math.floor((65_536 * i) / seats.length), part(ringRadius(s.n), seats.length > 9 && i % 2 ? 38 : 64, 100)));
    s.seats[seat]!.face = (iatan2(-s.seats[seat]!.y, -s.seats[seat]!.x) + 65_536) % 65_536;
  });
}

function goesOver(s: RingState, seat: number): void {
  const p = s.seats[seat]!;
  const by = s.tick - p.byAt <= RING.blameTicks ? p.by : -1;
  happened(s, RING_EVENT.over, seat, p.x, p.y, by);
  if (by >= 0 && s.seats[by]) {
    const q = s.seats[by]!;
    q.pushes++;
    q.points = Math.min(90, q.points + RING.push * (s.crown === seat ? 2 : 1));
    happened(s, RING_EVENT.credit, by, p.x, p.y, s.crown === seat ? 2 : 1);
  }
  // The crown goes to whoever has pushed the most, alone.
  const most = Math.max(...s.seats.map((q) => (q?.here ? q.pushes : 0)));
  const first = s.seats.flatMap((q, i) => (q?.here && q.pushes === most ? [i] : []));
  s.crown = most > 1 && first.length === 1 ? first[0]! : -1;
  Object.assign(p, { out: s.part === 2 ? 1 : RING.backTicks, last: s.part === 2 ? Math.max(1, s.at) : 0, charge: 0, dash: 0, reel: 0, held: 0 });
}

/** Lets go: a shove the way they push the stick, or face, leaning toward whoever is nearly there. */
function letGo(s: RingState, seat: number): void {
  const p = s.seats[seat]!;
  p.power = Math.min(100, part(100, p.charge, RING.chargeTicks));
  p.charge = 0;
  let best = RING.aimReach;
  let lean = 0;
  s.seats.forEach((q, i) => {
    if (!q?.here || q.out || i === seat) return;
    const gap = far(q.x - p.x, q.y - p.y);
    const off = turnOf(p.face, iatan2(q.y + q.vy * 6 - p.y, q.x + q.vx * 6 - p.x));
    if (gap < best && Math.abs(off) < RING.aim) [best, lean] = [gap, off];
  });
  p.face = (p.face + lean + 65_536) % 65_536;
  p.dash = between(RING.dashTicks, p.power);
  p.wait = RING.againTicks;
  [p.vx, p.vy] = onRing(p.face, between(RING.dash, p.power));
  happened(s, RING_EVENT.shove, seat, p.x, p.y, p.power);
}

function fight(s: RingState, released: readonly boolean[], pressed: readonly boolean[]): void {
  const on = s.seats.flatMap((p, i) => (p?.here && !p.out ? [i] : []));
  for (const i of on) {
    const p = s.seats[i]!;
    p.floor++;
    if (p.wait) p.wait--;
    if (p.safe) p.safe--;
    if (p.reel) {
      p.reel--;
      p.charge = 0;
      p.vx -= part(p.vx, 1, RING.slide);
      p.vy -= part(p.vy, 1, RING.slide);
    } else if (p.dash) {
      if (--p.dash === 0) [p.vx, p.vy] = [part(p.vx, 1, 4), part(p.vy, 1, 4)];
    } else {
      // On its own it only walks away from the edge.
      const [gx, gy] = onItsOwn(p) ? within(-p.x, -p.y, part(RING.run, 4, 10)) : wanted(p, p.charge ? part(RING.run, RING.slow, 100) : RING.run);
      if (gx || gy) p.face = (iatan2(gy, gx) + 65_536) % 65_536;
      p.vx += part(gx - p.vx, RING.grip, 1024);
      p.vy += part(gy - p.vy, RING.grip, 1024);
      if (p.held && !p.wait) p.charge = Math.min(RING.chargeTicks, p.charge + 1);
      // A tap is a small shove; let go while it is not ready yet, and nothing is lost but the press.
      if (released[i] && p.charge) letGo(s, i);
      else if (!p.held && !(pressed[i] && !p.wait)) p.charge = 0;
    }
  }
  const before = on.map((i) => [s.seats[i]!.vx, s.seats[i]!.vy, s.seats[i]!.dash] as const);
  for (const i of on) {
    const p = s.seats[i]!;
    const [nx, ny] = [p.x + p.vx, p.y + p.vy];
    if (p.dash || p.reel || isFloor(s, nx, ny) || !isFloor(s, p.x, p.y)) [p.x, p.y] = [nx, ny];
    // Nobody walks off: along the edge, if there is a way along it.
    else if (isFloor(s, nx, p.y)) [p.x, p.vy] = [nx, 0];
    else if (isFloor(s, p.x, ny)) [p.y, p.vx] = [ny, 0];
    else [p.vx, p.vy] = [0, 0];
  }
  // Shoves land.
  on.forEach((i, a) => {
    const p = s.seats[i]!;
    if (!before[a]![2] || p.reel) return;
    on.forEach((j, b) => {
      if (i === j) return;
      const q = s.seats[j]!;
      if (q.safe || q.reel > 20) return;
      const [dx, dy] = [q.x - p.x, q.y - p.y];
      const gap = far(dx, dy);
      if (gap > 2 * RING.body + part(far(p.vx, p.vy), 1, 2)) return;
      const [pvx, pvy] = before[a]!;
      if (pvx * dx + pvy * dy <= 0) return;
      const [nx, ny] = along(dx, dy, 1024);
      const meets = before[b]![2] > 0 && before[b]![0] * dx + before[b]![1] * dy < 0;
      const power = between(RING.knock, p.power);
      if (meets || (q.dash && RING.dashTicks[1] - q.dash < RING.clashTicks && before[b]![0] * dx + before[b]![1] * dy < 0)) {
        // Both were at it: both fly, as hard as the other meant it.
        if (i > j) return;
        const back = between(RING.knock, q.power);
        Object.assign(q, { vx: part(nx, power, 1024), vy: part(ny, power, 1024), dash: 0, reel: between(RING.reelTicks, p.power), by: i, byAt: s.tick });
        Object.assign(p, { vx: -part(nx, back, 1024), vy: -part(ny, back, 1024), dash: 0, reel: between(RING.reelTicks, q.power), by: j, byAt: s.tick });
        happened(s, RING_EVENT.clash, i, part(p.x + q.x, 1, 2), part(p.y + q.y, 1, 2), j);
        return;
      }
      // Mostly the way the shove was going, so it can be aimed.
      const [gx, gy] = along(part(pvx, 1024, Math.max(1, far(pvx, pvy))) * 2 + nx, part(pvy, 1024, Math.max(1, far(pvx, pvy))) * 2 + ny, power);
      Object.assign(q, { vx: gx, vy: gy, dash: 0, charge: 0, reel: between(RING.reelTicks, p.power), by: i, byAt: s.tick });
      Object.assign(p, { vx: part(p.vx, 1, 6), vy: part(p.vy, 1, 6), dash: 0 });
      happened(s, RING_EVENT.hit, j, q.x, q.y, p.power);
    });
  });
  const standing = on.map((i) => s.seats[i]!).filter((p) => !p.dash && !p.reel);
  const held = standing.map((p) => [p.x, p.y] as const);
  edgeApart(standing, 2 * RING.body, 3);
  // Edging apart never edges anybody off.
  standing.forEach((p, k) => !isFloor(s, p.x, p.y) && isFloor(s, ...held[k]!) && ([p.x, p.y] = held[k]!));
  for (const i of on) if (!s.seats[i]!.dash && !isFloor(s, s.seats[i]!.x, s.seats[i]!.y)) goesOver(s, i);
}

const FIGHT = STAND_AT;
const LENGTH = RING.readyTicks + FIGHT + RING.standTicks + RING.cheerTicks;
export const ringOut = partySim<RingState>({
  id: "ringout",
  rev: 1,
  runTicks: LENGTH,
  enterTicks: RING.readyTicks + STAND_AT,
  init: (seed) => ({ tick: 0, rng: seed | 0, n: 2, seats: emptySeats(), events: [], part: 0, at: 0, plates: Array<number>(RING_PLATES).fill(0), order: [], crown: -1, stood: 0 }),
  step(prev, turn) {
    const { s, news } = partyTurn<Shover, RingState>(prev, turn, fresh);
    if (s.tick === 1) {
      setOut(s);
      const pairs = [0, 1, 2, 3, 4, 5];
      s.order = [...shuffled(s, pairs).map((k) => RING.wedges + k), ...shuffled(s, pairs)];
    } else for (const seat of [...news.fresh, ...news.back]) Object.assign(s.seats[seat]!, s.part < 2 ? { out: 30, last: 0 } : { out: 1, last: s.seats[seat]!.last || Math.max(1, s.part === 2 ? s.at : 1) });
    for (const seat of news.gone) Object.assign(s.seats[seat]!, { out: 1, charge: 0, dash: 0, ...(s.part === 2 && !s.seats[seat]!.last ? { last: Math.max(1, s.at) } : {}) });
    s.at++;
    if (s.part === 0) {
      for (const p of s.seats) if (p) p.charge = p.held ? Math.min(RING.chargeTicks, p.charge + 1) : 0;
      if (s.at >= RING.readyTicks) {
        for (const p of s.seats) if (p) p.charge = 0;
        Object.assign(s, { part: 1, at: 0 });
        happened(s, RING_EVENT.go, -1);
      }
      return s;
    }
    if (s.part === 1) {
      s.order.forEach((first, i) => {
        const since = s.at - pairAt(i);
        if (since !== 0 && since !== RING.warnTicks) return;
        s.plates = s.plates.map((v, k) => (k === first || k === first + 6 ? (since ? 2 : 1) : v));
        happened(s, RING_EVENT.plate, -1, 0, 0, first + (since ? 100 : 0));
      });
      s.seats.forEach((p, i) => p?.here && p.out && --p.out === 0 && comeBack(s, i));
      fight(s, news.released, news.pressed);
      if (s.at >= STAND_AT) {
        // Everybody is in the last stand, whoever was waiting too.
        Object.assign(s, { part: 2, at: 0 });
        s.seats.forEach((p, i) => p?.here && p.out && comeBack(s, i));
        happened(s, RING_EVENT.stand, -1);
      }
      return s;
    }
    if (s.part === 2) {
      fight(s, news.released, news.pressed);
      const left = s.seats.filter((p) => p?.here && !p.out).length;
      if (left <= 1 || s.at >= RING.standTicks) {
        const all = s.seats.flatMap((p) => (p && (p.last || !p.out) ? [p] : []));
        const until = all.map((p) => p.last || RING.standTicks + 1);
        all.forEach((p, i) => (p.place = placeWorth(1 + until.filter((u) => u > until[i]!).length, all.length, 50)));
        Object.assign(s, { part: 3, at: 0, stood: s.at });
        for (const p of s.seats) if (p) Object.assign(p, { vx: 0, vy: 0, dash: 0, charge: 0, reel: 0 });
        happened(s, RING_EVENT.end, -1);
      }
    }
    return s;
  },
  isOver: (s) => s.part === 3 && s.at >= RING.cheerTicks,
  won: (s) => s.part === 3,
  marks: (s) => [s.part, s.crown, ...s.seats.map((p) => (p ? p.pushes * 1000 + p.last : -1))],
  parts(s, seat) {
    const p = s.seats[seat]!;
    return [
      { name: "Pushes", points: p.points, most: 90 },
      { name: "On the floor", points: Math.min(60, part(60, p.floor, STAND_AT - RING.safeTicks)), most: 60 },
      { name: "Last stand", points: p.place, most: 50 },
    ];
  },
  sums: (s) => [
    s.tick, s.rng, s.n, s.part, s.at, s.crown, s.stood, ...s.plates, ...s.order,
    ...s.seats.flatMap((p) => (p ? [...padSums(p), p.x, p.y, p.vx, p.vy, p.face, p.charge, p.dash, p.power, p.wait, p.reel, p.out, p.safe, p.by, p.byAt, p.last, p.pushes, p.points, p.floor, p.place] : [-1])),
  ],
});
