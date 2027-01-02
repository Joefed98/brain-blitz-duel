/**
 * Join the Storm: get off the red before the bolt lands on it. Whoever is struck goes up on a cloud and aims the next strikes;
 * hit somebody and the two of you swap places. It ends with one last strike, on all of the roof but one dry spot
 * (docs/live/party-games.md; signed: docs/design/mockups-dec-2026/party-games, tv-round, `storm`).
 *
 * Being out is the best seat: nobody sits and waits, and whoever is last has the biggest say in who is next.
 */
import { chance, clamp, edgeApart, emptySeats, far, happened, newPad, onItsOwn, padSums, part, partySim, partyTurn, perSecond, seconds, shuffled, steer, UNIT, wanted, within, type PartySeat, type PartyState } from "./kit";

export const STORM = {
  readyTicks: seconds(4),
  runTicks: seconds(62),
  /** The last strike: everybody comes down, then this long to reach the dry spot. */
  lastTicks: seconds(4.6),
  cheerTicks: seconds(4.5),
  run: perSecond(6.4),
  grip: 190,
  body: Math.round(0.62 * UNIT),
  /** Warning before the sky's own bolts, at the start and at the end, and the gap between them. */
  warn: [86, 58] as const,
  gap: [84, 44] as const,
  /** A player's bolt: its warning, how wide, and the wait for the next. */
  ownWarn: 44,
  ownRadius: Math.round(1.65 * UNIT),
  reload: 84,
  aimRun: perSecond(9.5),
  /** Nobody is up for longer than this. */
  upTicks: seconds(13),
  safeTicks: 75,
  stoneTicks: 120,
  stoneReach: Math.round(1.05 * UNIT),
  stonePoints: 3,
  hitPoints: 7,
} as const;

/** Half the roof's width and depth. */
export const roofOf = (n: number): [number, number] => {
  const w = Math.round((6.4 + 0.36 * Math.min(16, n)) * UNIT);
  return [w, part(w, 54, 100)];
};
export const dryRadius = (n: number): number => Math.round((1.25 + 0.085 * n) * UNIT);
export const STORM_EVENT = { bolt: 1, struck: 2, swap: 3, stone: 4, last: 5, go: 6, end: 7, down: 8 } as const;

/** A warning on the roof: a round one, or a strip right across it. `by` the seat that called it, or -1 for the sky. */
export interface Strike {
  strip: 0 | 1;
  x: number;
  y: number;
  r: number;
  /** The tick it lands on, and the tick it was called. */
  at: number;
  from: number;
  by: number;
}
export interface Dodger extends PartySeat {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Ticks up on a cloud so far; 0 on the roof. */
  up: number;
  /** Which cloud place is theirs. */
  cloud: number;
  /** Their mark on the roof. */
  ax: number;
  ay: number;
  wait: number;
  safe: number;
  roof: number;
  stones: number;
  hits: number;
  dry: number;
  struck: number;
}
export interface StormState extends PartyState<Dodger> {
  /** 0 ready, 1 the storm, 2 the last strike, 3 the cheer. */
  part: 0 | 1 | 2 | 3;
  at: number;
  strikes: Strike[];
  stones: { x: number; y: number }[];
  /** The next bolt of the sky's own, in ticks. */
  next: number;
  /** The dry spot. */
  dx: number;
  dy: number;
}

const fresh = (): Dodger => ({ ...newPad(), x: 0, y: 0, vx: 0, vy: 0, up: 0, cloud: 0, ax: 0, ay: 0, wait: 0, safe: 0, roof: 0, stones: 0, hits: 0, dry: 0, struck: 0 });
const ease = ([a, b]: readonly [number, number], s: StormState): number => a + part(b - a, Math.min(s.at, STORM.runTicks), STORM.runTicks);
const spot = (s: StormState, inset: number): [number, number] => {
  const [w, d] = roofOf(s.n);
  return [chance(s, 2 * (w - inset)) - (w - inset), chance(s, 2 * (d - inset)) - (d - inset)];
};
export const inStrike = (k: Strike, x: number, y: number): boolean => (k.strip ? Math.abs(x - k.x) < k.r : far(x - k.x, y - k.y) < k.r);

function goUp(s: StormState, seat: number): void {
  const p = s.seats[seat]!;
  const taken = new Set(s.seats.flatMap((q) => (q?.here && q.up ? [q.cloud] : [])));
  let cloud = 0;
  while (taken.has(cloud)) cloud++;
  Object.assign(p, { up: 1, cloud, ax: p.x, ay: p.y, vx: 0, vy: 0, wait: 50, struck: p.struck + 1 });
}
function comeDown(s: StormState, seat: number, at: readonly [number, number]): void {
  const [w, d] = roofOf(s.n);
  const inset = STORM.body;
  Object.assign(s.seats[seat]!, { up: 0, x: clamp(at[0], inset - w, w - inset), y: clamp(at[1], inset - d, d - inset), vx: 0, vy: 0, safe: STORM.safeTicks });
  happened(s, STORM_EVENT.down, seat, at[0], at[1]);
}

