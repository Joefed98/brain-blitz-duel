/**
 * Circuit Duel live, circuitLiveRev 1 (2 Jan 2027; docs/live/versus/circuit.md): two sparks on one board of tiles. Each runs
 * along the wire it meets and leaves live wire behind it, a wall to the other. A tap turns any free tile, for either player.
 * Gold terminals are points; running back into your own live wire closes a loop, and everything inside it is yours.
 *
 * Circuit Duel itself (src/lib/arcade/circuit*.ts) is untouched: this has a board of its own, 7 × 9, and shares a tile's sides
 * and turns. Seat 0 starts at the bottom, seat 1 at the top. The board turned half way round with the seats swapped is the same
 * board (live-circuit-check), so each tick works out both seats' taps, moves, loops and burns against the same board.
 * Whole numbers only.
 */
import { CT_COLS, CT_CORNER, CT_CROSS, CT_DX, CT_DY, CT_N, CT_OPP, CT_P_ONE, CT_S, CT_SIDES, CT_STRAIGHT, ctAccepts, ctExitFor, ctHash, ctRotate } from "@/lib/arcade/circuitBase";
import { inputRange, TICKS_PER_SECOND, type ArcadeInputEvent } from "@/lib/arcade/engine";
import { fieldChecksum, type FieldGame, type FieldSetup } from "../../field/game";
import { CIRCUIT_LIVE_TUNING, type CircuitLiveTuning } from "./tuning";

export const CIRCUIT_LIVE_REV = 1;
export const CL_COLS = CT_COLS + 1;
export const CL_ROWS = 9;
export const CL_CELLS = CL_COLS * CL_ROWS;
const MID = (CL_CELLS - 1) / 2;
export const CIRCUIT_LIVE_TAP = 1;
/** The fewest tiles a ring can have. */
const LEAST_RING = 4;

/** Why a spark burnt out: the edge, a tile that doesn't meet it, the rival's wire, both on one tile, or shut in a loop. */
export const CL_EDGE = 1;
export const CL_BROKEN = 2;
export const CL_WIRE = 3;
export const CL_CLASH = 4;
export const CL_TRAPPED = 5;

/** A tile of live wire: where, and the sides it was run by. */
export interface ClStep {
  i: number;
  from: number;
  to: number;
}
export interface ClSpark {
  /** Live wire, oldest first; the last is the tile the spark is on. Empty: waiting at home. */
  trail: readonly ClStep[];
  /** How far through that tile, 1/65,536. */
  p: number;
  /** While it waits: the tick it sets off on. */
  go: number;
  /** The tiles joined up ahead, up to the most that count. */
  ready: number;
}
/** What last happened to a seat, for the picture and the words only. */
export interface ClNews {
  gold: { t: number; i: number } | null;
  loop: { t: number; ring: readonly number[]; inside: readonly number[]; golds: number; held: number; trapped: boolean; points: number } | null;
  burn: { t: number; i: number; why: number; trail: readonly ClStep[] } | null;
}
export interface CircuitLiveState {
  tick: number;
  decider: number;
  seed: number;
  grid: readonly number[];
  gen: readonly number[];
  /** 1: a gold terminal. */
  gold: readonly number[];
  /** When a tile was laid and last turned, for the picture. */
  laid: readonly number[];
  turned: readonly number[];
  /** Who turned it: 1 seat 0, 2 seat 1, 3 both at once. */
  hand: readonly number[];
  wave: number;
  s: readonly [ClSpark, ClSpark];
  points: readonly [number, number];
  news: readonly [ClNews, ClNews];
}

export const clX = (i: number) => i % CL_COLS;
export const clY = (i: number) => Math.floor(i / CL_COLS);
const half = (m: number) => ctRotate(ctRotate(m));
/** Each seat's first tile, and the side its spark comes in by. */
export const clHome = (seat: number): number => (seat === 0 ? CL_CELLS - 1 - (CL_COLS - 1) / 2 : (CL_COLS - 1) / 2);
export const clHomeSide = (seat: number): number => (seat === 0 ? CT_S : CT_N);
const next = (i: number, side: number): number => {
  const x = clX(i) + CT_DX[side]!;
  const y = clY(i) + CT_DY[side]!;
  return x < 0 || y < 0 || x >= CL_COLS || y >= CL_ROWS ? -1 : y * CL_COLS + x;
};
const onRim = (i: number) => clX(i) === 0 || clY(i) === 0 || clX(i) === CL_COLS - 1 || clY(i) === CL_ROWS - 1;

