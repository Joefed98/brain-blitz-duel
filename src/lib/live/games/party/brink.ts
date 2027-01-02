/**
 * Brink: pull back on the phone, let go, and everybody slides at once. Stop as near the edge as you dare; over it counts for
 * nothing, and knocking somebody else over is allowed (docs/live/party-games.md; signed:
 * docs/design/mockups-dec-2026/party-games, tv-round, `brink`).
 *
 * One tap while sliding digs the heels in. Five slides; the last is worth four of the others, so nobody is ever out of it.
 */
import { along, chance, clamp, emptySeats, far, happened, newPad, onItsOwn, padSums, part, partySim, partyTurn, perSecond, placeWorth, seconds, shuffled, UNIT, type PartySeat, type PartyState } from "./kit";

export const BRINK = {
  slides: 5,
  /** To aim in: the first slide, and the rest. */
  aimTicks: [seconds(7), seconds(5)] as const,
  slideTicks: seconds(5.5),
  showTicks: seconds(1.8),
  cheerTicks: seconds(4.5),
  /** From the start line to the edge. */
  long: 13 * UNIT,
  body: Math.round(0.62 * UNIT),
  /** The fastest slide, and what the ice and dug-in heels take off it a tick. */
  fast: perSecond(13),
  ice: perSecond(4.1 / 60),
  heels: perSecond(11 / 60),
  knockTicks: seconds(3),
  knockPoints: 5,
  /** What a slide's place is worth, and the last one's. */
  worth: [10, 40] as const,
} as const;
/** Half the ice's width. */
export const iceOf = (n: number): number => Math.round((4.6 + 0.43 * Math.min(16, n)) * UNIT);
export const BRINK_EVENT = { go: 1, knock: 2, over: 3, heels: 4, stop: 5, show: 6, end: 7, credit: 8 } as const;

export interface Slider extends PartySeat {
  x: number;
  /** Down the ice: 0 at the start line, `BRINK.long` at the edge. */
  y: number;
  vx: number;
  vy: number;
  /** 1 once the heels are in this slide. */
  dug: number;
  over: number;
  /** Who knocked them last, and when. */
  by: number;
  byAt: number;
  /** How near the edge their best slide came, or -1; and where the flag is. */
  best: number;
  flag: number;
  place: number;
  knocks: number;
  /** This slide's place, once it is settled; 0 over the edge. */
  was: number;
  still: number;
}
export interface BrinkState extends PartyState<Slider> {
  slide: number;
  /** 0 aim, 1 sliding, 2 the flags, 3 the cheer. */
  part: 0 | 1 | 2 | 3;
  at: number;
}
const fresh = (): Slider => ({ ...newPad(), x: 0, y: 0, vx: 0, vy: 0, dug: 0, over: 0, by: -1, byAt: -999, best: -1, flag: 0, place: 0, knocks: 0, was: 0, still: 1 });
export const aimFor = (s: BrinkState): number => BRINK.aimTicks[s.slide ? 1 : 0];
/** What the pull would send them off at. Pulled down the phone is down the ice; right is right on the TV. */
export function pulled(p: Slider): [vx: number, vy: number] {
  if (p.py <= 0) return [0, 0];
  const how = Math.min(16, far(p.px * 256, p.py * 256) >> 8);
  const v = part(BRINK.fast, how + 2, 18);
  return along(-p.px * 256, p.py * 256, v);
}

function lineUp(s: BrinkState): void {
  const here = shuffled(s, s.seats.flatMap((p, i) => (p?.here ? [i] : [])));
  const w = iceOf(s.n);
  here.forEach((seat, i) => Object.assign(s.seats[seat]!, { x: part(w, 90 * (2 * i + 1 - here.length), 100 * here.length), y: 0, vx: 0, vy: 0, dug: 0, over: 0, by: -1, byAt: -999, was: 0, still: 1 }));
}

function slides(s: BrinkState, pressed: readonly boolean[]): void {
  const w = iceOf(s.n);
  const on = s.seats.flatMap((p, i) => (p?.here && !p.over ? [[p, i] as const] : []));
  for (const [p, i] of on) {
    if (p.still) continue;
    if (!p.dug && s.at > 12 && (pressed[i] || (onItsOwn(p) && p.y > part(BRINK.long, 55, 100)))) {
      p.dug = 1;
      happened(s, BRINK_EVENT.heels, i, p.x, p.y);
    }
    const v = far(p.vx, p.vy);
    const left = v - (p.dug ? BRINK.heels : BRINK.ice);
    if (left <= 0) Object.assign(p, { vx: 0, vy: 0, still: 1 });
    else [p.vx, p.vy] = [part(p.vx, left, v), part(p.vy, left, v)];
    p.x += p.vx;
    p.y += p.vy;
    // Snow down both sides: soft, and back into it.
    const most = w - BRINK.body;
    if (Math.abs(p.x) > most) [p.x, p.vx] = [clamp(p.x, -most, most), part(-p.vx, 1, 3)];
  }
  for (let a = 0; a < on.length; a++)
    for (let b = a + 1; b < on.length; b++) {
      const [p, i] = on[a]!;
      const [q, j] = on[b]!;
      if (p.still && q.still) continue;
      const [dx, dy] = [q.x - p.x, q.y - p.y];
      const gap = far(dx, dy);
      if (gap >= 2 * BRINK.body) continue;
      const [nx, ny] = gap ? [part(dx, 4_096, gap), part(dy, 4_096, gap)] : [4_096, 0];
      const push = 2 * BRINK.body - gap;
      p.x -= part(nx, push, 8_192);
      p.y -= part(ny, push, 8_192);
      q.x += part(nx, push, 8_192);
      q.y += part(ny, push, 8_192);
      const into = part(p.vx - q.vx, nx, 4_096) + part(p.vy - q.vy, ny, 4_096);
      if (into <= 0) continue;
      // Nearly all of it goes across: whoever was hit is off.
      const over = part(into, 93, 100);
      p.vx -= part(nx, over, 4_096);
      p.vy -= part(ny, over, 4_096);
      q.vx += part(nx, over, 4_096);
      q.vy += part(ny, over, 4_096);
      p.still = q.still = 0;
      Object.assign(q, { by: i, byAt: s.tick });
      Object.assign(p, { by: j, byAt: s.tick });
      if (into > perSecond(1.5)) happened(s, BRINK_EVENT.knock, i, part(p.x + q.x, 1, 2), part(p.y + q.y, 1, 2), j);
    }
  for (const [p, i] of on) {
    if (p.y <= BRINK.long) continue;
    p.over = 1;
    happened(s, BRINK_EVENT.over, i, p.x, p.y);
    const by = p.by >= 0 && s.tick - p.byAt < BRINK.knockTicks ? s.seats[p.by] : null;
    if (!by?.here) continue;
    by.knocks++;
    happened(s, BRINK_EVENT.credit, p.by, p.x, p.y, i);
  }
}