function lands(s: StormState, k: Strike): void {
  happened(s, STORM_EVENT.bolt, k.by, k.x, k.y, k.strip);
  const hit = s.seats.flatMap((p, i) => (p?.here && !p.up && !p.safe && inStrike(k, p.x, p.y) ? [i] : []));
  // The one nearest the middle of it changes places with whoever called it.
  const nearest = hit.length ? hit.reduce((a, b) => (far(s.seats[b]!.x - k.x, s.seats[b]!.y - k.y) < far(s.seats[a]!.x - k.x, s.seats[a]!.y - k.y) ? b : a)) : -1;
  for (const seat of hit) {
    const p = s.seats[seat]!;
    happened(s, STORM_EVENT.struck, seat, p.x, p.y, k.by);
  }
  const by = k.by >= 0 ? s.seats[k.by] : null;
  const place: [number, number] = nearest < 0 ? [0, 0] : [s.seats[nearest]!.x, s.seats[nearest]!.y];
  for (const seat of hit) goUp(s, seat);
  if (!by?.here || !hit.length) return;
  by.hits += hit.length;
  if (by.up) {
    comeDown(s, k.by, place);
    happened(s, STORM_EVENT.swap, k.by, place[0], place[1], nearest);
  }
}

function sky(s: StormState): void {
  if (--s.next > 0) return;
  s.next = ease(STORM.gap, s);
  const warn = ease(STORM.warn, s);
  const [w] = roofOf(s.n);
  const roof = s.seats.flatMap((p) => (p?.here && !p.up ? [p] : []));
  const many = 1 + Math.floor(s.n / 7) + (s.at > STORM.runTicks / 2 ? 1 : 0);
  for (let i = 0; i < many; i++) {
    const r = Math.round((1.5 + chance(s, 100) / 90) * UNIT);
    if (i === 0 && chance(s, 100) < 30) {
      const half = Math.round(1.35 * UNIT);
      s.strikes.push({ strip: 1, x: chance(s, 2 * (w - half)) - (w - half), y: 0, r: half, at: s.tick + warn + 10, from: s.tick, by: -1 });
      continue;
    }
    // Somewhere near somebody, so a quiet corner is never safe for long.
    const p = roof.length ? roof[chance(s, roof.length)]! : null;
    const [x, y] = spot(s, UNIT);
    const near = p && chance(s, 100) < 72;
    s.strikes.push({ strip: 0, x: near ? p.x + chance(s, 2 * UNIT) - UNIT : x, y: near ? p.y + chance(s, 2 * UNIT) - UNIT : y, r, at: s.tick + warn, from: s.tick, by: -1 });
  }
}

/** Off the nearest red, for a figure nobody is steering. */
function flees(s: StormState, p: Dodger): [number, number] {
  const k = s.strikes.find((q) => inStrike({ ...q, r: q.r + STORM.body }, p.x, p.y));
  if (s.part === 2) return within(s.dx - p.x, s.dy - p.y, part(STORM.run, 7, 10));
  return k ? within((p.x - k.x || UNIT) * 64, k.strip ? 0 : (p.y - k.y) * 64, part(STORM.run, 6, 10)) : [0, 0];
}

function roofTick(s: StormState, pressed: readonly boolean[]): void {
  const [w, d] = roofOf(s.n);
  const inset = STORM.body;
  for (const [i, p] of s.seats.entries()) {
    if (!p?.here) continue;
    if (p.wait) p.wait--;
    if (p.up) {
      p.up++;
      const [gx, gy] = wanted(p, STORM.aimRun);
      p.ax = clamp(p.ax + gx, -w, w);
      p.ay = clamp(p.ay + gy, -d, d);
      if (pressed[i] && !p.wait && s.part === 1) {
        p.wait = STORM.reload;
        s.strikes.push({ strip: 0, x: p.ax, y: p.ay, r: STORM.ownRadius, at: s.tick + STORM.ownWarn, from: s.tick, by: i });
      }
      // Nobody is up for ever.
      if (p.up > STORM.upTicks && s.part === 1) comeDown(s, i, [p.ax, p.ay]);
      continue;
    }
    if (p.safe) p.safe--;
    if (s.part === 1) p.roof++;
    steer(p, STORM.run, STORM.grip, onItsOwn(p) ? flees(s, p) : undefined);
    p.x += p.vx;
    p.y += p.vy;
  }
  const on = s.seats.flatMap((p) => (p?.here && !p.up ? [p] : []));
  edgeApart(on, 2 * STORM.body, 3);
  for (const p of on) [p.x, p.y] = [clamp(p.x, inset - w, w - inset), clamp(p.y, inset - d, d - inset)];
  s.stones = s.stones.filter((stone) => {
    const near = s.seats.findIndex((p) => p?.here && !p.up && far(p.x - stone.x, p.y - stone.y) < STORM.stoneReach);
    if (near < 0) return true;
    s.seats[near]!.stones++;
    happened(s, STORM_EVENT.stone, near, stone.x, stone.y);
    return false;
  });
}

