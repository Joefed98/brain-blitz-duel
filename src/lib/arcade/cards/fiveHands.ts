/**
 * Five Hands (Cards & Board, 31 Oct 2026; docs/arcade-standard/fivehands.md): a 60-second run on the arcade engine.
 *
 * A seeded 52-card deck, the same for everyone in a room. Five cards are dealt, one into the leftmost slot of each of
 * the five rows. Then 20 turns: each turn turns up two cards, YOURS (a tap on a row places it in that row's next slot;
 * placed cards stay) and a DISCARD, "taken by an opponent", which goes face up onto the discard row. Rows fill evenly:
 * a row takes its next card only once every row holds as many, so after turn 5 every row has 2 cards, after turn 10
 * three, and so on (rows already filled for the round are greyed out). By the end 45 of the 52 cards have been seen
 * (5 dealt, 20 placed, 20 discarded). Only the five rows score, as poker hands (pair 3, two pair 6, three of a kind 8,
 * straight 10, flush 11, full house 13, four of a kind 15, straight flush 16; psHand, shared with Full House); at the
 * buzzer every row scores as it stands.
 *
 * The deal: the deck is shuffled from the seed and its witness found, an arrangement of the 20 cards that are yours
 * into the rows (any order within each round of five, the only freedom the rules leave) that makes a pair or better
 * in all five rows and reaches FH_CORE_FULL, by a seeded hill climb over the four rounds' orders. A deck without one
 * is reshuffled (the next attempt's seed). So every dealt deck lets perfect play reach 200; fhDeal returns the witness.
 *
 * Scoring (fiveHandsRev 1, the arcade standard; 200 in all): the core 160 on a straight line, total hand points ÷
 * FH_CORE_FULL × 160, full at the elite skill-band median (Joe's rule for this game: top marks need elite placement);
 * made hands 40 (8 for each row with a pair or better).
 *
 * fiveHandsRev 2 (1 Nov 2026, Joe's tuning; docs/arcade-standard/fivehands.md): the same play, a steeper hand table
 * (FH_HANDS_V2: pair 5, two pair 10, three of a kind 20, straight 25, flush 35, full house 50, four of a kind 60,
 * straight flush 75; high card 0) and ONE part: the hand points on a straight line to 200, full at FH_CORE_FULL_V2. No
 * made-hands part, no speed part, no row-order rule. The deck is shuffled exactly as rev 1's; the witness is climbed on
 * the rev-2 table and must reach FH_CORE_FULL_V2 (the same per-seed proof of 200). Rev-1 runs score as before
 * (fiveHandsGameFor(1)).
 *
 * fiveHandsRev 3 (3 Nov 2026, Joe's Cards & Board batch; docs/arcade-standard/fivehands.md): the same play, a flat hand
 * table (FH_HANDS_V3: high card 0, pair 15, two pair 20, three of a kind 25, straight 30, flush 35, full house 40, four
 * of a kind 45, straight flush 50) and a bonus column: once all five rows are complete, the player taps one of the five
 * columns (slot k of every row, a five-card hand) to add to the score (input kind 2, FH_INPUT_PICK). The run ends on the
 * pick; the clock keeps running until then, and if the buzzer comes first no column counts. Score = the five rows' hand
 * points plus the chosen column's, times 1.4 (Joe's decision, 3 Nov 2026: integer floor(points × 7 ÷ 5)), capped at 200
 * (full at FH_CORE_FULL_V3 = 143 hand points; one part; anyone who plays at least 1). Rows fill evenly, so column 0 always holds the five dealt cards and column k round k's five cards, whatever the
 * placement: the columns' hands are fixed by the deck and reading them is the pick's skill. A deliberate exception to
 * "200 on every deal": the deck is rev 1's first shuffle with no reshuffle, so some decks can't reach 200 even with
 * perfect play (everyone in a room has the same deck, so rooms stay fair). The witness is still climbed (the checks use
 * it) but no longer has to reach anything. Rev 1 and rev 2 runs score as before.
 *
 * fiveHandsRev 4 (22 Nov 2026, the scoring review's I2, Joe's approval of 20 Nov; docs/arcade-standard/fivehands.md
 * "fiveHandsRev 4"): rev 3's play, deck, flat table and bonus column exactly, with the score's full figure moved to the
 * elite's level: 200 at FH_CORE_FULL_V4 = 112 hand points (rows plus the picked column), a straight line from 0, floor
 * of points × 200 ÷ 112. The plan named 128 (the elite median without the human limits); tuned in place before the stamp
 * went live (Joe, 23 Nov 2026: Decision 1, the realistic elite under HUMAN_LIMITS reaches 200 on 43 % of 96 Normal deals at
 * 112, 16 % at 128). Capped at 200, at least 1 for a played run. Rev 1, 2 and 3 runs score as before.
 */
import { inputRange, rngBelow, type ArcadeGame, type ArcadeInputEvent } from "../engine";
import { stdEach, stdLine, stdPart, stdScore, stdSum, type StdPart, type StdSpec } from "../arcadeStandard";
import { bandCurve, type BandParts } from "../scoreBands";
import { hashInts, shuffledDeck } from "./cards";
import { psHand } from "./pokerSquares";

/** The dealt revision (rev 4: rev 3's game, 200 at 112 hand points); rev 3 on fiveHandsGameV3, 2 on fiveHandsGameV2, 1 on fiveHandsGameV1. */
export const FH_REV = 4;
/** fiveHandsRev 4: rev 3's play with the full figure at the elite median (FH_CORE_FULL_V4). */
export const FH_REV_128 = 4;
export const FH_REV_STEEP = 2;
export const FH_REV_FLAT = 3;
export const FH_ROWS = 5;
export const FH_SLOTS = 5;
export const FH_TURNS = 20;
/** Cards seen by the end: 5 dealt, 20 placed, 20 discarded. */
export const FH_SEEN = FH_ROWS + 2 * FH_TURNS;
export const FH_INPUT_PLACE = 1;
/** fiveHandsRev 3: the bonus column's pick (a: the column, 0–4), once every row is complete. */
export const FH_INPUT_PICK = 2;
export const FH_RUN_TICKS = 60 * 60;

