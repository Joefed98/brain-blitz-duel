/**
 * Hot Potato: the core is the only warm thing in the garden. Aim and throw it at somebody inside its circle; the circle shrinks,
 * and nobody is told how long it has left. With more people there are more cores (docs/live/party-games.md; signed:
 * docs/design/mockups-dec-2026/party-games, tv-round, `potato`).
 */
import { iatan2, icos, isin, TRIG_ONE } from "@/lib/arcade/trig";
import { along, chance, clamp, edgeApart, emptySeats, far, happened, newPad, onItsOwn, padSums, part, partySim, partyTurn, perSecond, placeWorth, seconds, shuffled, steer, turnOf, UNIT, within, type PartySeat, type PartyState } from "./kit";

export const POTATO = {
  readyTicks: seconds(4),
  runTicks: seconds(72),
  cheerTicks: seconds(4.5),
  lamps: 3,
  run: perSecond(5.4),
  /** Whoever has it is a little quicker. */
  hotRun: perSecond(6.3),
  grip: 170,
  body: Math.round(0.6 * UNIT),
  /** A fuse, and how far a core can be thrown when it is new and when it is nearly gone. */
  fuse: [seconds(6.5), seconds(12)] as const,
  reach: [Math.round(5.4 * UNIT), Math.round(2.9 * UNIT)] as const,
  aim: 12_500,
  flyTicks: 15,
  /** A catcher can't throw at once, nor at whoever threw it to them for a while. */
  hotTicks: 24,
  sameTicks: 90,
  nextTicks: 80,
  blast: Math.round(2.6 * UNIT),
  backTicks: seconds(7),
  lastStretch: seconds(50),
  closeTicks: seconds(2),
} as const;
export const gardenOf = (n: number): [number, number] => {
  const w = Math.round((6 + 0.34 * Math.min(16, n)) * UNIT);
  return [w, part(w, 52, 100)];
};
export const coresFor = (n: number): number => Math.max(1, Math.round(n / 4.5));
export const POTATO_EVENT = { throw: 1, catch: 2, boom: 3, out: 4, back: 5, core: 6, go: 7, end: 8, miss: 9 } as const;

export interface Core {
  /** Who has it, or -1 in the air or waiting. */
  who: number;
  from: number;
  fromAt: number;
  /** In the air: to whom, and ticks left. */
  to: number;
  fly: number;
  x: number;
  y: number;
  /** Ticks lit so far, and when it goes. */
  lit: number;
  fuse: number;
  /** Ticks until a new one comes. */
  wait: number;
  held: number;
}
export interface Gardener extends PartySeat {
  x: number;
  y: number;
  vx: number;
  vy: number;
  face: number;
  stun: number;
  lamps: number;
  /** Ticks since they ran out of lamps; 0 while they have one. */
  out: number;
  lasted: number;
  throws: number;
  close: number;
  place: number;
  burnt: number;
}
export interface PotatoState extends PartyState<Gardener> {
  part: 0 | 1 | 2;
  at: number;
  cores: Core[];
}
const fresh = (): Gardener => ({ ...newPad(), x: 0, y: 0, vx: 0, vy: 0, face: 16_384, stun: 0, lamps: POTATO.lamps, out: 0, lasted: 0, throws: 0, close: 0, place: 0, burnt: 0 });
const inGame = (p: Gardener | null | undefined): p is Gardener => !!p?.here && !p.out;
const isIn = (p: Gardener): boolean => !!p.here && !p.out;
export const reachOf = (c: Core): number => POTATO.reach[0] + part(POTATO.reach[1] - POTATO.reach[0], Math.min(c.lit, POTATO.fuse[1]), POTATO.fuse[1]);
export const coreOf = (s: PotatoState, seat: number): Core | undefined => s.cores.find((c) => c.who === seat);

