/**
 * The Divide live, divideLiveRev 1 (2 Jan 2027; docs/live/versus/divide.md): two runners on one board. Off your own land you lay
 * a wire; home again, the wire and every pocket it shuts off from the rival's base are yours. Crossing the rival's wire lights it
 * and the flame runs after them. First to the target, or the most land at the end; level is a draw, except in a decider, where
 * the next claim that puts somebody ahead wins.
 *
 * The Divide itself (src/lib/arcade/divide*.ts) is untouched. The lattice is its own (22 × 36, a 24 px square, an 8 px rail).
 *
 * One frame for everybody: seat 0's base is the bottom row, seat 1's the top. Each phone turns the picture half way round for
 * seat 1 (`divideLiveTurn`). The turned match with the seats swapped is exactly the same match (live-divide-check), so a tick
 * works out both seats' moves, touches, flames and claims against the same board, one kind after the other.
 *
 * Whole numbers only. A spark's place is always an odd number and every edge an even one, so no turn of the board lands on a line.
 */
import { inputRange, isqrt, rngBelow, TICKS_PER_SECOND, type ArcadeInputEvent } from "@/lib/arcade/engine";
import { fieldChecksum, type FieldGame, type FieldSetup } from "../../field/game";
import { DIVIDE_LIVE_TUNING, type DivideLiveTuning } from "./tuning";

export const DIVIDE_LIVE_REV = 1;
export const DIVIDE_LIVE_COLS = 22;
export const DIVIDE_LIVE_ROWS = 36;
const COLS = DIVIDE_LIVE_COLS;
const ROWS = DIVIDE_LIVE_ROWS;
const N = COLS * ROWS;
/** A square and the rail, 1/256 px; the field, px. */
const CU = 24 * 256;
const EDGE = 8 * 256;
export const DIVIDE_LIVE_SQUARE = CU;
export const DIVIDE_LIVE_W = 496;
export const DIVIDE_LIVE_H = 832;
/** Squares that count: the field without the two base rows. */
export const DIVIDE_LIVE_FIELD = (COLS - 2) * (ROWS - 4);
/** A spark's radius, and how near its middle comes to a wire's to light it, 1/256 px. */
export const DIVIDE_LIVE_SPARK_R = 7;
const R = DIVIDE_LIVE_SPARK_R * 256;
const REACH = 10 * 256;

/** `a`: 1 up, 2 right, 3 down, 4 left, 5 stop (as the solo game's inputs). */
export const DIVIDE_LIVE_INPUT = 11;
const STOP = 5;
const STEP = [0, -COLS, 1, COLS, -1];
/** A turn asked for this soon past a square's middle is still taken there. */
const LATE = 3 * 717;

/** Who owns a square: nobody, seat 0, seat 1; the rail is a wall to both. */
export const OPEN = 0;
export const RAIL = 3;

export interface DivideRunner {
  /** The square they are on or have just left, the one they are running to (-1: standing) and how far, 1/256 px. */
  cell: number;
  to: number;
  prog: number;
  dir: number;
  /** The turns asked for and not taken yet. */
  want: number;
  want2: number;
  /** The wire: the squares run through since leaving home, and the last one of home. */
  trail: readonly number[];
  anchor: number;
  /** A flame on it: its place along it (1/256 squares from home), the ticks it still smoulders, and whose it is (2: a spark's). */
  fire: { at: number; hold: number; by: number } | null;
  /** The tick they are back on; 0 while in play. */
  down: number;
}
export interface DivideLiveSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** The tick it was put out on; 0 while it flies. */
  out: number;
}
/** What last happened to a seat, for the picture and the words only. */
export interface DivideLiveNews {
  /** Their last claim: when, the squares it added (points, beacons and all) and the squares taken from the rival. */
  claim: { t: number; n: number; stolen: number; at: number } | null;
  /** The last time they were caught: when, by whom (2: a spark), and the square. */
  caught: { t: number; by: number; at: number } | null;
}
export interface DivideLiveState {
  tick: number;
  decider: number;
  owner: readonly number[];
  /** The board's own number: it changes when any square changes hands. */
  ground: number;
  p: readonly [DivideRunner, DivideRunner];
  sparks: readonly DivideLiveSpark[];
  /** The top left of the four squares under each beacon, and who holds it (0 nobody, 1, 2). */
  beacons: readonly number[];
  held: readonly number[];
  points: readonly [number, number];
  cuts: readonly [number, number];
  news: readonly [DivideLiveNews, DivideLiveNews];
}

