/**
 * Safe Cracker's sealed slips (safeRev 1): the cards and their proof. A card is kept only when some choice of `keys` slips
 * leaves one code whatever those slips turn out to say, so the best choice can be worked out from the card alone; when fewer
 * keys can never promise that; and when the other choices fail on some code the card allows. Server only.
 */
import { pick, randInt, shuffled } from "../random";
import { PERSON_TRIAL_S } from "../logicHuman.server";
import { clueText, type SafeClue } from "../safe";
import type { SafePuzzleData } from "../types";
import type { LogicDec22Context } from "./deal.server";
import type { LogicDec22Level } from "./live";
import BANK from "./safeBank.server.json";
import { SAFE_REV_SLIPS, SAFE_SLIP_LEVELS, clueFact, countCodes, slipFact, slipValue, type SafeFact, type SafeSlip, type SafeSlipsLevel } from "./safeRules";

type Clue = Omit<SafeClue, "text">;
export interface SafeSlipsEntry {
  code: number[];
  clues: Clue[];
  slips: SafeSlip[];
}
const SAFE_BANK = BANK as unknown as Record<LogicDec22Level, SafeSlipsEntry[]>;

/** The card of an entry with its dials renumbered (each moved `turn` places round), which changes none of its proof. */
export function safeSlipsPuzzle(name: LogicDec22Level, entry: SafeSlipsEntry, turn = 0): SafePuzzleData {
  const level = SAFE_SLIP_LEVELS[name];
  const n = level.dials;
  const to = (d: number) => (d + turn) % n;
  const combination = Array.from({ length: n }, (_, d) => entry.code[(d - turn + n) % n]!);
  const clues = entry.clues.map((c) => ({ ...c, a: to(c.a!), b: to(c.b!) }));
  const slips = entry.slips.map(({ kind, a, b, needs }) => ({ kind, a: Math.min(to(a), to(b)), b: Math.max(to(a), to(b)), ...(needs === undefined ? {} : { needs }) }));
  return {
    type: "safe",
    safeRev: SAFE_REV_SLIPS,
    clues: clues.map((c) => ({ ...c, text: clueText(c) })),
    slips,
    keys: level.keys,
    dialCount: n,
    dialMax: level.max,
    timeLimitMs: level.timeLimitMs,
    fullByS: level.fullByS,
    combination,
    slipValues: slips.map((s) => slipValue(s, combination)),
  };
}

export function dealSafeSlips(base: Record<string, unknown>, context: LogicDec22Context): Record<string, unknown> {
  const { clues: _c, combination: _k, dialCount: _n, dialMax: _m, tries: _t, timeLimitMs: _l, ...stamps } = base;
  const pool = SAFE_BANK[context.level];
  const n = SAFE_SLIP_LEVELS[context.level].dials;
  const at = context.pick(pool.length * n);
  return { ...stamps, ...safeSlipsPuzzle(context.level, pool[Math.floor(at / n)]!, at % n) };
}

/** Every choice of `k` of `n` things. */
function choices(n: number, k: number, from = 0): number[][] {
  if (!k) return [[]];
  return Array.from({ length: n - from }, (_, i) => from + i).flatMap((i) => choices(n, k - 1, i + 1).map((rest) => [i, ...rest]));
}

/** Every code the card's own clues allow. */
export function allowedCodes(level: SafeSlipsLevel, facts: readonly SafeFact[]): number[][] {
  const out: number[][] = [];
  const code = new Array<number>(level.dials).fill(0);
  const checks = code.map((_, i) => facts.filter((f) => Math.max(...f.dials) === i));
  const walk = (i: number): void => {
    if (i === level.dials) {
      out.push([...code]);
      return;
    }
    for (let v = 0; v <= level.max; v++) {
      code[i] = v;
      if (checks[i]!.every((f) => f.holds(code))) walk(i + 1);
    }
  };
  walk(0);
  return out;
}

/** True when these slips leave one code for every code in the list, whatever they say. */
export function alwaysSettles(codes: readonly number[][], slips: readonly SafeSlip[]): boolean {
  const seen = new Set<number>();
  for (const code of codes) {
    let key = 0;
    for (const s of slips) key = key * 32 + slipValue(s, code) + 1;
    if (seen.has(key)) return false;
    seen.add(key);
  }
  return true;
}

const legal = (slips: readonly SafeSlip[], set: readonly number[]) => set.every((i) => slips[i]!.needs === undefined || set.includes(slips[i]!.needs!));

/** A few codes the card allows, spread about (never a proof on their own). */
function someCodes(level: SafeSlipsLevel, facts: readonly SafeFact[]): number[][] {
  const out: number[][] = [];
  for (let k = 0; k < 24; k++) {
    const code = new Array<number>(level.dials).fill(0);
    let budget = 4_000;
    const walk = (i: number): boolean => {
      if (i === level.dials) return true;
      for (let v = 0; v <= level.max && budget-- > 0; v++) {
        code[i] = (v * 7 + k * 5 + i * 3 * (k + 1)) % (level.max + 1);
        if (facts.every((f) => Math.max(...f.dials) !== i || f.holds(code)) && walk(i + 1)) return true;
      }
      return false;
    };
    if (walk(0)) out.push([...code]);
  }
  return out;
}