export const FH_CORE_MAX = 160;
export const FH_HAND_EACH = 8;
export const FH_HANDS_MAX = 40;
/**
 * The core is full at this many hand points: the elite skill-band median (`bun scripts/cards-bands.ts fivehands
 * --seeds=100`, docs/arcade-standard/fivehands.md). Every dealt deck's witness reaches it (fhDeal).
 */
export const FH_CORE_FULL = 23;
/** The core's straight line (LIVE_BANDS and arcade-help-bands-check read it). */
export const FH_V1_BAND_CURVE = bandCurve([0, FH_CORE_FULL], [0, FH_CORE_MAX]);

/** fiveHandsRev 2's hand table, best first (high card 0). */
export const FH_HANDS_V2 = [
  ["Straight flush", 75],
  ["Four of a kind", 60],
  ["Full house", 50],
  ["Flush", 35],
  ["Straight", 25],
  ["Three of a kind", 20],
  ["Two pair", 10],
  ["Pair", 5],
] as const;
/** fiveHandsRev 2's single part: hand points to 200 on a straight line. */
export const FH_CORE_MAX_V2 = 200;
/**
 * fiveHandsRev 2's full figure in rev-2 hand points: set so the near-perfect skill-band median scores 160–165 (163; its median
 * hand points are 40; `bun scripts/cards-bands.ts fivehands --seeds=200`, docs/arcade-standard/fivehands.md). Every rev-2 deck's witness reaches it.
 */
export const FH_CORE_FULL_V2 = 49;
export const FH_V2_BAND_CURVE = bandCurve([0, FH_CORE_FULL_V2], [0, FH_CORE_MAX_V2]);

/** fiveHandsRev 3's flat hand table, best first (high card 0). */
export const FH_HANDS_V3 = [
  ["Straight flush", 50],
  ["Four of a kind", 45],
  ["Full house", 40],
  ["Flush", 35],
  ["Straight", 30],
  ["Three of a kind", 25],
  ["Two pair", 20],
  ["Pair", 15],
] as const;
/**
 * The difficulty levels' stricter tables (16 Nov 2026, Joe: Hard must change the challenge, not just the clock): a level
 * state's `rev` is its table number (FH_TABLE_*), still fiveHandsRev 3's play and deck (dealRev maps it to 3). Hard: a
 * pair is worth 10 (Normal 15), so the points are in three of a kind and better; Expert: a pair 10 and two pair 15
 * (Normal 20), and × 1.3.
 */
export const FH_TABLE_HARD = 31;
export const FH_TABLE_EXPERT = 32;
export const FH_HANDS_HARD = [
  ["Straight flush", 50],
  ["Four of a kind", 45],
  ["Full house", 40],
  ["Flush", 35],
  ["Straight", 30],
  ["Three of a kind", 25],
  ["Two pair", 20],
  ["Pair", 10],
] as const;
export const FH_HANDS_EXPERT = [
  ["Straight flush", 50],
  ["Four of a kind", 45],
  ["Full house", 40],
  ["Flush", 35],
  ["Straight", 30],
  ["Three of a kind", 25],
  ["Two pair", 15],
  ["Pair", 10],
] as const;
/** A table's words for the help ("straight flush 50, … pair 5"). */
export function fhTableText(tableRev: number): string {
  const t = tableRev === FH_TABLE_HARD ? FH_HANDS_HARD : tableRev === FH_TABLE_EXPERT ? FH_HANDS_EXPERT : FH_HANDS_V3;
  return [...t].reverse().map(([name, p]) => `${name.toLowerCase()} ${p}`).join(", ");
}

/** fiveHandsRev 3's single part: the hand points (rows plus the picked column) × 1.4, capped at 200. */
export const FH_CORE_MAX_V3 = 200;
/** The ×1.4 as an integer ratio (7 ÷ 5, floored). */
export const FH_V3_MULT_NUM = 7;
export const FH_V3_MULT_DEN = 5;
/** The fewest hand points that score the full 200 (floor(143 × 7 ÷ 5) = 200; 142 gives 198). */
export const FH_CORE_FULL_V3 = 143;
export const FH_V3_BAND_CURVE = bandCurve([0, FH_CORE_FULL_V3], [0, FH_CORE_MAX_V3]);

/** Rev 3's points for a hand-point total: floor(total × 1.4), capped at 200. */
export function fhScoreV3(total: number): number {
  return Math.min(FH_CORE_MAX_V3, Math.floor((Math.max(0, total) * FH_V3_MULT_NUM) / FH_V3_MULT_DEN));
}
/** The hand values as the help states them ("pair 15, two pair 20, …"). */
export const FH_V3_TABLE_TEXT = [...FH_HANDS_V3].reverse().map(([name, p]) => `${name.toLowerCase()} ${p}`).join(", ");

/** fiveHandsRev 4's single part: the hand points (rows plus the picked column) on a straight line to 200, full at 112. */
export const FH_CORE_FULL_V4 = 112;
export const FH_V4_BAND_CURVE = bandCurve([0, FH_CORE_FULL_V4], [0, FH_CORE_MAX_V3]);