const isRail = (i: number) => i % COLS === 0 || i % COLS === COLS - 1 || i < COLS || i >= N - COLS;
/** Each seat's base row. */
const baseRow = (seat: number) => (seat === 0 ? ROWS - 2 : 1);
const inBase = (cell: number, seat: number) => !isRail(cell) && Math.floor(cell / COLS) === baseRow(seat);
/** Where a seat starts, and starts again. */
export const divideLiveHome = (seat: number): number => (seat === 0 ? (ROWS - 2) * COLS + 10 : COLS + 11);

const X: number[] = [];
const Y: number[] = [];
for (let i = 0; i < N; i++) {
  X.push(EDGE + ((i % COLS) - 1) * CU + CU / 2);
  Y.push(EDGE + (Math.floor(i / COLS) - 1) * CU + CU / 2);
}
/** A square's middle, 1/256 px (the rail's squares: as if they were whole ones). */
export const divideLiveX = (cell: number): number => X[cell]!;
export const divideLiveY = (cell: number): number => Y[cell]!;
const line = (p: number, n: number) => (p < EDGE ? 0 : Math.min(n - 1, 1 + Math.floor((p - EDGE) / CU)));
const cellAt = (x: number, y: number) => line(y, ROWS) * COLS + line(x, COLS);
/** Where a runner is, 1/256 px. */
export function divideRunnerAt({ cell, to, prog }: Pick<DivideRunner, "cell" | "to" | "prog">): { x: number; y: number } {
  const way = to < 0 ? 0 : to - cell;
  return { x: X[cell]! + (Math.abs(way) === 1 ? way * prog : 0), y: Y[cell]! + (Math.abs(way) === COLS ? Math.sign(way) * prog : 0) };
}
/** How far along their wire a runner is, 1/256 squares from home. */
export const divideWireHead = (r: Pick<DivideRunner, "trail" | "to" | "prog">): number => r.trail.length * 256 + (r.to < 0 ? 0 : Math.floor((r.prog * 256) / CU));

/** Whether a seat can run to that square: not the rail, nor the rival's base. */
export const divideLiveCan = (seat: number, cell: number, dir: number): boolean => dir >= 1 && dir <= 4 && !isRail(cell + STEP[dir]!) && !inBase(cell + STEP[dir]!, 1 - seat);
export const divideLiveNext = (cell: number, dir: number): number => cell + STEP[dir]!;

const fresh = (seat: number, down: number): DivideRunner => ({ cell: divideLiveHome(seat), to: -1, prog: 0, dir: 0, want: 0, want2: 0, trail: [], anchor: -1, fire: null, down });

const SEEN = new Uint8Array(N);
const QUEUE = new Int32Array(N);
/** The squares a closed wire takes: the wire, and all that no longer reaches the rival's base. Board order. */
export function divideClaim(owner: readonly number[], seat: number, trail: readonly number[]): number[] {
  const mine = seat + 1;
  SEEN.fill(0);
  for (const cell of trail) SEEN[cell] = 2;
  let top = 0;
  for (let c = 1; c < COLS - 1; c++) {
    const cell = baseRow(1 - seat) * COLS + c;
    SEEN[cell] = 1;
    QUEUE[top++] = cell;
  }
  while (top) {
    const cell = QUEUE[--top]!;
    for (let d = 1; d <= 4; d++) {
      const next = cell + STEP[d]!;
      if (SEEN[next] || owner[next] === mine || owner[next] === RAIL) continue;
      SEEN[next] = 1;
      QUEUE[top++] = next;
    }
  }
  const out: number[] = [];
  for (let i = 0; i < N; i++) if (SEEN[i] !== 1 && owner[i] !== mine && owner[i] !== RAIL) out.push(i);
  return out;
}

