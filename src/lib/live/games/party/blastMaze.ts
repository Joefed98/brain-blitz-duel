/**
 * Blast Maze: walk, drop a bomb, get round the corner. Wooden crates hide things and glass ones show them: a longer reach, a
 * second bomb, a kick. The walls come in at the end (docs/live/party-games.md; signed:
 * docs/design/mockups-dec-2026/party-games, tv-round, `maze`).
 *
 * Out of lamps, you walk the top of the wall and toss bombs in. Catch somebody and you are back with a lamp.
 */
import { chance, clamp, emptySeats, happened, newPad, onItsOwn, padSums, part, partySim, partyTurn, perSecond, placeWorth, seconds, shuffled, UNIT, type PartySeat, type PartyState } from "./kit";

export const MAZE = {
  readyTicks: seconds(4),
  runTicks: seconds(84),
  cheerTicks: seconds(4.5),
  lamps: 5,
  /** A square's side. */
  cell: 2 * UNIT,
  run: perSecond(5.6),
  fuse: 138,
  fireTicks: 30,
  safeTicks: 110,
  /** The most of each thing one player can have. */
  reach: [2, 6] as const,
  bombs: [1, 4] as const,
  kick: perSecond(9),
  /** From here the walls come in, a square at a time. */
  wallsAt: seconds(56),
  wallEvery: 7,
  tossTicks: 150,
  edgeRun: perSecond(8),
  lastStretch: seconds(56),
} as const;
export const MAZE_EVENT = { drop: 1, boom: 2, hit: 3, out: 4, back: 5, got: 6, wall: 7, go: 8, end: 9, crate: 10 } as const;
/** What a square holds. */
export const SQUARE = { open: 0, block: 1, crate: 2, glass: 3 } as const;
/** What is on or in a square: nothing, a longer reach, a second bomb, a kick. */
export const THING = { none: 0, reach: 1, bomb: 2, kick: 3 } as const;
export const mazeSize = (n: number): [cols: number, rows: number] => [11 + 2 * Math.ceil(Math.min(16, n) / 4), 7 + 2 * Math.ceil(Math.min(16, n) / 6)];

export interface Bomb {
  /** Its square, and how far off the middle of it a kick has it. */
  c: number;
  r: number;
  dx: number;
  dy: number;
  /** The way a kick sends it: 0 none, 1 right, 2 down, 3 left, 4 up. */
  way: number;
  by: number;
  reach: number;
  left: number;
}
export interface Walker extends PartySeat {
  /** From the middle of the first square. */
  x: number;
  y: number;
  /** The way they last went, as a bomb's. */
  way: number;
  going: number;
  lamps: number;
  safe: number;
  reach: number;
  bombs: number;
  kick: number;
  out: number;
  lasted: number;
  /** Out: how far round the wall they are, and the wait for the next toss. */
  round: number;
  wait: number;
  hits: number;
  crates: number;
  place: number;
  hurt: number;
}
export interface MazeState extends PartyState<Walker> {
  part: 0 | 1 | 2;
  at: number;
  squares: number[];
  things: number[];
  /** Ticks each square is on fire for, and whose fire. */
  fire: number[];
  whose: number[];
  bombs: Bomb[];
  /** How many squares the walls have taken. */
  walls: number;
}
const fresh = (): Walker => ({ ...newPad(), x: 0, y: 0, way: 2, going: 0, lamps: MAZE.lamps, safe: 90, reach: MAZE.reach[0], bombs: MAZE.bombs[0], kick: 0, out: 0, lasted: 0, round: 0, wait: 0, hits: 0, crates: 0, place: 0, hurt: 0 });
const WAYS = [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]] as const;
export const squareOf = (p: { x: number; y: number }): [number, number] => [Math.round(p.x / MAZE.cell), Math.round(p.y / MAZE.cell)];
const spot = (s: MazeState, c: number, r: number): number => {
  const [cols, rows] = mazeSize(s.n);
  return c < 0 || r < 0 || c >= cols || r >= rows ? -1 : r * cols + c;
};
const bombAt = (s: MazeState, c: number, r: number): Bomb | undefined => s.bombs.find((b) => b.c === c && b.r === r);