/** The tile a spark goes into next, and the side it comes in by. `i` is -1 off the board. */
export function clAhead(s: Pick<CircuitLiveState, "s">, seat: number): { i: number; from: number } {
  const { trail } = s.s[seat]!;
  const on = trail[trail.length - 1];
  return on ? { i: next(on.i, on.to), from: CT_OPP[on.to]! } : { i: clHome(seat), from: clHomeSide(seat) };
}
/** Whose live wire each tile is: 0 nobody's, 1 seat 0's, 2 seat 1's. */
export function clWires(s: Pick<CircuitLiveState, "s">): number[] {
  const out = new Array<number>(CL_CELLS).fill(0);
  for (const seat of [0, 1]) for (const q of s.s[seat]!.trail) out[q.i] = seat + 1;
  return out;
}
/** The wire already joined up ahead of a spark, and whether it stops badly within `most` tiles. */
export function clRoute(s: CircuitLiveState, seat: number, most: number, wires = clWires(s)): { steps: ClStep[]; stop: { i: number; from: number; why: number; at: number } | null; home: number } {
  const steps: ClStep[] = [];
  let { i, from } = clAhead(s, seat);
  let at = s.s[seat]!.trail.at(-1)?.i ?? clHome(seat);
  while (steps.length < most) {
    if (i < 0) return { steps, stop: { i: at, from: CT_OPP[from]!, why: CL_EDGE, at }, home: -1 };
    if (wires[i] === seat + 1 || steps.some((q) => q.i === i)) return { steps, stop: null, home: i };
    if (wires[i]) return { steps, stop: { i, from, why: CL_WIRE, at }, home: -1 };
    if (!ctAccepts(s.grid[i]!, from)) return { steps, stop: { i, from, why: CL_BROKEN, at }, home: -1 };
    const to = ctExitFor(s.grid[i]!, from);
    steps.push({ i, from, to });
    at = i;
    i = next(i, to);
    from = CT_OPP[to]!;
  }
  return { steps, stop: null, home: -1 };
}
/** What a ring shuts in: whatever can't reach the board's edge without crossing it. */
export function clInside(ring: readonly number[]): number[] {
  const seen = new Uint8Array(CL_CELLS);
  for (const i of ring) seen[i] = 1;
  const queue: number[] = [];
  for (let i = 0; i < CL_CELLS; i++) if (onRim(i) && !seen[i]) { seen[i] = 1; queue.push(i); }
  while (queue.length) {
    const i = queue.pop()!;
    for (const d of CT_SIDES) {
      const j = next(i, d);
      if (j >= 0 && !seen[j]) { seen[j] = 1; queue.push(j); }
    }
  }
  const out: number[] = [];
  for (let i = 0; i < CL_CELLS; i++) if (!seen[i]) out.push(i);
  return out;
}
/** What a loop round `ring` shuts in and counts. `them`: the tile the rival's spark is on. */
export function clLoop(T: CircuitLiveTuning, s: Pick<CircuitLiveState, "gold" | "s">, seat: number, ring: readonly number[], them: number, wires = clWires(s)) {
  const inside = ring.length >= LEAST_RING ? clInside(ring) : [];
  const golds = inside.filter((i) => s.gold[i]).length;
  const held = inside.filter((i) => wires[i] === 2 - seat).length;
  const trapped = inside.includes(them);
  return { inside, golds, held, trapped, worth: T.tile * inside.length + T.wireIn * held + T.goldIn * golds + (trapped ? T.trap : 0) };
}
/** May that seat turn that tile now? Not live wire, a terminal, nor the tile the rival's spark is about to run into. */
export function clCanTurn(s: CircuitLiveState, seat: number, i: number, wires = clWires(s)): boolean {
  return i >= 0 && i < CL_CELLS && !wires[i] && !s.gold[i] && clAhead(s, 1 - seat).i !== i;
}