/** Rev 4's points for a hand-point total: floor(total × 200 ÷ 112), capped at 200. */
export function fhScoreV4(total: number): number {
  return Math.min(FH_CORE_MAX_V3, Math.floor((Math.max(0, total) * FH_CORE_MAX_V3) / FH_CORE_FULL_V4));
}

/** A revision's full figure (rev 1–2: the witness must reach it; rev 3: 143 hand points, ×1.4 = 200; rev 4: 112; a deck need not allow either). */
export function fhCoreFullFor(rev: number | null | undefined): number {
  const r = rev ?? 1;
  if (r === FH_REV_128) return FH_CORE_FULL_V4;
  if (r === 5 || r === 6) return FH_CORE_MAX_V3; // fiveHandsRev 5 and 6 (fiveHandsDraft.ts): the draft's hand points.
  return r >= FH_REV_FLAT ? FH_CORE_FULL_V3 : r >= FH_REV_STEEP ? FH_CORE_FULL_V2 : FH_CORE_FULL;
}

/** fiveHandsRev 4's spec (the dealt one: the help, LIVE_BANDS, the reveal). */
export const FH_STD_SPEC: StdSpec = {
  field: "fiveHandsRev",
  rev: FH_REV_128,
  parts: [
    {
      key: "core", label: "Hand points", max: FH_CORE_MAX_V3, of: FH_CORE_FULL_V4, item: "hand point",
      how: `your five rows’ hands plus the column you pick, 200 at ${FH_CORE_FULL_V4} hand points (${FH_V3_TABLE_TEXT})`,
    },
  ],
};

/** fiveHandsRev 3's spec (stored rounds). */
export const FH_STD_SPEC_V3: StdSpec = {
  field: "fiveHandsRev",
  rev: FH_REV_FLAT,
  parts: [
    {
      key: "core", label: "Hand points", max: FH_CORE_MAX_V3, of: FH_CORE_FULL_V3, item: "hand point",
      how: `your five rows’ hands plus the column you pick, times 1.4 (${FH_V3_TABLE_TEXT})`,
    },
  ],
};

/** fiveHandsRev 2's spec (stored rounds). */
export const FH_STD_SPEC_V2: StdSpec = {
  field: "fiveHandsRev",
  rev: FH_REV_STEEP,
  parts: [
    {
      key: "core", label: "Hand points", max: FH_CORE_MAX_V2, of: FH_CORE_FULL_V2, item: "hand point",
      how: `a straight line, full at ${FH_CORE_FULL_V2} hand points; pair 5, two pair 10, three of a kind 20, straight 25, flush 35, full house 50, four of a kind 60, straight flush 75`,
    },
  ],
};

/** fiveHandsRev 1's spec (stored rounds). */
export const FH_STD_SPEC_V1: StdSpec = {
  field: "fiveHandsRev",
  rev: 1,
  parts: [
    { key: "core", label: "Hand points", max: FH_CORE_MAX, of: FH_CORE_FULL, item: "hand point", how: `a straight line, full at ${FH_CORE_FULL} hand points` },
    { key: "hands", label: "Made hands", max: FH_HANDS_MAX, of: FH_ROWS, item: "row", how: "8 for each row with a pair or better" },
  ],
};

/** The card dealt into row `r` at the start (deck positions 0–4). */
export function fhStartCard(deck: readonly number[], r: number): number {
  return deck[r]!;
}

/** Turn `t`'s card for you (0-based turns). */
export function fhYours(deck: readonly number[], t: number): number {
  return deck[FH_ROWS + 2 * t]!;
}

/** Turn `t`'s discard. */
export function fhDiscard(deck: readonly number[], t: number): number {
  return deck[FH_ROWS + 2 * t + 1]!;
}

/** The rows that may take the next card: those holding the fewest (all of them at the start of each round). */
export function fhOpenRows(rows: readonly (readonly number[])[]): number[] {
  let min = FH_SLOTS;
  for (const row of rows) min = Math.min(min, row.length);
  const out: number[] = [];
  if (min >= FH_SLOTS) return out;
  rows.forEach((row, r) => {
    if (row.length === min) out.push(r);
  });
  return out;
}

/** A row's hand on a revision: rev 1 Full House's table (psHand), rev 2 FH_HANDS_V2, rev 3 FH_HANDS_V3 (same names). */
export function fhRowHand(row: readonly number[], rev: number | null = 1): { points: number; name: string } {
  const h = psHand(row);
  const r = rev ?? 1;
  if (r < FH_REV_STEEP || !h.name) return h;
  // The difficulty levels' stricter tables ride on their own table numbers (fiveHandsRev 3's play and deck).
  const table: readonly (readonly [string, number])[] = r === FH_TABLE_HARD ? FH_HANDS_HARD : r === FH_TABLE_EXPERT ? FH_HANDS_EXPERT : r >= FH_REV_FLAT ? FH_HANDS_V3 : FH_HANDS_V2;
  const v = table.find(([name]) => name === h.name);
  return { points: v ? v[1] : 0, name: h.name };
}

/** The rows' total hand points and the rows with a pair or better (on the revision's table). */
export function fhTotals(rows: readonly (readonly number[])[], rev: number | null = 1): { total: number; made: number } {
  let total = 0;
  let made = 0;
  for (const row of rows) {
    const p = fhRowHand(row, rev).points;
    total += p;
    if (p > 0) made++;
  }
  return { total, made };
}

/* ================================ The deal ================================ */

const HILL_STEPS = 4000;
/** A row with nothing costs this much in the climb, so every row ends with a pair or better. */
const BARE_ROW_COST = 24;

function rowValue(row: readonly number[], rev: number): number {
  const p = fhRowHand(row, rev).points;
  // Rev 2: the climb is on the steep table alone (no made-hands part, so a bare row costs nothing extra).
  if (rev >= FH_REV_STEEP) return p;
  return p > 0 ? p : -BARE_ROW_COST;
}

