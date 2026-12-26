/**
 * Rummy Rush (Cards & Board, Dec 2026, rummyRev 1; the first half: written, unregistered): a run on the arcade engine,
 * born on the arcade scoring standard (docs/arcade-standard/README.md).
 *
 * Seven cards in your hand, a stock and a discard pile. Each turn: draw one card (the stock's next, or the discard
 * pile's top), then discard one. A meld is a set (three or four of a rank) or a run (three or more of a suit in order,
 * Ace low, no wrapping). When the seven cards left after a discard all sit in melds, you go out and the run ends. Going
 * out sooner scores more; at the buzzer, the fewer cards left over (outside melds) the better.
 *
 * The deal comes from a bank of shuffles (rummyDeals.data.ts, built by scripts/rummy-bank.ts) whose witness line, the
 * solver in rummySolver.ts, goes out within each level's quick-out figure; the puzzle's seed picks the deal, so
 * everyone holds the same seven cards and draws the same stock in the same order. Nothing is random after the deal:
 * the sim is integer moves on the engine's 60-tick clock, and the server replays the move log to score.
 *
 * The arrangement of a hand into melds is worked out here (`rummyArrange`: the most cards in melds, then the fewest
 * points left over), so the player arranges the hand by what they draw and discard, and the display groups it.
 *
 * Scoring (rummyRev 1, 200 in all; every figure a starting point):
 *  - Melded 110: a straight line over the seven cards of your hand as it stood after your last discard that sit in
 *    melds (7 only by going out).
 *  - Went out 20.
 *  - Quick out 40 (out only): full within the level's `quickFull` turns, nothing at `quickZero`, a straight line.
 *  - Speed 30 (out only): full by the level's `speedFullS`, nothing at the buzzer.
 * Any played run scores at least 1; no input scores 0.
 *
 * rummyRev 2 (22 Dec 2026, docs/gameplay/games/rummy.md): the same turns on its own deals (rummyDealsV2.data.ts), each
 * with a turn par; every level may take the discard. Combined cards 140 (20 each) and Turn par 60 (going out within the
 * deal's par, 5 less for each turn over it): 200. No speed or going-out award. Its trial values are in rummyLevels.ts.
 */
import { inputRange, type ArcadeGame, type ArcadeInputEvent } from "../engine";
import { stdLine, stdPart, stdScore, stdSpeedInt, stdSum, type StdPart, type StdSpec } from "../arcadeStandard";
import type { BandParts } from "../scoreBands";
import { DECK, hashInts, rankOf, shuffledDeck, suitOf } from "./cards";
import { RUMMY_DEALS } from "./rummyDeals.data";
import { RUMMY_DEALS_V2 } from "./rummyDealsV2.data";
import { RUMMY_LEVELS, RUMMY_LEVELS_V2, RUMMY_V2_PAR_SLACK, rummyLevelOf, type RummyLevel, type RummyLevelName, type RummyTableRules } from "./rummyLevels";

export const RUMMY_REV = 1;
/** rummyRev 2 (22 Dec 2026): combined cards and the deal's turn par, no speed or going-out award. */
export const RUMMY_REV_PAR = 2;
export const RUMMY_HAND = 7;
/** The first discard card is dealt after the hand; the stock is the other 44, drawn in deck order. */
export const RUMMY_STOCK = DECK - RUMMY_HAND - 1;

/** Input: draw, `a` RUMMY_FROM_STOCK or RUMMY_FROM_DISCARD. */
export const RUMMY_INPUT_DRAW = 1;
/** Input: discard, `a` the card (0–51), which must be in the hand. */
export const RUMMY_INPUT_DISCARD = 2;
export const RUMMY_FROM_STOCK = 0;
export const RUMMY_FROM_DISCARD = 1;

/** How a run ended. */
export const RUMMY_RUNNING = 0;
export const RUMMY_OUT = 1;
export const RUMMY_BUZZER = 2;
export const RUMMY_STOCK_OUT = 3;

/* ---- Scoring (rummyRev 1) ---- */
export const RUMMY_CORE_MAX = 110;
export const RUMMY_OUT_MAX = 20;
export const RUMMY_QUICK_MAX = 40;
export const RUMMY_SPEED_MAX = 30;

