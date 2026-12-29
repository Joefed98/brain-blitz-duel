/**
 * Rummy Rush's kit players (Dec 2026, rummyRev 1): runs played through the real sim at a level, recorded as the phone
 * records them (an event on the tick it applied, checkpoints, the claimed score) and encoded for the server's replay.
 *
 *  - `witness`: the bank's witness line (scripts/fixtures/rummy-solutions.json): it sees the whole deal; the perfect run.
 *  - the people (`weak` … `near`): see only their hand and the discard pile's top (and, from `good` up, remember every
 *    card discarded); a think time before each draw and discard, and a share of careless discards. My own guesses at
 *    what people do: figures only, nothing here was tuned toward a target.
 *  - `nothing` (no input), `random` (any legal move about once a second).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { DECK, rankOf, suitOf } from "../src/lib/arcade/cards/cards";
import {
  RUMMY_CHECKPOINT_INTERVAL,
  RUMMY_FROM_DISCARD,
  RUMMY_FROM_STOCK,
  RUMMY_INPUT_DISCARD,
  RUMMY_INPUT_DRAW,
  RUMMY_REV,
  RUMMY_REV_PAR,
  rummyArrange,
  rummyCanDiscard,
  rummyCanDraw,
  rummyCheckpoint,
  rummyGameAt,
  rummyStateLevel,
  type RummyCheckpoint,
  type RummyState,
} from "../src/lib/arcade/cards/rummy";
import { RUMMY_DEALS } from "../src/lib/arcade/cards/rummyDeals.data";
import { rummyHandValue } from "../src/lib/arcade/cards/rummySolver";
import { encodeRummyRunAt } from "../src/lib/duel/rummy";

export const RUMMY_KIT_LEVELS = ["nothing", "random", "weak", "average", "good", "great", "near", "witness"] as const;
export type RummyKitLevel = (typeof RUMMY_KIT_LEVELS)[number];

interface Person {
  /** Seconds to decide a draw, and a discard. */
  drawS: number;
  discardS: number;
  /** Share of discards picked at random among the hand's leftovers (a careless play). */
  careless: number;
  /** Remembers the discards and counts the cards still to come that would help (from good up). */
  counts: boolean;
}

export const RUMMY_PEOPLE: Record<"weak" | "average" | "good" | "great" | "near", Person> = {
  weak: { drawS: 2.2, discardS: 3.0, careless: 0.35, counts: false },
  average: { drawS: 1.6, discardS: 2.2, careless: 0.15, counts: false },
  good: { drawS: 1.2, discardS: 1.6, careless: 0.06, counts: true },
  great: { drawS: 0.9, discardS: 1.2, careless: 0.02, counts: true },
  near: { drawS: 0.7, discardS: 0.9, careless: 0, counts: true },
};

interface Solution {
  seed: number;
  withDiscard: [number, number][];
  stockOnly: [number, number][] | null;
}
let solutionsV2: Record<string, { seed: number; par: number; line: [number, number][] }[]> | null = null;
/** rummyRev 2's proof lines (scripts/rummy-bank-v2.ts): the no-peek panel's quickest run on each level's deals. */
export function rummySolutionsV2(level: string): { seed: number; par: number; line: [number, number][] }[] {
  solutionsV2 ??= JSON.parse(readFileSync(join(import.meta.dir, "fixtures/rummy-solutions-v2.json"), "utf8")) as Record<string, { seed: number; par: number; line: [number, number][] }[]>;
  return solutionsV2[level]!;
}

let solutions: Map<number, Solution> | null = null;
export function rummySolutionFor(dealSeed: number): Solution {
  if (!solutions) {
    const list = JSON.parse(readFileSync(join(import.meta.dir, "fixtures/rummy-solutions.json"), "utf8")) as Solution[];
    solutions = new Map(list.map((s) => [s.seed, s]));
  }
  const s = solutions.get(dealSeed);
  if (!s) throw new Error(`no witness for deal ${dealSeed}`);
  return s;
}

/** A small seeded generator for the kits' choices (never the sim's). */
function kitRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 0x1_0000_0000;
  };
}

/** Cards that would add to the hand's melds, among those not yet seen (the hand, the discards), counted. */
function liveOuts(hand: readonly number[], seen: ReadonlySet<number>): number {
  const base = rummyArrange(hand).melded;
  let outs = 0;
  for (let c = 0; c < DECK; c++) {
    if (seen.has(c) || hand.includes(c)) continue;
    // Only a card that could join a meld with two of the hand's can raise the count (skipped for speed, same answer).
    let near = 0;
    let rank = 0;
    for (const h of hand) {
      if (rankOf(h) === rankOf(c)) rank++;
      else if (suitOf(h) === suitOf(c) && Math.abs(rankOf(h) - rankOf(c)) <= 2) near++;
    }
    if (rank < 2 && near < 2) continue;
    // A card that lets the best seven of eight meld more than these seven.
    const eight = [...hand, c];
    let best = 0;
    for (const d of eight) best = Math.max(best, rummyArrange(eight.filter((x) => x !== d)).melded);
    if (best > base) outs++;
  }
  return outs;
}

function chooseDiscard(state: RummyState, p: Person, rnd: () => number, seen: ReadonlySet<number>): number {
  const options = state.hand.filter((c) => rummyCanDiscard(state, c));
  if (rnd() < p.careless) {
    const left = rummyArrange(state.hand).leftover.filter((c) => options.includes(c));
    const pool = left.length ? left : options;
    return pool[Math.floor(rnd() * pool.length)]!;
  }
  let best = options[0]!;
  let bestV = Number.NEGATIVE_INFINITY;
  for (const c of options) {
    const seven = state.hand.filter((x) => x !== c);
    const v = rummyHandValue(seven) + (p.counts ? liveOuts(seven, seen) * 12 : 0);
    if (v > bestV) {
      bestV = v;
      best = c;
    }
  }
  return best;
}