export interface FhDeal {
  /** The 45 cards seen, in deck order (fhStartCard, fhYours, fhDiscard read it). */
  deck: number[];
  /** The witness: each row's five cards (its start card, then one from each round of five turns). */
  witness: number[][];
  /** The witness's row for each turn's card (what perfect play taps). */
  witnessTaps: number[];
  /** The witness's hand points. */
  target: number;
}

/**
 * The deal from a seed: a seeded deck and its witness (see the header). The climb swaps two rows' cards within one
 * round of five, kept when no worse on the two rows; integer maths and the engine's PRNG only.
 */
export function fhBuildDeal(seed: number, rev = 1): FhDeal {
  const full = fhCoreFullFor(rev);
  for (let attempt = 0; ; attempt++) {
    const shuffled = shuffledDeck((seed ^ Math.imul(attempt + 1, 0x9e3779b1)) | 0);
    let rng = shuffled.rng;
    const deck = shuffled.deck.slice(0, FH_SEEN);
    // perm[g][r]: the turn (within round g, 0–4) whose card goes to row r.
    const perm = Array.from({ length: 4 }, () => [0, 1, 2, 3, 4]);
    const rowCards = (r: number) => [fhStartCard(deck, r), ...perm.map((p, g) => fhYours(deck, g * 5 + p[r]!))];
    const values = Array.from({ length: FH_ROWS }, (_, r) => rowValue(rowCards(r), rev));
    for (let i = 0; i < HILL_STEPS; i++) {
      const g = rngBelow(rng, 4);
      const a = rngBelow(g.state, FH_ROWS);
      const b = rngBelow(a.state, FH_ROWS - 1);
      rng = b.state;
      const ra = a.value;
      const rb = b.value >= ra ? b.value + 1 : b.value;
      const p = perm[g.value]!;
      const t = p[ra]!;
      p[ra] = p[rb]!;
      p[rb] = t;
      const va = rowValue(rowCards(ra), rev);
      const vb = rowValue(rowCards(rb), rev);
      if (va + vb < values[ra]! + values[rb]!) {
        p[rb] = p[ra]!;
        p[ra] = t;
      } else {
        values[ra] = va;
        values[rb] = vb;
      }
    }
    const witness = Array.from({ length: FH_ROWS }, (_, r) => rowCards(r));
    const totals = fhTotals(witness, rev);
    // Rev 1 also needs all five hands made (its made-hands part); rev 2 only the full figure; rev 3 nothing (the first
    // shuffle is dealt as it is: a deck that can't reach 200 is allowed, the witness is only the climb's best).
    if (rev >= FH_REV_FLAT || ((rev >= FH_REV_STEEP || totals.made === FH_ROWS) && totals.total >= full)) {
      const witnessTaps: number[] = [];
      for (let g = 0; g < 4; g++) for (let k = 0; k < 5; k++) witnessTaps.push(perm[g]!.indexOf(k));
      return { deck, witness, witnessTaps, target: totals.total };
    }
  }
}

/** A few deals kept: the phone's stage builds its first state on every render (the seed's work is the same each time). */
const DEAL_CACHE = new Map<string, FhDeal>();

function dealRev(rev: number): number {
  return rev >= FH_REV_FLAT ? FH_REV_FLAT : rev >= FH_REV_STEEP ? FH_REV_STEEP : 1;
}

export function fhDeal(seed: number, rev = 1): FhDeal {
  const key = `${seed}:${dealRev(rev)}`;
  let d = DEAL_CACHE.get(key);
  if (!d) {
    d = fhBuildDeal(seed, dealRev(rev));
    if (DEAL_CACHE.size >= 8) DEAL_CACHE.delete(DEAL_CACHE.keys().next().value!);
    DEAL_CACHE.set(key, d);
  }
  return { deck: d.deck.slice(), witness: d.witness.map((r) => r.slice()), witnessTaps: d.witnessTaps.slice(), target: d.target };
}

/* ================================ The run ================================ */

export interface FhState {
  tick: number;
  rev: number;
  /** The 45 cards seen, in deck order; the turn (0–20: 20 once every card is placed). */
  deck: number[];
  turn: number;
  rows: number[][];
  rejects: number;
  acted: number;
  /** 0 running, 1 every card placed, 2 the buzzer. */
  ended: number;
  finishTick: number;
  /** Display only: the last row filled and its tick. */
  lastRow: number;
  lastTick: number;
  std: number;
  /** fiveHandsRev 3 only: the bonus column picked (−1 until the pick) and its tick. */
  pick?: number;
  pickTick?: number;
  /** The difficulty levels (level deals only): the level (FH_LV_*), its run length, hints asked for and the last one's tick. */
  lv?: number;
  runTicks?: number;
  hints?: number;
  hintTick?: number;
  /**
   * fiveHandsRev 5 (the draft, fiveHandsDraft.ts) only: the 25 squares (−1 empty), the cards turned down in order, the last
   * square filled and the level. Its `rows` hold complete rows alone.
   */
  grid?: number[];
  thrown?: number[];
  lastSquare?: number;
  draftLevel?: "easy" | "normal" | "hard" | "expert";
}

export function fhInit(seed: number, rev = 1): FhState {
  const { deck } = fhDeal(seed, rev);
  return {
    tick: 0, rev, deck, turn: 0, rows: Array.from({ length: FH_ROWS }, (_, r) => [fhStartCard(deck, r)]),
    rejects: 0, acted: 0, ended: 0, finishTick: 0, lastRow: -1, lastTick: 0, std: 1,
    ...(rev >= FH_REV_FLAT ? { pick: -1, pickTick: 0 } : {}),
  };
}

