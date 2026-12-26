/**
 * Deals Integer Pyramid's pairs (pyramidPairs.ts, `depthRev` 4) from the round's seed. A pair is dealt only when a person
 * can finish it without a guess: each pyramid is worked out on its own until it is stuck, the linked bricks it settled
 * carry over, and so on to the end (`npPairPerson`). Every step is forced, so the pair has exactly one answer. The level
 * says how the two lean on each other: on Easy A settles the link by itself and B can't start without it; from Normal at
 * least one pyramid alone has more than one true filling; on Hard and Expert, each pyramid also settles a link the other
 * needs. Server only.
 */
import type { Level } from "../levels/levels";
import { npBuild, npIndex } from "./numberPyramid";
import { npPairBoard, PYRAMID_ONE_LEVELS, PYRAMID_PAIR_LEVELS, PYRAMID_REV_ONE, PYRAMID_REV_PAIRS, type NpLink, type NpPair, type NpPairBoard, type PyramidPairLevel, type PyramidPairsPuzzle, type Side } from "./pyramidPairs";
import { seededRng, type SeededRng } from "./seededRng";
import type { NumberPyramidBoardData } from "./types";

type Rule = readonly [top: number, left: number, right: number];
type Counts = Map<number, number>;

interface Model {
  board: NpPairBoard;
  /** Each pyramid's sums, by slot. */
  rules: readonly [Rule[], Rule[]];
  /** Values by slot (given ones filled). */
  start: (number | null)[];
  counts(): (slot: number) => Counts;
}

function modelOf(board: NpPairBoard): Model {
  const rules = ([0, 1] as const).map((side) => {
    const out: Rule[] = [];
    for (let r = 0; r < board.rows[side] - 1; r++) for (let c = 0; c <= r; c++) out.push([board.slot(side, npIndex(r, c)), board.slot(side, npIndex(r + 1, c)), board.slot(side, npIndex(r + 1, c + 1))]);
    return out;
  }) as [Rule[], Rule[]];
  const start: (number | null)[] = [];
  for (const side of [0, 1] as const) board.givens[side].forEach((g, cell) => { start[board.slot(side, cell)] = g; });
  return {
    board,
    rules,
    start,
    counts: () => {
      const trays: [Counts, Counts] = [new Map(), new Map()];
      for (const s of board.stones) trays[s.side ?? 0].set(s.value, (trays[s.side ?? 0].get(s.value) ?? 0) + 1);
      return (slot) => trays[board.owner(slot) ?? 0];
    },
  };
}

const left = (tray: Counts, value: number) => tray.get(value) ?? 0;

export interface NpPairSteps {
  solved: boolean;
  /** Every stone in the order a person settles it, and the pyramid they were looking at. */
  steps: { slot: number; value: number; side: Side; why: "sum" | "only-stone" }[];
}

/**
 * The person: `first` (A) is worked until nothing in it is forced, then the other, and back. A step is a sum with one
 * brick missing, or a brick only one stone of its tray fits. `only` keeps to one pyramid (what it settles alone).
 */
