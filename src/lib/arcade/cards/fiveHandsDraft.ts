/**
 * Five Hands fiveHandsRev 5, the draft (22 Dec 2026; docs/gameplay/games/fivehands.md, docs/arcade-standard/fivehands.md).
 *
 * Five cards start on the diagonal of a 5 × 5 grid. Twenty times two cards turn face up: the player takes one and puts it
 * in any empty square; the other goes on the discard pile. The next pair is always in sight. Once the grid is full the
 * player names one column, and the run ends. The five rows and that column score as poker hands on one table at every
 * level (FH_HANDS_V3), added up and capped at 200. No multiplier, no hints asked for, no forced order.
 *
 * Only complete hands count: a row short of five cards is worth nothing, and no column counts until it is named (which
 * needs the full grid), so at time the complete rows alone score.
 *
 * The state is FhState (fiveHands.ts) with the grid on it. `rows` holds each complete row's five cards and is empty for a
 * row still short, so everything that adds up a run's rows (fhTotals, the reveals, the summary) reads complete hands only.
 *
 * Every dealt deck is proved: scripts/fivehands-draft-decks.ts keeps a line that scores 200 for each.
 */
import { inputRange, type ArcadeGame, type ArcadeInputEvent } from "../engine";
import { stdLine, stdPart, stdScore, type StdPart, type StdSpec } from "../arcadeStandard";
import { shuffledDeck } from "./cards";
import { FH_CORE_MAX_V3, FH_INPUT_PICK, FH_ROWS, FH_SEEN, FH_SLOTS, FH_TURNS, FH_V3_TABLE_TEXT, fhColumn, fhPickedHand, fhPicking, fhRowHand, fhTotals, fiveHandsStdParts, type FhState } from "./fiveHands";

export const FH_REV_DRAFT = 5;
/**
 * fiveHandsRev 6 (2 Jan 2027, docs/arcade-standard/fivehands.md "Rev 6"): rev 5's table, decks, clocks and hands, scored on two parts:
 * the hand points to 200 pay 150, and finishing quickly pays up to 50 more, by the share of the 200 hand points made.
 */
export const FH_REV_TIMED = 6;
export const FH6_HANDS_MAX = 150;
export const FH6_HANDS_FULL = 200;
export const FH6_SPEED_MAX = 50;
/** Trial values, for Joe's tuning: the speed part is full for a column named within this many seconds, and nothing from the later. */
export const FH6_FAST_SECONDS = 30;
export const FH6_SLOW_SECONDS = 75;
/** Take card `a` (0 left, 1 right) of the pair and put it in square `b` (row × 5 + column). */
export const FH_INPUT_DRAFT = 4;
export const FH_SQUARES = FH_ROWS * FH_SLOTS;

export type FhDraftLevel = "easy" | "normal" | "hard" | "expert";
export const FH_DRAFT_LEVELS: readonly FhDraftLevel[] = ["easy", "normal", "hard", "expert"];

/** Trial values, for Joe's tuning: the clocks. The levels' decks are chosen by scripts/fivehands-draft-decks.ts (its own Trial block). */
export const FH_DRAFT_SECONDS: Readonly<Record<FhDraftLevel, number>> = { easy: 120, normal: 90, hard: 75, expert: 60 };
/** Easy's guidance: the squares that suit the held card best are marked, this many at most. Display only. */
export const FH_DRAFT_GUIDE_SQUARES = 2;

export function fhDraftLevelOf(level: string | null | undefined): FhDraftLevel {
  return level === "easy" || level === "hard" || level === "expert" ? level : "normal";
}

export const FH_STD_SPEC_V5: StdSpec = {
  field: "fiveHandsRev",
  rev: FH_REV_DRAFT,
  parts: [
    {
      key: "core", label: "Hand points", max: FH_CORE_MAX_V3, of: FH_CORE_MAX_V3, item: "hand point",
      how: `your five rows’ hands plus the column you pick, complete hands only (${FH_V3_TABLE_TEXT})`,
    },
  ],
};

export const FH_STD_SPEC_V6: StdSpec = {
  field: "fiveHandsRev",
  rev: FH_REV_TIMED,
  parts: [
    {
      key: "core", label: "Hand points", max: FH6_HANDS_MAX, of: FH6_HANDS_FULL, item: "hand point",
      how: `your five rows’ hands plus the column you pick, complete hands only (${FH_V3_TABLE_TEXT}); all of it at ${FH6_HANDS_FULL} hand points`,
    },
    { key: "speed", label: "Speed", max: FH6_SPEED_MAX, of: 1, item: "column", how: `name your column within ${FH6_FAST_SECONDS} s for all of it, falling to nothing at ${FH6_SLOW_SECONDS} s, times your share of the ${FH6_HANDS_FULL} hand points` },
  ],
};

/** The pair turned up on turn `t` (0-based), or null past the last. */
export function fhPair(deck: readonly number[], t: number): [number, number] | null {
  return t >= 0 && t < FH_TURNS ? [deck[FH_ROWS + 2 * t]!, deck[FH_ROWS + 2 * t + 1]!] : null;
}