/** How many discards are face up: this turn's and every earlier one (all 20 once the cards are placed). */
export function fhDiscardsShown(state: Pick<FhState, "turn">): number {
  return Math.min(FH_TURNS, state.turn + 1);
}

/** Places this turn's card in row `r` as a new state, or null when the row is not open or the turns are done. */
export function fhApply(state: FhState, r: number): FhState | null {
  if (state.turn >= FH_TURNS || r < 0 || r >= FH_ROWS || !fhOpenRows(state.rows).includes(r)) return null;
  const rows = state.rows.map((row, k) => (k === r ? [...row, fhYours(state.deck, state.turn)] : row));
  return { ...state, rows, turn: state.turn + 1, lastRow: r, lastTick: state.tick };
}

/** Column `k`: slot k of every row (complete once every row holds five cards). */
export function fhColumn(rows: readonly (readonly number[])[], k: number): number[] {
  return rows.map((row) => row[k]!).filter((c) => c !== undefined);
}

/** Whether the bonus column may be picked now (rev 3: every row complete, no pick yet, the run going). */
export function fhPicking(state: FhState): boolean {
  return (state.rev ?? 1) >= FH_REV_FLAT && state.turn >= FH_TURNS && (state.pick ?? -1) < 0 && state.ended === 0;
}

/** The picked column's hand on the run's table (points 0 with no pick). */
export function fhPickedHand(state: FhState): { points: number; name: string; column: number } {
  const k = state.pick ?? -1;
  if (k < 0) return { points: 0, name: "", column: -1 };
  return { ...fhRowHand(fhColumn(state.rows, k), state.rev), column: k };
}

function step(state: FhState, input: ArcadeInputEvent | null): FhState {
  if (state.ended) return state;
  let next: FhState = { ...state, tick: state.tick + 1 };
  if (input && input.k === FH_INPUT_PLACE) {
    next.acted = 1;
    const placed = fhApply(next, input.a);
    if (placed) next = placed;
    else next.rejects++;
  } else if (input && input.k === FH_INPUT_PICK && (state.rev ?? 1) >= FH_REV_FLAT) {
    next.acted = 1;
    if (fhPicking(next) && input.a >= 0 && input.a < FH_SLOTS) next = { ...next, pick: input.a, pickTick: next.tick };
    else next.rejects++;
  }
  if ((next.rev ?? 1) >= FH_REV_FLAT) {
    // Rev 3: the run ends on the column's pick; the buzzer before it counts no column.
    if ((next.pick ?? -1) >= 0) {
      next.ended = 1;
      next.finishTick = next.tick;
    } else if (next.tick >= (next.runTicks ?? FH_RUN_TICKS)) next.ended = 2;
    return next;
  }
  if (next.turn >= FH_TURNS) {
    next.ended = 1;
    next.finishTick = next.tick;
  } else if (next.tick >= FH_RUN_TICKS) next.ended = 2;
  return next;
}

/* ================================ Scoring ================================ */

/** Rev 3's hand points: the five rows plus the picked column (rows alone before or without a pick). */
export function fhTotalV3(state: FhState): number {
  return fhTotals(state.rows, state.rev).total + fhPickedHand(state).points;
}

export function fiveHandsStdParts(state: FhState): StdPart[] | null {
  if (!state || !state.std) return null;
  if (state.lv) return fhLevelParts(state);
  if (state.rev === FH_REV_128) {
    // Rev 4: rev 3's hand points on a straight line to 200, full at FH_CORE_FULL_V4.
    const total = fhTotalV3(state);
    const col = fhPickedHand(state);
    const rows = total - col.points;
    return [stdPart(FH_STD_SPEC, "core", fhScoreV4(total), col.column >= 0 ? `${rows} from the rows + ${col.points} from column ${col.column + 1} = ${total} of ${FH_CORE_FULL_V4} hand points` : `${rows} of ${FH_CORE_FULL_V4} hand points (no column picked)`)];
  }
  if ((state.rev ?? 1) >= FH_REV_FLAT) {
    const total = fhTotalV3(state);
    const col = fhPickedHand(state);
    const rows = total - col.points;
    return [stdPart(FH_STD_SPEC_V3, "core", fhScoreV3(total), col.column >= 0 ? `(${rows} from the rows + ${col.points} from column ${col.column + 1}) × 1.4` : `${rows} hand points × 1.4 (no column picked)`)];
  }
  if ((state.rev ?? 1) >= FH_REV_STEEP) {
    const { total } = fhTotals(state.rows, state.rev);
    return [stdPart(FH_STD_SPEC_V2, "core", stdLine(FH_CORE_MAX_V2, total, FH_CORE_FULL_V2), `${total} hand points`)];
  }
  const { total, made } = fhTotals(state.rows);
  return [
    stdPart(FH_STD_SPEC_V1, "core", stdLine(FH_CORE_MAX, total, FH_CORE_FULL), `${total} hand points`),
    stdPart(FH_STD_SPEC_V1, "hands", stdEach(made, FH_HAND_EACH, FH_HANDS_MAX), `${made} / ${FH_ROWS} rows`),
  ];
}

export function fiveHandsScore(state: FhState): number {
  return stdScore(fiveHandsStdParts(state) ?? [], Boolean(state.acted));
}

export function fiveHandsBandParts(state: FhState): BandParts {
  const parts = fiveHandsStdParts(state) ?? [];
  const core = parts[0]?.points ?? 0;
  const total = (state.rev ?? 1) >= FH_REV_FLAT ? fhTotalV3(state) : fhTotals(state.rows, state.rev).total;
  return { units: total, points: core, bonus: stdSum(parts) - core, penalty: 0, finished: state.ended === 1, text: `${total} hand points` };
}