/** The choices of `k` slips that no code of `some` rules out; only alwaysSettles over every code proves one. */
function likelySets(level: SafeSlipsLevel, some: readonly number[][], facts: readonly SafeFact[], slips: readonly SafeSlip[], k: number): number[][] {
  return choices(slips.length, k).filter(
    (set) => !some.some((code) => countCodes(level.dials, level.max, [...facts, ...set.map((i) => slipFact(slips[i]!, slipValue(slips[i]!, code)))], 2) > 1),
  );
}

export interface SafeCardProof {
  /** Choices of the free keys that always leave one code and can be opened. */
  sets: number[][];
  /** Choices that would, but for the link. */
  ruledOut: number[][];
  /** Choices of one key fewer that would. */
  fewer: number[][];
}
/** The proof of a card, or null as soon as a quick look shows it outside its level. `full` skips the quick look. */
export function proveSafeCard(name: LogicDec22Level, entry: Pick<SafeSlipsEntry, "clues" | "slips">, full = true): SafeCardProof | null {
  const level = SAFE_SLIP_LEVELS[name];
  const facts = entry.clues.map((c) => clueFact(c as SafeClue));
  const some = someCodes(level, facts);
  const likely = likelySets(level, some, facts, entry.slips, level.keys);
  if (!full && (likely.filter((s) => legal(entry.slips, s)).length < level.sets[0] || likely.length > level.sets[1] * 3)) return null;
  const fewer = likelySets(level, some, facts, entry.slips, level.keys - 1);
  const codes = allowedCodes(level, facts);
  const proved = (sets: number[][]) => sets.filter((set) => alwaysSettles(codes, set.map((i) => entry.slips[i]!)));
  const all = proved(likely);
  return { sets: all.filter((s) => legal(entry.slips, s)), ruledOut: all.filter((s) => !legal(entry.slips, s)), fewer: proved(fewer) };
}

/** The least a person needs at the human limits: read each slip, open the free keys, work out and set each dial, press Try. */
export function safePersonSeconds(level: SafeSlipsLevel, code: readonly number[]): number {
  const turns = code.reduce((sum, d) => sum + 0.55 + 0.16 * Math.min(d, level.max + 1 - d), 0);
  return level.slips + level.keys * 1.1 + level.dials * PERSON_TRIAL_S + turns + 0.55;
}

/** Everything the page asks of a card but its size. */
export function safeCardHolds(name: LogicDec22Level, entry: SafeSlipsEntry): boolean {
  const level = SAFE_SLIP_LEVELS[name];
  if (safePersonSeconds(level, entry.code) > level.fullByS) return false;
  const proof = proveSafeCard(name, entry, false);
  if (!proof || proof.sets.length < level.sets[0] || proof.sets.length > level.sets[1] || proof.fewer.length) return false;
  if (!level.link) return true;
  const j = entry.slips.findIndex((s) => s.needs !== undefined);
  return proof.ruledOut.length > 0 && proof.sets.some((s) => s.includes(j));
}

/** One try at a level's card under the caller's seeded randomness. */
export function trySafeSlips(name: LogicDec22Level): SafeSlipsEntry | null {
  const level = SAFE_SLIP_LEVELS[name];
  const code = Array.from({ length: level.dials }, () => randInt(0, level.max));
  if (new Set(code).size < level.dials - 1) return null;
  const pairs = choices(level.dials, 2) as [number, number][];
  const clues: Clue[] = [];
  const used = new Set<string>();
  for (const [a, b] of shuffled(pairs)) {
    if (clues.length === level.equations + level.orders) break;
    const [hi, lo] = code[a]! >= code[b]! ? [a, b] : [b, a];
    if (code[hi] === code[lo]) continue;
    if (clues.length < level.equations) {
      const sum = randInt(0, 1) === 0;
      clues.push(sum ? { kind: "sum2", a, b, value: code[a]! + code[b]! } : { kind: "diff2", a: hi, b: lo, value: code[hi]! - code[lo]! });
      used.add(sum ? `sum${a}${b}` : `gap${a}${b}`).add(`compare${a}${b}`);
    } else {
      clues.push({ kind: "greater", a: hi, b: lo });
      used.add(`compare${a}${b}`);
    }
  }
  const slips: SafeSlip[] = [];
  let compares = 0;
  while (slips.length < level.slips) {
    const [a, b] = pick(pairs);
    const kind = compares < level.compares ? "compare" : pick(["sum", "gap", "gap"] as const);
    const key = `${kind}${a}${b}`;
    if (used.has(key)) continue;
    used.add(key);
    if (kind === "compare") compares++;
    slips.push({ kind, a, b });
  }
  const order = shuffled(slips);
  // Every dial must be spoken of, or nothing could settle it.
  if (code.some((_, d) => ![...clues, ...order].some((x) => x.a === d || x.b === d))) return null;
  const entry = { code, clues, slips: order };
  if (level.link) {
    // The link goes where it closes one good choice and leaves another that uses it.
    const sets = proveSafeCard(name, entry, false)?.sets ?? [];
    const [link] = shuffled(choices(order.length, 2).flatMap(([a, b]) => [[a!, b!], [b!, a!]])).filter(
      ([first, then]) => sets.some((s) => s.includes(then!) && !s.includes(first!)) && sets.some((s) => s.includes(then!) && s.includes(first!)),
    );
    if (!link) return null;
    order[link[1]!] = { ...order[link[1]!]!, needs: link[0]! };
  }
  return safeCardHolds(name, entry) ? entry : null;
}
