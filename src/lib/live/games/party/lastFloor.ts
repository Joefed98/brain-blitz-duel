/**
 * Last Floor: every stone you step off sinks behind you. Step on it again and it sinks further; stand about and it goes under
 * you. Jump the gaps, keep to the high ground, and be the last one dry (docs/live/party-games.md; signed:
 * docs/design/mockups-dec-2026/party-games, tv-round, `floor`).
 *
 * Whoever falls in is the tide: every few seconds they pull a stone down a step, under whoever they like.
 */
import { chance, clamp, edgeApart, emptySeats, far, happened, newPad, onItsOwn, padSums, part, partySim, partyTurn, perSecond, placeWorth, seconds, shuffled, steer, UNIT, wanted, within, type PartySeat, type PartyState } from "./kit";

export const FLOOR = {
  goes: 3,
  /** The first go is given longer, to find yourself. */
  readyTicks: seconds(4),
  againReady: seconds(2.4),
  goTicks: seconds(30),
  /** Dry for this long, every go, is full marks for it. */
  dryTicks: seconds(20),
  cheerTicks: seconds(3.2),
  run: perSecond(5.9),
  grip: 180,
  body: Math.round(0.52 * UNIT),
  /** Between two stones' middles, across and from row to row. */
  across: Math.round(2.1 * UNIT),
  down: Math.round(1.82 * UNIT),
  high: 3,
  /** A stone sinks this long after it is left, and under whoever stands on it this long. */
  leftTicks: 34,
  stoodTicks: 96,
  airTicks: 31,
  againTicks: 20,
  /** From here the sea comes up a step at a time, all over. */
  tideAt: seconds(17),
  tideEvery: seconds(3.4),
  /** The fallen pull a stone this often. */
  pullTicks: seconds(3),
  pullRun: perSecond(9),
  blameTicks: 80,
  pullPoints: 10,
} as const;

export const floorSize = (n: number): [cols: number, rows: number] => [7 + Math.ceil(n / 2.6), 5 + Math.ceil(n / 3.2)];
export const FLOOR_EVENT = { jump: 1, sink: 2, fell: 3, pull: 4, go: 5, over: 6, tide: 7, credit: 8 } as const;

export interface Runner extends PartySeat {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Ticks left in the air, and the height they left. */
  air: number;
  from: number;
  wait: number;
  /** The stone they are on, and for how long. */
  on: number;
  stood: number;
  /** 1 in the sea; then `x`, `y` is their mark over the stones. */
  out: number;
  /** When they went in this go, and the stone. */
  off: number;
  time: number;
  place: number;
  pulls: number;
}
export interface FloorState extends PartyState<Runner> {
  go: number;
  /** 0 ready, 1 running, 2 the cheer. */
  part: 0 | 1 | 2;
  at: number;
  /** Each stone: 3 to 1 above the sea, 0 under it. */
  stones: number[];
  /** Ticks until a stone that was left sinks; 0 for none. */
  due: number[];
  /** Who pulled it last, and when. */
  by: number[];
  byAt: number[];
}
const fresh = (): Runner => ({ ...newPad(), x: 0, y: 0, vx: 0, vy: 0, air: 0, from: 3, wait: 0, on: -1, stood: 0, out: 0, off: 0, time: 0, place: 0, pulls: 0 });

/** The middle of stone `i`. */
export function stoneSpot(n: number, i: number): [number, number] {
  const [cols, rows] = floorSize(n);
  const [c, r] = [i % cols, Math.floor(i / cols)];
  return [part(FLOOR.across, 2 * c - cols + 1, 2) + (r % 2 ? part(FLOOR.across, 1, 4) : -part(FLOOR.across, 1, 4)), part(FLOOR.down, 2 * r - rows + 1, 2)];
}
/** The stone under a place: the nearest middle, or -1 past the edge of them all. */
export function stoneAt(n: number, x: number, y: number): number {
  const [cols, rows] = floorSize(n);
  const row = Math.round((y * 2 + FLOOR.down * (rows - 1)) / (2 * FLOOR.down));
  let best = -1;
  let gap = part(FLOOR.across, 62, 100);
  for (let r = Math.max(0, row - 1); r <= Math.min(rows - 1, row + 1); r++) {
    const shift = r % 2 ? part(FLOOR.across, 1, 4) : -part(FLOOR.across, 1, 4);
    const col = Math.round(((x - shift) * 2 + FLOOR.across * (cols - 1)) / (2 * FLOOR.across));
    for (let c = Math.max(0, col - 1); c <= Math.min(cols - 1, col + 1); c++) {
      const [sx, sy] = stoneSpot(n, r * cols + c);
      const d = far(x - sx, y - sy);
      if (d < gap) [best, gap] = [r * cols + c, d];
    }
  }
  return best;
}