export function npPairPerson(board: NpPairBoard, only?: Side): NpPairSteps {
  const m = modelOf(board);
  const v = [...m.start];
  const tray = m.counts();
  const steps: NpPairSteps["steps"] = [];
  const set = (slot: number, value: number, side: Side, why: "sum" | "only-stone") => {
    v[slot] = value;
    tray(slot).set(value, left(tray(slot), value) - 1);
    steps.push({ slot, value, side, why });
  };
  /** One forced step in a pyramid: true if made, false if none, null if the board can't be true. */
  const step = (side: Side): boolean | null => {
    const rules = m.rules[side];
    for (const [a, b, c] of rules) {
      const gaps = [a, b, c].filter((x) => v[x] == null);
      if (gaps.length !== 1) continue;
      const cell = gaps[0]!;
      const value = cell === a ? v[b]! + v[c]! : v[a]! - v[cell === b ? c : b]!;
      if (value < 1 || !left(tray(cell), value)) return null;
      set(cell, value, side, "sum");
      return true;
    }
    const open = new Set(rules.flat().filter((x) => v[x] == null));
    for (const cell of open) {
      const fits = [...tray(cell)].filter(([value, n]) => n > 0 && rules.every(([a, b, c]) => {
        if (a === cell) {
          if ((v[b] ?? 0) >= value || (v[c] ?? 0) >= value) return false;
          const gap = v[b] != null ? c : v[c] != null ? b : -1;
          return gap < 0 || left(tray(gap), value - v[gap === b ? c : b]!) > 0;
        }
        if (b !== cell && c !== cell) return true;
        const by = b === cell ? c : b;
        if (v[a] == null) return v[by] == null || left(tray(a), value + v[by]!) > 0;
        const need = v[a]! - value;
        return need >= 1 && (v[by] != null || left(tray(by), need) > (need === value && tray(by) === tray(cell) ? 1 : 0));
      }));
      if (!fits.length) return null;
      if (fits.length === 1) {
        set(cell, fits[0]![0], side, "only-stone");
        return true;
      }
    }
    return false;
  };
  const sides: Side[] = only === undefined ? [0, 1] : [only];
  for (let idle = 0, k = 0; idle < sides.length; k = (k + 1) % sides.length) {
    let moved = false;
    for (;;) {
      const r = step(sides[k]!);
      if (r === null) return { solved: false, steps };
      if (!r) break;
      moved = true;
    }
    idle = moved ? 1 : idle + 1;
  }
  const slots = only === undefined ? board.empty : [...new Set(m.rules[only].flat())];
  return { solved: slots.every((s) => v[s] != null), steps };
}

/** True fillings of one pyramid alone, up to `cap`: a linked brick may take any stone of its source tray. */
export function npPairAlone(board: NpPairBoard, side: Side, cap = 2): number {
  const m = modelOf(board);
  const v = [...m.start];
  const tray = m.counts();
  const rules = m.rules[side];
  const slots = [...new Set(rules.flat())];
  let found = 0;
  const withStone = (slot: number, value: number, then: () => void) => {
    const n = left(tray(slot), value);
    if (n < 1) return;
    tray(slot).set(value, n - 1);
    v[slot] = value;
    then();
    v[slot] = null;
    tray(slot).set(value, n);
  };
  const walk = () => {
    if (found >= cap) return;
    let best: number | null = null;
    for (const [a, b, c] of rules) {
      const gaps = [a, b, c].filter((x) => v[x] == null);
      if (!gaps.length && v[a] !== v[b]! + v[c]!) return;
      if (gaps.length === 1) return withStone(gaps[0]!, gaps[0] === a ? v[b]! + v[c]! : v[a]! - v[gaps[0] === b ? c : b]!, walk);
      // Two bricks missing: choosing one settles the other.
      if (gaps.length === 2 && best === null) best = gaps[0]!;
    }
    best ??= slots.find((s) => v[s] == null) ?? null;
    if (best === null) {
      found++;
      return;
    }
    for (const value of [...tray(best).keys()]) withStone(best, value, walk);
  };
  walk();
  return found;
}

/** Which pyramid settled each link, in the person's order. */
export function npPairLinkSides(board: NpPairBoard, person: NpPairSteps): Side[] {
  const slots = new Set(board.links.map((l) => board.slot(0, l.a)));
  return person.steps.filter((s) => slots.has(s.slot)).map((s) => s.side);
}

/** Whether a pair leans on its links the way its level asks (depthRev 5's Normal has two links, and leans as Hard does). */
export function npPairLeans(board: NpPairBoard, level: Level): boolean {
  const both = npPairPerson(board);
  if (!both.solved) return false;
  if (level === "easy") return npPairPerson(board, 0).solved && !npPairPerson(board, 1).solved;
  if (level === "normal" && board.links.length === 1) return ([1, 0] as const).some((side) => npPairAlone(board, side) > 1);
  return new Set(npPairLinkSides(board, both)).size === 2 && ([0, 1] as const).some((side) => npPairAlone(board, side) > 1);
}