export const RUMMY_STD_SPEC: StdSpec = {
  field: "rummyRev",
  rev: RUMMY_REV,
  parts: [
    { key: "core", label: "Melded", max: RUMMY_CORE_MAX, of: RUMMY_HAND, item: "card", how: "for each of your seven cards in a set or run" },
    { key: "out", label: "Went out", max: RUMMY_OUT_MAX, of: 1, how: "all seven in melds" },
    { key: "quick", label: "Quick out", max: RUMMY_QUICK_MAX, of: 1, how: "out: full within 10 turns, nothing at 30" },
    { key: "speed", label: "Speed", max: RUMMY_SPEED_MAX, of: 1, how: "out: full by 40 s, nothing at the buzzer" },
  ],
};

/* ---- Scoring (rummyRev 2): fixed by docs/gameplay/games/rummy.md ---- */
export const RUMMY_CARD_POINTS_V2 = 20;
export const RUMMY_PAR_MAX = 60;
export const RUMMY_PAR_TURN_COST = 5;

export const RUMMY_STD_SPEC_V2: StdSpec = {
  field: "rummyRev",
  rev: RUMMY_REV_PAR,
  parts: [
    { key: "core", label: "Combined cards", max: RUMMY_CARD_POINTS_V2 * RUMMY_HAND, of: RUMMY_HAND, item: "card", how: `${RUMMY_CARD_POINTS_V2} for each of your seven cards in a set or run` },
    { key: "par", label: "Turn par", max: RUMMY_PAR_MAX, of: 1, how: `out within the deal’s par in turns, ${RUMMY_PAR_TURN_COST} less for each turn over` },
  ],
};

/** The turn-par points for going out in `turns` on a deal of `par`. */
export function rummyParPoints(turns: number, par: number): number {
  return Math.max(0, RUMMY_PAR_MAX - RUMMY_PAR_TURN_COST * Math.max(0, turns - par));
}

/* ================================ Melds ================================ */

/** Card points for the tie-break between arrangements (Ace 1, number cards their number, faces 10). */
export function rummyCardPoints(card: number): number {
  return Math.min(10, rankOf(card));
}

/** Is `cards` (three or more) a set or a run? */
export function rummyIsMeld(cards: readonly number[]): boolean {
  if (cards.length < 3) return false;
  const r0 = rankOf(cards[0]!);
  if (cards.length <= 4 && cards.every((c) => rankOf(c) === r0)) return new Set(cards.map(suitOf)).size === cards.length;
  const s0 = suitOf(cards[0]!);
  if (!cards.every((c) => suitOf(c) === s0)) return false;
  const ranks = cards.map(rankOf).sort((a, b) => a - b);
  for (let i = 1; i < ranks.length; i++) if (ranks[i] !== ranks[i - 1]! + 1) return false;
  return true;
}

/** Every meld (as sorted card lists) the cards hold: sets of three and four, and every run of three or more. */
export function rummyCandidateMelds(hand: readonly number[]): number[][] {
  const out: number[][] = [];
  const byRank = new Map<number, number[]>();
  const bySuit = new Map<number, number[]>();
  for (const c of hand) {
    const r = rankOf(c);
    const s = suitOf(c);
    byRank.set(r, [...(byRank.get(r) ?? []), c]);
    bySuit.set(s, [...(bySuit.get(s) ?? []), c]);
  }
  for (const group of byRank.values()) {
    if (group.length < 3) continue;
    const g = [...group].sort((a, b) => a - b);
    if (g.length === 4) out.push(g);
    for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) for (let k = j + 1; k < g.length; k++) out.push([g[i]!, g[j]!, g[k]!]);
  }
  for (const group of bySuit.values()) {
    const g = [...group].sort((a, b) => rankOf(a) - rankOf(b));
    for (let i = 0; i < g.length; i++) {
      let j = i;
      while (j + 1 < g.length && rankOf(g[j + 1]!) === rankOf(g[j]!) + 1) j++;
      // Every sub-run of the stretch g[i..j] that starts at i (the outer loop moves the start).
      for (let end = i + 2; end <= j; end++) out.push(g.slice(i, end + 1));
    }
  }
  return out;
}