/* ============================== Checkpoints ============================== */

export const FH_CHECKPOINT_INTERVAL = 300;
export const FH_CHECKPOINT_KEYS = ["tick", "turn", "ended", "checksum"] as const;
export interface FhCheckpoint {
  tick: number;
  turn: number;
  ended: number;
  checksum: number;
}

export function fhCheckpoint(state: FhState): FhCheckpoint {
  const flat: number[] = [state.tick, state.turn, state.ended];
  for (const row of state.rows) flat.push(100 + row.length, ...row);
  // Rev 3: the bonus column's pick (rev 1–2 states have none, so their checksums are as before).
  if (state.pick !== undefined) flat.push(300 + state.pick);
  // fiveHandsRev 5: every square and how many cards were turned down (its complete rows are above).
  if (state.grid) flat.push(500 + (state.thrown?.length ?? 0), ...state.grid);
  // The levels: the hints asked for (level states only).
  if (state.lv) flat.push(400 + (state.hints ?? 0));
  return { tick: state.tick, turn: state.turn, ended: state.ended, checksum: hashInts(flat) };
}

/** fiveHandsRev 1's game (the checks and tools that play Five Hands without a stamp mean rev 1). */
export const fiveHandsGame: ArcadeGame<FhState, ArcadeInputEvent | null> = {
  key: "fivehands",
  runTicks: FH_RUN_TICKS,
  init: (seed) => fhInit(seed, 1),
  step,
  isOver: (state) => state.ended !== 0,
  score: fiveHandsScore,
  draw: () => {},
  inputRanges: [inputRange(FH_INPUT_PLACE, [0, FH_ROWS - 1])],
};

export const fiveHandsGameV1 = fiveHandsGame;

/** fiveHandsRev 2's game: the same play, the steep hand table, hand points alone to 200. */
export const fiveHandsGameV2: ArcadeGame<FhState, ArcadeInputEvent | null> = { ...fiveHandsGame, init: (seed) => fhInit(seed, 2) };

/** fiveHandsRev 3's game: the same play, the flat hand table, a bonus column picked once the rows are complete, summed to 200; the first shuffle as dealt. */
export const fiveHandsGameV3: ArcadeGame<FhState, ArcadeInputEvent | null> = {
  ...fiveHandsGame,
  init: (seed) => fhInit(seed, 3),
  inputRanges: [inputRange(FH_INPUT_PLACE, [0, FH_ROWS - 1]), inputRange(FH_INPUT_PICK, [0, FH_SLOTS - 1])],
};

/** fiveHandsRev 4's game: rev 3's play, deck, table and column, 200 at 112 hand points. */
export const fiveHandsGameV4: ArcadeGame<FhState, ArcadeInputEvent | null> = { ...fiveHandsGameV3, init: (seed) => fhInit(seed, FH_REV_128) };

export function fiveHandsGameFor(rev?: number | null): ArcadeGame<FhState, ArcadeInputEvent | null> {
  const r = rev ?? 1;
  if (r === FH_REV_128) return fiveHandsGameV4;
  return r >= FH_REV_FLAT ? fiveHandsGameV3 : r >= FH_REV_STEEP ? fiveHandsGameV2 : fiveHandsGame;
}

/* ================================ Difficulty levels (15 Nov 2026) ================================ */

/*
 * The levels (docs/design/difficulty/README.md; docs/arcade-standard/fivehands.md "Levels"): Normal is fiveHandsRev 3
 * exactly (no `level` on the puzzle, none of this code runs). A level deal carries `level` and fiveHandsRev 3 (the same
 * deck from the seed, the same flat table and bonus column) with its own multiplier, clock and hints:
 *
 *   Easy    ×1.6, 75 s; the next two cards are shown and the columns' values while picking (display), hints free.
 *   Hard    ×1.4, 50 s; a hint costs FH_HINT_COST.
 *   Expert  ×1.3, 45 s; one hint.
 *
 * Score: floor(hand points × the multiplier), less the hints' cost, capped at 200 (at least 1 for a played run). A hint
 * (FH_INPUT_HINT) is counted by the sim; the row it shows (fhHintRow) is display only.
 */
export const FH_INPUT_HINT = 3;
export const FH_LV_EASY = 1;
export const FH_LV_HARD = 3;
export const FH_LV_EXPERT = 4;
export const FH_HINT_COST = 5;
export type FhLevelName = "easy" | "hard" | "expert";

export interface FhLevelRules {
  lv: number;
  /** The multiplier as an integer ratio (the levels before D6). */
  num?: number;
  den?: number;
  /** D6's levels (fiveHandsRev 4): the hand points that score 200 (a straight line from 0), in place of a multiplier. */
  full?: number;
  seconds: number;
  /** Display: the next cards shown, and the columns' values while picking. */
  preview: number;
  columnValues: boolean;
  hintCost: number;
  hintLimit: number;
  /** The hand table (FH_REV_FLAT: today's; FH_TABLE_HARD / FH_TABLE_EXPERT the stricter ones). */
  tableRev: number;
}

export const FH_LEVEL_RULES: Readonly<Record<FhLevelName, FhLevelRules>> = {
  easy: { lv: FH_LV_EASY, num: 8, den: 5, seconds: 75, preview: 2, columnValues: true, hintCost: 0, hintLimit: -1, tableRev: FH_REV_FLAT },
  hard: { lv: FH_LV_HARD, num: 7, den: 5, seconds: 50, preview: 0, columnValues: false, hintCost: FH_HINT_COST, hintLimit: -1, tableRev: FH_TABLE_HARD },
  expert: { lv: FH_LV_EXPERT, num: 13, den: 10, seconds: 45, preview: 0, columnValues: false, hintCost: 0, hintLimit: 1, tableRev: FH_TABLE_EXPERT },
};

