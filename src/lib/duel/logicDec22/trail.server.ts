/**
 * Trail with crossing counts (trailRev 1): the boards and their proof. A board is kept only when it has exactly one path
 * with the counts it shows (so Expert's "?" follows from the rest), more than one without them, and a person-style solver
 * finishes it inside the full-speed time. Server only.
 */
import { personEntrySeconds, PERSON_TRIAL_S, solveLikePerson } from "../logicHuman.server";
import { randInt, random, shuffled } from "../random";
import { trAdjacent, trCrossingsUsed, trNeighbours, type TrailRules } from "../trail";
import type { TrailPuzzleData } from "../types";
import type { LogicDec22Context } from "./deal.server";
import type { LogicDec22Level } from "./live";
import { countPaths } from "./trailCount.server";
import BANK from "./trailBank.server.json";
import { TRAIL_LEVELS, TRAIL_REV_CROSSINGS, type TrailCrossingLevel } from "./trailRules";

/** A bank entry: the region of each square, the shown counts, the steps given and the path. */
export interface TrailEntry {
  r: number[];
  c: number[];
  g: number[];
  s: number[];
}
const TRAIL_BANK_CROSSINGS = BANK as unknown as Record<LogicDec22Level, TrailEntry[]>;

/** Steps a proof search may take before a board is treated as not settled; more for the one count without the crossings. */
const PROOF_NODES = 20_000;
const PLAIN_NODES = 3_000_000;

const givensOf = (path: readonly number[], steps: Iterable<number>) => {
  const g = new Array<number | null>(path.length).fill(null);
  for (const s of steps) g[path[s - 1]!] = s;
  return g;
};

export function trailPuzzle(level: LogicDec22Level, e: TrailEntry): TrailPuzzleData {
  return trailPuzzleAt(TRAIL_LEVELS[level], TRAIL_REV_CROSSINGS, e);
}

export function trailPuzzleAt(set: Pick<TrailCrossingLevel, "timeLimitMs" | "fullByS">, trailRev: number, e: TrailEntry): TrailPuzzleData {
  return {
    type: "trail",
    trailRev,
    givens: givensOf(e.s, e.g),
    regions: [...e.r],
    crossings: [...e.c],
    solution: [...e.s],
    timeLimitMs: set.timeLimitMs,
    fullByS: set.fullByS,
  };
}

export function dealTrail(base: Record<string, unknown>, context: LogicDec22Context): Record<string, unknown> {
  const { givens: _g, solution: _s, timeLimitMs: _t, ...stamps } = base;
  const pool = TRAIL_BANK_CROSSINGS[context.level];
  return { ...stamps, ...trailPuzzle(context.level, pool[context.pick(pool.length)]!) };
}

/** Whether a region's squares make an L: they fill neither a rectangle nor anything with more than one corner missing. */
export function isL(cells: readonly number[], side: number): boolean {
  const rows = cells.map((c) => Math.floor(c / side));
  const cols = cells.map((c) => c % side);
  const [r0, r1, c0, c1] = [Math.min(...rows), Math.max(...rows), Math.min(...cols), Math.max(...cols)];
  const gone: number[] = [];
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (!cells.includes(r * side + c)) gone.push(r * side + c);
  if (!gone.length) return false;
  const gr = gone.map((c) => Math.floor(c / side));
  const gc = gone.map((c) => c % side);
  const [a, b, x, y] = [Math.min(...gr), Math.max(...gr), Math.min(...gc), Math.max(...gc)];
  return gone.length === (b - a + 1) * (y - x + 1) && (a === r0 || b === r1) && (x === c0 || y === c1);
}

/** The board split into rectangles by straight cuts, each part at least five squares. */
function straightRegions(side: number, count: number): number[] | null {
  const parts = [{ r0: 0, c0: 0, r1: side - 1, c1: side - 1 }];
  while (parts.length < count) {
    const area = (p: (typeof parts)[number]) => (p.r1 - p.r0 + 1) * (p.c1 - p.c0 + 1);
    parts.sort((a, b) => area(b) - area(a));
    const p = parts.shift()!;
    const across = random() < 0.5;
    const span = across ? p.r1 - p.r0 : p.c1 - p.c0;
    if (span < 3) return null;
    const cut = randInt(1, span - 2);
    if (across) parts.push({ ...p, r1: p.r0 + cut }, { ...p, r0: p.r0 + cut + 1 });
    else parts.push({ ...p, c1: p.c0 + cut }, { ...p, c0: p.c0 + cut + 1 });
  }
  return Array.from({ length: side * side }, (_, c) =>
    parts.findIndex((p) => Math.floor(c / side) >= p.r0 && Math.floor(c / side) <= p.r1 && c % side >= p.c0 && c % side <= p.c1));
}