/** A pair with these bricks empty: each empty brick's stone in its own tray (a link's in its source's), decoys after. */
function pairOf(spec: PyramidPairLevel, values: readonly [number[], number[]], links: NpLink[], empty: readonly [Set<number>, Set<number>], decoys: readonly [number[], number[]]): { boards: [NumberPyramidBoardData, NumberPyramidBoardData]; pair: NpPair; board: NpPairBoard } {
  const trays = ([0, 1] as const).map((side) => [
    ...values[side].filter((_, i) => empty[side].has(i)),
    ...links.filter((l) => l.from === side).map((l) => values[0][l.a]!),
    ...decoys[side],
  ]);
  if (spec.common) trays.splice(0, 2, [...trays[0]!, ...trays[1]!], []);
  const boards = ([0, 1] as const).map((side) => ({
    rows: spec.rows[side],
    givens: values[side].map((x, i) => (empty[side].has(i) || links.some((l) => (side ? l.b : l.a) === i) ? null : x)),
    tray: trays[side]!,
  })) as [NumberPyramidBoardData, NumberPyramidBoardData];
  const pair: NpPair = { links, ...(spec.common ? { common: true as const } : {}) };
  return { boards, pair, board: npPairBoard({ type: "numpyramid", pyramids: boards, pairs: [pair] } as PyramidPairsPuzzle, 0) };
}

/** The bricks sums alone settle from the given ones (a bit each): a sum with two of its three known settles the third. */
function settles(rows: number, given: number): number {
  let out = given;
  for (let moved = true; moved; ) {
    moved = false;
    for (let r = 0; r < rows - 1; r++)
      for (let c = 0; c <= r; c++) {
        const three = (1 << npIndex(r, c)) | (3 << npIndex(r + 1, c));
        const gap = three & ~out;
        // One bit left.
        if (!gap || gap & (gap - 1)) continue;
        out |= gap;
        moved = true;
      }
  }
  return out;
}

/** Every way to give `count` of a pyramid's bricks, with what it settles: worked out once (it depends on no deal). */
const givenSets = new Map<string, { given: number; settled: number }[]>();
function waysToGive(rows: number, count: number): { given: number; settled: number }[] {
  const key = `${rows}:${count}`;
  const known = givenSets.get(key);
  if (known) return known;
  const out: { given: number; settled: number }[] = [];
  const cells = npIndex(rows, 0);
  const add = (from: number, left: number, given: number) => {
    if (!left) return void out.push({ given, settled: settles(rows, given) });
    for (let i = from; i <= cells - left; i++) add(i + 1, left - 1, given | (1 << i));
  };
  add(0, count, 0);
  givenSets.set(key, out);
  return out;
}

/** `count` bricks to give, none of them linked, that settle what `good` asks; null when no way does. */
function chooseGiven(rng: SeededRng, rows: number, linked: number, count: number, good: (way: { given: number; settled: number }) => boolean): Set<number> | null {
  const ways = waysToGive(rows, count).filter((w) => !(w.given & linked) && good(w));
  if (!ways.length) return null;
  const { given } = rng.pick(ways);
  return new Set(Array.from({ length: npIndex(rows, 0) }, (_, i) => i).filter((i) => given & (1 << i)));
}

/**
 * One pair: two pyramids that share numbers, and the bricks given in each so that the links carry between them. With one
 * link A settles it and B can't be finished without it; with two, A settles the first and no more, B needs it to settle
 * the second, and A needs that to finish. Kept when the person finishes it, decoys in, and it leans the level's way.
 */
