/**
 * Spitfire: slide a thumb to steer, get a rival in your beam from behind, and lift the thumb to fire. Shot down, you are back in
 * three seconds (docs/live/party-games.md; signed: docs/design/mockups-dec-2026/party-games, tv-round, `sky`).
 *
 * Nine or more play two to a plane: one flies, one fires, and they swap halfway. Whoever leads trails gold smoke, and is worth
 * two.
 */
import { iatan2, icos, isin, TRIG_ONE } from "@/lib/arcade/trig";
import { chance, emptySeats, far, happened, newPad, onItsOwn, padSums, part, partySim, partyTurn, perSecond, seconds, shuffled, turnOf, UNIT, type PartySeat, type PartyState } from "./kit";

export const SKY = {
  readyTicks: seconds(4),
  runTicks: seconds(76),
  cheerTicks: seconds(4.5),
  fly: perSecond(6.6),
  /** The turn a tick, in 65,536ths, and how quickly it is taken up. */
  turn: 620,
  grip: 210,
  /** The beam: how long, and how wide each way at the end of it. */
  beam: Math.round(7.2 * UNIT),
  beamSide: Math.round(2.1 * UNIT),
  /** From behind: how far their way may be from yours. */
  behind: 20_000,
  /** How far a gunner can swing the guns either way, and how fast. */
  swing: 9_500,
  swingTurn: 800,
  /** Ticks in the beam before a shot is sure, and the wait for another. */
  lockTicks: 20,
  againTicks: 50,
  shotTicks: 16,
  /** Planes nearer than this slide apart. */
  room: 3 * UNIT,
  downTicks: seconds(3),
  safeTicks: 110,
  hitPoints: 10,
  downCost: 4,
} as const;
/** Half the sky, for this many planes. */
export const skyOf = (planes: number): [number, number] => [Math.round((8.4 + 0.76 * planes) * UNIT), Math.round((4.5 + 0.41 * planes) * UNIT)];
export const SKY_EVENT = { fire: 1, down: 2, back: 3, swap: 4, go: 5, end: 6, miss: 7 } as const;

export interface Plane {
  /** Who is at the stick and who at the trigger: the same, when they fly alone. */
  pilot: number;
  gunner: number;
  x: number;
  y: number;
  /** The way it goes, 0 up to 65,535, and how hard it is turning. */
  way: number;
  bank: number;
  /** The guns, off the nose: a gunner swings them, a lone pilot's point ahead. */
  aim: number;
  /** In the beam now, or -1, and for how long. */
  sees: number;
  lock: number;
  wait: number;
  /** A shot on its way: at whom, and ticks until it is there. */
  shot: number;
  lands: number;
  /** Ticks until it is back; 0 flying. */
  down: number;
  safe: number;
  hits: number;
}
export interface Flyer extends PartySeat {
  plane: number;
  hits: number;
  downs: number;
  /** Ticks with a rival in the beam. */
  beam: number;
}
export interface SkyState extends PartyState<Flyer> {
  part: 0 | 1 | 2;
  at: number;
  planes: Plane[];
  swapped: number;
}
const fresh = (): Flyer => ({ ...newPad(), plane: -1, hits: 0, downs: 0, beam: 0 });
/** The plane in front, when one is. */
export function leader(s: SkyState): number {
  const most = Math.max(0, ...s.planes.map((p) => p.hits));
  const on = s.planes.flatMap((p, i) => (most > 1 && p.hits === most ? [i] : []));
  return on.length === 1 ? on[0]! : -1;
}
const plane = (pilot: number, gunner: number): Plane => ({ pilot, gunner, x: 0, y: 0, way: 0, bank: 0, aim: 0, sees: -1, lock: 0, wait: 30, shot: -1, lands: 0, down: 0, safe: 90, hits: 0 });
/** In from whichever side is emptier. */
function enters(s: SkyState, p: Plane): void {
  const [w, h] = skyOf(s.planes.length);
  const up = s.planes.filter((q) => q !== p && !q.down);
  const side = up.reduce((sum, q) => sum + Math.sign(q.x), 0) > 0 ? -1 : 1;
  Object.assign(p, { x: side * w, y: chance(s, h) - (h >> 1), way: side > 0 ? 32_768 : 0, bank: 0, aim: 0, lock: 0, sees: -1, shot: -1, lands: 0, down: 0, safe: SKY.safeTicks });
}
/** Is `q` in the beam of `p`, and from behind? */
export function inBeam(p: Plane, q: Plane): boolean {
  if (q.down || q.safe) return false;
  const guns = p.way + p.aim;
  const [cx, sx] = [icos(guns), isin(guns)];
  const [dx, dy] = [q.x - p.x, q.y - p.y];
  const ahead = part(dx, cx, TRIG_ONE) + part(dy, sx, TRIG_ONE);
  if (ahead < UNIT || ahead > SKY.beam) return false;
  const aside = Math.abs(part(dy, cx, TRIG_ONE) - part(dx, sx, TRIG_ONE));
  return aside < part(SKY.beamSide, ahead, SKY.beam) + part(UNIT, 2, 5) && Math.abs(turnOf(guns, q.way)) < SKY.behind;
}