function settle(s: BrinkState): void {
  const on = s.seats.flatMap((p) => (p?.here && !p.over ? [p] : []));
  const last = s.slide + 1 >= BRINK.slides;
  for (const p of on) {
    p.vx = p.vy = 0;
    p.was = 1 + on.filter((q) => q.y > p.y).length;
    p.place += placeWorth(p.was, Math.max(2, s.n), BRINK.worth[last ? 1 : 0]);
    if (p.y > p.best) Object.assign(p, { best: p.y, flag: p.x });
  }
  Object.assign(s, { part: 2, at: 0 });
  happened(s, BRINK_EVENT.show, -1);
}

const LENGTH = BRINK.aimTicks[0] + (BRINK.slides - 1) * BRINK.aimTicks[1] + BRINK.slides * (BRINK.slideTicks + BRINK.showTicks) + BRINK.cheerTicks;
export const brink = partySim<BrinkState>({
  id: "brink",
  rev: 1,
  runTicks: LENGTH,
  enterTicks: LENGTH - seconds(20),
  init: (seed) => ({ tick: 0, rng: seed | 0, n: 2, seats: emptySeats(), events: [], slide: 0, part: 0, at: 0 }),
  step(prev, turn) {
    const { s, news } = partyTurn<Slider, BrinkState>(prev, turn, fresh);
    if (s.tick === 1) lineUp(s);
    else for (const seat of [...news.fresh, ...news.back]) {
      // On the line now if they can still slide; if not, from the next.
      if (s.part === 0) Object.assign(s.seats[seat]!, { x: chance(s, iceOf(s.n)) - (iceOf(s.n) >> 1), y: 0, over: 0, still: 1 });
      else s.seats[seat]!.over = 1;
    }
    s.at++;
    if (s.part === 0) {
      if (s.at < aimFor(s)) return s;
      for (const p of s.seats) {
        if (!p?.here) continue;
        // Nobody on the pad: a careful little slide.
        [p.vx, p.vy] = onItsOwn(p) ? [0, part(BRINK.fast, 45, 100)] : pulled(p);
        p.still = p.vx || p.vy ? 0 : 1;
      }
      Object.assign(s, { part: 1, at: 0 });
      happened(s, BRINK_EVENT.go, -1);
      return s;
    }
    if (s.part === 1) {
      slides(s, news.pressed);
      if (s.at >= BRINK.slideTicks || (s.at > 30 && s.seats.every((p) => !p?.here || p.over || p.still))) settle(s);
      return s;
    }
    if (s.part === 2 && s.at >= BRINK.showTicks) {
      if (s.slide + 1 < BRINK.slides) {
        Object.assign(s, { slide: s.slide + 1, part: 0, at: 0 });
        lineUp(s);
      } else {
        Object.assign(s, { part: 3, at: 0 });
        happened(s, BRINK_EVENT.end, -1);
      }
    }
    return s;
  },
  isOver: (s) => s.part === 3 && s.at >= BRINK.cheerTicks,
  won: (s) => s.part === 3,
  marks: (s) => [s.slide, s.part, ...s.seats.map((p) => (p ? p.best : -1))],
  parts(s, seat) {
    const p = s.seats[seat]!;
    return [
      { name: "Best slide", points: p.best < 0 ? 0 : clamp(100 - part(BRINK.long - p.best, 15, UNIT), 0, 100), most: 100 },
      { name: "Places", points: p.place, most: 80 },
      { name: "Knocked over", points: Math.min(20, p.knocks * BRINK.knockPoints), most: 20 },
    ];
  },
  sums: (s) => [
    s.tick, s.rng, s.n, s.slide, s.part, s.at,
    ...s.seats.flatMap((p) => (p ? [...padSums(p), p.x, p.y, p.vx, p.vy, p.dug, p.over, p.by, p.best, p.flag, p.place, p.knocks, p.was, p.still] : [-1])),
  ],
});
