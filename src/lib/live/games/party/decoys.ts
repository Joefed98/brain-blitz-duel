/**
 * Decoys: a hall full of Captains, all marching, all alike. Some of them are players and nobody is told which, not even the player.
 * Move your stick and see who turns. Touch all five lamps without being noticed, and expose anyone who walks like a person
 * (docs/live/party-games.md; signed: docs/design/mockups-dec-2026/party-games, tv-round, `decoys`).
 *
 * Nobody ever stands still or runs, so a player gives themselves away only by where they go. A lamp lights when a player
 * touches it, so somebody by it is a person, and it is no use to anyone until it goes dark: whoever hangs about one is worth a look. Found out, a player bursts into their own colour, then is somebody else in the crowd
 * with every lamp they had. Expose a decoy and it is the one who pressed who is shown, and a lamp of theirs goes. Two races to five lamps: between them everybody
 * is shown for who they were, and then they are all somebody else. The second is worth double, so nobody is out of it.
 *
 * Who is who is drawn by the live server and is in nobody's hands until the end: a screen is sent only `view`, and a phone isn't
 * even sent the hall (../../match/secrets.ts). Places are 1,024ths of a unit here, so a picture of the hall stays small.
 */
import { iatan2, icos, isin, TRIG_ONE } from "@/lib/arcade/trig";
import type { SecretAsk } from "../../match/secrets";
import { chance, clamp, edgeApart, emptySeats, far, happened, newPad, onItsOwn, padSums, part, partySim, partyTurn, seconds, turnOf, type PartySeat, type PartyState } from "./kit";

/** A unit: a figure stands two tall. */
export const FINE = 1_024;
export const DECOY = {
  /** To find yourself in: nothing is touched and nobody exposed. The second time everybody knows how. */
  findTicks: [seconds(9), seconds(6)],
  runTicks: seconds(60),
  /** Everybody shown, between the two races. */
  shownAll: seconds(5),
  races: 2,
  cheerTicks: seconds(6),
  lamps: 5,
  /** A little over a unit and a half a second, always. */
  march: 28,
  /** The most a figure turns in a tick. */
  turn: 1_500,
  body: Math.round(FINE * 0.48),
  post: Math.round(FINE * 1.25),
  touch: Math.round(FINE * 1.75),
  /** How long a lamp stays lit: long in a small room, shorter in a full one, where more are after it. */
  litTicks: (n: number) => Math.max(seconds(2), seconds(6) - Math.round((n - 3) * 18)),
  /** One shot, at the nearest figure in front of you; then this long for another. */
  again: seconds(8),
  reach: Math.round(FINE * 3.4),
  wide: 9_500,
  /** How long whoever is found out is shown. */
  shownTicks: 150,
  /** Nobody comes back nearer than this to where they were. */
  away: FINE * 6,
} as const;
const ALL = (1 << DECOY.lamps) - 1;
export const DECOY_EVENT = { touch: 1, found: 2, wrong: 3, back: 4, four: 5, go: 6, last: 7, end: 8 } as const;

/** How many walk the hall: enough that nobody can watch them all. */
export const crowdOf = (n: number): number => Math.min(48, 24 + Math.floor((n * 3) / 2));
/** Half the hall, each way. */
export const hallOf = (n: number): readonly [number, number] => [Math.round(FINE * (12.2 + Math.min(16, n) * 0.11)), Math.round(FINE * (6 + Math.min(16, n) * 0.06))];
/** Half as wide as the hall is at `y`: narrower toward the sofa, as a TV sees it, so that nobody can walk out of the picture. */
export const wideAt = ([w, h]: readonly [number, number], y: number): number => w - part(part(w, 3, 10), y + h, 2 * h);
/** From the left to the right, as the phone's row of them is. */
const POSTS = [[-72, -66], [-54, 42], [2, -72], [56, 46], [74, -64]] as const;
export const postsOf = (n: number): readonly (readonly [number, number])[] => {
  const [w, h] = hallOf(n);
  return POSTS.map(([x, y]) => [part(w, x, 100), part(h, y, 100)] as const);
};