function flies(s: SkyState, lifted: readonly boolean[], pressed: readonly boolean[]): void {
  const [w, h] = skyOf(s.planes.length);
  for (const p of s.planes) {
    if (p.down) {
      if (--p.down === 0) {
        enters(s, p);
        happened(s, SKY_EVENT.back, p.pilot, p.x, p.y);
      }
      continue;
    }
    if (p.wait) p.wait--;
    if (p.safe) p.safe--;
    const pad = s.seats[p.pilot];
    const steers = pad?.here && !onItsOwn(pad) && (pad.px || pad.py);
    // Nobody steering: round in a wide circle. At the edge of the sky, back in.
    let turn = pad?.here && onItsOwn(pad) ? 200 : 0;
    if (steers) turn = Math.max(-SKY.turn, Math.min(SKY.turn, part(turnOf(p.way, (iatan2(pad.py, pad.px) + 65_536) % 65_536), 1, 9)));
    if (Math.abs(p.x) > w || Math.abs(p.y) > h) {
      const home = turnOf(p.way, (iatan2(-p.y, -p.x) + 65_536) % 65_536);
      if (Math.abs(home) > 9_000) turn = Math.sign(home) * part(SKY.turn, 5, 4);
    }
    p.bank += part(turn - p.bank, SKY.grip, 1_024);
    p.way = (p.way + p.bank + 65_536) % 65_536;
    const guns = s.seats[p.gunner];
    const swings = p.gunner !== p.pilot && guns?.here && (guns.px || guns.py);
    const to = swings ? Math.max(-SKY.swing, Math.min(SKY.swing, turnOf(p.way, (iatan2(guns.py, guns.px) + 65_536) % 65_536))) : 0;
    p.aim += Math.max(-SKY.swingTurn, Math.min(SKY.swingTurn, to - p.aim));
    p.x += part(icos(p.way), SKY.fly, TRIG_ONE);
    p.y += part(isin(p.way), SKY.fly, TRIG_ONE);
  }
  // Two never fly through one another for long: each slides off the other.
  s.planes.forEach((p, i) => {
    for (const q of s.planes.slice(i + 1)) {
      if (p.down || q.down) continue;
      const [dx, dy] = [q.x - p.x || 1, q.y - p.y];
      const gap = Math.max(1, far(dx, dy));
      if (gap >= SKY.room) continue;
      const push = part(SKY.room - gap, 1, 36);
      const [x, y] = [part(dx, push, gap), part(dy, push, gap)];
      [p.x, p.y, q.x, q.y] = [p.x - x, p.y - y, q.x + x, q.y + y];
    }
  });
  if (s.part !== 1) return;
  const first = leader(s);
  s.planes.forEach((p, i) => {
    if (p.shot >= 0 && --p.lands <= 0) {
      const q = s.planes[p.shot]!;
      p.shot = -1;
      if (!q.down && !q.safe) {
        const worth = s.planes.indexOf(q) === first ? 2 : 1;
        Object.assign(q, { down: SKY.downTicks, lock: 0, sees: -1, shot: -1 });
        p.hits += worth;
        for (const seat of new Set([p.pilot, p.gunner])) if (s.seats[seat]) s.seats[seat]!.hits += worth;
        for (const seat of new Set([q.pilot, q.gunner])) if (s.seats[seat]) s.seats[seat]!.downs++;
        happened(s, SKY_EVENT.down, q.pilot, q.x, q.y, i);
      }
    }
    if (p.down) return;
    const seen = s.planes.flatMap((q, k) => (k !== i && inBeam(p, q) ? [k] : []));
    const to = seen.includes(p.sees) ? p.sees : seen.length ? seen.reduce((a, b) => (far(s.planes[b]!.x - p.x, s.planes[b]!.y - p.y) < far(s.planes[a]!.x - p.x, s.planes[a]!.y - p.y) ? b : a)) : -1;
    p.lock = to < 0 ? Math.max(0, p.lock - 3) : to === p.sees ? Math.min(SKY.lockTicks, p.lock + 1) : 1;
    if (to >= 0) {
      p.sees = to;
      for (const seat of new Set([p.pilot, p.gunner])) if (s.seats[seat]) s.seats[seat]!.beam++;
    } else if (!p.lock) p.sees = -1;
    // One thumb lifts; a gunner presses.
    const fires = p.pilot === p.gunner ? lifted[p.pilot] : pressed[p.gunner];
    const idle = s.seats[p.gunner];
    if ((!fires && !(idle?.here && onItsOwn(idle) && p.lock >= SKY.lockTicks && p.pilot !== p.gunner)) || p.wait) return;
    p.wait = SKY.againTicks;
    const sure = p.sees >= 0 && p.lock >= SKY.lockTicks;
    happened(s, sure ? SKY_EVENT.fire : SKY_EVENT.miss, p.gunner, p.x, p.y, sure ? p.sees : -1);
    if (sure) Object.assign(p, { shot: p.sees, lands: SKY.shotTicks, lock: 0 });
  });
}