/** Whom a throw would go to: inside the circle, nearest to the way they aim. */
export function aimedAt(s: PotatoState, seat: number): number {
  const c = coreOf(s, seat);
  const p = s.seats[seat];
  if (!c || !p) return -1;
  let best = -1;
  let worth = Infinity;
  s.seats.forEach((q, i) => {
    if (i === seat || !inGame(q) || coreOf(s, i) || s.cores.some((o) => o.to === i) || (c.from === i && s.tick - c.fromAt < POTATO.sameTicks)) return;
    const gap = far(q.x - p.x, q.y - p.y);
    if (gap > reachOf(c)) return;
    const off = Math.abs(turnOf(p.face, iatan2(q.y - p.y, q.x - p.x)));
    if (off > POTATO.aim) return;
    const score = off + part(gap, 3_000, UNIT);
    if (score < worth) [best, worth] = [i, score];
  });
  return best;
}
/** A new core, to somebody with the most lamps and none already. */
function light(s: PotatoState, c: Core): void {
  const can = s.seats.flatMap((p, i) => (inGame(p) && !p.stun && !coreOf(s, i) && !s.cores.some((o) => o.to === i) ? [i] : []));
  if (!can.length) return void (c.wait = 20);
  const most = Math.max(...can.map((i) => s.seats[i]!.lamps));
  const from = can.filter((i) => s.seats[i]!.lamps === most);
  const seat = from[chance(s, from.length)]!;
  Object.assign(c, { who: seat, from: -1, fromAt: -999, to: -1, fly: 0, lit: 0, fuse: POTATO.fuse[0] + chance(s, POTATO.fuse[1] - POTATO.fuse[0]), wait: 0, held: 0 });
  happened(s, POTATO_EVENT.core, seat, s.seats[seat]!.x, s.seats[seat]!.y);
}
function boom(s: PotatoState, c: Core): void {
  const p = s.seats[c.who]!;
  happened(s, POTATO_EVENT.boom, c.who, p.x, p.y);
  const back = c.from >= 0 && s.tick - c.fromAt < POTATO.closeTicks ? s.seats[c.from] : null;
  if (back) back.close++;
  p.burnt++;
  p.lamps = Math.max(0, p.lamps - 1);
  s.seats.forEach((q, i) => {
    if (!inGame(q)) return;
    const gap = far(q.x - p.x, q.y - p.y);
    if (gap > POTATO.blast) return;
    const [vx, vy] = i === c.who ? [0, 0] : along(q.x - p.x, q.y - p.y, perSecond(9));
    Object.assign(q, { vx, vy, stun: i === c.who ? 66 : 26 });
  });
  if (!p.lamps) {
    Object.assign(p, { out: 1, lasted: s.at });
    happened(s, POTATO_EVENT.out, c.who, p.x, p.y);
  }
  Object.assign(c, { who: -1, to: -1, fly: 0, wait: POTATO.nextTicks });
}

function garden(s: PotatoState, pressed: readonly boolean[]): void {
  const [w, d] = gardenOf(s.n);
  for (const [i, p] of s.seats.entries()) {
    if (!p?.here) continue;
    if (p.out) {
      p.out++;
      if (p.out > POTATO.backTicks && s.at < POTATO.lastStretch) {
        const turn = chance(s, 65_536);
        Object.assign(p, { out: 0, lamps: 1, stun: 0, vx: 0, vy: 0, x: part(icos(turn), part(w, 7, 10), TRIG_ONE), y: part(isin(turn), part(d, 7, 10), TRIG_ONE) });
        happened(s, POTATO_EVENT.back, i, p.x, p.y);
      }
      continue;
    }
    const core = coreOf(s, i);
    if (p.stun) {
      p.stun--;
      p.vx -= part(p.vx, 1, 12);
      p.vy -= part(p.vy, 1, 12);
    } else {
      // On its own it backs away from the nearest core, and no faster than a walk.
      const hot = s.cores.find((c) => c.who >= 0 && c.who !== i && inGame(s.seats[c.who]) && far(s.seats[c.who]!.x - p.x, s.seats[c.who]!.y - p.y) < reachOf(c));
      const away = hot ? within((p.x - s.seats[hot.who]!.x) * 8, (p.y - s.seats[hot.who]!.y) * 8, part(POTATO.run, 1, 2)) : ([0, 0] as const);
      if (p.px || p.py) p.face = (iatan2(p.py, p.px) + 65_536) % 65_536;
      steer(p, core ? POTATO.hotRun : POTATO.run, POTATO.grip, onItsOwn(p) ? away : undefined);
    }
    p.x += p.vx;
    p.y += p.vy;
  }
  const on = s.seats.filter(inGame);
  edgeApart(on, 2 * POTATO.body, 3);
  for (const p of on) [p.x, p.y] = [clamp(p.x, POTATO.body - w, w - POTATO.body), clamp(p.y, POTATO.body - d, d - POTATO.body)];
  for (const c of s.cores) {
    if (c.wait) {
      if (--c.wait === 0) light(s, c);
      continue;
    }
    c.lit++;
    if (c.fly) {
      const q = s.seats[c.to];
      c.x += part((q?.x ?? c.x) - c.x, 1, c.fly);
      c.y += part((q?.y ?? c.y) - c.y, 1, c.fly);
      if (--c.fly) continue;
      Object.assign(c, { who: c.to, to: -1, held: 0 });
      if (!inGame(q)) Object.assign(c, { who: -1, wait: 20 });
      else happened(s, POTATO_EVENT.catch, c.who, q.x, q.y);
      continue;
    }
    const p = s.seats[c.who];
    if (!inGame(p)) {
      Object.assign(c, { who: -1, wait: 30 });
      continue;
    }
    c.held++;
    [c.x, c.y] = [p.x, p.y];
    if (c.lit >= c.fuse) {
      boom(s, c);
      continue;
    }
    if ((pressed[c.who] || (onItsOwn(p) && c.held === 110)) && c.held >= POTATO.hotTicks && !p.stun) {
      const to = aimedAt(s, c.who);
      if (to < 0) {
        happened(s, POTATO_EVENT.miss, c.who, p.x, p.y);
        continue;
      }
      p.throws++;
      happened(s, POTATO_EVENT.throw, c.who, p.x, p.y, to);
      Object.assign(c, { from: c.who, fromAt: s.tick, to, fly: POTATO.flyTicks, who: -1 });
    }
  }
}