export interface RummyArrangement {
  /** The melds chosen, each sorted (sets by suit, runs by rank). */
  melds: number[][];
  /** Cards outside every meld, sorted by rank then suit. */
  leftover: number[];
  /** Cards in melds. */
  melded: number;
  /** The leftover cards' points. */
  leftoverPoints: number;
}

const ARRANGE_CACHE = new Map<string, RummyArrangement>();
const ARRANGE_CACHE_MAX = 50_000;

/** The arrangement with the most cards in melds, then the fewest points left over, then the first found (deterministic). */
export function rummyArrange(hand: readonly number[]): RummyArrangement {
  const sorted = [...hand].sort((a, b) => a - b);
  const key = sorted.join(",");
  const cached = ARRANGE_CACHE.get(key);
  if (cached) return cached;
  const cands = rummyCandidateMelds(sorted);
  let best: { melds: number[][]; melded: number; points: number } = { melds: [], melded: 0, points: sorted.reduce((a, c) => a + rummyCardPoints(c), 0) };
  const used = new Set<number>();
  const chosen: number[][] = [];
  const search = (from: number) => {
    let melded = 0;
    let points = 0;
    for (const c of sorted) {
      if (used.has(c)) melded++;
      else points += rummyCardPoints(c);
    }
    if (melded > best.melded || (melded === best.melded && points < best.points)) best = { melds: chosen.map((m) => [...m]), melded, points };
    for (let i = from; i < cands.length; i++) {
      const m = cands[i]!;
      if (m.some((c) => used.has(c))) continue;
      for (const c of m) used.add(c);
      chosen.push(m);
      search(i + 1);
      chosen.pop();
      for (const c of m) used.delete(c);
    }
  };
  search(0);
  const inMeld = new Set(best.melds.flat());
  const leftover = sorted.filter((c) => !inMeld.has(c)).sort((a, b) => rankOf(a) - rankOf(b) || suitOf(a) - suitOf(b));
  const result: RummyArrangement = { melds: best.melds, leftover, melded: best.melded, leftoverPoints: best.points };
  if (ARRANGE_CACHE.size >= ARRANGE_CACHE_MAX) ARRANGE_CACHE.clear();
  ARRANGE_CACHE.set(key, result);
  return result;
}

/** Does the hand of seven sit wholly in melds? */
export function rummyIsOut(hand: readonly number[]): boolean {
  return hand.length === RUMMY_HAND && rummyArrange(hand).melded === RUMMY_HAND;
}

/* ================================ Deals ================================ */

/** A shuffle's opening: the seven-card hand, the first discard and the stock in draw order. */
export function rummyDealCards(dealSeed: number): { hand: number[]; discard: number; stock: number[] } {
  const { deck } = shuffledDeck(dealSeed);
  return { hand: deck.slice(0, RUMMY_HAND).sort((a, b) => a - b), discard: deck[RUMMY_HAND]!, stock: deck.slice(RUMMY_HAND + 1) };
}

/** The bank entries a level deals: those whose witness goes out in `dealMin`–`dealMax` turns under its draw rule. */
const LEVEL_DEALS = new Map<RummyLevelName, number[]>();
export function rummyLevelDeals(level: RummyLevel): number[] {
  let list = LEVEL_DEALS.get(level.name);
  if (!list) {
    list = [];
    RUMMY_DEALS.forEach(([, withDiscard, stockOnly], i) => {
      const turns = level.discardDraw ? withDiscard : stockOnly;
      if (turns >= level.dealMin && turns <= level.dealMax) list!.push(i);
    });
    LEVEL_DEALS.set(level.name, list);
  }
  return list;
}

/** The bank index and shuffle seed a puzzle seed deals at a level. */
export function rummyDealOf(seed: number, level: RummyLevel = RUMMY_LEVELS.normal): { index: number; dealSeed: number } {
  const list = rummyLevelDeals(level);
  if (list.length === 0) throw new Error(`rummy: no bank deal for level ${level.name}`);
  const index = list[rummyPick(seed, list.length)]!;
  return { index, dealSeed: RUMMY_DEALS[index]![0] };
}