const holds = (owner: readonly number[], beacons: readonly number[]): number[] =>
  beacons.map((b) => (owner[b]! && owner[b] === owner[b + 1] && owner[b] === owner[b + COLS] && owner[b] === owner[b + COLS + 1] ? owner[b]! : 0));

export function divideLiveWith(T: DivideLiveTuning): FieldGame<DivideLiveState> {
  const fullTicks = T.seconds * TICKS_PER_SECOND;
  const runTicks = fullTicks + T.extraSeconds * TICKS_PER_SECOND;

  const count = (owner: readonly number[], held: readonly number[]): [number, number] => {
    const out: [number, number] = [0, 0];
    for (let r = 2; r < ROWS - 2; r++) for (let c = 1; c < COLS - 1; c++) if (owner[r * COLS + c]) out[owner[r * COLS + c]! - 1]!++;
    for (const h of held) if (h) out[h - 1]! += T.beacon;
    return out;
  };

  const init = (seed: number, setup: FieldSetup): DivideLiveState => {
    let rng = (seed ^ 0x0d171de2) | 0;
    const draw = (n: number) => {
      const r = rngBelow(rng, n);
      rng = r.state;
      return r.value;
    };
    const owner: number[] = [];
    for (let i = 0; i < N; i++) owner.push(isRail(i) ? RAIL : inBase(i, 0) ? 1 : inBase(i, 1) ? 2 : OPEN);
    // One beacon in the very middle, and a pair half a turn apart: one on the left and one on the right.
    const b = (12 + draw(8)) * COLS + (draw(2) ? 2 + draw(5) : 14 + draw(5));
    const beacons = [b, 17 * COLS + 10, N - 1 - (b + COLS + 1)];
    // A pair of sparks, half a turn apart, between two and ten rows from the middle.
    const x = EDGE + CU + 2 * draw(9 * CU) + 1;
    const y = EDGE + 18 * CU + 2 * CU + 2 * draw(3 * CU) + 1;
    const side = 2 * Math.trunc((T.spark * (45 + draw(41))) / 200);
    const long = 2 * Math.trunc(isqrt(T.spark * T.spark - side * side) / 2);
    const vx = draw(2) ? side : -side;
    const vy = draw(2) ? long : -long;
    const sparks: DivideLiveSpark[] = [{ x, y, vx, vy, out: 0 }, { x: DIVIDE_LIVE_W * 256 - x, y: DIVIDE_LIVE_H * 256 - y, vx: -vx, vy: -vy, out: 0 }];
    const none = { claim: null, caught: null };
    return { tick: 0, decider: setup.decider ? 1 : 0, owner, ground: fieldChecksum(owner), p: [fresh(0, 0), fresh(1, 0)], sparks, beacons, held: [0, 0, 0], points: [0, 0], cuts: [0, 0], news: [none, none] };
  };

  const isOver = (s: DivideLiveState): boolean => {
    const [a, b] = s.points;
    if (a >= T.target || b >= T.target || s.tick >= runTicks) return true;
    return s.tick >= fullTicks && !(s.decider && a === b);
  };

  /** A player's swipe or tap. */
  const steer = (r: DivideRunner, seat: number, a: number): void => {
    if (a < 1 || a > STOP) return;
    if (a !== STOP && r.to >= 0 && !r.want && r.prog <= LATE && (a & 1) !== (r.dir & 1) && divideLiveCan(seat, r.cell, a)) {
      r.dir = a;
      r.to = divideLiveNext(r.cell, a);
      return;
    }
    if (a === r.dir && r.to >= 0 && !r.want) return;
    if (r.want && r.want !== a) r.want2 = a;
    else r.want = a;
  };
  /** At a square's middle: the turn asked for, or straight on, or stop. */
  const choose = (r: DivideRunner, seat: number, home: boolean): void => {
    const ask = r.want;
    r.want = r.want2;
    r.want2 = 0;
    if (ask === STOP && home) {
      r.to = -1;
      r.dir = 0;
      r.prog = 0;
      return;
    }
    if (ask && ask !== STOP && divideLiveCan(seat, r.cell, ask)) r.dir = ask;
    if (divideLiveCan(seat, r.cell, r.dir)) r.to = divideLiveNext(r.cell, r.dir);
    else {
      r.to = -1;
      r.prog = 0;
    }
  };
  /** One tick's run. The square whose middle they came to, or -1. */
  const run = (r: DivideRunner, seat: number, owner: readonly number[]): number => {
    const mine = seat + 1;
    if (r.to < 0) {
      if (!r.want) return -1;
      choose(r, seat, owner[r.cell] === mine);
      if (r.to < 0) return -1;
    }
    r.prog += owner[r.cell] === mine && owner[r.to] === mine ? T.run : T.speed;
    if (r.prog < CU) return -1;
    const from = r.cell;
    r.cell = r.to;
    r.prog -= CU;
    if (owner[r.cell] !== mine) {
      if (!r.trail.length) r.anchor = from;
      const again = r.trail.indexOf(r.cell);
      // Their own wire crossed, or taken up again: what lay beyond it is gone.
      r.trail = again < 0 ? [...r.trail, r.cell] : r.trail.slice(0, again + 1);
    }
    choose(r, seat, owner[r.cell] === mine);
    return r.cell;
  };
  const light = (r: DivideRunner, at: number, by: number): void => {
    if (!r.fire) r.fire = { at, hold: T.smoulder, by };
    else if (at > r.fire.at) r.fire = { at, hold: r.fire.hold, by };
  };

  const fly = (q: DivideLiveSpark, owner: readonly number[]): DivideLiveSpark => {
    let { x, y, vx, vy } = q;
    if (owner[cellAt(x + vx + (vx > 0 ? R : -R), y)]) vx = -vx;
    else x += vx;
    if (owner[cellAt(x, y + vy + (vy > 0 ? R : -R))]) vy = -vy;
    else y += vy;
    return { x, y, vx, vy, out: 0 };
  };
  /** Where a spark touches a wire, the furthest along it (1/256 squares), or -1; and it bounces off. */
  const touch = (q: DivideLiveSpark, r: DivideRunner): number => {
    if (!r.trail.length) return -1;
    const head = divideRunnerAt(r);
    for (let i = r.trail.length; i >= 0; i--) {
      const from = i ? r.trail[i - 1]! : r.anchor;
      const [ax, ay] = [X[from]!, Y[from]!];
      const last = i === r.trail.length;
      const [bx, by] = last ? [head.x, head.y] : [X[r.trail[i]!]!, Y[r.trail[i]!]!];
      const dx = q.x < Math.min(ax, bx) ? Math.min(ax, bx) - q.x : q.x > Math.max(ax, bx) ? q.x - Math.max(ax, bx) : 0;
      const dy = q.y < Math.min(ay, by) ? Math.min(ay, by) - q.y : q.y > Math.max(ay, by) ? q.y - Math.max(ay, by) : 0;
      if (dx * dx + dy * dy >= REACH * REACH) continue;
      if (ax === bx) q.vx = q.x > ax ? Math.abs(q.vx) : -Math.abs(q.vx);
      else q.vy = q.y > ay ? Math.abs(q.vy) : -Math.abs(q.vy);
      return i * 256;
    }
    return -1;
  };

  const step = (s: DivideLiveState, inputs: readonly (ArcadeInputEvent | null)[]): DivideLiveState => {
    if (isOver(s)) return s;
    const tick = s.tick + 1;
    const p: [DivideRunner, DivideRunner] = [{ ...s.p[0] }, { ...s.p[1] }];
    const news: [DivideLiveNews, DivideLiveNews] = [s.news[0], s.news[1]];
    const cuts: [number, number] = [s.cuts[0], s.cuts[1]];
    const next: DivideLiveState = { ...s, tick, p, news, cuts };
    const catchOut = (seat: 0 | 1, by: number): void => {
      if (p[seat].down) return;
      news[seat] = { ...news[seat], caught: { t: tick, by, at: p[seat].cell } };
      if (by < 2) cuts[by as 0 | 1]++;
      p[seat] = fresh(seat, tick + T.down);
    };

    // Both run.
    const came = [-1, -1];
    for (const seat of [0, 1] as const) {
      const r = p[seat];
      const input = inputs[seat];
      if (r.down) {
        if (tick < r.down) {
          if (input && input.k === DIVIDE_LIVE_INPUT && input.a >= 1 && input.a < STOP) r.want = input.a;
          continue;
        }
        r.down = 0;
      }
      if (input && input.k === DIVIDE_LIVE_INPUT) steer(r, seat, input.a);
      came[seat] = run(r, seat, s.owner);
    }
    const home = ([0, 1] as const).map((seat) => came[seat]! >= 0 && p[seat].trail.length > 0 && s.owner[came[seat]!] === seat + 1);

    // Wires crossed, and runners met on their own land.
    const lit = [-1, -1];
    for (const seat of [0, 1] as const) {
      const them = p[1 - seat]!;
      if (came[1 - seat]! >= 0) lit[seat] = (p[seat].trail.indexOf(came[1 - seat]!) + 1) * 256 || -1;
      if (came[seat]! >= 0 && came[seat] === them.cell && !them.down && !them.trail.length) lit[seat] = p[seat].trail.length * 256 || -1;
    }
    for (const seat of [0, 1] as const) if (lit[seat]! > 0 && !home[seat]) light(p[seat], lit[seat]!, 1 - seat);

    // The sparks.
    if (s.sparks.some((q) => !q.out))
      next.sparks = s.sparks.map((q) => {
        if (q.out) return q;
        const moved = fly(q, s.owner);
        for (const seat of [0, 1] as const) {
          const at = touch(moved, p[seat]);
          if (at >= 0 && !home[seat]) light(p[seat], at, 2);
        }
        return moved;
      });

    // The flames.
    for (const seat of [0, 1] as const) {
      const { fire } = p[seat];
      if (!fire || home[seat]) continue;
      if (fire.hold > 0) p[seat].fire = { ...fire, hold: fire.hold - 1 };
      else {
        const at = fire.at + T.fire;
        if (at >= divideWireHead(p[seat])) catchOut(seat, fire.by);
        else p[seat].fire = { ...fire, at };
      }
    }

    // The claims, each worked out on the board as it stood.
    if (home[0] || home[1]) {
      const took = ([0, 1] as const).map((seat) => (home[seat] ? divideClaim(s.owner, seat, p[seat].trail) : []));
      const both = new Set(took[0]!.length && took[1]!.length ? took[0]!.filter((cell) => took[1]!.includes(cell)) : []);
      const owner = [...s.owner];
      for (const seat of [0, 1] as const) for (const cell of took[seat]!) if (!both.has(cell)) owner[cell] = seat + 1;
      next.owner = owner;
      next.ground = fieldChecksum(owner);
      next.held = holds(owner, s.beacons);
      next.points = count(owner, next.held);
      next.sparks = next.sparks.map((q) => (!q.out && owner[cellAt(q.x, q.y)] ? { ...q, out: tick } : q));
      for (const seat of [0, 1] as const) {
        if (!home[seat]) continue;
        const own = took[seat]!.filter((cell) => !both.has(cell));
        news[seat] = { ...news[seat], claim: { t: tick, n: next.points[seat] - s.points[seat], stolen: own.filter((cell) => s.owner[cell] === 2 - seat).length, at: p[seat].trail[p[seat].trail.length >> 1]! } };
        p[seat].trail = [];
        p[seat].anchor = -1;
        p[seat].fire = null;
      }
      for (const seat of [0, 1] as const) {
        const r = p[seat];
        const theirs = 2 - seat;
        if (r.down) continue;
        if (owner[r.cell] === theirs && s.owner[r.cell] !== theirs) catchOut(seat, 1 - seat);
        else
          for (let i = r.trail.length - 1; i >= 0; i--)
            if (owner[r.trail[i]!] === theirs && s.owner[r.trail[i]!] !== theirs) {
              light(r, (i + 1) * 256, 1 - seat);
              break;
            }
      }
    }
    return next;
  };

  return {
    id: "dividelive", rev: DIVIDE_LIVE_REV, seats: 2, oneLevel: true, runTicks, delayTicks: T.delayTicks, late: "queue", sendMs: 100,
    inputRanges: [inputRange(DIVIDE_LIVE_INPUT, [1, STOP])],
    init, step, isOver,
    standing: ({ points: [a, b] }) => ({ points: [a, b], winner: a === b ? null : a > b ? 0 : 1 }),
    score: (result, seat) => Math.trunc((200 * Math.min(T.target, result.points[seat]!)) / T.target),
    sums: (s) => [
      s.tick, s.decider, s.ground, ...s.held, ...s.points, ...s.cuts,
      ...s.p.flatMap((r) => [r.cell, r.to, r.prog, r.dir, r.want, r.want2, r.anchor, r.down, ...(r.fire ? [r.fire.at, r.fire.hold, r.fire.by] : [-1]), ...r.trail]),
      ...s.sparks.flatMap((q) => [q.x, q.y, q.vx, q.vy, q.out]),
    ],
  };
}