const LENGTH = POTATO.readyTicks + POTATO.runTicks + POTATO.cheerTicks;
export const hotPotato = partySim<PotatoState>({
  id: "hotpotato",
  rev: 1,
  runTicks: LENGTH,
  enterTicks: POTATO.readyTicks + POTATO.lastStretch,
  init: (seed) => ({ tick: 0, rng: seed | 0, n: 2, seats: emptySeats(), events: [], part: 0, at: 0, cores: [] }),
  step(prev, turn) {
    const { s, news } = partyTurn<Gardener, PotatoState>(prev, turn, fresh);
    s.cores = s.cores.map((c) => ({ ...c }));
    if (s.tick === 1) {
      const [w, d] = gardenOf(s.n);
      const first = chance(s, 65_536);
      const seats = shuffled(s, news.fresh);
      seats.forEach((seat, i) => {
        const a = (first + Math.floor((65_536 * i) / seats.length)) & 65_535;
        const out = seats.length > 8 && i % 2 ? 42 : 78;
        Object.assign(s.seats[seat]!, { x: part(icos(a), part(w, out, 100), TRIG_ONE), y: part(isin(a), part(d, out, 100), TRIG_ONE) });
      });
      s.cores = Array.from({ length: coresFor(s.n) }, (_, i) => ({ who: -1, from: -1, fromAt: -999, to: -1, fly: 0, x: 0, y: 0, lit: 0, fuse: 0, wait: 1 + i * 45, held: 0 }));
    } else for (const seat of news.fresh) Object.assign(s.seats[seat]!, { lamps: 2 });
    for (const seat of news.back) s.seats[seat]!.stun = 20;
    s.at++;
    if (s.part === 0) {
      garden({ ...s, cores: [] }, news.pressed);
      if (s.at >= POTATO.readyTicks) {
        Object.assign(s, { part: 1, at: 0 });
        happened(s, POTATO_EVENT.go, -1);
      }
      return s;
    }
    if (s.part === 2) return s;
    garden(s, news.pressed);
    const all = s.seats.flatMap((p) => (p ? [p] : []));
    const left = all.filter(inGame).length;
    if (s.at >= POTATO.runTicks || (s.at > POTATO.lastStretch && left <= 1)) {
      const until = all.map((p) => (isIn(p) ? 1_000_000 + p.lamps : p.lasted));
      all.forEach((p, i) => (p.place = placeWorth(1 + until.filter((u) => u > until[i]!).length, all.length, 70)));
      for (const p of all) Object.assign(p, { vx: 0, vy: 0 });
      Object.assign(s, { part: 2, at: 0, cores: [] });
      happened(s, POTATO_EVENT.end, -1);
    }
    return s;
  },
  isOver: (s) => s.part === 2 && s.at >= POTATO.cheerTicks,
  won: (s) => s.part === 2,
  marks: (s) => [s.part, ...s.cores.map((c) => c.who), ...s.seats.map((p) => (p ? p.throws * 10 + p.lamps : -1))],
  parts(s, seat) {
    const p = s.seats[seat]!;
    return [
      { name: "Lamps left", points: p.lamps * 20, most: 60 },
      { name: "Lasting", points: p.place, most: 70 },
      { name: "Throws", points: Math.min(40, p.throws * 4), most: 40 },
      { name: "Close ones", points: Math.min(30, p.close * 10), most: 30 },
    ];
  },
  sums: (s) => [
    s.tick, s.rng, s.n, s.part, s.at, ...s.cores.flatMap((c) => [c.who, c.from, c.to, c.fly, c.x, c.y, c.lit, c.fuse, c.wait, c.held]),
    ...s.seats.flatMap((p) => (p ? [...padSums(p), p.x, p.y, p.vx, p.vy, p.face, p.stun, p.lamps, p.out, p.lasted, p.throws, p.close, p.place, p.burnt] : [-1])),
  ],
});