/**
 * D6's levels (23 Nov 2026, the polish plan's difficulty spec: the lever is seconds a card; Joe's ladder test): on
 * fiveHandsRev 4 a level deal plays its own clock and hand table, with 200 at its own hand points (a straight line, no
 * multiplier), and deals only decks whose exact best (scripts/cards/fiveHandsBest.ts on the level's table) reaches that
 * figure (fiveHandsLevelDecks.data.ts, scripts/fivehands-level-decks.ts). Hard and Expert carry no aid at all (no hints,
 * preview or column values; the spec's rule 5). The level codes are new (FH_LV4_*), so a fiveHandsRev 3 level round
 * keeps FH_LEVEL_RULES above exactly.
 *
 *   Easy    90 s, today's table, the next two cards and the columns' values shown, free hints; 200 at 94.
 *   Hard    42 s (2 s a card), a pair 10; 200 at 100.
 *   Expert  30 s (1.4 s a card), a pair 10 and two pair 15; 200 at 104.
 *
 * Measured on 96 room deals a level (scripts/d6-ladder.ts, the skill-band bots under HUMAN_LIMITS): the average player
 * 170 / 147 (Normal) / 71 / 33, the elite 195 / 184 / 172 / 159, the elite at 200 79 % / 43 % / 35 % / 21 %.
 */
export const FH_LV4_EASY = 11;
export const FH_LV4_HARD = 13;
export const FH_LV4_EXPERT = 14;
export const FH_LEVEL_RULES_V4: Readonly<Record<FhLevelName, FhLevelRules>> = {
  easy: { lv: FH_LV4_EASY, full: 94, seconds: 90, preview: 2, columnValues: true, hintCost: 0, hintLimit: -1, tableRev: FH_REV_FLAT },
  hard: { lv: FH_LV4_HARD, full: 100, seconds: 42, preview: 0, columnValues: false, hintCost: 0, hintLimit: 0, tableRev: FH_TABLE_HARD },
  expert: { lv: FH_LV4_EXPERT, full: 104, seconds: 30, preview: 0, columnValues: false, hintCost: 0, hintLimit: 0, tableRev: FH_TABLE_EXPERT },
};

function fhLevelName(lv: number | undefined): FhLevelName | null {
  return lv === FH_LV_EASY || lv === FH_LV4_EASY ? "easy" : lv === FH_LV_HARD || lv === FH_LV4_HARD ? "hard" : lv === FH_LV_EXPERT || lv === FH_LV4_EXPERT ? "expert" : null;
}
/** A level code's rules: FH_LV_* the levels before D6 (fiveHandsRev 3), FH_LV4_* D6's (fiveHandsRev 4). */
export function fhLevelRulesOf(state: Pick<FhState, "lv">): FhLevelRules | null {
  const n = fhLevelName(state.lv);
  if (!n) return null;
  return (state.lv ?? 0) >= FH_LV4_EASY ? FH_LEVEL_RULES_V4[n] : FH_LEVEL_RULES[n];
}
/** The rules a level deal on a revision plays (fiveHandsRev 4: D6's; earlier: the levels before). */
export function fhLevelRulesFor(rev: number | null | undefined, level: FhLevelName): FhLevelRules {
  return rev === FH_REV_128 ? FH_LEVEL_RULES_V4[level] : FH_LEVEL_RULES[level];
}
/** The multiplier as the screen writes it ("1.6"; fiveHandsRev 4's Normal and levels "200 ÷ N", their 200 at N hand points). */
export function fhMultText(state: Pick<FhState, "lv"> & { rev?: number }): string {
  const r = fhLevelRulesOf(state);
  if (!r && state.rev === FH_REV_128) return `${FH_CORE_MAX_V3} ÷ ${FH_CORE_FULL_V4}`;
  if (r?.full) return `${FH_CORE_MAX_V3} ÷ ${r.full}`;
  return r ? String(r.num! / r.den!) : "1.4";
}
/**
 * Whether a level deal has the Hint button at all (D6's Hard and Expert have none: the spec's rule 5, an aid Normal lacks
 * goes; the levels before D6 keep theirs, "No hints" once used up). Display and input mapping only.
 */
export function fhHintButtonOn(state: Pick<FhState, "lv">): boolean {
  const r = fhLevelRulesOf(state);
  return Boolean(r) && r!.hintLimit !== 0;
}
/** Whether a level deal glows a hint by itself after a while without a move (Easy, before D6 and after). Display only. */
export function fhIdleHintOn(state: Pick<FhState, "lv">): boolean {
  return fhLevelName(state.lv) === "easy";
}

export function fhHintsLeft(state: FhState): number {
  const r = fhLevelRulesOf(state);
  if (!r) return 0;
  return r.hintLimit < 0 ? Infinity : Math.max(0, r.hintLimit - (state.hints ?? 0));
}

/** A level's score for hand points: floor(points × the multiplier) (D6's levels: × 200 ÷ full) less the hints' cost, capped at 200. */
export function fhLevelScore(state: FhState, total: number): number {
  const r = fhLevelRulesOf(state)!;
  const points = r.full ? Math.floor((Math.max(0, total) * FH_CORE_MAX_V3) / r.full) : Math.floor((Math.max(0, total) * r.num!) / r.den!);
  return Math.min(FH_CORE_MAX_V3, Math.max(0, points - r.hintCost * (state.hints ?? 0)));
}