export interface Decoy extends PartySeat {
  /** The lamps this player has in this race, a bit each. Their own until everybody is shown. */
  lamps: number;
  /** Lamps from the race before, and the races they were first in, a bit each. */
  kept: number;
  firsts: number;
  /** Ticks until they can expose somebody again. */
  ready: number;
  /** People they have exposed. */
  caught: number;
  /** While they are shown: the ticks left, where, as which figure, and why: 1 found out, 2 exposed a decoy. */
  out: number;
  ox: number;
  oy: number;
  of: number;
  why: number;
}
export interface DecoyState extends PartyState<Decoy> {
  /** 0 find yourself, 1 the lamps, 2 over, 3 everybody shown between two races. */
  part: 0 | 1 | 2 | 3;
  race: number;
  at: number;
  /** Which figure each seat is. Nobody is told until the end. */
  who: number[];
  /** The figures: where they are and which way they face. */
  x: number[];
  y: number[];
  a: number[];
  /** Which way a decoy means to go, for how long, and the lamp it is making for (-1: none). */
  to: number[];
  wait: number[];
  goal: number[];
  /** How long each lamp glows yet. */
  lit: number[];
  /** Whoever had all five first in the last race; -1. */
  first: number;
}

const fresh = (): Decoy => ({ ...newPad(), lamps: 0, kept: 0, firsts: 0, ready: seconds(3), caught: 0, out: 0, ox: 0, oy: 0, of: -1, why: 0 });
export function lampsOf(mask: number): number {
  let n = 0;
  for (let i = 0; i < DECOY.lamps; i++) n += (mask >> i) & 1;
  return n;
}
const lay = (s: DecoyState): void => {
  const n = crowdOf(s.n);
  const [w, h] = hallOf(s.n);
  const across = Math.ceil(Math.sqrt((n * w) / h));
  const down = Math.ceil(n / across);
  for (let i = 0; i < n; i++) {
    const wobble = (size: number): number => chance(s, Math.max(1, size)) - (size >> 1);
    const y = part(2 * h - FINE, Math.floor(i / across) * 2 + 1, down * 2) - h + (FINE >> 1) + wobble(part(h, 1, down));
    const half = wideAt([w, h], y);
    s.x.push(part(2 * half - FINE, (i % across) * 2 + 1, across * 2) - half + (FINE >> 1) + wobble(part(half, 1, across)));
    s.y.push(y);
    s.a.push(chance(s, 65_536));
    s.to.push(s.a[i]!);
    s.wait.push(20 + chance(s, 120));
    s.goal.push(-1);
  }
};

/** A decoy's mind: now and then a new way, often to a lamp, as a player would. */
function wander(s: DecoyState, i: number, posts: ReturnType<typeof postsOf>, [w, h]: readonly [number, number]): void {
  const [x, y] = [s.x[i]!, s.y[i]!];
  const goal = s.goal[i]!;
  if (goal >= 0) {
    const [gx, gy] = posts[goal]!;
    if (far(gx - x, gy - y) < DECOY.touch) Object.assign(s.wait, { [i]: Math.min(s.wait[i]!, chance(s, 24)) });
    else if (s.tick % 24 === i % 24) s.to[i] = iatan2(gy - y, gx - x) + chance(s, 3_000) - 1_500;
  }
  if (s.wait[i]! > 400) s.wait[i] = 30 + chance(s, 120);
  const edge = FINE >> 1;
  const wide = wideAt([w, h], y);
  const [cos, sin] = [icos(s.to[i]!), isin(s.to[i]!)];
  const stuck = (x > wide - edge && cos > 0) || (x < edge - wide && cos < 0) || (y > h - edge && sin > 0) || (y < edge - h && sin < 0);
  if (--s.wait[i]! > 0 && !stuck) return;
  if (!stuck && chance(s, 100) < 32) {
    const k = chance(s, posts.length);
    s.goal[i] = k;
    s.to[i] = iatan2(posts[k]![1] - y, posts[k]![0] - x);
    s.wait[i] = 200 + chance(s, 200);
    return;
  }
  s.goal[i] = -1;
  // Somewhere in the hall, so never long into a wall: the emptiest of four, often an edge and most of all the front, or they would all end up in the middle.
  let [tx, ty, least] = [0, 0, Infinity];
  for (let k = 0; k < 4; k++) {
    const ay = Math.max(-h, Math.min(h, chance(s, 3 * h) - part(h, 9, 10)));
    const half = wideAt([w, h], ay);
    const ax = Math.max(-half, Math.min(half, chance(s, 3 * half) - part(half, 3, 2)));
    const there = s.x.filter((ox, j) => far(ox - ax, s.y[j]! - ay) < FINE * 4).length;
    if (there < least) [tx, ty, least] = [ax, ay, there];
  }
  s.to[i] = iatan2(ty - y, tx - x);
  s.wait[i] = 90 + chance(s, 200);
}