/** The squares in the order the walls take them: round the outside, and in. */
export function wallOrder(n: number): number[] {
  const [cols, rows] = mazeSize(n);
  const out: number[] = [];
  let [a, b, c, d] = [0, 0, cols - 1, rows - 1];
  while (a <= c && b <= d) {
    for (let x = a; x <= c; x++) out.push(b * cols + x);
    for (let y = b + 1; y <= d; y++) out.push(y * cols + c);
    if (d > b) for (let x = c - 1; x >= a; x--) out.push(d * cols + x);
    if (c > a) for (let y = d - 1; y > b; y--) out.push(y * cols + a);
    a++, b++, c--, d--;
  }
  return out;
}
/** Where somebody out on the wall stands, and the way they face in: `round` is a length along the top of it, from the top left. */
export function onWall(n: number, round: number): { x: number; y: number; way: number } {
  const [cols, rows] = mazeSize(n);
  const [w, h] = [cols * MAZE.cell, rows * MAZE.cell];
  const all = 2 * (w + h);
  let at = ((round % all) + all) % all;
  const half = MAZE.cell >> 1;
  if (at < w) return { x: at - half, y: -MAZE.cell, way: 2 };
  at -= w;
  if (at < h) return { x: w, y: at - half, way: 3 };
  at -= h;
  if (at < w) return { x: w - at - half, y: h, way: 4 };
  at -= w;
  return { x: -MAZE.cell, y: h - at - half, way: 1 };
}

function setOut(s: MazeState, seats: readonly number[]): void {
  const [cols, rows] = mazeSize(s.n);
  const home: [number, number][] = [];
  // Even places round the edge, two in for every third when there are many.
  seats.forEach((seat, i) => {
    const at = onWall(s.n, Math.floor((2 * (cols + rows) * MAZE.cell * (2 * i + 1)) / (2 * seats.length)));
    let [c, r] = squareOf({ x: clamp(at.x, 0, (cols - 1) * MAZE.cell), y: clamp(at.y, 0, (rows - 1) * MAZE.cell) });
    while (home.some(([a, b]) => a === c && b === r) || (c % 2 && r % 2)) c = (c + 1) % cols;
    home.push([c, r]);
    Object.assign(s.seats[seat]!, { x: c * MAZE.cell, y: r * MAZE.cell });
  });
  s.squares = Array.from({ length: cols * rows }, (_, i) => {
    const [c, r] = [i % cols, Math.floor(i / cols)];
    if (c % 2 && r % 2) return SQUARE.block;
    const roll = chance(s, 100);
    return home.some(([a, b]) => Math.abs(a - c) + Math.abs(b - r) < 3 && (a === c || b === r || Math.abs(a - c) + Math.abs(b - r) < 2)) ? SQUARE.open : roll < 48 ? SQUARE.crate : roll < 60 ? SQUARE.glass : SQUARE.open;
  });
  s.things = s.squares.map((q) => {
    const roll = chance(s, 100);
    if (q !== SQUARE.glass && (q !== SQUARE.crate || roll > 34)) return THING.none;
    const which = chance(s, 10);
    return which < 5 ? THING.reach : which < 8 ? THING.bomb : THING.kick;
  });
  s.fire = s.squares.map(() => 0);
  s.whose = s.squares.map(() => -1);
}

function lose(s: MazeState, seat: number, by: number): void {
  const p = s.seats[seat]!;
  Object.assign(p, { lamps: p.lamps - 1, safe: MAZE.safeTicks, hurt: p.hurt + 1 });
  happened(s, MAZE_EVENT.hit, seat, p.x, p.y, by);
  const who = by >= 0 && by !== seat ? s.seats[by] : null;
  if (who) {
    who.hits++;
    if (who.here && who.out && s.at < MAZE.lastStretch) {
      // In over the wall, at the nearest open square.
      const [c, r] = nearest(s, who);
      Object.assign(who, { out: 0, lamps: 1, safe: MAZE.safeTicks, x: c * MAZE.cell, y: r * MAZE.cell });
      happened(s, MAZE_EVENT.back, by, who.x, who.y);
    }
  }
  if (p.lamps) return;
  const [cols, rows] = mazeSize(s.n);
  Object.assign(p, { out: 1, lasted: s.at, wait: 60, going: 0, round: seat * MAZE.cell * Math.floor((2 * (cols + rows)) / Math.max(1, s.n)) });
  happened(s, MAZE_EVENT.out, seat, p.x, p.y);
}
function nearest(s: MazeState, p: Walker): [number, number] {
  const [cols] = mazeSize(s.n);
  const at = p.out ? onWall(s.n, p.round) : p;
  let best = [0, 0] as [number, number];
  let gap = Infinity;
  s.squares.forEach((q, i) => {
    const [c, r] = [i % cols, Math.floor(i / cols)];
    const d = Math.abs(c * MAZE.cell - at.x) + Math.abs(r * MAZE.cell - at.y);
    if (q === SQUARE.open && !bombAt(s, c, r) && !s.fire[i] && d < gap) [best, gap] = [[c, r], d];
  });
  return best;
}