function setOut(s: FloorState): void {
  const [cols, rows] = floorSize(s.n);
  s.stones = Array.from({ length: cols * rows }, () => (chance(s, 100) < 16 ? 2 : FLOOR.high));
  s.due = s.stones.map(() => 0);
  s.by = s.stones.map(() => -1);
  s.byAt = s.stones.map(() => -999);
  // Spread over the stones, none at the rim.
  const inside = shuffled(s, s.stones.flatMap((_, i) => (i % cols > 0 && i % cols < cols - 1 && i >= cols && i < cols * (rows - 1) ? [i] : [])));
  const taken: number[] = [];
  for (const [i, p] of s.seats.entries()) {
    if (!p?.here) continue;
    const room = (k: number): number => Math.min(1e9, ...taken.map((t) => far(stoneSpot(s.n, t)[0] - stoneSpot(s.n, k)[0], stoneSpot(s.n, t)[1] - stoneSpot(s.n, k)[1])));
    const spot = inside.reduce((a, b) => (room(b) > room(a) ? b : a));
    taken.push(spot);
    const [x, y] = stoneSpot(s.n, spot);
    s.stones[spot] = FLOOR.high;
    Object.assign(s.seats[i]!, { x, y, vx: 0, vy: 0, air: 0, wait: 0, on: spot, stood: 0, out: 0, off: 0 });
  }
}

function sink(s: FloorState, i: number, by = -1): void {
  s.due[i] = 0;
  if (!s.stones[i]) return;
  s.stones[i]!--;
  const [x, y] = stoneSpot(s.n, i);
  happened(s, FLOOR_EVENT.sink, by, x, y, s.stones[i]);
}
function fell(s: FloorState, seat: number): void {
  const p = s.seats[seat]!;
  happened(s, FLOOR_EVENT.fell, seat, p.x, p.y);
  const last = p.on;
  const by = last >= 0 && s.tick - s.byAt[last]! < FLOOR.blameTicks ? s.by[last]! : -1;
  if (by >= 0 && by !== seat && s.seats[by]) {
    s.seats[by]!.pulls++;
    happened(s, FLOOR_EVENT.credit, by, p.x, p.y);
  }
  Object.assign(p, { out: 1, off: s.at, time: p.time + s.at, vx: 0, vy: 0, air: 0, wait: 90, on: -1 });
}

function runs(s: FloorState, pressed: readonly boolean[]): void {
  const [cols, rows] = floorSize(s.n);
  const [w, d] = [part(FLOOR.across, cols, 2), part(FLOOR.down, rows, 2)];
  for (const [i, p] of s.seats.entries()) {
    if (!p?.here) continue;
    if (p.wait) p.wait--;
    if (p.out) {
      const [gx, gy] = wanted(p, FLOOR.pullRun);
      [p.x, p.y] = [clamp(p.x + gx, -w, w), clamp(p.y + gy, -d, d)];
      const stone = stoneAt(s.n, p.x, p.y);
      if (pressed[i] && !p.wait && stone >= 0 && s.stones[stone]! > 0) {
        p.wait = FLOOR.pullTicks;
        [s.by[stone], s.byAt[stone]] = [i, s.tick];
        happened(s, FLOOR_EVENT.pull, i, p.x, p.y);
        sink(s, stone, i);
      }
      continue;
    }
    if (p.air) {
      if (--p.air === 0) p.wait = FLOOR.againTicks;
    } else if (pressed[i] && !p.wait) {
      Object.assign(p, { air: FLOOR.airTicks, from: p.on >= 0 ? s.stones[p.on]! : 1 });
      happened(s, FLOOR_EVENT.jump, i, p.x, p.y);
    }
    // Nobody steering: back to the middle of its stone, and it hops when that one is going.
    const spot = p.on >= 0 ? stoneSpot(s.n, p.on) : [p.x, p.y];
    steer(p, FLOOR.run, p.air ? 60 : FLOOR.grip, onItsOwn(p) ? within(spot[0]! - p.x, spot[1]! - p.y, part(FLOOR.run, 1, 3)) : undefined);
    const level = p.air ? p.from : p.on >= 0 ? s.stones[p.on]! : 1;
    // A step up needs a jump, and a jump clears one step.
    const open = (x: number, y: number): boolean => {
      const k = stoneAt(s.n, x, y);
      return k < 0 || s.stones[k]! <= level + (p.air ? 1 : 0);
    };
    const [nx, ny] = [p.x + p.vx, p.y + p.vy];
    if (open(nx, ny)) [p.x, p.y] = [nx, ny];
    else if (open(nx, p.y)) [p.x, p.vy] = [nx, 0];
    else if (open(p.x, ny)) [p.y, p.vx] = [ny, 0];
    else [p.vx, p.vy] = [0, 0];
  }
  const walkers = s.seats.flatMap((p) => (p?.here && !p.out && !p.air ? [p] : []));
  const was = walkers.map((p) => [p.x, p.y] as const);
  edgeApart(walkers, 2 * FLOOR.body, 4);
  walkers.forEach((p, i) => {
    const k = stoneAt(s.n, p.x, p.y);
    // Nobody is edged off a stone or up a step.
    if (k < 0 || s.stones[k]! === 0 || s.stones[k]! > (p.on >= 0 ? s.stones[p.on]! : 1)) [p.x, p.y] = was[i]!;
  });
  for (const [i, p] of s.seats.entries()) {
    if (!p?.here || p.out || p.air) continue;
    const k = stoneAt(s.n, p.x, p.y);
    if (k !== p.on) {
      if (p.on >= 0 && s.stones[p.on]! > 0 && !s.due[p.on]) s.due[p.on] = FLOOR.leftTicks;
      Object.assign(p, { on: k, stood: 0 });
    } else if (k >= 0 && ++p.stood >= FLOOR.stoodTicks) {
      p.stood = 0;
      sink(s, k);
    }
    if (k < 0 || s.stones[k] === 0) fell(s, i);
  }
}