/** Whether a stamp is the draft (fiveHandsRev 5 on). */
export const fhDraftRev = (rev: number | null | undefined): boolean => rev === FH_REV_DRAFT || rev === FH_REV_TIMED;
export const isFhDraft = (state: Pick<FhState, "rev">): boolean => fhDraftRev(state.rev);

/** The square start card `i` lies on: the diagonal. */
export const fhStartSquare = (i: number): number => i * (FH_SLOTS + 1);

/** The cards of row `r` or column `c` of a grid, the empty squares left out. */
export const fhGridRow = (grid: readonly number[], r: number): number[] => grid.slice(r * FH_SLOTS, (r + 1) * FH_SLOTS).filter((c) => c >= 0);
export const fhGridColumn = (grid: readonly number[], c: number): number[] => Array.from({ length: FH_ROWS }, (_, r) => grid[r * FH_SLOTS + c]!).filter((x) => x >= 0);

const completeRows = (grid: readonly number[]): number[][] =>
  Array.from({ length: FH_ROWS }, (_, r) => {
    const row = fhGridRow(grid, r);
    return row.length === FH_SLOTS ? row : [];
  });

export function fhDraftInit(seed: number, level: FhDraftLevel, rev: number = FH_REV_DRAFT): FhState {
  const deck = shuffledDeck(seed | 0).deck.slice(0, FH_SEEN);
  const grid = new Array<number>(FH_SQUARES).fill(-1);
  for (let i = 0; i < FH_ROWS; i++) grid[fhStartSquare(i)] = deck[i]!;
  return {
    tick: 0, rev, deck, turn: 0, rows: completeRows(grid), grid, thrown: [], draftLevel: level,
    rejects: 0, acted: 0, ended: 0, finishTick: 0, lastRow: -1, lastTick: 0, std: 1, pick: -1, pickTick: 0,
    runTicks: FH_DRAFT_SECONDS[level] * 60,
  };
}

/** Takes card `card` (0 or 1) of the pair into square `square`: a new state, or null when it can't. */
export function fhDraftApply(state: FhState, card: number, square: number): FhState | null {
  const pair = fhPair(state.deck, state.turn);
  const grid = state.grid!;
  if (!pair || state.ended || (card !== 0 && card !== 1) || square < 0 || square >= FH_SQUARES || grid[square]! >= 0) return null;
  const next = grid.slice();
  next[square] = pair[card]!;
  return { ...state, grid: next, rows: completeRows(next), thrown: [...state.thrown!, pair[1 - card]!], turn: state.turn + 1, lastRow: Math.floor(square / FH_SLOTS), lastSquare: square, lastTick: state.tick };
}

function step(state: FhState, input: ArcadeInputEvent | null): FhState {
  if (state.ended) return state;
  let next: FhState = { ...state, tick: state.tick + 1 };
  if (input && input.k === FH_INPUT_DRAFT) {
    next.acted = 1;
    const placed = fhDraftApply(next, input.a, input.b);
    if (placed) next = placed;
    else next.rejects++;
  } else if (input && input.k === FH_INPUT_PICK) {
    next.acted = 1;
    if (fhPicking(next) && input.a >= 0 && input.a < FH_SLOTS) next = { ...next, pick: input.a, pickTick: next.tick };
    else next.rejects++;
  }
  if ((next.pick ?? -1) >= 0) {
    next.ended = 1;
    next.finishTick = next.tick;
  } else if (next.tick >= next.runTicks!) next.ended = 2;
  return next;
}

export function fhDraftParts(state: FhState): StdPart[] {
  const rows = fhTotals(state.rows, state.rev).total;
  const col = fhPickedHand(state);
  const total = rows + col.points;
  if (state.rev === FH_REV_TIMED) {
    const made = Math.min(FH6_HANDS_FULL, total);
    const [fast, slow] = [FH6_FAST_SECONDS * 60, FH6_SLOW_SECONDS * 60];
    const left = state.ended === 1 ? Math.max(0, Math.min(slow - fast, slow - state.finishTick)) : 0;
    return [
      stdPart(FH_STD_SPEC_V6, "core", stdLine(FH6_HANDS_MAX, made, FH6_HANDS_FULL), col.column >= 0 ? `${rows} from the rows + ${col.points} from column ${col.column + 1} = ${total} hand points` : `${rows} hand points (no column picked)`),
      stdPart(FH_STD_SPEC_V6, "speed", stdLine(FH6_SPEED_MAX, left * made, (slow - fast) * FH6_HANDS_FULL), state.ended === 1 ? `${(state.finishTick / 60).toFixed(1)} s` : "no column picked"),
    ];
  }
  return [stdPart(FH_STD_SPEC_V5, "core", Math.min(FH_CORE_MAX_V3, total), col.column >= 0 ? `${rows} from the rows + ${col.points} from column ${col.column + 1} = ${total} hand points` : `${rows} hand points (no column picked)`)];
}

export const fhDraftScore = (state: FhState): number => stdScore(fhDraftParts(state), Boolean(state.acted));