function boom(s: MazeState, first: Bomb): void {
  const going = [first];
  while (going.length) {
    const b = going.pop()!;
    if (!s.bombs.includes(b)) continue;
    s.bombs.splice(s.bombs.indexOf(b), 1);
    happened(s, MAZE_EVENT.boom, b.by, b.c * MAZE.cell, b.r * MAZE.cell, b.reach);
    const burn = (i: number): void => {
      s.fire[i] = MAZE.fireTicks;
      s.whose[i] = b.by;
    };
    burn(spot(s, b.c, b.r));
    for (const [dx, dy] of WAYS.slice(1))
      for (let k = 1; k <= b.reach; k++) {
        const i = spot(s, b.c + dx * k, b.r + dy * k);
        if (i < 0 || s.squares[i] === SQUARE.block) break;
        const next = bombAt(s, b.c + dx * k, b.r + dy * k);
        if (next) going.push(next);
        burn(i);
        if (s.squares[i] === SQUARE.open) continue;
        s.squares[i] = SQUARE.open;
        const who = s.seats[b.by];
        if (who) who.crates++;
        happened(s, MAZE_EVENT.crate, b.by, (b.c + dx * k) * MAZE.cell, (b.r + dy * k) * MAZE.cell);
        break;
      }
  }
}

/** One step the way the stick leans, kept to the middle of the path so that a thumb needn't be exact. */
function walk(s: MazeState, p: Walker, sx: number, sy: number, fast: number): void {
  const [c, r] = squareOf(p);
  const [ox, oy] = [p.x - c * MAZE.cell, p.y - r * MAZE.cell];
  const shut = (a: number, b: number): boolean => {
    const i = spot(s, a, b);
    return i < 0 || s.squares[i] !== SQUARE.open || !!bombAt(s, a, b);
  };
  const go = (way: number): boolean => {
    const [dx, dy] = WAYS[way]!;
    const along = dx ? ox * dx : oy * dy;
    const off = dx ? oy : ox;
    if (along >= 0 && shut(c + dx, r + dy)) {
      const b = bombAt(s, c + dx, r + dy);
      if (b && p.kick && !b.way && !shut(c + 2 * dx, r + 2 * dy)) b.way = way;
      // Up to the middle of its square, and no further.
      return false;
    }
    // Round a corner: across to the middle of the path first, then on.
    const cross = clamp(-off, -fast, fast);
    const on = Math.abs(off) > part(MAZE.cell, 1, 5) ? 0 : fast - part(Math.abs(cross), 1, 2);
    if (dx) [p.x, p.y] = [p.x + dx * on, p.y + cross];
    else [p.x, p.y] = [p.x + cross, p.y + dy * on];
    Object.assign(p, { way, going: 1 });
    return true;
  };
  p.going = 0;
  const [ax, ay] = [Math.abs(sx), Math.abs(sy)];
  if (Math.max(ax, ay) < 4) return;
  const sides = [sx > 0 ? 1 : 3, sy > 0 ? 2 : 4] as const;
  const [one, two] = ax >= ay ? [sides[0], sides[1]] : [sides[1], sides[0]];
  if (go(one)) return;
  if (Math.min(ax, ay) * 3 > Math.max(ax, ay) && go(two)) return;
  p.way = one;
}
/** A figure on its own steps out of the way of a bomb, if there is a way, and waits. */
function steps(s: MazeState, p: Walker): [number, number] {
  const [c, r] = squareOf(p);
  const hot = (a: number, b: number): boolean => s.fire[spot(s, a, b)]! > 0 || s.bombs.some((q) => (q.c === a && Math.abs(q.r - b) <= q.reach) || (q.r === b && Math.abs(q.c - a) <= q.reach));
  if (!hot(c, r)) return [0, 0];
  for (const [dx, dy] of WAYS.slice(1)) if (spot(s, c + dx, r + dy) >= 0 && s.squares[spot(s, c + dx, r + dy)] === SQUARE.open && !bombAt(s, c + dx, r + dy) && !hot(c + dx, r + dy)) return [dx * 8, dy * 8];
  return [0, 0];
}