/**
 * The place a puzzle seed takes in a list of `n` deals. A seed below the deal count picks that deal (the checks and tools
 * reach "deal k" with seed k); a larger one (a room's) is mixed first, so seeds in a step that shares a factor with the
 * deal count still spread over every deal.
 */
function rummyPick(seed: number, n: number): number {
  const t = Math.trunc(seed) >>> 0;
  const mixed = Math.imul(t ^ (t >>> 16), 0x45d9f3b) >>> 0;
  return t < n ? t : ((mixed ^ (mixed >>> 16)) >>> 0) % n;
}

/** rummyRev 2: the level's deal a puzzle seed picks, with its turn par. */
export function rummyDealOfV2(seed: number, level: RummyLevelName): { index: number; dealSeed: number; par: number } {
  const list = RUMMY_DEALS_V2[level];
  const index = rummyPick(seed, list.length);
  const [dealSeed, par] = list[index]!;
  return { index, dealSeed, par: par + RUMMY_V2_PAR_SLACK };
}

/* ================================ The run ================================ */

export interface RummyState {
  tick: number;
  rev: number;
  /** 0 easy, 1 normal, 2 hard, 3 expert (RUMMY_LEVEL_NAMES' order). */
  lv: number;
  deal: number;
  runTicks: number;
  /** The hand, sorted by card number (seven between turns, eight after a draw). */
  hand: number[];
  /** The hand as it stood after the last discard (or the deal): the buzzer's measure. */
  rest: number[];
  stock: number[];
  stockPos: number;
  /** The discard pile, its top last. */
  pile: number[];
  /** This turn's draw: -1 none yet, else RUMMY_FROM_STOCK / RUMMY_FROM_DISCARD; and the card drawn. */
  drew: number;
  drawn: number;
  /** Turns completed (discards made). */
  turns: number;
  /** Cards drawn from the discard pile. */
  pileDraws: number;
  rejects: number;
  acted: number;
  ended: number;
  finishTick: number;
  /** Display only: the last action's tick. */
  lastTick: number;
  std: number;
  /** rummyRev 2 only: the deal's turn par. */
  par?: number;
}

const LEVEL_INDEX: Record<RummyLevelName, number> = { easy: 0, normal: 1, hard: 2, expert: 3 };
const LEVEL_BY_INDEX: readonly RummyLevelName[] = ["easy", "normal", "hard", "expert"];

const stateLevelName = (state: Pick<RummyState, "lv">): RummyLevelName => LEVEL_BY_INDEX[state.lv] ?? "normal";

/** The table rules a state plays, by its stamp and level. */
export function rummyStateLevel(state: Pick<RummyState, "lv" | "rev">): RummyTableRules {
  return (state.rev >= RUMMY_REV_PAR ? RUMMY_LEVELS_V2 : RUMMY_LEVELS)[stateLevelName(state)];
}

export function rummyInitFrom(dealSeed: number, deal: number, level: RummyLevel = RUMMY_LEVELS.normal): RummyState {
  const d = rummyDealCards(dealSeed);
  return {
    tick: 0, rev: RUMMY_REV, lv: LEVEL_INDEX[level.name], deal, runTicks: level.runS * 60, hand: d.hand, rest: d.hand, stock: d.stock, stockPos: 0, pile: [d.discard],
    drew: -1, drawn: -1, turns: 0, pileDraws: 0, rejects: 0, acted: 0, ended: RUMMY_RUNNING, finishTick: 0, lastTick: 0, std: 1,
  };
}

/** rummyRev 2's opening: the same table on the level's own clock, carrying the deal's turn par. */
export function rummyInitV2(dealSeed: number, deal: number, par: number, level: RummyLevelName): RummyState {
  const base = rummyInitFrom(dealSeed, deal, RUMMY_LEVELS[level]);
  return { ...base, rev: RUMMY_REV_PAR, runTicks: RUMMY_LEVELS_V2[level].runS * 60, par };
}

/** Can the player draw from `from` now? */
export function rummyCanDraw(state: RummyState, from: number): boolean {
  if (state.ended || state.drew >= 0) return false;
  if (from === RUMMY_FROM_STOCK) return state.stockPos < state.stock.length;
  if (from === RUMMY_FROM_DISCARD) return rummyStateLevel(state).discardDraw && state.pile.length > 0;
  return false;
}