/** A player's own way: longer than any decoy keeps to one. */
const STEERED = 1_000;
function walk(s: DecoyState, prev: DecoyState): void {
  const posts = postsOf(s.n);
  const [w, h] = hallOf(s.n);
  const hidden = new Set(s.seats.flatMap((p) => (p?.out ? [p.of] : [])));
  const mine = new Set<number>();
  s.seats.forEach((p, seat) => {
    if (!p?.here || p.out || onItsOwn(p) || !(p.px || p.py)) return;
    const i = s.who[seat]!;
    mine.add(i);
    const was = prev.seats[seat];
    if (s.wait[i] !== STEERED || was?.px !== p.px || was.py !== p.py) [s.to[i], s.goal[i], s.wait[i]] = [iatan2(p.py, p.px), -1, STEERED];
  });
  const bodies: { x: number; y: number }[] = [];
  for (let i = 0; i < s.x.length; i++) {
    bodies.push({ x: s.x[i]!, y: s.y[i]! });
    if (hidden.has(i)) continue;
    // A stick left alone walks on a little, then as everybody does.
    if (!mine.has(i)) wander(s, i, posts, [w, h]);
    s.a[i] = (((s.a[i]! + clamp(turnOf(s.a[i]!, s.to[i]!), -DECOY.turn, DECOY.turn)) % 65_536) + 65_536) % 65_536;
    const b = bodies[i]!;
    b.x += part(icos(s.a[i]!), DECOY.march, TRIG_ONE);
    b.y += part(isin(s.a[i]!), DECOY.march, TRIG_ONE);
  }
  edgeApart(bodies, DECOY.body * 2, 8);
  bodies.forEach((b, i) => {
    if (hidden.has(i)) return;
    for (const [px, py] of posts) {
      if (Math.abs(b.x - px) >= DECOY.post || Math.abs(b.y - py) >= DECOY.post) continue;
      const d = far(b.x - px, b.y - py);
      if (d < DECOY.post) [b.x, b.y] = d ? [px + part(b.x - px, DECOY.post, d), py + part(b.y - py, DECOY.post, d)] : [px + DECOY.post, py];
    }
    s.y[i] = clamp(b.y, -h, h);
    const half = wideAt([w, h], s.y[i]!);
    s.x[i] = clamp(b.x, -half, half);
  });
}

const show = (s: DecoyState, seat: number, why: number): void => {
  const p = s.seats[seat]!;
  const of = s.who[seat]!;
  Object.assign(p, { out: DECOY.shownTicks, ox: s.x[of]!, oy: s.y[of]!, of, why });
};
/** Somebody else in the crowd, well away from where they were shown. */
function hide(s: DecoyState, seat: number): void {
  const p = s.seats[seat]!;
  const free = s.x.flatMap((x, i) => (s.who.includes(i) || s.seats.some((q) => q?.out && q.of === i) ? [] : [[i, far(x - p.ox, s.y[i]! - p.oy)] as const]));
  const clear = free.filter(([, d]) => d >= DECOY.away);
  const pick = clear.length ? clear[chance(s, clear.length)]! : [...free].sort((a, b) => b[1] - a[1])[0];
  if (pick) s.who[seat] = pick[0];
  Object.assign(p, { of: -1, why: 0 });
  happened(s, DECOY_EVENT.back, seat);
}