const LENGTH = SKY.readyTicks + SKY.runTicks + SKY.cheerTicks;
export const spitfire = partySim<SkyState>({
  id: "spitfire",
  rev: 1,
  runTicks: LENGTH,
  enterTicks: LENGTH - seconds(20),
  init: (seed) => ({ tick: 0, rng: seed | 0, n: 2, seats: emptySeats(), events: [], part: 0, at: 0, planes: [], swapped: 0 }),
  step(prev, turn) {
    const before = prev.seats.map((p) => !!p && (p.px !== 0 || p.py !== 0));
    const { s, news } = partyTurn<Flyer, SkyState>(prev, turn, fresh);
    s.planes = s.planes.map((p) => ({ ...p }));
    if (s.tick === 1) {
      const seats = shuffled(s, news.fresh);
      const two = seats.length > 8;
      const many = two ? Math.ceil(seats.length / 2) : seats.length;
      s.planes = Array.from({ length: many }, (_, i) => plane(seats[i]!, two ? (seats[many + i] ?? seats[i]!) : seats[i]!));
      const [w, h] = skyOf(many);
      s.planes.forEach((p, i) => {
        // Round an oval, all going the same way about it: nobody starts in a beam.
        const a = Math.floor((65_536 * i) / many);
        Object.assign(p, { x: part(icos(a), part(w, 7, 10), TRIG_ONE), y: part(isin(a), part(h, 7, 10), TRIG_ONE), way: (a + 16_384) % 65_536 });
      });
    } else for (const seat of news.fresh) {
      // A latecomer takes the trigger of a plane flown alone when there are many, or brings a plane.
      const alone = s.planes.findIndex((p) => p.pilot === p.gunner);
      if (s.planes.length >= 8 && alone >= 0) s.planes[alone]!.gunner = seat;
      else {
        const p = plane(seat, seat);
        s.planes.push(p);
        enters(s, p);
      }
    }
    s.planes.forEach((p, i) => {
      // A partner who has gone leaves the other flying alone.
      if (p.pilot !== p.gunner && !s.seats[p.gunner]?.here && s.seats[p.pilot]?.here) {
        const back = s.seats[p.gunner];
        if (back) back.plane = i;
      }
      for (const seat of [p.pilot, p.gunner]) if (s.seats[seat]) s.seats[seat]!.plane = i;
    });
    s.at++;
    const lifted = s.seats.map((p, i) => !!p?.here && !!before[i] && !p.px && !p.py && !onItsOwn(p));
    if (s.part === 2) return s;
    flies(s, lifted, news.pressed);
    if (s.part === 0) {
      if (s.at >= SKY.readyTicks) {
        Object.assign(s, { part: 1, at: 0 });
        happened(s, SKY_EVENT.go, -1);
      }
      return s;
    }
    if (!s.swapped && s.at >= SKY.runTicks / 2) {
      s.swapped = 1;
      if (s.planes.some((p) => p.pilot !== p.gunner)) {
        for (const p of s.planes) [p.pilot, p.gunner, p.aim] = [p.gunner, p.pilot, 0];
        happened(s, SKY_EVENT.swap, -1);
      }
    }
    if (s.at >= SKY.runTicks) {
      Object.assign(s, { part: 2, at: 0 });
      happened(s, SKY_EVENT.end, -1);
    }
    return s;
  },
  isOver: (s) => s.part === 2 && s.at >= SKY.cheerTicks,
  won: (s) => s.part === 2,
  marks: (s) => [s.part, s.swapped, ...s.planes.map((p) => p.hits), ...s.seats.map((p) => (p ? p.hits * 100 + p.downs : -1))],
  parts(s, seat) {
    const p = s.seats[seat]!;
    return [
      { name: "Hits", points: Math.min(120, p.hits * SKY.hitPoints), most: 120 },
      { name: "In your beam", points: Math.min(44, part(p.beam, 1, 20)), most: 44 },
      { name: "Staying up", points: Math.max(0, 36 - p.downs * SKY.downCost), most: 36 },
    ];
  },
  sums: (s) => [
    s.tick, s.rng, s.n, s.part, s.at, s.swapped, ...s.planes.flatMap((p) => [p.pilot, p.gunner, p.x, p.y, p.way, p.bank, p.aim, p.sees, p.lock, p.wait, p.shot, p.lands, p.down, p.safe, p.hits]),
    ...s.seats.flatMap((p) => (p ? [...padSums(p), p.plane, p.hits, p.downs, p.beam] : [-1])),
  ],
});