/** Expert: straight parts with a corner block of some handed to the part beside it, until two or more are Ls. */
function irregularRegions(side: number, count: number, donor: number): number[] | null {
  const of = straightRegions(side, count);
  if (!of) return null;
  const cellsOf = (r: number) => of.flatMap((x, c) => (x === r ? [c] : []));
  for (let k = 0; k < 40; k++) {
    const cells = Array.from({ length: count }, (_, r) => cellsOf(r));
    if (cells.filter((x) => isL(x, side)).length >= 2) return of;
    const [r, c] = [randInt(0, side - 2), randInt(0, side - 2)];
    const block = [r * side + c, r * side + c + 1, (r + 1) * side + c, (r + 1) * side + c + 1];
    const from = of[block[0]!]!;
    const to = randInt(0, count - 1);
    if (from === to || block.some((x) => of[x] !== from) || cells[from]!.length < donor) continue;
    const next = of.map((x, i) => (block.includes(i) ? to : x));
    const whole = (region: number) => {
      const all = next.flatMap((x, i) => (x === region ? [i] : []));
      const seen = new Set([all[0]!]);
      for (const x of seen) for (const n of [x - side, x + side, x % side ? x - 1 : -1, x % side < side - 1 ? x + 1 : -1]) if (n >= 0 && next[n] === region) seen.add(n);
      return seen.size === all.length;
    };
    if (whole(from) && whole(to)) block.forEach((x) => (of[x] = to));
  }
  return null;
}

/** A king-move path over every square that tends to finish a region before leaving it. */
function pathThrough(side: number, regions: readonly number[]): number[] | null {
  const cells = side * side;
  const used = new Uint8Array(cells);
  const path = [randInt(0, cells - 1)];
  used[path[0]!] = 1;
  while (path.length < cells) {
    const at = path[path.length - 1]!;
    const free = trNeighbours(at, side).filter((n) => !used[n]);
    if (!free.length) return null;
    const ways = (c: number) => trNeighbours(c, side).filter((n) => !used[n]).length + (regions[c] === regions[at] ? 0 : 3) + random() * 1.5;
    const next = free.map((c) => ({ c, w: ways(c) })).sort((a, b) => a.w - b.w)[0]!.c;
    used[next] = 1;
    path.push(next);
  }
  return path;
}

/** The path with one stretch turned round (or its end swung to another neighbour): still a king-move path over every square. */
function nudged(path: readonly number[], side: number): number[] | null {
  const n = path.length;
  const near = (a: number, b: number) => trAdjacent(path[a]!, path[b]!, side);
  const [x, y] = [randInt(0, n - 1), randInt(0, n - 1)];
  const [i, j] = x < y ? [x, y] : [y, x];
  if (j - i < 2) return null;
  // Reverse i+1…j: the joins become i→j and i+1→j+1 (no second join when j is the end).
  if (!near(i, j) || (j < n - 1 && !near(i + 1, j + 1))) return null;
  const next = [...path.slice(0, i + 1), ...path.slice(i + 1, j + 1).reverse(), ...path.slice(j + 1)];
  return random() < 0.5 ? next : next.reverse();
}

/** Changes to a path before it is given up; how many in a row may bring nothing better; and the same for the ease search after. */
const CLIMB = { changes: 260, stale: 70, ease: 160 };

/** One try at a level's board under the caller's seeded randomness: a path changed bit by bit until few numbers settle it. */
export function tryTrail(name: LogicDec22Level): TrailEntry | null {
  return tryTrailAt(TRAIL_LEVELS[name]);
}