/** Tile i's k-th: the same seen from either end. The edge has bends only, so a wire can always turn back in. */
function tileFor(seed: number, i: number, k: number): number {
  const own = Math.min(i, CL_CELLS - 1 - i);
  const h = ctHash([seed, 0x1c17, own, k]);
  let m = onRim(i) ? CT_CORNER : h % 100 < 30 ? CT_STRAIGHT : h % 100 < 42 || i === MID ? CT_CROSS : CT_CORNER;
  for (let n = (h >>> 12) & 3; n > 0; n--) m = ctRotate(m);
  return i > MID ? half(m) : m;
}

export function circuitLiveWith(T: CircuitLiveTuning): FieldGame<CircuitLiveState> {
  const fullTicks = T.seconds * TICKS_PER_SECOND;
  const runTicks = fullTicks + T.extraSeconds * TICKS_PER_SECOND;
  interface Board {
    grid: number[];
    gen: number[];
    gold: number[];
    laid: number[];
    turned: number[];
    hand: number[];
  }

  const lay = (b: Board, seed: number, i: number, tick: number): void => {
    b.gen[i] = b.gen[i]! + 1;
    b.grid[i] = tileFor(seed, i, b.gen[i]!);
    b.gold[i] = 0;
    b.laid[i] = tick;
    b.turned[i] = -1;
    b.hand[i] = 0;
  };
  const meet = (b: Board, seat: number): void => {
    const i = clHome(seat);
    while (!ctAccepts(b.grid[i]!, clHomeSide(seat))) b.grid[i] = ctRotate(b.grid[i]!);
  };
  /** More terminals, always a pair half a turn apart; every other time the very middle as well, if it's free. */
  const dealGold = (b: Board, seed: number, wave: number, tick: number, s: CircuitLiveState["s"]): boolean => {
    const wires = clWires({ s });
    const busy = (i: number) => wires[i]! > 0 || b.gold[i]! > 0 || [0, 1].some((seat) => { const a = clAhead({ s }, seat).i; return a >= 0 && Math.abs(clX(a) - clX(i)) + Math.abs(clY(a) - clY(i)) < 2; });
    const put = (i: number) => {
      b.gold[i] = 1;
      b.grid[i] = CT_CROSS;
      b.laid[i] = tick;
      b.turned[i] = -1;
      b.hand[i] = 0;
    };
    if (wave % 2 === 0 && !busy(MID)) put(MID);
    for (let t = 0; t < 30; t++) {
      const h = ctHash([seed, 0x601d, wave, t]);
      const i = (1 + ((h >>> 8) % (CL_ROWS - 2))) * CL_COLS + 1 + (h % (CL_COLS - 2));
      const j = CL_CELLS - 1 - i;
      if (i === j || busy(i) || busy(j) || b.gold.some((g, k) => g && [i, j].some((c) => Math.abs(clX(c) - clX(k)) + Math.abs(clY(c) - clY(k)) < 2))) continue;
      put(i);
      put(j);
      return true;
    }
    return false;
  };

  const init = (seed: number, setup: FieldSetup): CircuitLiveState => {
    const full = (v: number) => new Array<number>(CL_CELLS).fill(v);
    const b: Board = { grid: [], gen: full(0), gold: full(0), laid: full(-1), turned: full(-1), hand: full(0) };
    for (let i = 0; i < CL_CELLS; i++) b.grid.push(tileFor(seed, i, 0));
    const idle: ClSpark = { trail: [], p: 0, go: T.first, ready: 0 };
    const s: CircuitLiveState["s"] = [idle, idle];
    meet(b, 0);
    b.grid[clHome(1)] = half(b.grid[clHome(0)]!);
    dealGold(b, seed, 0, -1, s);
    const none: ClNews = { gold: null, loop: null, burn: null };
    return { tick: 0, decider: setup.decider ? 1 : 0, seed, ...b, wave: 1, s, points: [0, 0], news: [none, none] };
  };
  const isOver = (s: CircuitLiveState): boolean => {
    const [a, b] = s.points;
    if (s.tick >= runTicks) return true;
    if (a !== b && Math.max(a, b) >= T.target) return true;
    return s.tick >= fullTicks && !(s.decider && a === b);
  };
  const units = (tick: number, ready: number): number => {
    const milli = T.from + Math.trunc(((T.to - T.from) * Math.min(tick, fullTicks)) / fullTicks);
    return Math.trunc((Math.trunc((milli * CT_P_ONE) / 60_000) * (100 + T.ready * ready)) / 100);
  };

  const step = (was: CircuitLiveState, inputs: readonly (ArcadeInputEvent | null)[]): CircuitLiveState => {
    if (isOver(was)) return was;
    const tick = was.tick + 1;
    const wires = clWires(was);
    let b: Board | null = null;
    const board = (): Board => (b ??= { grid: [...was.grid], gen: [...was.gen], gold: [...was.gold], laid: [...was.laid], turned: [...was.turned], hand: [...was.hand] });

    // Taps, both against the board as it stood.
    const turns = ([0, 1] as const).flatMap((seat) => {
      const e = inputs[seat];
      return e && e.k === CIRCUIT_LIVE_TAP && clCanTurn(was, seat, e.a, wires) ? [[seat, e.a] as const] : [];
    });
    for (const [seat, i] of turns) {
      const { grid, turned, hand } = board();
      grid[i] = ctRotate(grid[i]!);
      hand[i] = (turned[i] === tick ? hand[i]! : 0) + seat + 1;
      turned[i] = tick;
    }

    const s: [ClSpark, ClSpark] = [was.s[0], was.s[1]];
    const now: CircuitLiveState = { ...was, tick, ...(b ?? {}), s, points: was.points, news: was.news };
    // Both run. `into`: the tile a spark comes to this tick.
    const into: ({ i: number; from: number } | null)[] = [null, null];
    for (const seat of [0, 1] as const) {
      const q = was.s[seat];
      if (!q.trail.length) {
        // Home waits until the rival's wire is off its first tile.
        if (tick >= q.go && wires[clHome(seat)] !== 2 - seat) into[seat] = { i: clHome(seat), from: clHomeSide(seat) };
        continue;
      }
      const ready = clRoute(now, seat, T.readyMost, wires).steps.length;
      const p = q.p + units(tick, ready);
      s[seat] = { ...q, p: p >= CT_P_ONE ? p - CT_P_ONE : p, ready };
      if (p >= CT_P_ONE) into[seat] = clAhead(was, seat);
    }
    if (!into[0] && !into[1]) return now;

    const points: [number, number] = [was.points[0], was.points[1]];
    const news: [ClNews, ClNews] = [was.news[0], was.news[1]];
    now.points = points;
    now.news = news;
    const out = [0, 0];
    const loops: (readonly number[] | null)[] = [null, null];
    const same = into[0] && into[1] && into[0].i === into[1].i && into[0].i >= 0;
    for (const seat of [0, 1] as const) {
      const to = into[seat];
      if (!to) continue;
      const q = s[seat];
      if (to.i < 0) out[seat] = CL_EDGE;
      else if (wires[to.i] === 2 - seat) out[seat] = CL_WIRE;
      else if (wires[to.i] === seat + 1) {
        const at = q.trail.findIndex((e) => e.i === to.i);
        loops[seat] = q.trail.slice(at).map((e) => e.i);
      } else if (same) out[seat] = CL_CLASH;
      else if (!ctAccepts(now.grid[to.i]!, to.from) && q.trail.length) out[seat] = CL_BROKEN;
      else {
        const { grid, gold } = board();
        Object.assign(now, b);
        if (!q.trail.length) meet(board(), seat);
        s[seat] = { ...q, p: q.trail.length ? q.p : 0, trail: [...q.trail, { i: to.i, from: to.from, to: ctExitFor(grid[to.i]!, to.from) }] };
        if (gold[to.i]) {
          gold[to.i] = 0;
          points[seat] += T.gold;
          news[seat] = { ...news[seat], gold: { t: tick, i: to.i } };
        }
      }
    }
    board();
    Object.assign(now, b);
    const clear = new Set<number>();
    const home = (seat: 0 | 1, wait: number): void => {
      for (const e of s[seat].trail) clear.add(e.i);
      s[seat] = { trail: [], p: 0, go: tick + wait, ready: 0 };
    };
    // Loops, on the board as it is now. A spark caught inside one is out, whatever it was doing.
    const shut: number[][] = [[], []];
    for (const seat of [0, 1] as const) {
      const ring = loops[seat];
      if (!ring) continue;
      const { inside, golds, held, trapped, worth } = clLoop(T, was, seat, ring, s[1 - seat]!.trail.at(-1)?.i ?? -1, wires);
      shut[seat] = inside;
      points[seat] += worth;
      news[seat] = { ...news[seat], loop: { t: tick, ring, inside, golds, held, trapped, points: worth } };
      if (trapped) out[1 - seat] = CL_TRAPPED;
    }
    for (const seat of [0, 1] as const) {
      const inside = shut[1 - seat]!;
      const { trail } = s[seat];
      if (!inside.length || !trail.length) continue;
      let cut = trail.length - 1;
      while (cut >= 0 && !inside.includes(trail[cut]!.i)) cut--;
      if (cut < 0 || cut === trail.length - 1) continue;
      for (const e of trail.slice(0, cut + 1)) clear.add(e.i);
      s[seat] = { ...s[seat], trail: trail.slice(cut + 1) };
    }
    for (const seat of [0, 1] as const) {
      if (out[seat]) {
        const { trail } = s[seat];
        news[seat] = { ...news[seat], burn: { t: tick, i: out[seat] === CL_EDGE || !into[seat] || out[seat] === CL_TRAPPED ? (trail.at(-1)?.i ?? clHome(seat)) : into[seat]!.i, why: out[seat]!, trail } };
        home(seat, T.burnt);
      } else if (loops[seat]) {
        for (const i of shut[seat]!) clear.add(i);
        home(seat, T.again);
      } else if (s[seat].trail.length > T.wire) {
        clear.add(s[seat].trail[0]!.i);
        s[seat] = { ...s[seat], trail: s[seat].trail.slice(1) };
      }
    }
    for (const i of clear) lay(board(), was.seed, i, tick);
    const left = clWires(now);
    for (const seat of [0, 1] as const) if (!s[seat].trail.length && !left[clHome(seat)]) meet(board(), seat);
    if (now.gold.reduce((n, g) => n + g, 0) <= 1 && dealGold(board(), was.seed, was.wave, tick, s)) now.wave = was.wave + 1;
    return now;
  };

  return {
    id: "circuitlive", rev: CIRCUIT_LIVE_REV, seats: 2, oneLevel: true, runTicks, delayTicks: T.delayTicks, late: "queue", sendMs: 100,
    inputRanges: [inputRange(CIRCUIT_LIVE_TAP, [0, CL_CELLS - 1])],
    init, step, isOver,
    standing: ({ points: [a, b] }) => ({ points: [a, b], winner: a === b ? null : a > b ? 0 : 1 }),
    score: (result, seat) => Math.trunc((200 * Math.min(T.target, result.points[seat]!)) / T.target),
    sums: (s) => [
      s.tick, s.decider, s.wave, ...s.points, fieldChecksum(s.grid), fieldChecksum(s.gen), fieldChecksum(s.gold),
      ...s.s.flatMap((q) => [q.p, q.go, q.ready, q.trail.length, ...q.trail.flatMap((e) => [e.i, e.from, e.to])]),
    ],
  };
}
export const circuitLiveGame = circuitLiveWith(CIRCUIT_LIVE_TUNING);

