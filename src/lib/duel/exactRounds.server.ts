/**
 * Exact's deals on `exactParRev` 2 (exactParRounds.ts). Every target's par, its different sums and a shortest route come
 * from one exhaustive search over the rack's subsets; a target is kept only when it obeys its rule and the person-like
 * solver (targetLevels.server.ts) reaches it, so none rests on one obscure sum. Server only.
 */
import type { Level } from "../levels/levels";
import { EXACT_BANK_WAYS, EXACT_REV_ROUNDS, EXACT_ROUNDS_LEVELS, type ExactTargetRule } from "./exactParRounds";
import { randInt, randomBelow, shuffled, withSeededRandom } from "./random";
import { applyOperation, LARGE_TILES, TARGET_OPERATORS, TARGET_TILE_COUNT } from "./target";
import { TARGET_EXPERT_BANK } from "./targetExpertBank.server";
import { personSolveTarget } from "./targetLevels.server";
import { TARGET_REV_ROUNDS } from "./targetRounds";
import type { Operator, TargetNumberPuzzleData, TargetStep } from "./types";

const SIZE = Array.from({ length: 1 << TARGET_TILE_COUNT }, (_, m) => {
  let c = 0;
  for (let x = m; x; x &= x - 1) c++;
  return c;
});
const BY_SIZE = [...SIZE.keys()].sort((a, b) => SIZE[a]! - SIZE[b]!);

/** Every value each subset of the rack makes using all of its numbers. */
function subsetValues(tiles: readonly number[], upTo: number): Set<number>[] {
  const vals: Set<number>[] = [];
  for (const m of BY_SIZE) {
    if (m === 0 || SIZE[m]! > upTo) continue;
    if (SIZE[m] === 1) {
      vals[m] = new Set([tiles[Math.log2(m)]!]);
      continue;
    }
    const out = new Set<number>();
    const low = m & -m;
    for (let a = (m - 1) & m; a > 0; a = (a - 1) & m) {
      if (!(a & low)) continue;
      for (const x of vals[a]!)
        for (const y of vals[m ^ a]!) {
          out.add(x + y);
          out.add(x * y);
          if (x > y) out.add(x - y);
          else if (y > x) out.add(y - x);
          if (x % y === 0) out.add(x / y);
          if (y % x === 0) out.add(y / x);
        }
    }
    vals[m] = out;
  }
  return vals;
}

interface Last { a: number; b: number; x: number; y: number; operator: Operator }

/** The last steps that make `target` from exactly the numbers in `m`. */
function lastSteps(vals: readonly Set<number>[], m: number, target: number): Last[] {
  const out: Last[] = [];
  for (let a = (m - 1) & m; a > 0; a = (a - 1) & m) {
    const b = m ^ a;
    for (const x of vals[a]!)
      for (const operator of TARGET_OPERATORS) {
        if ((operator === "+" || operator === "×") && a < b) continue;
        const y = operator === "+" ? target - x : operator === "-" ? x - target : operator === "×" ? target / x : x / target;
        if (vals[b]!.has(y) && applyOperation(x, y, operator) === target) out.push({ a, b, x, y, operator });
      }
  }
  return out;
}

/** A sum for `target` from exactly the numbers in `m`, preferring (at the top) a multiplication by a made number. */
function routeFor(vals: readonly Set<number>[], m: number, target: number): TargetStep[] {
  if (SIZE[m] === 1) return [];
  const lasts = lastSteps(vals, m, target);
  const made = (l: Last) => l.operator === "×" && (SIZE[l.a]! > 1 || SIZE[l.b]! > 1);
  const l = lasts.find(made) ?? lasts[0]!;
  return [...routeFor(vals, l.a, l.x), ...routeFor(vals, l.b, l.y), { a: l.x, b: l.y, operator: l.operator, result: target }];
}

/** True when a step multiplies a number an earlier step made. */
export function exactMadeFactor(route: readonly TargetStep[]): boolean {
  return route.some((s, i) => s.operator === "×" && route.slice(0, i).some((e) => (e.result === s.a && s.a > 1) || (e.result === s.b && s.b > 1)));
}

export interface ExactTargetFacts {
  /** The fewest steps (numbers less one). */
  par: number;
  /** Different last steps (sign and the two numbers it joins) that reach the target, whatever numbers they use. */
  ways: number;
  route: TargetStep[];
  /** Different last steps among the shortest sums. */
  shortest: number;
}