/** Who a press would expose: the nearest in front, or nobody. */
function inFront(s: DecoyState, me: number): number {
  let [best, near] = [-1, DECOY.reach + 1];
  for (let i = 0; i < s.x.length; i++) {
    if (i === me || s.seats.some((p) => p?.out && p.of === i)) continue;
    const [dx, dy] = [s.x[i]! - s.x[me]!, s.y[i]! - s.y[me]!];
    const d = far(dx, dy);
    if (d < near && Math.abs(turnOf(s.a[me]!, iatan2(dy, dx))) < DECOY.wide) [best, near] = [i, d];
  }
  return best;
}
function expose(s: DecoyState, seat: number): void {
  const p = s.seats[seat]!;
  const at = inFront(s, s.who[seat]!);
  if (at < 0) return;
  p.ready = DECOY.again;
  const them = s.who.findIndex((f, i) => f === at && !!s.seats[i]?.here && !s.seats[i]!.out);
  if (them < 0) {
    show(s, seat, 2);
    // A lamp for a wrong one, or in a full hall a guess would pay.
    const has = Array.from({ length: DECOY.lamps }, (_, i) => i).filter((i) => (p.lamps >> i) & 1);
    if (has.length) p.lamps &= ~(1 << has[chance(s, has.length)]!);
    return happened(s, DECOY_EVENT.wrong, seat, s.x[at]!, s.y[at]!);
  }
  const q = s.seats[them]!;
  p.caught++;
  // A lamp for it, and two when they were ahead.
  for (let k = lampsOf(q.lamps) > lampsOf(p.lamps) ? 2 : 1; k > 0 && p.lamps !== ALL; k--) {
    const left = Array.from({ length: DECOY.lamps }, (_, i) => i).filter((i) => !((p.lamps >> i) & 1));
    give(s, p, left[chance(s, left.length)]!);
  }
  show(s, them, 1);
  happened(s, DECOY_EVENT.found, them, s.x[at]!, s.y[at]!, seat);
}
function give(s: DecoyState, p: Decoy, lamp: number): void {
  const most = Math.max(0, ...s.seats.map((q) => (q ? lampsOf(q.lamps) : 0)));
  p.lamps |= 1 << lamp;
  if (most < 4 && lampsOf(p.lamps) === 4) happened(s, DECOY_EVENT.four, -1);
}

const asks = (s: DecoyState): SecretAsk[] =>
  s.tick === 1 ? [{ hand: 0, seat: -1, n: 1, of: 0x7fffffff }, ...s.seats.map((_, seat): SecretAsk => ({ hand: 0, seat, n: 1, of: crowdOf(s.n), pack: true }))] : [];
/** Everybody is somebody else, all at once. */
function swapAll(s: DecoyState): void {
  const taken = new Set<number>();
  s.who = s.who.map(() => {
    let f = chance(s, s.x.length);
    while (taken.has(f)) f = (f + 1) % s.x.length;
    taken.add(f);
    return f;
  });
  for (const p of s.seats) if (p) Object.assign(p, { kept: p.kept + lampsOf(p.lamps), lamps: 0, ready: seconds(3), out: 0, of: -1, why: 0 });
}
const LENGTH = DECOY.findTicks[0] + DECOY.findTicks[1] + DECOY.runTicks * DECOY.races + DECOY.shownAll + DECOY.cheerTicks + 6;
/** Whether everybody is shown: nothing is a secret just then. */
export const unmasked = (s: DecoyState): boolean => s.part >= 2;