/** A level's spec (the help and the reveal); `rev` 4 is D6's levels, any other the levels before. */
export function fhLevelSpec(level: FhLevelName, rev: number | null = FH_REV_FLAT): StdSpec {
  const r = fhLevelRulesFor(rev, level);
  return {
    field: "fiveHandsRev",
    rev: r.full ? FH_REV_128 : FH_REV_FLAT,
    parts: [
      {
        key: "core", label: "Hand points", max: FH_CORE_MAX_V3,
        how: r.full
          ? `your five rows’ hands plus the column you pick, 200 at ${r.full} hand points (${fhTableText(r.tableRev)})${r.hintCost ? `; each hint costs ${r.hintCost}` : ""}`
          : `your five rows’ hands plus the column you pick, times ${r.num! / r.den!} (${fhTableText(r.tableRev)})${r.hintCost ? `; each hint costs ${r.hintCost}` : ""}`,
      },
    ],
  };
}

function fhLevelParts(state: FhState): StdPart[] {
  const r = fhLevelRulesOf(state)!;
  const spec = fhLevelSpec(fhLevelName(state.lv)!, r.full ? FH_REV_128 : FH_REV_FLAT);
  const total = fhTotalV3(state);
  const col = fhPickedHand(state);
  const rows = total - col.points;
  const hints = state.hints ?? 0;
  const cost = r.hintCost * hints;
  const detail = r.full
    ? col.column >= 0 ? `${rows} from the rows + ${col.points} from column ${col.column + 1} = ${total} of ${r.full} hand points` : `${rows} of ${r.full} hand points (no column picked)`
    : col.column >= 0 ? `(${rows} from the rows + ${col.points} from column ${col.column + 1}) × ${r.num! / r.den!}` : `${rows} hand points × ${r.num! / r.den!} (no column picked)`;
  return [stdPart(spec, "core", fhLevelScore(state, total), cost ? `${detail} · ${hints} ${hints === 1 ? "hint" : "hints"} (−${cost})` : detail)];
}

function stepLevel(state: FhState, input: ArcadeInputEvent | null): FhState {
  if (state.ended) return state;
  if (input && input.k === FH_INPUT_HINT) {
    const next = step(state, null);
    if (next.ended || fhHintsLeft(state) <= 0) return { ...next, acted: 1 };
    return { ...next, acted: 1, hints: (state.hints ?? 0) + 1, hintTick: next.tick };
  }
  return step(state, input);
}

/** A row's promise for the hint (display only): pairs and trips, a suit held, ranks close enough for a straight. */
function rowPromise(row: readonly number[]): number {
  const ranks = row.map((c) => (c % 13) + 1);
  const suits = row.map((c) => Math.floor(c / 13));
  let v = 0;
  const count = new Map<number, number>();
  for (const r of ranks) count.set(r, (count.get(r) ?? 0) + 1);
  for (const n of count.values()) if (n >= 2) v += n === 2 ? 15 : n === 3 ? 25 : 45;
  if (suits.every((s) => s === suits[0])) v += 6 * row.length;
  const distinct = [...count.keys()].sort((a, b) => a - b);
  if (distinct.length === row.length && distinct[distinct.length - 1]! - distinct[0]! <= 4) v += 4 * row.length;
  return v;
}

/**
 * The hint (display only, never read by the sim): while placing, the open row the card improves most; while picking,
 * the column worth most. -1 for none.
 */
export function fhHintRow(state: FhState): { kind: "row" | "column"; index: number } | null {
  if (state.ended !== 0) return null;
  if (fhPicking(state)) {
    let best = -1;
    let bestV = -1;
    for (let k = 0; k < FH_SLOTS; k++) {
      const v = fhRowHand(fhColumn(state.rows, k), state.rev).points;
      if (v > bestV) {
        bestV = v;
        best = k;
      }
    }
    return best >= 0 ? { kind: "column", index: best } : null;
  }
  if (state.turn >= FH_TURNS) return null;
  const card = fhYours(state.deck, state.turn);
  let best = -1;
  let bestV = -Infinity;
  for (const r of fhOpenRows(state.rows)) {
    const row = state.rows[r]!;
    const v = rowPromise([...row, card]) - rowPromise(row);
    if (v > bestV) {
      bestV = v;
      best = r;
    }
  }
  return best >= 0 ? { kind: "row", index: best } : null;
}

const FH_LEVEL_GAMES = new Map<string, ArcadeGame<FhState, ArcadeInputEvent | null>>();
/** A level's game: the levels before D6 (fiveHandsRev 3 and unstamped), or D6's on fiveHandsRev 4 (`rev` 4). */
export function fiveHandsLevelGame(level: FhLevelName, rev: number | null = FH_REV_FLAT): ArcadeGame<FhState, ArcadeInputEvent | null> {
  const key = `${level}:${rev === FH_REV_128 ? 4 : 3}`;
  let g = FH_LEVEL_GAMES.get(key);
  if (!g) {
    const r = fhLevelRulesFor(rev, level);
    const runTicks = r.seconds * 60;
    g = {
      ...fiveHandsGameV3,
      runTicks,
      init: (seed) => ({ ...fhInit(seed, r.tableRev), lv: r.lv, runTicks, hints: 0, hintTick: 0 }),
      step: stepLevel,
      inputRanges: [inputRange(FH_INPUT_PLACE, [0, FH_ROWS - 1]), inputRange(FH_INPUT_PICK, [0, FH_SLOTS - 1]), inputRange(FH_INPUT_HINT)],
    };
    FH_LEVEL_GAMES.set(key, g);
  }
  return g;
}

export function fiveHandsGameAt(rev: number | null | undefined, level: string | null | undefined): ArcadeGame<FhState, ArcadeInputEvent | null> {
  return level === "easy" || level === "hard" || level === "expert" ? fiveHandsLevelGame(level, rev ?? null) : fiveHandsGameFor(rev);
}