function play(s: MazeState, pressed: readonly boolean[]): void {
  const [cols, rows] = mazeSize(s.n);
  s.fire = s.fire.map((f) => (f ? f - 1 : 0));
  // Kicked bombs roll, then every fuse burns.
  for (const b of s.bombs) {
    b.left--;
    if (!b.way) continue;
    const [dx, dy] = WAYS[b.way]!;
    b.dx += dx * MAZE.kick;
    b.dy += dy * MAZE.kick;
    const past = Math.abs(b.dx + b.dy) >= MAZE.cell;
    const shut = (k: number): boolean => {
      const i = spot(s, b.c + dx * k, b.r + dy * k);
      return i < 0 || s.squares[i] !== SQUARE.open || s.bombs.some((q) => q !== b && q.c === b.c + dx * k && q.r === b.r + dy * k) || s.seats.some((p) => p?.here && !p.out && squareOf(p)[0] === b.c + dx * k && squareOf(p)[1] === b.r + dy * k);
    };
    if (shut(1)) Object.assign(b, { dx: 0, dy: 0, way: 0 });
    else if (past) Object.assign(b, { c: b.c + dx, r: b.r + dy, dx: 0, dy: 0, way: shut(2) ? 0 : b.way });
  }
  for (const [i, p] of s.seats.entries()) {
    if (!p?.here) continue;
    if (p.safe) p.safe--;
    if (p.wait) p.wait--;
    if (p.out) {
      const at = onWall(s.n, p.round);
      // Right is right along the top and the bottom; up is up at the sides.
      const push = at.way === 2 ? p.px : at.way === 4 ? -p.px : at.way === 3 ? p.py : -p.py;
      p.round += part(push, MAZE.edgeRun, 16);
      if (!pressed[i] || p.wait) continue;
      const [c, r] = squareOf({ x: clamp(at.x, 0, (cols - 1) * MAZE.cell), y: clamp(at.y, 0, (rows - 1) * MAZE.cell) });
      const [dx, dy] = WAYS[at.way]!;
      // Three squares in, or the first open one short of that.
      const k = [2, 3, 1, 4, 0].find((q) => spot(s, c + dx * q, r + dy * q) >= 0 && s.squares[spot(s, c + dx * q, r + dy * q)] === SQUARE.open && !bombAt(s, c + dx * q, r + dy * q));
      if (k === undefined) continue;
      p.wait = MAZE.tossTicks;
      s.bombs.push({ c: c + dx * k, r: r + dy * k, dx: 0, dy: 0, way: 0, by: i, reach: 2, left: MAZE.fuse });
      happened(s, MAZE_EVENT.drop, i, (c + dx * k) * MAZE.cell, (r + dy * k) * MAZE.cell, 1);
      continue;
    }
    const [sx, sy] = onItsOwn(p) ? steps(s, p) : [p.px, p.py];
    walk(s, p, sx, sy, onItsOwn(p) ? part(MAZE.run, 1, 2) : MAZE.run);
    const [c, r] = squareOf(p);
    const here = spot(s, c, r);
    if (s.things[here] && s.squares[here] === SQUARE.open) {
      const thing = s.things[here]!;
      s.things[here] = THING.none;
      if (thing === THING.reach) p.reach = Math.min(MAZE.reach[1], p.reach + 1);
      else if (thing === THING.bomb) p.bombs = Math.min(MAZE.bombs[1], p.bombs + 1);
      else p.kick = 1;
      happened(s, MAZE_EVENT.got, i, p.x, p.y, thing);
    }
    if (pressed[i] && s.part === 1 && !bombAt(s, c, r) && s.bombs.filter((b) => b.by === i).length < p.bombs) {
      s.bombs.push({ c, r, dx: 0, dy: 0, way: 0, by: i, reach: p.reach, left: MAZE.fuse });
      happened(s, MAZE_EVENT.drop, i, c * MAZE.cell, r * MAZE.cell);
    }
  }
  for (const b of [...s.bombs]) if (s.bombs.includes(b) && (b.left <= 0 || s.fire[spot(s, b.c, b.r)]! > 0)) boom(s, b);
  for (const [i, p] of s.seats.entries()) {
    if (!p?.here || p.out || p.safe) continue;
    const at = spot(s, ...squareOf(p));
    if (s.fire[at]! > 4) lose(s, i, s.whose[at]!);
  }
  if (s.at < MAZE.wallsAt || (s.at - MAZE.wallsAt) % MAZE.wallEvery) return;
  const order = wallOrder(s.n);
  // The last few squares are left, so there is somewhere to stand.
  if (s.walls >= order.length - 9) return;
  const i = order[s.walls++]!;
  s.squares[i] = SQUARE.block;
  s.things[i] = THING.none;
  const [c, r] = [i % cols, Math.floor(i / cols)];
  s.bombs = s.bombs.filter((b) => b.c !== c || b.r !== r);
  happened(s, MAZE_EVENT.wall, -1, c * MAZE.cell, r * MAZE.cell);
  for (const [seat, p] of s.seats.entries()) {
    if (!p?.here || p.out || squareOf(p)[0] !== c || squareOf(p)[1] !== r) continue;
    const [a, b] = nearest(s, p);
    [p.x, p.y] = [a * MAZE.cell, b * MAZE.cell];
    if (!p.safe) lose(s, seat, -1);
  }
}