const LENGTH = STORM.readyTicks + STORM.runTicks + STORM.lastTicks + STORM.cheerTicks;
export const storm = partySim<StormState>({
  id: "joinstorm",
  rev: 1,
  runTicks: LENGTH,
  enterTicks: STORM.readyTicks + STORM.runTicks,
  init: (seed) => ({ tick: 0, rng: seed | 0, n: 2, seats: emptySeats(), events: [], part: 0, at: 0, strikes: [], stones: [], next: 30, dx: 0, dy: 0 }),
  step(prev, turn) {
    const { s, news } = partyTurn<Dodger, StormState>(prev, turn, fresh);
    s.strikes = [...s.strikes];
    s.stones = [...s.stones];
    if (s.tick === 1) {
      const [w, d] = roofOf(s.n);
      const seats = shuffled(s, news.fresh);
      const rows = seats.length > 6 ? 3 : 2;
      const each = Math.ceil(seats.length / rows);
      seats.forEach((seat, i) => {
        const row = Math.floor(i / each);
        const inRow = Math.min(each, seats.length - row * each);
        Object.assign(s.seats[seat]!, { x: part(w, 78 * (2 * (i % each) + 1 - inRow), 100 * inRow), y: part(d, 60 * (2 * row + 1 - rows), 50 * rows) });
      });
    } else for (const seat of [...news.fresh, ...news.back]) {
      // In from the sky, as everybody who is out is.
      if (s.part < 2) goUp(s, seat);
      else comeDown(s, seat, spot(s, UNIT));
    }
    s.at++;
    if (s.part === 0) {
      roofTick(s, news.pressed.map(() => false));
      if (s.at >= STORM.readyTicks) {
        Object.assign(s, { part: 1, at: 0 });
        happened(s, STORM_EVENT.go, -1);
      }
      return s;
    }
    if (s.part === 3) return s;
    roofTick(s, news.pressed);
    for (const k of s.strikes) if (k.at <= s.tick) lands(s, k);
    s.strikes = s.strikes.filter((k) => k.at > s.tick);
    if (s.part === 1) {
      sky(s);
      if (s.at % Math.floor((STORM.stoneTicks * 8) / (6 + s.n)) === 30 && s.stones.length < 2 + s.n / 4) {
        const [x, y] = spot(s, UNIT);
        s.stones.push({ x, y });
      }
      // Never an empty roof: whoever has been up the longest comes down.
      const here = s.seats.flatMap((p, i) => (p?.here ? [i] : []));
      const up = here.filter((i) => s.seats[i]!.up);
      if (up.length && up.length * 5 > here.length * 3) {
        const seat = up.reduce((a, b) => (s.seats[b]!.up > s.seats[a]!.up ? b : a));
        if (s.seats[seat]!.up > 200) comeDown(s, seat, [s.seats[seat]!.ax, s.seats[seat]!.ay]);
      }
      if (s.at >= STORM.runTicks) {
        for (const i of here) if (s.seats[i]!.up) comeDown(s, i, [s.seats[i]!.ax, s.seats[i]!.ay]);
        const [dx, dy] = spot(s, dryRadius(s.n));
        Object.assign(s, { part: 2, at: 0, strikes: [], dx, dy });
        happened(s, STORM_EVENT.last, -1, dx, dy);
      }
      return s;
    }
    if (s.at >= STORM.lastTicks) {
      s.seats.forEach((p, i) => {
        if (!p?.here) return;
        if (far(p.x - s.dx, p.y - s.dy) < dryRadius(s.n)) p.dry = 1;
        else happened(s, STORM_EVENT.struck, i, p.x, p.y, -1);
        Object.assign(p, { vx: 0, vy: 0 });
      });
      Object.assign(s, { part: 3, at: 0 });
      happened(s, STORM_EVENT.end, -1);
    }
    return s;
  },
  isOver: (s) => s.part === 3 && s.at >= STORM.cheerTicks,
  won: (s) => s.part === 3,
  marks: (s) => [s.part, ...s.seats.map((p) => (p ? p.hits * 1000 + p.stones * 10 + p.struck : -1))],
  parts(s, seat) {
    const p = s.seats[seat]!;
    return [
      { name: "On the roof", points: Math.min(100, part(100, p.roof, STORM.runTicks)), most: 100 },
      { name: "Strikes", points: Math.min(42, p.hits * STORM.hitPoints), most: 42 },
      { name: "Amber", points: Math.min(36, p.stones * STORM.stonePoints), most: 36 },
      { name: "Last strike", points: p.dry * 22, most: 22 },
    ];
  },
  sums: (s) => [
    s.tick, s.rng, s.n, s.part, s.at, s.next, s.dx, s.dy, ...s.strikes.flatMap((k) => [k.strip, k.x, k.y, k.r, k.at, k.by]), ...s.stones.flatMap((k) => [k.x, k.y]),
    ...s.seats.flatMap((p) => (p ? [...padSums(p), p.x, p.y, p.vx, p.vy, p.up, p.cloud, p.ax, p.ay, p.wait, p.safe, p.roof, p.stones, p.hits, p.dry, p.struck] : [-1])),
  ],
});