/** A Five Hands state's parts on whichever stamp dealt it. */
export const fhStdPartsOf = (state: FhState): StdPart[] | null => (state && isFhDraft(state) ? (state.std ? fhDraftParts(state) : null) : fiveHandsStdParts(state));

const GAMES = new Map<string, ArcadeGame<FhState, ArcadeInputEvent | null>>();
export function fiveHandsDraftGame(level?: string | null, rev: number = FH_REV_DRAFT): ArcadeGame<FhState, ArcadeInputEvent | null> {
  const name = fhDraftLevelOf(level);
  const key = `${rev}:${name}`;
  let g = GAMES.get(key);
  if (!g) {
    g = {
      key: "fivehands",
      runTicks: FH_DRAFT_SECONDS[name] * 60,
      init: (seed) => fhDraftInit(seed, name, rev),
      step,
      isOver: (state) => state.ended !== 0,
      score: fhDraftScore,
      draw: () => {},
      inputRanges: [inputRange(FH_INPUT_DRAFT, [0, 1], [0, FH_SQUARES - 1]), inputRange(FH_INPUT_PICK, [0, FH_SLOTS - 1])],
    };
    GAMES.set(key, g);
  }
  return g;
}

/* ================================ What a line could still be (Easy's guidance and the scripts' players) ================================ */

/** Chance-like weights, in hundredths, of a line getting the 0…5 cards it still needs. Integers only. */
const NEED = [100, 46, 24, 13, 7, 4] as const;
const VALUES = { quads: 45, house: 40, flush: 35, straight: 30, trips: 25, twoPair: 20, pair: 15 } as const;

/** How promising a line's cards are, in hundredths of a hand point: its complete hand exactly, or the best hand it is on the way to. */
export function fhLinePromise(cards: readonly number[]): number {
  if (cards.length === FH_SLOTS) return fhRowHand(cards, FH_REV_DRAFT).points * 100;
  const free = FH_SLOTS - cards.length;
  const counts = new Map<number, number>();
  for (const c of cards) counts.set(c % 13, (counts.get(c % 13) ?? 0) + 1);
  const groups = [...counts.values()].sort((a, b) => b - a);
  const top = groups[0] ?? 0;
  const second = groups[1] ?? 0;
  const loose = cards.length - top - second;
  let best = 0;
  let sum = 0;
  const way = (value: number, need: number) => {
    if (need > free) return;
    const v = value * NEED[Math.max(0, need)]!;
    if (v > best) best = v;
    sum += v;
  };
  way(VALUES.pair, 2 - top);
  way(VALUES.trips, 3 - top);
  way(VALUES.quads, 4 - top);
  if (loose <= 1) way(VALUES.twoPair, 2 - Math.min(2, top) + 2 - Math.min(2, second));
  if (loose === 0 && top <= 3) way(VALUES.house, Math.max(0, 3 - top) + Math.max(0, 2 - second));
  if (cards.every((c) => Math.floor(c / 13) === Math.floor(cards[0]! / 13))) way(VALUES.flush, free);
  if (top <= 1) {
    const ranks = [...counts.keys()].sort((a, b) => a - b);
    const low = ranks[0]!;
    const high = ranks[ranks.length - 1]!;
    const wheel = low === 0 && (ranks.length === 1 || ranks[1]! >= 9);
    if (high - low <= 4 || wheel) way(VALUES.straight, free);
  }
  return Math.floor((best * 3 + sum) / 4);
}

/** What putting `card` in `square` adds to its row's promise and (a quarter as much, one column of five counting) its column's. */
export function fhSquareGain(grid: readonly number[], card: number, square: number, columns = true): number {
  const row = fhGridRow(grid, Math.floor(square / FH_SLOTS));
  const gain = 2 * (fhLinePromise([...row, card]) - fhLinePromise(row));
  if (!columns) return gain;
  const col = fhGridColumn(grid, square % FH_SLOTS);
  return gain + Math.floor((fhLinePromise([...col, card]) - fhLinePromise(col)) / 2);
}

/** Easy's guidance: the squares that suit the held card best (display only, from the cards in sight). */
export function fhGuideSquares(state: FhState, card: number): number[] {
  if (state.draftLevel !== "easy" || state.ended) return [];
  const pair = fhPair(state.deck, state.turn);
  if (!pair || (card !== 0 && card !== 1)) return [];
  return state.grid!
    .map((c, square) => ({ square, gain: c >= 0 ? -Infinity : fhSquareGain(state.grid!, pair[card]!, square) }))
    .filter((x) => x.gain > 0)
    .sort((a, b) => b.gain - a.gain || a.square - b.square)
    .slice(0, FH_DRAFT_GUIDE_SQUARES)
    .map((x) => x.square);
}

/** The most a column adds on a full grid (the practice challenge's figure). */
export function fhBestColumnOf(state: FhState): { column: number; points: number } {
  let best = { column: 0, points: -1 };
  for (let k = 0; k < FH_SLOTS; k++) {
    const p = fhRowHand(fhColumn(state.rows, k), state.rev).points;
    if (p > best.points) best = { column: k, points: p };
  }
  return best;
}