const LENGTH = MAZE.readyTicks + MAZE.runTicks + MAZE.cheerTicks;
export const blastMaze = partySim<MazeState>({
  id: "blastmaze",
  rev: 1,
  runTicks: LENGTH,
  enterTicks: MAZE.readyTicks + MAZE.lastStretch,
  init: (seed) => ({ tick: 0, rng: seed | 0, n: 2, seats: emptySeats(), events: [], part: 0, at: 0, squares: [], things: [], fire: [], whose: [], bombs: [], walls: 0 }),
  step(prev, turn) {
    const { s, news } = partyTurn<Walker, MazeState>(prev, turn, fresh);
    Object.assign(s, { squares: [...s.squares], things: [...s.things], whose: [...s.whose], bombs: s.bombs.map((b) => ({ ...b })) });
    if (s.tick === 1) setOut(s, shuffled(s, news.fresh));
    else for (const seat of news.fresh) {
      const [c, r] = nearest(s, s.seats[seat]!);
      Object.assign(s.seats[seat]!, { x: c * MAZE.cell, y: r * MAZE.cell, lamps: 3 });
    }
    for (const seat of news.back) {
      const p = s.seats[seat]!;
      p.safe = MAZE.safeTicks;
      if (!p.out && s.squares[spot(s, ...squareOf(p))] !== SQUARE.open) {
        const [c, r] = nearest(s, p);
        [p.x, p.y] = [c * MAZE.cell, r * MAZE.cell];
      }
    }
    s.at++;
    if (s.part === 0) {
      play({ ...s, at: 0 }, news.pressed.map(() => false));
      if (s.at >= MAZE.readyTicks) {
        Object.assign(s, { part: 1, at: 0 });
        happened(s, MAZE_EVENT.go, -1);
      }
      return s;
    }
    if (s.part === 2) return s;
    play(s, news.pressed);
    const all = s.seats.flatMap((p) => (p ? [p] : []));
    const left = all.filter((p) => p.here && !p.out).length;
    if (s.at >= MAZE.runTicks || (s.at > MAZE.lastStretch && left <= 1)) {
      const until = all.map((p) => (p.here && !p.out ? 1_000_000 + p.lamps : p.lasted));
      all.forEach((p, i) => (p.place = placeWorth(1 + until.filter((u) => u > until[i]!).length, all.length, 60)));
      Object.assign(s, { part: 2, at: 0, bombs: [], fire: s.fire.map(() => 0) });
      happened(s, MAZE_EVENT.end, -1);
    }
    return s;
  },
  isOver: (s) => s.part === 2 && s.at >= MAZE.cheerTicks,
  won: (s) => s.part === 2,
  marks: (s) => [s.part, s.bombs.length, s.walls, ...s.seats.map((p) => (p ? p.hits * 1_000 + p.crates * 10 + p.lamps : -1))],
  parts(s, seat) {
    const p = s.seats[seat]!;
    return [
      { name: "Lasting", points: p.place, most: 60 },
      { name: "Lamps left", points: p.lamps * 8, most: 40 },
      { name: "Hits", points: Math.min(60, p.hits * 10), most: 60 },
      { name: "Crates", points: Math.min(40, p.crates * 2), most: 40 },
    ];
  },
  sums: (s) => [
    s.tick, s.rng, s.n, s.part, s.at, s.walls, ...s.squares, ...s.things, ...s.fire, ...s.bombs.flatMap((b) => [b.c, b.r, b.dx, b.dy, b.way, b.by, b.reach, b.left]),
    ...s.seats.flatMap((p) => (p ? [...padSums(p), p.x, p.y, p.way, p.going, p.lamps, p.safe, p.reach, p.bombs, p.kick, p.out, p.lasted, p.round, p.wait, p.hits, p.crates, p.place, p.hurt] : [-1])),
  ],
});