/** Can `card` be discarded now? (A card just taken from the discard pile can't go straight back.) */
export function rummyCanDiscard(state: RummyState, card: number): boolean {
  if (state.ended || state.drew < 0) return false;
  if (!state.hand.includes(card)) return false;
  return !(state.drew === RUMMY_FROM_DISCARD && card === state.drawn);
}

/** One draw as a new state, or null when it does nothing. */
export function rummyApplyDraw(state: RummyState, from: number): RummyState | null {
  if (!rummyCanDraw(state, from)) return null;
  if (from === RUMMY_FROM_STOCK) {
    const card = state.stock[state.stockPos]!;
    return { ...state, hand: [...state.hand, card].sort((a, b) => a - b), stockPos: state.stockPos + 1, drew: from, drawn: card, lastTick: state.tick };
  }
  const card = state.pile[state.pile.length - 1]!;
  return { ...state, hand: [...state.hand, card].sort((a, b) => a - b), pile: state.pile.slice(0, -1), drew: from, drawn: card, pileDraws: state.pileDraws + 1, lastTick: state.tick };
}

/** One discard as a new state (going out when the seven left all meld), or null when it does nothing. */
export function rummyApplyDiscard(state: RummyState, card: number): RummyState | null {
  if (!rummyCanDiscard(state, card)) return null;
  const hand = state.hand.filter((c) => c !== card);
  const next: RummyState = { ...state, hand, rest: hand, pile: [...state.pile, card], drew: -1, drawn: -1, turns: state.turns + 1, lastTick: state.tick };
  if (rummyIsOut(hand)) {
    next.ended = RUMMY_OUT;
    next.finishTick = state.tick;
  }
  return next;
}

function step(state: RummyState, input: ArcadeInputEvent | null): RummyState {
  if (state.ended) return state;
  let next: RummyState = { ...state, tick: state.tick + 1 };
  if (input && (input.k === RUMMY_INPUT_DRAW || input.k === RUMMY_INPUT_DISCARD)) {
    next.acted = 1;
    const done = input.k === RUMMY_INPUT_DRAW ? rummyApplyDraw(next, input.a) : rummyApplyDiscard(next, input.a);
    if (done) next = done;
    else next.rejects++;
  }
  if (next.ended) return next;
  // Out of stock between turns: nothing left to draw from the stock, so the run ends.
  if (next.drew < 0 && next.stockPos >= next.stock.length) next.ended = RUMMY_STOCK_OUT;
  else if (next.tick >= next.runTicks) next.ended = RUMMY_BUZZER;
  return next;
}

/* ================================ Scoring ================================ */

/** Cards in melds for the score: 7 on going out, else the hand after the last discard (or the deal). */
export function rummyMeldedForScore(state: Pick<RummyState, "ended" | "rest">): number {
  if (state.ended === RUMMY_OUT) return RUMMY_HAND;
  return Math.min(RUMMY_HAND, rummyArrange(state.rest).melded);
}

export function rummyStdParts(state: RummyState): StdPart[] | null {
  if (!state || !state.std) return null;
  const out = state.ended === RUMMY_OUT;
  const melded = rummyMeldedForScore(state);
  const turnsWord = `${state.turns} turn${state.turns === 1 ? "" : "s"}`;
  if (state.rev >= RUMMY_REV_PAR) {
    const par = state.par ?? 0;
    return [
      stdPart(RUMMY_STD_SPEC_V2, "core", RUMMY_CARD_POINTS_V2 * melded, `${melded} of ${RUMMY_HAND} combined`),
      stdPart(RUMMY_STD_SPEC_V2, "par", out ? rummyParPoints(state.turns, par) : 0, out ? `out in ${turnsWord}, par ${par}` : "not out"),
    ];
  }
  const level = RUMMY_LEVELS[stateLevelName(state)];
  return [
    stdPart(RUMMY_STD_SPEC, "core", stdLine(RUMMY_CORE_MAX, melded, RUMMY_HAND), `${melded} of ${RUMMY_HAND} in melds`),
    stdPart(RUMMY_STD_SPEC, "out", out ? RUMMY_OUT_MAX : 0, out ? "went out" : "not out"),
    stdPart(RUMMY_STD_SPEC, "quick", out ? stdSpeedInt(RUMMY_QUICK_MAX, state.turns, level.quickFull, level.quickZero) : 0, out ? `out in ${turnsWord}` : "not out"),
    stdPart(RUMMY_STD_SPEC, "speed", out ? stdSpeedInt(RUMMY_SPEED_MAX, state.finishTick, level.speedFullS * 60, state.runTicks) : 0, out ? `out in ${(state.finishTick / 60).toFixed(1)} s` : "not out"),
  ];
}