/** The same at any settings; `donor`: the fewest squares a region may give a corner from; `keep`: a last test of a proved board. */
export function tryTrailAt(level: TrailCrossingLevel, donor = 11, keep: (e: TrailEntry) => boolean = () => true): TrailEntry | null {
  const side = level.size;
  const cells = side * side;
  const regions = level.irregular ? irregularRegions(side, level.regions, donor) : straightRegions(side, level.regions);
  if (!regions) return null;
  const hidden = new Set(shuffled([...Array(level.regions).keys()]).slice(0, level.hidden));
  const every: TrailRules = { regions, crossings: new Array<number>(level.regions).fill(-1) };
  const rulesFor = (path: readonly number[]): TrailRules | null => {
    const used = trCrossingsUsed(every, path);
    if (used.some((n) => n < 1) || used.filter((n) => n === 1).length < level.single) return null;
    return { regions, crossings: used.map((n, r) => (hidden.has(r) ? -1 : n)) };
  };
  const count = (path: readonly number[], steps: Iterable<number>, rules: TrailRules | undefined) => {
    const { found, settled } = countPaths(givensOf(path, steps), side, rules ?? null, 2, rules ? PROOF_NODES : PLAIN_NODES);
    return settled || found >= 2 ? found : null;
  };
  /** Every step shown, then steps taken away (those in `first` before the rest) while the path stays the only one; null past `most`. */
  const fewest = (path: readonly number[], rules: TrailRules, first: ReadonlySet<number>, most = cells): Set<number> | null => {
    const steps = new Set(Array.from({ length: cells }, (_, i) => i + 1));
    let kept = 0;
    const inner = shuffled([...steps].filter((x) => x !== 1 && x !== cells));
    for (const s of [...inner.filter((x) => first.has(x)), ...inner.filter((x) => !first.has(x))]) {
      if (steps.size <= level.givens) break;
      steps.delete(s);
      if (count(path, steps, rules) === 1) continue;
      steps.add(s);
      if (++kept > most - 2) return null;
    }
    return steps;
  };

  let path: number[] | null = null;
  let rules: TrailRules | null = null;
  for (let k = 0; k < 40 && !rules; k++) {
    path = pathThrough(side, regions);
    rules = path && rulesFor(path);
  }
  if (!path || !rules) return null;
  let steps = fewest(path, rules, new Set())!;
  let stale = 0;
  for (let k = 0; k < CLIMB.changes && steps.size > level.givens; k++) {
    if (++stale > CLIMB.stale) return null;
    let next: number[] | null = null;
    for (let t = 0; t < 200 && !next; t++) next = nudged(path, side);
    const nextRules = next && rulesFor(next);
    if (!next || !nextRules) continue;
    const gone = new Set(Array.from({ length: cells }, (_, i) => i + 1).filter((s) => !steps.has(s)));
    const got = fewest(next, nextRules, gone, steps.size);
    if (!got) continue;
    if (got.size < steps.size) stale = 0;
    [path, rules, steps] = [next, nextRules, got];
  }
  if (steps.size > level.givens) return null;
  // Then changed on, still with no more numbers, until a person finishes it inside the full-speed time.
  const build = (at: readonly number[], r: TrailRules, given: ReadonlySet<number>): TrailEntry => ({ r: regions, c: [...r.crossings], g: [...given].sort((a, b) => a - b), s: [...at] });
  /** One-step trials needed; Infinity when the solver can't finish the board. */
  const trials = (e: TrailEntry): number => {
    const person = solveLikePerson(trailPuzzleAt(level, TRAIL_REV_CROSSINGS, e));
    return person.solved ? person.eliminations : Infinity;
  };
  let entry = build(path, rules, steps);
  let hard = trials(entry);
  const most = Math.min(level.person[1], Math.floor((level.fullByS - personEntrySeconds(trailPuzzleAt(level, TRAIL_REV_CROSSINGS, entry))) / PERSON_TRIAL_S));
  for (let k = 0; k < CLIMB.ease && hard > most; k++) {
    let next: number[] | null = random() < 0.25 ? path : null;
    for (let t = 0; t < 200 && !next; t++) next = nudged(path, side);
    const nextRules = next && rulesFor(next);
    if (!next || !nextRules) continue;
    const gone = next === path ? new Set<number>() : new Set(Array.from({ length: cells }, (_, i) => i + 1).filter((s) => !steps.has(s)));
    const got = fewest(next, nextRules, gone, level.givens);
    if (!got) continue;
    const e = build(next, nextRules, got);
    const h = trials(e);
    if (h > hard) continue;
    [path, rules, steps, entry, hard] = [next, nextRules, got, e, h];
  }
  if (hard > most || hard < level.person[0]) return null;
  if (count(path, steps, undefined) !== 2) return null;
  return keep(entry) ? entry : null;
}