export const clTurnCell = (i: number): number => (i < 0 ? i : CL_CELLS - 1 - i);
/** The match turned half way round with the seats swapped: what seat 1 sees (and the fairness proof's mirror). */
export function circuitLiveTurn(s: CircuitLiveState): CircuitLiveState {
  const back = <T,>(list: readonly T[]): T[] => [...list].reverse();
  const steps = (list: readonly ClStep[]) => list.map((e) => ({ i: clTurnCell(e.i), from: CT_OPP[e.from]!, to: CT_OPP[e.to]! }));
  const spark = (q: ClSpark): ClSpark => ({ ...q, trail: steps(q.trail) });
  const news = (n: ClNews): ClNews => ({
    gold: n.gold && { ...n.gold, i: clTurnCell(n.gold.i) },
    loop: n.loop && { ...n.loop, ring: n.loop.ring.map(clTurnCell), inside: back(n.loop.inside.map(clTurnCell)) },
    burn: n.burn && { ...n.burn, i: clTurnCell(n.burn.i), trail: steps(n.burn.trail) },
  });
  return {
    ...s, grid: back(s.grid).map(half), gen: back(s.gen), gold: back(s.gold), laid: back(s.laid), turned: back(s.turned), hand: back(s.hand).map((h) => (h === 1 ? 2 : h === 2 ? 1 : h)),
    s: [spark(s.s[1]), spark(s.s[0])], points: [s.points[1], s.points[0]], news: [news(s.news[1]), news(s.news[0])],
  };
}