export function rummyScore(state: RummyState): number {
  return stdScore(rummyStdParts(state) ?? [], Boolean(state.acted));
}

export function rummyBandParts(state: RummyState): BandParts {
  const parts = rummyStdParts(state) ?? [];
  const core = parts[0]?.points ?? 0;
  const melded = rummyMeldedForScore(state);
  return { units: melded, points: core, bonus: stdSum(parts) - core, penalty: 0, finished: state.ended === RUMMY_OUT, text: `${melded} of 7 in melds` };
}

/** The help's SCORE text, in plain words from the level's numbers. */
export function rummyScoreLines(level: RummyLevel = RUMMY_LEVELS.normal): string[] {
  return [
    `Melded: up to ${RUMMY_CORE_MAX}, for each of your seven cards in a set or run.`,
    `Went out: ${RUMMY_OUT_MAX} for all seven in melds.`,
    `Quick out: up to ${RUMMY_QUICK_MAX}, full if you go out within ${level.quickFull} turns.`,
    `Speed: up to ${RUMMY_SPEED_MAX}, full if you go out by ${level.speedFullS} seconds.`,
    "Total 200.",
  ];
}

/* ============================== Checkpoints ============================== */

export const RUMMY_CHECKPOINT_INTERVAL = 300;
export const RUMMY_CHECKPOINT_KEYS = ["tick", "turns", "stockPos", "ended", "checksum"] as const;
export interface RummyCheckpoint {
  tick: number;
  turns: number;
  stockPos: number;
  ended: number;
  checksum: number;
}

export function rummyCheckpoint(state: RummyState): RummyCheckpoint {
  return {
    tick: state.tick, turns: state.turns, stockPos: state.stockPos, ended: state.ended,
    checksum: hashInts([state.tick, state.lv, state.drew, state.drawn, state.turns, state.pileDraws, state.ended, state.finishTick, state.pile.length, ...state.hand, ...state.rest, ...(state.rev >= RUMMY_REV_PAR ? [state.rev, state.par ?? 0] : [])]),
  };
}

const RANGES = [inputRange(RUMMY_INPUT_DRAW, [0, 1]), inputRange(RUMMY_INPUT_DISCARD, [0, DECK - 1])] as const;

const GAMES = new Map<string, ArcadeGame<RummyState, ArcadeInputEvent | null>>();

/** The run at a level (absent: Normal) on a stamp (absent: rummyRev 1). One game object each; its runTicks are the level's. */
export function rummyGameAt(levelName?: string | null, rev?: number | null): ArcadeGame<RummyState, ArcadeInputEvent | null> {
  const level = rummyLevelOf(levelName);
  const v2 = (rev ?? RUMMY_REV) >= RUMMY_REV_PAR;
  const key = `${level.name}/${v2 ? RUMMY_REV_PAR : RUMMY_REV}`;
  let game = GAMES.get(key);
  if (!game) {
    game = {
      key: "rummy",
      runTicks: (v2 ? RUMMY_LEVELS_V2[level.name].runS : level.runS) * 60,
      init: (seed) => {
        if (v2) {
          const deal = rummyDealOfV2(seed, level.name);
          return rummyInitV2(deal.dealSeed, deal.index, deal.par, level.name);
        }
        const d = rummyDealOf(seed, level);
        return rummyInitFrom(d.dealSeed, d.index, level);
      },
      step,
      isOver: (state) => state.ended !== RUMMY_RUNNING,
      score: rummyScore,
      draw: () => {},
      inputRanges: RANGES,
    };
    GAMES.set(key, game);
  }
  return game;
}

export const rummyGame = rummyGameAt(null);