export function exactTargetFacts(tiles: readonly number[], target: number, vals = subsetValues(tiles, TARGET_TILE_COUNT)): ExactTargetFacts | null {
  if (tiles.includes(target)) return null;
  const ways = new Set<string>();
  const short = new Set<string>();
  let fewest = Infinity;
  let route: TargetStep[] = [];
  for (const m of BY_SIZE) {
    if (SIZE[m]! < 2 || !vals[m]!.has(target)) continue;
    if (SIZE[m]! < fewest) fewest = SIZE[m]!;
    for (const l of lastSteps(vals, m, target)) {
      const [x, y] = l.operator === "+" || l.operator === "×" ? [Math.max(l.x, l.y), Math.min(l.x, l.y)] : [l.x, l.y];
      const key = `${x}${l.operator}${y}`;
      ways.add(key);
      if (SIZE[m] === fewest) short.add(key);
    }
    if (SIZE[m] === fewest && !exactMadeFactor(route)) {
      const r = routeFor(vals, m, target);
      if (!route.length || exactMadeFactor(r)) route = r;
    }
  }
  return Number.isFinite(fewest) ? { par: fewest - 1, ways: ways.size, route, shortest: short.size } : null;
}

interface Made { tiles: number[]; target: number; solution: TargetStep[]; par: number }

function dealTarget(rule: ExactTargetRule): Made {
  for (let attempt = 0; attempt < 2000; attempt++) {
    const count = randInt(rule.large[0], rule.large[1]);
    const tiles = shuffled([...shuffled(LARGE_TILES).slice(0, count), ...Array.from({ length: TARGET_TILE_COUNT - count }, () => randInt(1, 10))]);
    const vals = subsetValues(tiles, TARGET_TILE_COUNT);
    // The targets whose fewest numbers are the rule's, from the sizes alone; one is drawn, then proved in full.
    const [lo, hi] = rule.target;
    const least = new Map<number, number>();
    for (const m of BY_SIZE) if (m) for (const v of vals[m]!) if (v >= lo && v <= hi && !least.has(v)) least.set(v, SIZE[m]!);
    const fits = [...least].filter(([, k]) => k >= rule.tiles[0] && k <= rule.tiles[1]).map(([v]) => v).sort((a, b) => a - b);
    for (let tries = 0; tries < 6 && fits.length; tries++) {
      const target = fits.splice(randomBelow(fits.length), 1)[0]!;
      const facts = exactTargetFacts(tiles, target, vals);
      if (!facts || facts.ways < rule.ways || (rule.factor && !exactMadeFactor(facts.route))) continue;
      if (!personSolveTarget(tiles, target)) continue;
      return { tiles, target, solution: facts.route, par: facts.par };
    }
  }
  throw new Error("Exact: no target found");
}

function bankTarget(): Made {
  // Every bank board is reached by the person-like solver; one with a single last step is passed over.
  for (let i = randomBelow(TARGET_EXPERT_BANK.length), n = 0; n < TARGET_EXPERT_BANK.length; n++, i = (i + 1) % TARGET_EXPERT_BANK.length) {
    const entry = TARGET_EXPERT_BANK[i]!;
    const facts = exactTargetFacts(entry.tiles, entry.target)!;
    if (facts.ways >= EXACT_BANK_WAYS) return { tiles: [...entry.tiles], target: entry.target, solution: facts.route, par: facts.par };
  }
  throw new Error("Exact: no bank board");
}

export function generateExactRounds(seed: number, level: Level): Omit<TargetNumberPuzzleData, "type"> & { type: "target" } {
  const settings = EXACT_ROUNDS_LEVELS[level];
  const made = withSeededRandom((seed ^ 0x65786374) >>> 0, () => settings.targets.map((t) => (t === "bank" ? bankTarget() : dealTarget(t))));
  const first = made[0]!;
  return {
    type: "target",
    tiles: [...first.tiles],
    target: first.target,
    solution: first.solution,
    exactParRev: EXACT_REV_ROUNDS,
    ...(made.length > 1
      ? { targetRev: TARGET_REV_ROUNDS, targets: made.map((m) => ({ tiles: m.tiles, target: m.target })), solutions: made.map((m) => m.solution), pars: made.map((m) => m.par), timeLimitMs: settings.clockS * 1000 }
      : { par: first.par }),
    speedFullByS: settings.fullByS,
  };
}