function dealPair(rng: SeededRng, level: Level, spec: PyramidPairLevel): { boards: [NumberPyramidBoardData, NumberPyramidBoardData]; pair: NpPair; solutions: [number[], number[]] } {
  const [lo, hi] = spec.bottom;
  const [rowsA, rowsB] = spec.rows;
  const [allA, allB] = [npIndex(rowsA, 0), npIndex(rowsB, 0)];
  const build = (rows: number) => npBuild(Array.from({ length: rows }, () => rng.int(lo, hi)));
  for (let t = 0; t < TRIES; t++) {
    const values = [build(rowsA), build(rowsB)] as const;
    const [a, b] = values;
    // Bricks of A and B that hold the same number; two links never share a brick or a number.
    const shared = rng.shuffle(a.flatMap((x, i) => b.flatMap((y, j) => (x === y ? [{ a: i, b: j }] : []))));
    const picked: { a: number; b: number }[] = [];
    for (const s of shared) if (picked.length < spec.links && picked.every((p) => p.a !== s.a && p.b !== s.b && a[p.a] !== a[s.a])) picked.push(s);
    if (picked.length < spec.links) continue;
    const [first, second] = picked;
    const linkedA = picked.map((l) => l.a);
    const linkedB = picked.map((l) => l.b);
    const bitsOf = (cells: readonly number[]) => cells.reduce((m, c) => m | (1 << c), 0);
    const fullA = (1 << allA) - 1;
    const fullB = (1 << allB) - 1;
    const givenB = chooseGiven(rng, rowsB, bitsOf(linkedB), allB - spec.empty[1] - spec.links, (w) => !(w.settled & bitsOf(linkedB)) && settles(rowsB, w.settled | (1 << first!.b)) === fullB);
    if (!givenB) continue;
    const givenA = chooseGiven(rng, rowsA, bitsOf(linkedA), allA - spec.empty[0] - spec.links, (w) =>
      second ? !!(w.settled & (1 << first!.a)) && !(w.settled & (1 << second.a)) && settles(rowsA, w.settled | (1 << second.a)) === fullA : w.settled === fullA);
    if (!givenA) continue;
    // Two links come out of one tray each; Easy's comes out of A's, which settles it.
    const flip = rng.int(0, 1);
    const links: NpLink[] = picked.map((l, i) => ({ ...l, from: (level === "easy" || spec.common ? 0 : (i + flip) % 2) as Side }));
    const rest = (all: number, given: Set<number>, linked: readonly number[]) => new Set(Array.from({ length: all }, (_, i) => i).filter((i) => !given.has(i) && !linked.includes(i)));
    const empty = [rest(allA, givenA, linkedA), rest(allB, givenB, linkedB)] as const;
    // A decoy is one more than a real stone of its tray: a slip in the sum picks it up.
    const real = pairOf(spec, values, links, empty, [[], []]).boards.map((x) => x.tray);
    const decoys: [number[], number[]] = [[], []];
    for (const side of [0, 1] as const) {
      const tray = real[spec.common ? 0 : side]!;
      const near = [...new Set(tray.map((x) => x + 1))].filter((x) => !tray.includes(x) && !(spec.common && decoys[0].includes(x)));
      decoys[side].push(...rng.shuffle(near).slice(0, spec.decoys[side]));
    }
    if (([0, 1] as const).some((side) => decoys[side].length < spec.decoys[side])) continue;
    const { boards, pair, board } = pairOf(spec, values, links, empty, decoys);
    if (!npPairLeans(board, level)) continue;
    for (const x of boards) x.tray = rng.shuffle(x.tray);
    return { boards, pair, solutions: [a, b] };
  }
  throw new Error(`Integer Pyramid: no ${level} pair in ${TRIES} tries`);
}

/** Pyramids tried for a pair: far more than any deal has needed (number-gameplay-check). */
const TRIES = 20_000;

/** `depthRev` 5 (pyramidPairs.ts): one pair, on its own levels. */
export function generatePyramidPair(seed: number, level: Level): PyramidPairsPuzzle {
  const spec = PYRAMID_ONE_LEVELS[level];
  const pair = dealPair(seededRng(seed), level, spec);
  return {
    type: "numpyramid",
    depthRev: PYRAMID_REV_ONE,
    timeLimitMs: spec.clockS * 1000,
    speedFullByS: spec.fullByS,
    pyramids: [...pair.boards],
    pairs: [pair.pair],
    solutions: pair.solutions,
  };
}

export function generatePyramidPairs(seed: number, level: Level): PyramidPairsPuzzle {
  const spec = PYRAMID_PAIR_LEVELS[level];
  const rng = seededRng(seed);
  const pairs = [dealPair(rng, level, spec), dealPair(rng, level, spec)];
  return {
    type: "numpyramid",
    depthRev: PYRAMID_REV_PAIRS,
    timeLimitMs: spec.clockS * 1000,
    speedFullByS: spec.fullByS,
    pyramids: pairs.flatMap((p) => p.boards),
    pairs: pairs.map((p) => p.pair),
    solutions: pairs.flatMap((p) => p.solutions),
  };
}