export const decoys = partySim<DecoyState>({
  id: "decoys",
  rev: 1,
  runTicks: LENGTH,
  enterTicks: seconds(60),
  init: () => ({ tick: 0, rng: 0, n: 2, seats: emptySeats(), events: [], part: 0, race: 0, at: 0, who: [], x: [], y: [], a: [], to: [], wait: [], goal: [], lit: Array<number>(DECOY.lamps).fill(0), first: -1 }),
  secrets: { held: () => [], opens: asks },
  hush: (s) => s.part !== 2,
  step(prev, turn) {
    const { s, news } = partyTurn<Decoy, DecoyState>(prev, turn, fresh);
    for (const key of ["who", "x", "y", "a", "to", "wait", "goal", "lit"] as const) s[key] = [...prev[key]];
    if (turn.opened) {
      const [[rng = 0] = [], ...who] = turn.opened;
      Object.assign(s, { rng, who: who.map(([f = 0]) => f) });
      lay(s);
      happened(s, DECOY_EVENT.go, -1);
    }
    if (!s.x.length) return s;
    s.at++;
    s.lit = s.lit.map((t) => Math.max(0, t - 1));
    if (s.part === 2) return s;
    if (s.part === 3) {
      if (s.at < DECOY.shownAll) return s;
      swapAll(s);
      Object.assign(s, { part: 0, at: 0, race: s.race + 1, first: -1, lit: s.lit.map(() => 0) });
      happened(s, DECOY_EVENT.go, -1);
      return s;
    }
    for (const [seat, p] of s.seats.entries()) {
      if (!p) continue;
      if (p.ready && s.part) p.ready--;
      if (p.out && --p.out === 0) hide(s, seat);
    }
    walk(s, prev);
    if (s.part === 0) {
      if (s.at >= DECOY.findTicks[s.race ? 1 : 0]) Object.assign(s, { part: 1, at: 0 });
      return s;
    }
    const posts = postsOf(s.n);
    // Two who come to it on one tick both have it.
    const busy = s.lit.map((t) => t > 0);
    s.seats.forEach((p, seat) => {
      if (!p?.here || p.out) return;
      const f = s.who[seat]!;
      posts.forEach(([x, y], k) => {
        if (busy[k] || (p.lamps >> k) & 1 || far(s.x[f]! - x, s.y[f]! - y) > DECOY.touch) return;
        s.lit[k] = DECOY.litTicks(s.n);
        happened(s, DECOY_EVENT.touch, -1, x, y, k);
        give(s, p, k);
      });
    });
    // From a seat of chance round, so that no seat is quicker than another on one tick.
    const pressed = news.pressed.flatMap((yes, seat) => (yes ? [seat] : []));
    const from = pressed.length > 1 ? chance(s, pressed.length) : 0;
    for (let i = 0; i < pressed.length; i++) {
      const seat = pressed[(i + from) % pressed.length]!;
      const p = s.seats[seat]!;
      if (p.here && !p.out && !p.ready && p.lamps !== ALL) expose(s, seat);
    }
    if (s.at === DECOY.runTicks - seconds(15)) happened(s, DECOY_EVENT.last, -1);
    const done = s.seats.flatMap((p, seat) => (p?.lamps === ALL ? [seat] : []));
    if (!done.length && s.at < DECOY.runTicks) return s;
    s.first = done.length ? done[chance(s, done.length)]! : -1;
    if (s.first >= 0) s.seats[s.first]!.firsts |= 1 << s.race;
    // Nobody is half shown when everybody is.
    for (const p of s.seats) if (p) p.out = 0;
    Object.assign(s, { part: s.race + 1 < DECOY.races ? 3 : 2, at: 0 });
    happened(s, DECOY_EVENT.end, s.first);
    return s;
  },
  isOver: (s) => s.part === 2 && s.at >= DECOY.cheerTicks,
  won: (s) => s.part === 2,
  // Seen by the room's show while it runs: nothing here says who is doing well.
  marks: (s) => [s.part, s.race, ...s.seats.map((p) => (p?.out ? p.why : 0))],
  parts(s, seat) {
    const p = s.seats[seat]!;
    return [
      { name: "Lamps", points: s.race ? p.kept * 8 + lampsOf(p.lamps) * 16 : lampsOf(p.lamps) * 8, most: 120 },
      { name: "People found", points: Math.min(4, p.caught) * 10, most: 40 },
      { name: "First to five", points: (p.firsts & 1) * 10 + (p.firsts >> 1) * 30, most: 40 },
    ];
  },
  /** What a screen may see: the hall and no more on the TV, and on a phone only the player's own lamps and shot. All of it at the end. */
  view(s, seat) {
    if (unmasked(s) && seat < 0) return { ...s, rng: 0, to: [], wait: [], goal: [] };
    const none: number[] = [];
    const hall = seat < 0 ? { x: s.x, y: s.y, a: s.a } : { x: none, y: none, a: none };
    const seats = s.seats.map((p, i) => {
      if (!p) return null;
      const own = i === seat || unmasked(s);
      return { ...p, ...newPad(), here: p.here, lamps: own ? p.lamps : 0, ready: own ? p.ready : 0, caught: own ? p.caught : 0, kept: own ? p.kept : 0, firsts: own ? p.firsts : 0 };
    });
    return { ...s, ...hall, rng: 0, seats, who: none, to: none, wait: none, goal: none };
  },
  sums: (s) => [s.tick, s.rng, s.n, s.part, s.race, s.at, s.first, ...s.who, ...s.x, ...s.y, ...s.a, ...s.to, ...s.wait, ...s.goal, ...s.lit, ...s.seats.flatMap((p) => (p ? [...padSums(p), p.lamps, p.kept, p.firsts, p.ready, p.caught, p.out, p.ox, p.oy, p.of, p.why] : [-1]))],
});