const LENGTH = FLOOR.readyTicks + (FLOOR.goes - 1) * FLOOR.againReady + FLOOR.goes * (FLOOR.goTicks + FLOOR.cheerTicks);
export const lastFloor = partySim<FloorState>({
  id: "lastfloor",
  rev: 1,
  runTicks: LENGTH,
  enterTicks: FLOOR.readyTicks + FLOOR.goTicks,
  init: (seed) => ({ tick: 0, rng: seed | 0, n: 2, seats: emptySeats(), events: [], go: 0, part: 0, at: 0, stones: [], due: [], by: [], byAt: [] }),
  step(prev, turn) {
    const { s, news } = partyTurn<Runner, FloorState>(prev, turn, fresh);
    Object.assign(s, { stones: [...s.stones], due: [...s.due], by: [...s.by], byAt: [...s.byAt] });
    if (s.tick === 1) setOut(s);
    // Whoever comes, or comes back, is the tide until the next go.
    else for (const seat of [...news.fresh, ...news.back]) Object.assign(s.seats[seat]!, { out: 1, x: 0, y: 0, vx: 0, vy: 0, wait: 30, off: s.seats[seat]!.off || Math.max(1, s.part === 1 ? s.at : 1) });
    for (const seat of news.gone) {
      const p = s.seats[seat]!;
      if (!p.out) Object.assign(p, { out: 1, off: Math.max(1, s.at), time: p.time + (s.part === 1 ? s.at : 0) });
    }
    s.at++;
    if (s.part === 0) {
      if (s.at >= (s.go ? FLOOR.againReady : FLOOR.readyTicks)) {
        Object.assign(s, { part: 1, at: 0 });
        happened(s, FLOOR_EVENT.go, -1);
      }
      return s;
    }
    if (s.part === 2) {
      if (s.at >= FLOOR.cheerTicks && s.go + 1 < FLOOR.goes) {
        Object.assign(s, { go: s.go + 1, part: 0, at: 0 });
        setOut(s);
      }
      return s;
    }
    runs(s, news.pressed);
    s.due.forEach((left, i) => {
      if (left && --s.due[i]! === 0) sink(s, i);
    });
    if (s.at >= FLOOR.tideAt && (s.at - FLOOR.tideAt) % FLOOR.tideEvery === 0) {
      happened(s, FLOOR_EVENT.tide, -1);
      s.stones = s.stones.map((h) => Math.max(0, h - 1));
    }
    const all = s.seats.flatMap((p) => (p && (p.off || !p.out) ? [p] : []));
    const left = all.filter((p) => !p.out).length;
    if (left <= 1 || s.at >= FLOOR.goTicks) {
      const until = all.map((p) => p.off || FLOOR.goTicks + 1);
      for (const p of all) if (!p.off) p.time += FLOOR.goTicks;
      all.forEach((p, i) => (p.place += placeWorth(1 + until.filter((u) => u > until[i]!).length, all.length, 30)));
      Object.assign(s, { part: 2, at: 0 });
      happened(s, FLOOR_EVENT.over, -1, 0, 0, s.go);
    }
    return s;
  },
  isOver: (s) => s.go + 1 >= FLOOR.goes && s.part === 2 && s.at >= FLOOR.cheerTicks,
  won: (s) => s.go + 1 >= FLOOR.goes && s.part === 2,
  marks: (s) => [s.go, s.part, ...s.seats.map((p) => (p ? p.off * 10 + p.pulls : -1))],
  parts(s, seat) {
    const p = s.seats[seat]!;
    return [
      { name: "Staying dry", points: Math.min(80, part(80, p.time, FLOOR.goes * FLOOR.dryTicks)), most: 80 },
      { name: "Places", points: p.place, most: 90 },
      { name: "Pulled in", points: Math.min(30, p.pulls * FLOOR.pullPoints), most: 30 },
    ];
  },
  sums: (s) => [
    s.tick, s.rng, s.n, s.go, s.part, s.at, ...s.stones, ...s.due, ...s.by,
    ...s.seats.flatMap((p) => (p ? [...padSums(p), p.x, p.y, p.vx, p.vy, p.air, p.from, p.wait, p.on, p.stood, p.out, p.off, p.time, p.place, p.pulls] : [-1])),
  ],
});