export const divideLiveGame = divideLiveWith(DIVIDE_LIVE_TUNING);

const TURNED = [0, 3, 4, 1, 2, 5];
/** A way, seen from the other end. */
export const divideLiveTurnDir = (dir: number): number => TURNED[dir] ?? dir;
const turnCell = (cell: number) => (cell < 0 ? cell : N - 1 - cell);
const turnSeat = (by: number) => (by < 2 ? 1 - by : by);
/** The match turned half way round with the seats swapped: what seat 1 sees (and the fairness proof's mirror). */
export function divideLiveTurn(s: DivideLiveState): DivideLiveState {
  const runner = (r: DivideRunner): DivideRunner => ({
    ...r, cell: turnCell(r.cell), to: turnCell(r.to), dir: divideLiveTurnDir(r.dir), want: divideLiveTurnDir(r.want), want2: divideLiveTurnDir(r.want2),
    trail: r.trail.map(turnCell), anchor: turnCell(r.anchor), fire: r.fire && { ...r.fire, by: turnSeat(r.fire.by) },
  });
  const news = (n: DivideLiveNews): DivideLiveNews => ({ claim: n.claim && { ...n.claim, at: turnCell(n.claim.at) }, caught: n.caught && { ...n.caught, by: turnSeat(n.caught.by), at: turnCell(n.caught.at) } });
  const other = (o: number) => (o === 1 ? 2 : o === 2 ? 1 : o);
  const owner = turnOwner(s.owner);
  return {
    ...s, owner, ground: fieldChecksum(owner), p: [runner(s.p[1]), runner(s.p[0])],
    sparks: [...s.sparks].reverse().map((q) => ({ x: DIVIDE_LIVE_W * 256 - q.x, y: DIVIDE_LIVE_H * 256 - q.y, vx: -q.vx, vy: -q.vy, out: q.out })),
    beacons: [...s.beacons].reverse().map((b) => N - 1 - (b + COLS + 1)), held: [...s.held].reverse().map(other),
    points: [s.points[1], s.points[0]], cuts: [s.cuts[1], s.cuts[0]], news: [news(s.news[1]), news(s.news[0])],
  };
}
const turns = new WeakMap<readonly number[], number[]>();
function turnOwner(owner: readonly number[]): number[] {
  let out = turns.get(owner);
  if (!out) {
    out = [...owner].reverse().map((o) => (o === 1 ? 2 : o === 2 ? 1 : o));
    turns.set(owner, out);
  }
  return out;
}