function chooseDraw(state: RummyState, p: Person, seen: ReadonlySet<number>): number {
  if (!rummyCanDraw(state, RUMMY_FROM_DISCARD)) return RUMMY_FROM_STOCK;
  const top = state.pile[state.pile.length - 1]!;
  const eight = [...state.hand, top];
  // Take the discard when the best seven with it beats the hand now (it adds to a meld, or near-meld for the counters).
  let best = Number.NEGATIVE_INFINITY;
  for (const d of state.hand) {
    const seven = eight.filter((x) => x !== d);
    best = Math.max(best, rummyHandValue(seven) + (p.counts ? liveOuts(seven, seen) * 12 : 0));
  }
  const now = rummyHandValue(state.hand) + (p.counts ? liveOuts(state.hand, seen) * 12 : 0);
  const meldGain = Math.max(...state.hand.map((d) => rummyArrange(eight.filter((x) => x !== d)).melded)) > rummyArrange(state.hand).melded;
  return meldGain || best > now + 60 ? RUMMY_FROM_DISCARD : RUMMY_FROM_STOCK;
}

export interface RummyKitRun {
  answer: string;
  state: RummyState;
  events: ArcadeInputEvent[];
}

/**
 * Plays one run at `level` on puzzle seed `seed`. `kitSeed` drives the people's careless choices; `rev` is the stamp.
 */
export function playRummyKit(kit: RummyKitLevel, seed: number, level: string | null, kitSeed = seed, rev = RUMMY_REV): RummyKitRun {
  const game = rummyGameAt(level, rev);
  let state = game.init(seed);
  const lv = rummyStateLevel(state);
  const rnd = kitRng(kitSeed ^ 0x2545f491);
  const events: ArcadeInputEvent[] = [];
  const checkpoints: RummyCheckpoint[] = [];
  const seen = new Set<number>(state.pile);
  const witness = kit === "witness" ? (rev >= RUMMY_REV_PAR ? rummySolutionsV2(lv.name)[state.deal]!.line : lv.discardDraw ? rummySolutionFor(RUMMY_DEALS[state.deal]![0]).withDiscard : rummySolutionFor(RUMMY_DEALS[state.deal]![0]).stockOnly) : null;
  if (kit === "witness" && !witness) throw new Error(`deal ${state.deal} has no witness for level ${lv.name}`);
  let wi = 0;
  let wHalf = 0;
  const person = kit in RUMMY_PEOPLE ? RUMMY_PEOPLE[kit as keyof typeof RUMMY_PEOPLE] : null;
  let nextAt = 0;
  let planned: ArcadeInputEvent | null = null;
  for (let tick = 1; tick <= game.runTicks; tick++) {
    let input: ArcadeInputEvent | null = null;
    if (kit !== "nothing" && tick >= nextAt) {
      if (kit === "witness" && witness) {
        const turn = witness[wi];
        if (turn) {
          input = wHalf === 0 ? { t: tick, k: RUMMY_INPUT_DRAW, a: turn[0], b: 0, c: 0, d: 0 } : { t: tick, k: RUMMY_INPUT_DISCARD, a: turn[1], b: 0, c: 0, d: 0 };
          if (wHalf === 1) wi++;
          wHalf = 1 - wHalf;
          nextAt = tick + 12;
        }
      } else if (kit === "random") {
        if (state.drew < 0) input = { t: tick, k: RUMMY_INPUT_DRAW, a: rnd() < 0.5 ? RUMMY_FROM_STOCK : RUMMY_FROM_DISCARD, b: 0, c: 0, d: 0 };
        else input = { t: tick, k: RUMMY_INPUT_DISCARD, a: state.hand[Math.floor(rnd() * state.hand.length)]!, b: 0, c: 0, d: 0 };
        nextAt = tick + 50 + Math.floor(rnd() * 30);
      } else if (person) {
        if (!planned) {
          // Decide, then wait the think time before the tap lands.
          const think = state.drew < 0 ? person.drawS : person.discardS;
          planned = state.drew < 0 ? { t: 0, k: RUMMY_INPUT_DRAW, a: chooseDraw(state, person, seen), b: 0, c: 0, d: 0 } : { t: 0, k: RUMMY_INPUT_DISCARD, a: chooseDiscard(state, person, rnd, seen), b: 0, c: 0, d: 0 };
          nextAt = tick + Math.round(think * 60 * (0.8 + rnd() * 0.4));
        } else {
          input = { ...planned, t: tick };
          planned = null;
        }
      }
    }
    const recorded = input ? recordInput(events, input, game.inputRanges) : null;
    const before = state;
    state = game.step(state, recorded);
    if (recorded && recorded.k === RUMMY_INPUT_DISCARD && state.pile.length > before.pile.length) seen.add(recorded.a);
    if (recorded && recorded.k === RUMMY_INPUT_DRAW && state.drew === RUMMY_FROM_STOCK) seen.add(state.drawn);
    if (tick % RUMMY_CHECKPOINT_INTERVAL === 0) checkpoints.push(rummyCheckpoint(state));
    if (game.isOver(state)) break;
  }
  const answer = encodeRummyRunAt(level, rev)({ seed, claimedScore: game.score(state), events, endTick: state.tick, checkpoints });
  return { answer, state, events };
}
