/**
 * FreeCell (Cards & Board, 30 Oct 2026; docs/arcade-standard/freecell.md): a 120-second run on the arcade engine.
 *
 * The deal comes from a bank of deals proved solvable, each with a par (the fewest moves the bank's solver found;
 * src/lib/arcade/cards/freecellDeals.data.ts, built by scripts/freecell-bank.ts). The puzzle's seed is the deal's
 * index, so every player in a room gets the same deal and par; nothing random happens after the deal.
 *
 * Piles: 0–7 the columns, 8–11 the free cells, 12 home (each card goes to its own suit's pile). A move is one input:
 * a tap (kind 1: pile, index) moves the card (and the run on it) to its best legal spot, a drag (kind 2: pile, index,
 * destination) to the one named. Multi-card moves are allowed as free cells and empty columns permit. After every
 * move, and at the deal, safe cards go home by themselves (not counted as moves).
 *
 * Scoring (freecellRev 1, the arcade standard; 200 in all): the core 140 on a straight line over cards home (two units
 * each) and cards in sorted runs on the columns (one unit each, half value), full at 104 units (all 52 home); par 30
 * (finished only: full at par moves, 0 at twice par); speed 30 (finished only: full by FC_SPEED_FULL_S, 0 at the buzzer).
 *
 * freecellRev 2 (31 Oct 2026, docs/arcade-standard/freecell.md; shown as "Free Cell"): the same deals and scoring plus
 * Undo (kind 3: back to the position before the last move or reset, unlimited) and Reset (kind 4: back to the deal).
 * Each undo or reset counts as a move for par; the clock runs on. A move refused for want of free cells or empty
 * columns notes how many free cells it needed (display only: the phone's toast). freecellRev 1 plays as before: its
 * game (freecellGameV1) has no undo, reset or note and its own input ranges.
 *
 * freecellRev 3 (1 Nov 2026, Joe's tuning; docs/arcade-standard/freecell.md): rev 2's play and the same 120 s, the core
 * full at FC_CORE_UNITS_V3 units (the near-perfect skill-band median at the run's half-way mark) instead of all 52 home,
 * so a run that sends fewer cards home scores well; par and speed unchanged (finished only). The safe auto-move home
 * (every rev) is now animated: each auto move's card and where it came from are kept for the art (display only, rev 3
 * states only, outside the checksum).
 *
 * freecellRev 4 (3 Nov 2026, Joe's Cards & Board batch; docs/arcade-standard/freecell.md): a smaller deal so a whole game
 * fits the 2-minute round: Ace to 10 in each suit (40 cards), 8 columns of 5, the same 4 free cells and 4 home piles,
 * rev 3's play (undo, reset, the flying auto moves) and 120 s. The deals come from their own bank, every one solved
 * (freecellDealsV4.data.ts, scripts/freecell-bank.ts --rev=4), par the fewest moves the solver found. The parts are
 * re-fitted (FC_CORE_UNITS_V4, FC_SPEED_FULL_S_V4). Rev 1–3 runs play and score as before.
 *
 * freecellRev 5 (7 Nov 2026, scoring audit issue 6; docs/arcade-standard/freecell.md): rev 4's deals, bank and play. Rev 4
 * kept 140 of the 200 for a finish (par 50, speed 90) and its core stopped rising at 25 cards home, so 39 home scored as
 * 25. Rev 5 moves half the speed onto the cards and the core rises to the last card: cards 105 on a straight line full
 * at 80 units (all 40 home; a card home 2, a card in a sorted run 1; an unfinished position holds 78 at most), par 50
 * and speed 45, both finished only, in whole-number maths (stdSpeedInt). Rev 1–4 runs play and score as before.
 *
 * freecellRev 8 (22 Dec 2026, docs/gameplay/games/freecell.md): the same deals and play at every level with one set of
 * costs: a move of a card or a group, an Undo and a Reset are one move each, earlier moves staying counted; moves home by
 * themselves and refused taps cost nothing; no hint is an input (Practice draws its own). Cards home 130, Efficiency 50
 * and Speed 20, the last two for a finish only ("freecellRev 8" below).
 */
import { inputRange, type ArcadeGame, type ArcadeInputEvent } from "../engine";
import { stdLine, stdPart, stdScore, stdSpeed, stdSpeedInt, stdSum, type StdPart, type StdSpec } from "../arcadeStandard";
import { bandCurve, type BandParts } from "../scoreBands";
import { hashInts, isRed, NO_CARD, rankOf, shuffledDeck, suitOf } from "./cards";
import { FC_DEALS } from "./freecellDeals.data";
import { FC_DEALS_V4 } from "./freecellDealsV4.data";
import { FC_V9_BANKS } from "./freecellDealsV9.data";
import { FC_DEALS_EASY, FC_DEALS_EXPERT, FC_DEALS_HARD } from "./freecellDealsLevels.data";
import { FC_DEALS_EXPERT_V6, FC_DEALS_HARD_V6 } from "./freecellDealsLevelsV6.data";

/**
 * The dealt revision (rev 6: rev 5 with par full within an eighth over par; rev 5: the core to all 40 home); rev 5 runs
 * replay on freecellGameV5, rev 4 on V4, rev 3 on V3, rev 2 on V2, rev 1 on V1.
 */
export const FC_REV = 7;
export const FC_REV_TABLE = 7;
const fcCoreMax = (rev?: number | null) => rev === FC_REV_TABLE ? 120 : FC_CORE_MAX_V5;
const fcSpeedMax = (rev?: number | null) => rev === FC_REV_TABLE ? 30 : FC_SPEED_MAX_V5;
export const FC_REV_UNDO = 2;
export const FC_REV_EASY = 3;
export const FC_REV_SHORT = 4;
export const FC_REV_SHARE = 5;
/**
 * freecellRev 6 (D6, 23 Nov 2026, Joe's Decision 1 A: a Normal scoring stamp moving only the part the realistic elite
 * can't fill): rev 5's deals, bank, play, cards and speed; Par moves full within an eighth over the deal's par (9/8 ×
 * par, was par itself), still nothing at one and a half times par. Measured on 96 room deals (the skill-band bots under
 * HUMAN_LIMITS): the elite at 200 8 % → 45 %, the average 115 → 120. Level deals on rev 6 play FC_LEVEL_RULES_V6.
 */
export const FC_REV_PAR98 = 6;
/** freecellRev 4's deal: Ace to 10 in each suit, five to a column. */
export const FC_SHORT_TOP_RANK = 10;
export const FC_SHORT_CARDS = 40;
export const FC_COLS = 8;
export const FC_CELLS = 4;
/** Pile ids. */
export const FC_PILE_CELL = 8;
export const FC_PILE_HOME = 12;
/** A fifth free cell (the Easy level's, 15 Nov 2026) takes pile 13, after home, so piles 8–12 keep their meaning. */
export const FC_PILE_CELL_5 = 13;

/** Free cell `i`'s pile id (0–3: 8–11; the Easy level's fifth: 13). */
export function fcCellPile(i: number): number {
  return i < 4 ? FC_PILE_CELL + i : FC_PILE_CELL_5 + (i - 4);
}

/** The free cell a pile id names when there are `n` cells, or -1 (with four cells: 8–11, exactly as before levels). */
export function fcCellIndex(pile: number, n: number): number {
  if (pile >= FC_PILE_CELL && pile < FC_PILE_CELL + Math.min(n, 4)) return pile - FC_PILE_CELL;
  if (n > 4 && pile >= FC_PILE_CELL_5 && pile < FC_PILE_CELL_5 + (n - 4)) return 4 + (pile - FC_PILE_CELL_5);
  return -1;
}
export const FC_RUN_TICKS = 120 * 60;

/** Input kinds: a tap (best legal spot) and a drag (a named destination). */
export const FC_INPUT_TAP = 1;
export const FC_INPUT_MOVE = 2;
/** freecellRev 2: Undo and Reset (no arguments). */
export const FC_INPUT_UNDO = 3;
export const FC_INPUT_RESET = 4;

/* ---- Scoring (freecellRev 1) ---- */
export const FC_CORE_MAX = 140;
export const FC_PAR_MAX = 30;
export const FC_SPEED_MAX = 30;
/** Core units: two a card home, one a card in a sorted run on a column; all 52 home is 104. */
export const FC_CORE_UNITS = 104;
/** Speed is full by this many seconds (the near-perfect skill-band median finish, measured: docs/arcade-standard/freecell.md). */
export const FC_SPEED_FULL_S = 66;
/**
 * freecellRev 3's full figure: the near-perfect skill-band median core units 60 s into the run (half the clock, before
 * its final run of cards home; `bun scripts/cards-bands.ts freecell --at=60`, docs/arcade-standard/freecell.md). About 20
 * cards home and a dozen or so in sorted runs.
 */
export const FC_CORE_UNITS_V3 = 54;
/*
 * freecellRev 4's parts (re-fitted to the skill-band targets on room seeds 0–99 and fresh seeds 10000–10099,
 * docs/arcade-standard/freecell.md): on the 40-card deal even average players often finish, so finishing well pays:
 * cards 60 on a straight line full at 50 units (all 40 home is 80), par 50 (finished only: full at par, 0 at 1.5 × par)
 * and speed 90 (finished only: full by 32 s, 0 at the buzzer).
 */
export const FC_CORE_MAX_V4 = 60;
export const FC_PAR_MAX_V4 = 50;
export const FC_SPEED_MAX_V4 = 90;
export const FC_CORE_UNITS_V4 = 50;
export const FC_SPEED_FULL_S_V4 = 32;
/* freecellRev 5's parts: cards 105 full at all 40 home (80 units), par 50 as rev 4, speed 45 (full by 32 s as rev 4). */
export const FC_CORE_MAX_V5 = 105;
export const FC_CORE_UNITS_V5 = 2 * FC_SHORT_CARDS;
export const FC_PAR_MAX_V5 = 50;
export const FC_SPEED_MAX_V5 = 45;
/** The core's full figure on a revision. */
export function fcCoreUnitsFor(rev: number | null | undefined): number {
  const r = rev ?? 1;
  return r >= FC_REV_SHARE ? FC_CORE_UNITS_V5 : r >= FC_REV_SHORT ? FC_CORE_UNITS_V4 : r >= FC_REV_EASY ? FC_CORE_UNITS_V3 : FC_CORE_UNITS;
}
/** Speed's "full by" seconds on a revision. */
export function fcSpeedFullFor(rev: number | null | undefined): number {
  return (rev ?? 1) >= FC_REV_SHORT ? FC_SPEED_FULL_S_V4 : FC_SPEED_FULL_S;
}
/** The cards in a revision's deal (52; rev 4 40). */
export function fcCardsFor(rev: number | null | undefined): number {
  return (rev ?? 1) >= FC_REV_SHORT ? FC_SHORT_CARDS : 52;
}
/** The cards in a state's deal (a level's own count, else its revision's). */
export function fcCardsOf(state: Pick<FcState, "rev" | "cards">): number {
  return state.cards ?? fcCardsFor(state.rev);
}
/** Every card of the deal is home. */
export function fcAllHome(state: Pick<FcState, "home" | "rev" | "cards">): boolean {
  return fcHomeCount(state) === fcCardsOf(state);
}
/** The core's straight line (LIVE_BANDS and arcade-help-bands-check read it). */
export const FC_V1_BAND_CURVE = bandCurve([0, FC_CORE_UNITS], [0, FC_CORE_MAX]);
export const FC_V3_BAND_CURVE = bandCurve([0, FC_CORE_UNITS_V3], [0, FC_CORE_MAX]);
export const FC_V4_BAND_CURVE = bandCurve([0, FC_CORE_UNITS_V4], [0, FC_CORE_MAX_V4]);
export const FC_V5_BAND_CURVE = bandCurve([0, FC_CORE_UNITS_V5], [0, FC_CORE_MAX_V5]);

function fcSpec(rev: number): StdSpec {
  const easy = rev >= FC_REV_EASY;
  if (rev >= FC_REV_SHARE) {
    const par98 = rev === FC_REV_PAR98;
    return {
      field: "freecellRev",
      rev,
      parts: [
        {
          key: "core", label: "Cards", max: fcCoreMax(rev), of: FC_CORE_UNITS_V5,
          how: "every card home scores, a card in a sorted run on the columns half as much; all 40 home for all of it",
        },
        { key: "par", label: "Par moves", max: FC_PAR_MAX_V5, of: 1, how: par98 ? "finish within an eighth over the deal’s fewest moves (par) for all of it, nothing at one and a half times par" : "finish in the deal’s fewest moves (par) for all of it, nothing at one and a half times par" },
        { key: "speed", label: "Speed", max: fcSpeedMax(rev), of: 1, how: `finish within ${FC_SPEED_FULL_S_V4} s for all of it, falling to 0 at the buzzer` },
      ],
    };
  }
  if (rev >= FC_REV_SHORT) {
    return {
      field: "freecellRev",
      rev,
      parts: [
        {
          key: "core", label: "Cards", max: FC_CORE_MAX_V4, of: FC_CORE_UNITS_V4,
          how: "every card home scores, a card in a sorted run on the columns half as much; 25 cards home for all of it",
        },
        { key: "par", label: "Par moves", max: FC_PAR_MAX_V4, of: 1, how: "finish in the deal’s fewest moves (par) for all of it, nothing at one and a half times par" },
        { key: "speed", label: "Speed", max: FC_SPEED_MAX_V4, of: 1, how: `finish within ${FC_SPEED_FULL_S_V4} s for all of it, falling to 0 at the buzzer` },
      ],
    };
  }
  return {
    field: "freecellRev",
    rev,
    parts: [
      {
        key: "core", label: "Cards", max: FC_CORE_MAX, of: fcCoreUnitsFor(rev),
        how: easy
          ? `a straight line: cards home full value, cards in sorted runs on the columns half value; full at ${FC_CORE_UNITS_V3} units (about 20 home and a dozen sorted)`
          : "a straight line: cards home full value, cards in sorted runs on the columns half value; full with all 52 home",
      },
      { key: "par", label: "Par moves", max: FC_PAR_MAX, of: 1, how: "finished only: full at the deal’s par, 0 at twice par" },
      { key: "speed", label: "Speed", max: FC_SPEED_MAX, of: 1, how: `finished only: full by ${FC_SPEED_FULL_S} s, 0 at the buzzer` },
    ],
  };
}
/** The dealt revision's spec (the help, LIVE_BANDS, the reveal); revs 1 and 2 score on FC_STD_SPEC_V1's parts, rev 3 on V3's, rev 4 on V4's. */
export const FC_TABLE_CURVE = bandCurve([0, FC_CORE_UNITS_V5], [0, fcCoreMax(FC_REV_TABLE)]);
export const FC_STD_SPEC_V6 = fcSpec(FC_REV_PAR98);
export const FC_STD_SPEC: StdSpec = fcSpec(FC_REV);
export const FC_STD_SPEC_V4: StdSpec = fcSpec(FC_REV_SHORT);
export const FC_STD_SPEC_V5: StdSpec = fcSpec(FC_REV_SHARE);
export const FC_STD_SPEC_V1: StdSpec = fcSpec(2);
export const FC_STD_SPEC_V3: StdSpec = fcSpec(FC_REV_EASY);

export interface FcState {
  tick: number;
  rev: number;
  /** The bank deal's index and its par. */
  deal: number;
  par: number;
  cols: number[][];
  cells: number[];
  /** Top rank home for each suit (0 = empty). */
  home: number[];
  /** Player moves made (auto moves home not counted), taps that moved nothing. */
  moves: number;
  rejects: number;
  /** Cards sent home automatically. */
  autos: number;
  acted: number;
  /** 0 running, 1 every card home, 2 the buzzer. */
  ended: number;
  finishTick: number;
  /** The last move (display only reads it): from pile, to pile, cards moved, tick. */
  lastFrom: number;
  lastTo: number;
  lastCount: number;
  lastTick: number;
  std: number;
  /**
   * freecellRev 2 only. hist: the positions before each move, reset or undone move still to undo (packed by fcPack),
   * start: the deal's position; undos and resets made; the last refused move's note (1: not enough free cells or empty
   * columns, need: the cards it tried to move, cells: the free cells it needed) and its tick (display only).
   */
  hist?: number[][];
  start?: number[];
  undos?: number;
  resets?: number;
  note?: number;
  noteNeed?: number;
  noteCells?: number;
  noteTick?: number;
  /**
   * freecellRev 3 only, display only (outside the checksum): the cards the last auto move sent home, as triples (card,
   * the pile it left, its index there), in the order they went, and the tick they went (the art flies them home).
   */
  fly?: number[];
  flyTick?: number;
  /**
   * The difficulty levels (15 Nov 2026; level deals only, outside the checksum but `hints`): the level (FC_LV_*), the
   * deal's card count, hints asked for and the last one's tick (the art glows its move).
   */
  lv?: number;
  cards?: number;
  hints?: number;
  hintTick?: number;
}

/* ================================ Rules ================================ */

/** `card` may go on `onto` in a column: one rank lower, the other colour. */
export function fcStacks(card: number, onto: number): boolean {
  return rankOf(onto) === rankOf(card) + 1 && isRed(onto) !== isRed(card);
}

/** Where the movable sorted run at the top of a column starts (its length is col.length − start). */
export function fcRunStart(col: readonly number[]): number {
  if (col.length === 0) return 0;
  let i = col.length - 1;
  while (i > 0 && fcStacks(col[i]!, col[i - 1]!)) i--;
  return i;
}

/** Cards in sorted runs on the columns: each column's run from its base card up, when two cards or more. */
export function fcSortedCards(cols: readonly (readonly number[])[]): number {
  let total = 0;
  for (const col of cols) {
    let n = col.length > 0 ? 1 : 0;
    while (n < col.length && fcStacks(col[n]!, col[n - 1]!)) n++;
    if (n >= 2) total += n;
  }
  return total;
}

export function fcHomeCount(state: Pick<FcState, "home">): number {
  return state.home[0]! + state.home[1]! + state.home[2]! + state.home[3]!;
}

/** The most cards one move may carry: (free cells + 1) × 2^(empty columns), one empty column fewer when moving into one. */
export function fcCapacity(cells: readonly number[], cols: readonly (readonly number[])[], toEmpty: boolean): number {
  let freeCells = 0;
  for (const c of cells) if (c === NO_CARD) freeCells++;
  let empty = 0;
  for (const col of cols) if (col.length === 0) empty++;
  if (toEmpty) empty = Math.max(0, empty - 1);
  return (freeCells + 1) * (1 << empty);
}

function canHome(home: readonly number[], card: number): boolean {
  return home[suitOf(card)] === rankOf(card) - 1;
}

/** Safe to send home by itself: aces and twos, or a card whose lower opposite-colour cards are all home. */
function safeHome(home: readonly number[], card: number): boolean {
  if (!canHome(home, card)) return false;
  const r = rankOf(card);
  if (r <= 2) return true;
  const red = isRed(card);
  for (let s = 0; s < 4; s++) {
    const sRed = s === 1 || s === 2;
    if (sRed !== red && home[s]! < r - 1) return false;
  }
  return true;
}

/** The cards a move would take from `from` at `index` (column runs only from a sorted run), or null. */
function moving(state: FcState, from: number, index: number): number[] | null {
  if (from >= 0 && from < FC_COLS) {
    const col = state.cols[from]!;
    if (index < 0 || index >= col.length) return null;
    if (index < fcRunStart(col)) return null;
    return col.slice(index);
  }
  const cell = fcCellIndex(from, state.cells.length);
  if (cell >= 0) {
    const card = state.cells[cell]!;
    return card === NO_CARD ? null : [card];
  }
  return null;
}

/** Whether the move from `from` at `index` to pile `to` is legal (cells: that cell must be empty). */
export function fcLegal(state: FcState, from: number, index: number, to: number): boolean {
  const cards = moving(state, from, index);
  if (!cards || from === to) return false;
  const first = cards[0]!;
  if (to === FC_PILE_HOME) return cards.length === 1 && canHome(state.home, first);
  const toCell = fcCellIndex(to, state.cells.length);
  if (toCell >= 0) return cards.length === 1 && state.cells[toCell] === NO_CARD;
  if (to < 0 || to >= FC_COLS) return false;
  const dest = state.cols[to]!;
  if (dest.length === 0) {
    // A whole column into an empty one changes nothing.
    if (from < FC_COLS && index === 0) return false;
    return cards.length <= fcCapacity(state.cells, state.cols, true);
  }
  return fcStacks(first, dest[dest.length - 1]!) && cards.length <= fcCapacity(state.cells, state.cols, false);
}

/**
 * A tap's destination: home for a single card that can go; else a column it builds on (the next columns round
 * from its own); else an empty column (never a whole column); else a free cell for a single card. -1: none.
 */
export function fcBestTarget(state: FcState, from: number, index: number): number {
  const cards = moving(state, from, index);
  if (!cards) return -1;
  if (fcLegal(state, from, index, FC_PILE_HOME)) return FC_PILE_HOME;
  const startCol = from < FC_COLS ? from + 1 : 0;
  for (let k = 0; k < FC_COLS; k++) {
    const c = (startCol + k) % FC_COLS;
    if (state.cols[c]!.length > 0 && fcLegal(state, from, index, c)) return c;
  }
  for (let k = 0; k < FC_COLS; k++) {
    const c = (startCol + k) % FC_COLS;
    if (state.cols[c]!.length === 0 && fcLegal(state, from, index, c)) return c;
  }
  if (from < FC_COLS && cards.length === 1) {
    for (let i = 0; i < state.cells.length; i++) if (state.cells[i] === NO_CARD) return fcCellPile(i);
  }
  return -1;
}

/**
 * Display only (15 Nov 2026, Joe: say when there are no moves left, as Thirteen and Summit do): true while the run is
 * on and no card can move anywhere (no column run or free-cell card has a legal pile). Never read by the sim.
 */
export function fcNoMoves(state: FcState): boolean {
  if (state.ended !== 0) return false;
  const targets = [FC_PILE_HOME, ...Array.from({ length: state.cells.length }, (_, i) => fcCellPile(i)), ...Array.from({ length: FC_COLS }, (_, c) => c)];
  const sources: [number, number][] = [];
  for (let c = 0; c < FC_COLS; c++) {
    const col = state.cols[c]!;
    for (let i = fcRunStart(col); i < col.length; i++) sources.push([c, i]);
  }
  for (let i = 0; i < state.cells.length; i++) if (state.cells[i] !== NO_CARD) sources.push([fcCellPile(i), 0]);
  return !sources.some(([from, index]) => targets.some((to) => fcLegal(state, from, index, to)));
}

/** The words for a dead end: Undo can get out of it from freecellRev 2 (display only). */
export function fcNoMovesText(state: FcState): string {
  if (!fcNoMoves(state)) return "";
  return state.rev >= FC_REV_UNDO ? "No moves: Undo or Reset" : "No moves left";
}

/** Sends every safe card home (column tops and free cells) until none is left; counts them (rev 3: keeps them for the art). */
function autoHome(state: FcState): void {
  const fly: number[] | null = state.rev >= FC_REV_EASY ? [] : null;
  let moved = true;
  while (moved) {
    moved = false;
    for (let c = 0; c < FC_COLS; c++) {
      const col = state.cols[c]!;
      const top = col[col.length - 1];
      if (top !== undefined && safeHome(state.home, top)) {
        fly?.push(top, c, col.length - 1);
        col.pop();
        state.home[suitOf(top)] = rankOf(top);
        state.autos++;
        moved = true;
      }
    }
    for (let i = 0; i < state.cells.length; i++) {
      const card = state.cells[i]!;
      if (card !== NO_CARD && safeHome(state.home, card)) {
        fly?.push(card, fcCellPile(i), 0);
        state.cells[i] = NO_CARD;
        state.home[suitOf(card)] = rankOf(card);
        state.autos++;
        moved = true;
      }
    }
  }
  if (fly && fly.length > 0) {
    state.fly = fly;
    state.flyTick = state.tick;
  }
}

function clone(state: FcState): FcState {
  return { ...state, cols: state.cols.map((c) => c.slice()), cells: state.cells.slice(), home: state.home.slice() };
}

/**
 * Applies a legal move as a new state (the move counted, then safe cards home). A cell destination of any cell id
 * takes that cell when empty, else the first empty one. Returns null for an illegal move.
 */
export function fcApply(state: FcState, from: number, index: number, to: number): FcState | null {
  let dest = to;
  const n = state.cells.length;
  const destCell = fcCellIndex(dest, n);
  if (destCell >= 0 && state.cells[destCell] !== NO_CARD) {
    dest = -1;
    for (let i = 0; i < n; i++) if (state.cells[i] === NO_CARD) { dest = fcCellPile(i); break; }
  }
  if (dest < 0 || !fcLegal(state, from, index, dest)) return null;
  const next = clone(state);
  let cards: number[];
  if (from < FC_COLS) cards = next.cols[from]!.splice(index);
  else {
    const fromCell = fcCellIndex(from, n);
    cards = [next.cells[fromCell]!];
    next.cells[fromCell] = NO_CARD;
  }
  if (dest === FC_PILE_HOME) next.home[suitOf(cards[0]!)] = rankOf(cards[0]!);
  else if (dest < FC_COLS) next.cols[dest]!.push(...cards);
  else next.cells[fcCellIndex(dest, n)] = cards[0]!;
  next.moves++;
  next.lastFrom = from;
  next.lastTo = dest;
  next.lastCount = cards.length;
  next.lastTick = next.tick;
  autoHome(next);
  return next;
}

/* ================================ The run ================================ */

/**
 * The deal for a deal seed: 52 cards dealt across the eight columns (four of seven, four of six); freecellRev 4 the 40
 * cards Ace to 10, in the order the same seeded shuffle puts them, five to a column.
 */
export function fcDealCols(dealSeed: number, rev = 1, topRank?: number): number[][] {
  let { deck } = shuffledDeck(dealSeed);
  const top = topRank ?? (rev >= FC_REV_SHORT ? FC_SHORT_TOP_RANK : 13);
  if (top < 13) deck = deck.filter((c) => rankOf(c) <= top);
  const cols: number[][] = Array.from({ length: FC_COLS }, () => []);
  deck.forEach((card, i) => cols[i % FC_COLS]!.push(card));
  return cols;
}

/** A state dealt from any deal seed and par (the bank script and the checks use it directly). */
export function fcInitFrom(dealSeed: number, par: number, deal = 0, rev = 1, topRank?: number, cells = FC_CELLS): FcState {
  const state: FcState = {
    tick: 0, rev, deal, par,
    cols: fcDealCols(dealSeed, rev, topRank), cells: new Array<number>(cells).fill(NO_CARD), home: [0, 0, 0, 0],
    moves: 0, rejects: 0, autos: 0, acted: 0, ended: 0, finishTick: 0,
    lastFrom: -1, lastTo: -1, lastCount: 0, lastTick: 0, std: 1,
  };
  autoHome(state);
  return state;
}

/** The bank entry a seed deals (the seed is the bank index; any integer maps onto the bank; rev 4 its own bank). */
export function fcDealOf(seed: number, rev = 1): { index: number; dealSeed: number; par: number } {
  const bank = rev >= FC_REV_SHORT ? FC_DEALS_V4 : FC_DEALS;
  const n = bank.length;
  const index = ((Math.trunc(seed) % n) + n) % n;
  const [dealSeed, par] = bank[index]!;
  return { index, dealSeed, par };
}

function init(seed: number): FcState {
  const d = fcDealOf(seed);
  return fcInitFrom(d.dealSeed, d.par, d.index);
}

function initUndo(seed: number, rev: number): FcState {
  const d = fcDealOf(seed, rev);
  const state = { ...fcInitFrom(d.dealSeed, d.par, d.index, rev), hist: [], undos: 0, resets: 0, note: 0, noteNeed: 0, noteCells: 0, noteTick: 0 };
  return { ...state, start: fcPack(state) };
}

function initV2(seed: number): FcState {
  return initUndo(seed, FC_REV_UNDO);
}

function initV3(seed: number): FcState {
  return initUndo(seed, FC_REV_EASY);
}

function initV4(seed: number): FcState {
  return initUndo(seed, FC_REV_SHORT);
}

function initV5(seed: number): FcState {
  return initUndo(seed, FC_REV_SHARE);
}
function initV6(seed: number): FcState {
  return initUndo(seed, FC_REV_PAR98);
}

function step(state: FcState, input: ArcadeInputEvent | null): FcState {
  if (state.ended) return state;
  let next: FcState = { ...state, tick: state.tick + 1 };
  if (input && (input.k === FC_INPUT_TAP || input.k === FC_INPUT_MOVE)) {
    next.acted = 1;
    const to = input.k === FC_INPUT_TAP ? fcBestTarget(next, input.a, input.b) : input.c;
    const moved = to < 0 ? null : fcApply(next, input.a, input.b, to);
    if (moved) next = moved;
    else next.rejects++;
  }
  if (fcAllHome(next)) {
    next.ended = 1;
    next.finishTick = next.tick;
  } else if (next.tick >= FC_RUN_TICKS) next.ended = 2;
  return next;
}

/* ---- freecellRev 2: undo, reset and the refused move's note ---- */

/** A position packed as integers: the four cells, the four home tops, then each column's length and cards. */
export function fcPack(state: Pick<FcState, "cols" | "cells" | "home">): number[] {
  const out = [...state.cells, ...state.home];
  for (const col of state.cols) out.push(col.length, ...col);
  return out;
}

function unpack(packed: readonly number[], n = FC_CELLS): Pick<FcState, "cols" | "cells" | "home"> {
  const cells = packed.slice(0, n);
  const home = packed.slice(n, n + 4);
  const cols: number[][] = [];
  let i = n + 4;
  for (let c = 0; c < FC_COLS; c++) {
    const n = packed[i++]!;
    cols.push(packed.slice(i, i + n));
    i += n;
  }
  return { cols, cells, home };
}

function samePacked(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/**
 * Why a move of the cards at `from`/`index` was refused, when it is for want of free cells or empty columns: the
 * cards it would carry and the free cells it needed beyond those free now. A tap asks of every column the run builds
 * on (or an empty one); a drag of the column named. Null when capacity was not the reason.
 */
export function fcCapacityShort(state: FcState, from: number, index: number, to: number | null): { need: number; cells: number } | null {
  const cards = moving(state, from, index);
  if (!cards || cards.length < 2) return null;
  const first = cards[0]!;
  const short = (dest: number): { need: number; cells: number } | null => {
    if (dest < 0 || dest >= FC_COLS || dest === from) return null;
    const col = state.cols[dest]!;
    const toEmpty = col.length === 0;
    if (toEmpty && from < FC_COLS && index === 0) return null;
    if (!toEmpty && !fcStacks(first, col[col.length - 1]!)) return null;
    if (cards.length <= fcCapacity(state.cells, state.cols, toEmpty)) return null;
    let free = 0;
    for (const c of state.cells) if (c === NO_CARD) free++;
    let empty = 0;
    for (const c of state.cols) if (c.length === 0) empty++;
    if (toEmpty) empty = Math.max(0, empty - 1);
    const per = 1 << empty;
    return { need: cards.length, cells: Math.ceil(cards.length / per) - 1 - free };
  };
  if (to !== null) return short(to);
  let best: { need: number; cells: number } | null = null;
  for (let c = 0; c < FC_COLS; c++) {
    const s = short(c);
    if (s && (!best || s.cells < best.cells)) best = s;
  }
  return best;
}

/** The toast for a refused move's note ("Need a free cell to move 2 cards"); "" for none. */
export function fcNoteText(state: Pick<FcState, "note" | "noteNeed" | "noteCells">): string {
  if (state.note !== 1) return "";
  const n = state.noteNeed ?? 0;
  const k = state.noteCells ?? 0;
  return k <= 1 ? `Need a free cell to move ${n} cards` : `Need ${k} free cells to move ${n} cards`;
}

function stepV2(state: FcState, input: ArcadeInputEvent | null): FcState {
  if (state.ended) return state;
  let next: FcState = { ...state, tick: state.tick + 1 };
  if (input && (input.k === FC_INPUT_TAP || input.k === FC_INPUT_MOVE)) {
    next.acted = 1;
    const to = input.k === FC_INPUT_TAP ? fcBestTarget(next, input.a, input.b) : input.c;
    const moved = to < 0 ? null : fcApply(next, input.a, input.b, to);
    if (moved) next = { ...moved, hist: [...(state.hist ?? []), fcPack(state)] };
    else {
      next.rejects++;
      const short = fcCapacityShort(next, input.a, input.b, input.k === FC_INPUT_TAP ? null : input.c);
      if (short) next = { ...next, note: 1, noteNeed: short.need, noteCells: short.cells, noteTick: next.tick };
    }
  } else if (input && input.k === FC_INPUT_UNDO) {
    next.acted = 1;
    const hist = state.hist ?? [];
    if (hist.length > 0) {
      next = { ...next, ...unpack(hist[hist.length - 1]!, state.cells.length), hist: hist.slice(0, -1), moves: next.moves + 1, undos: (next.undos ?? 0) + 1 };
      if (next.fly) next.fly = [];
      next.lastFrom = -1;
      next.lastTo = -1;
      next.lastCount = 0;
      next.lastTick = next.tick;
    }
  } else if (input && input.k === FC_INPUT_RESET) {
    next.acted = 1;
    const now = fcPack(state);
    if (state.start && !samePacked(now, state.start)) {
      next = { ...next, ...unpack(state.start, state.cells.length), hist: [...(state.hist ?? []), now], moves: next.moves + 1, resets: (next.resets ?? 0) + 1 };
      if (next.fly) next.fly = [];
      next.lastFrom = -1;
      next.lastTo = -1;
      next.lastCount = 0;
      next.lastTick = next.tick;
    }
  }
  if (fcAllHome(next)) {
    next.ended = 1;
    next.finishTick = next.tick;
  } else if (next.tick >= FC_RUN_TICKS) next.ended = 2;
  return next;
}

/* ================================ Scoring ================================ */

export function fcCoreUnits(state: FcState): number {
  return 2 * fcHomeCount(state) + fcSortedCards(state.cols);
}

/** The parts: the core (full at all 52 home on revs 1–2, FC_CORE_UNITS_V3 on rev 3), par (finished) and speed (finished). */
export function freecellStdParts(state: FcState): StdPart[] | null {
  if (!state || !state.std) return null;
  if (state.rev === FC_REV_COSTS) return fcV8Parts(state);
  if (state.rev === FC_REV_REACH) return fcV9Parts(state);
  if (state.lv) return fcLevelParts(state);
  const home = fcHomeCount(state);
  const sorted = fcSortedCards(state.cols);
  const units = 2 * home + sorted;
  const done = state.ended === 1;
  const r = state.rev ?? 1;
  if (r >= FC_REV_SHARE) {
    // Rev 5: par 0 at 1.5 × par (in halves, so the line is whole numbers), both lines in whole-number maths. Rev 6: par
    // full at 9/8 × par (in eighths), 0 at 1.5 × par as rev 5.
    const r6 = r === FC_REV_PAR98;
    const par5 = !done ? 0 : r6 ? stdSpeedInt(FC_PAR_MAX_V5, 8 * state.moves, 9 * state.par, 12 * state.par) : stdSpeedInt(FC_PAR_MAX_V5, 2 * state.moves, 2 * state.par, 3 * state.par);
    const speed5 = done ? stdSpeedInt(fcSpeedMax(state.rev), state.finishTick, FC_SPEED_FULL_S_V4 * 60, FC_RUN_TICKS) : 0;
    const spec5 = r === FC_REV_TABLE ? FC_STD_SPEC : r6 ? FC_STD_SPEC_V6 : FC_STD_SPEC_V5;
    return [
      stdPart(spec5, "core", stdLine(fcCoreMax(state.rev), units, FC_CORE_UNITS_V5), `${home} home · ${sorted} in sorted runs`),
      stdPart(spec5, "par", par5, done ? `${state.moves} moves, par ${state.par}` : "not finished"),
      stdPart(spec5, "speed", speed5, done ? `finished in ${(state.finishTick / 60).toFixed(1)} s` : "not finished"),
    ];
  }
  const short = r >= FC_REV_SHORT;
  // Rev 4: par 0 at 1.5 × par (in halves, so the line is whole numbers).
  const par = !done ? 0 : short ? stdSpeed(FC_PAR_MAX_V4, 2 * state.moves, 2 * state.par, 3 * state.par) : stdSpeed(FC_PAR_MAX, state.moves, state.par, 2 * state.par);
  const speed = done ? stdSpeed(short ? FC_SPEED_MAX_V4 : FC_SPEED_MAX, state.finishTick, fcSpeedFullFor(state.rev) * 60, FC_RUN_TICKS) : 0;
  const spec = r >= FC_REV_SHORT ? FC_STD_SPEC_V4 : r >= FC_REV_EASY ? FC_STD_SPEC_V3 : FC_STD_SPEC_V1;
  return [
    stdPart(spec, "core", stdLine(short ? FC_CORE_MAX_V4 : FC_CORE_MAX, units, fcCoreUnitsFor(state.rev)), `${home} home · ${sorted} in sorted runs`),
    stdPart(spec, "par", par, done ? `${state.moves} moves, par ${state.par}` : "not finished"),
    stdPart(spec, "speed", speed, done ? `finished in ${(state.finishTick / 60).toFixed(1)} s` : "not finished"),
  ];
}

export function freecellScore(state: FcState): number {
  return stdScore(freecellStdParts(state) ?? [], Boolean(state.acted));
}

/** For the skill-band tool: units the core units, points the core, bonus par and speed. */
export function freecellBandParts(state: FcState): BandParts {
  const parts = freecellStdParts(state) ?? [];
  const core = parts[0]?.points ?? 0;
  return { units: fcCoreUnits(state), points: core, bonus: stdSum(parts) - core, penalty: 0, finished: state.ended === 1, text: `${fcHomeCount(state)} / ${fcCardsOf(state)} home` };
}

/* ============================== Checkpoints ============================== */

export const FC_CHECKPOINT_INTERVAL = 300;
export const FC_CHECKPOINT_KEYS = ["tick", "moves", "home", "ended", "checksum"] as const;
export interface FcCheckpoint {
  tick: number;
  moves: number;
  home: number;
  ended: number;
  checksum: number;
}

export function fcCheckpoint(state: FcState): FcCheckpoint {
  const flat: number[] = [state.tick, state.moves, state.ended, ...state.home, ...state.cells];
  for (const col of state.cols) flat.push(100 + col.length, ...col);
  // freecellRev 2: the undo stack's depth too (rev 1 states have none, so their checksums are as before).
  if (state.hist) flat.push(200 + state.hist.length);
  // The levels: the hints asked for (level states only).
  if (state.lv) flat.push(300 + (state.hints ?? 0));
  return { tick: state.tick, moves: state.moves, home: fcHomeCount(state), ended: state.ended, checksum: hashInts(flat) };
}

/** freecellRev 1's game (no undo or reset): the replay of every rev-1 run. */
export const freecellGameV1: ArcadeGame<FcState, ArcadeInputEvent | null> = {
  key: "freecell",
  runTicks: FC_RUN_TICKS,
  init,
  step,
  isOver: (state) => state.ended !== 0,
  score: freecellScore,
  draw: () => {},
  inputRanges: [
    inputRange(FC_INPUT_TAP, [0, 11], [0, 51]),
    inputRange(FC_INPUT_MOVE, [0, 11], [0, 51], [0, 12]),
  ],
};

/** freecellRev 2's game: undo and reset. */
export const freecellGameV2: ArcadeGame<FcState, ArcadeInputEvent | null> = {
  ...freecellGameV1,
  init: initV2,
  step: stepV2,
  inputRanges: [...(freecellGameV1.inputRanges ?? []), inputRange(FC_INPUT_UNDO), inputRange(FC_INPUT_RESET)],
};

/** freecellRev 3's game: rev 2's play, the core full at FC_CORE_UNITS_V3, the auto moves kept for the art. */
export const freecellGameV3: ArcadeGame<FcState, ArcadeInputEvent | null> = { ...freecellGameV2, init: initV3 };

/** freecellRev 4's game: rev 3's play on the 40-card deal from its own bank. */
export const freecellGameV4: ArcadeGame<FcState, ArcadeInputEvent | null> = { ...freecellGameV2, init: initV4 };

/** freecellRev 5's game: rev 4's deal and play, scored on rev 5's parts. */
export const freecellGameV5: ArcadeGame<FcState, ArcadeInputEvent | null> = { ...freecellGameV2, init: initV5 };
/** freecellRev 6: rev 5's play; the score reads the state's revision. */
const freecellGameV7 = { ...freecellGameV2, init: (seed: number) => initUndo(seed, FC_REV_TABLE) };
export const freecellGameV6: ArcadeGame<FcState, ArcadeInputEvent | null> = { ...freecellGameV2, init: initV6 };

/** The checks and tools that play "FreeCell" without a stamp mean rev 1: freecellGameV1. */
export const freecellGame = freecellGameV1;

export function freecellGameFor(rev?: number | null): ArcadeGame<FcState, ArcadeInputEvent | null> {
  const r = rev ?? 1;
  return r === FC_REV_TABLE ? freecellGameV7 : r >= FC_REV_PAR98 ? freecellGameV6 : r >= FC_REV_SHARE ? freecellGameV5 : r >= FC_REV_SHORT ? freecellGameV4 : r >= FC_REV_EASY ? freecellGameV3 : r >= FC_REV_UNDO ? freecellGameV2 : freecellGameV1;
}

/* ================================ Difficulty levels (15 Nov 2026) ================================ */

/*
 * The levels (docs/design/difficulty/README.md; docs/arcade-standard/freecell.md "Levels"): Normal is freecellRev 5
 * exactly (no `level` on the puzzle, none of this code runs). A level deal carries `level` and today's freecellRev; its
 * game (freecellLevelGame) is rev 5's play with the level's deal, free cells and undo rules, plus hints:
 *
 *   Easy    32 cards (Ace to 8), 5 free cells, Undo free (not a move) and unlimited, hints free.
 *   Hard    52 cards from the deals with the shortest proved solutions, 4 free cells, Undo a move, a hint costs
 *           FC_HINT_COST from the cards part.
 *   Expert  52 cards, 3 free cells, only the shortest deals the solver proves with 3 cells, 3 undos, one hint.
 *
 * A hint (FC_INPUT_HINT) is counted by the sim (so the server charges it) and its move is worked out for the art only
 * (fcHintMove: the bank solver's next move from the position, display only, never read by the sim). Each level's deals
 * come from its own bank, every deal solved by the bank solver with the level's free cells, par the fewest moves found
 * (freecellDealsLevels.data.ts, scripts/freecell-bank.ts --levels). The parts: cards 105 (all home), par 50 (0 at
 * 1.5 × par), speed 45 (full by the level's own seconds), in whole-number maths as rev 5.
 */
export const FC_INPUT_HINT = 5;
export const FC_LV_EASY = 1;
export const FC_LV_HARD = 3;
export const FC_LV_EXPERT = 4;
export type FcLevelName = "easy" | "hard" | "expert";

export interface FcLevelRules {
  lv: number;
  /** The deal: Ace to `topRank` in each suit. */
  topRank: number;
  cells: number;
  /** Undo counts as a move for par (Normal's rule) unless free; at most `undoLimit` undos (-1 unlimited). */
  undoFree: boolean;
  undoLimit: number;
  /** Hints: points each costs from the cards part, and the most a run may ask for (-1 unlimited). */
  hintCost: number;
  hintLimit: number;
  /** Speed is full by this many seconds. */
  speedFullS: number;
  /** Par moves reach 0 at this many quarters of par (Normal: 6, one and a half times par). */
  parZeroQuarters: number;
  /** D6's levels (freecellRev 6): Par moves full at this many eighths of par (8: at par, Normal's 9). */
  parFullEighths?: number;
}

export const FC_HINT_COST = 5;

export const FC_LEVEL_RULES: Readonly<Record<FcLevelName, FcLevelRules>> = {
  easy: { lv: FC_LV_EASY, topRank: 8, cells: 5, undoFree: true, undoLimit: -1, hintCost: 0, hintLimit: -1, speedFullS: 60, parZeroQuarters: 8 },
  hard: { lv: FC_LV_HARD, topRank: 13, cells: 4, undoFree: false, undoLimit: -1, hintCost: FC_HINT_COST, hintLimit: -1, speedFullS: 25, parZeroQuarters: 5 },
  expert: { lv: FC_LV_EXPERT, topRank: 13, cells: 3, undoFree: false, undoLimit: 3, hintCost: 0, hintLimit: 1, speedFullS: 25, parZeroQuarters: 5 },
};

/**
 * D6's levels (23 Nov 2026, the polish plan's difficulty spec: the lever is free cells; Joe's ladder test): a level deal
 * on freecellRev 6 plays these rules (the state carries rev 6; a level state on rev 5 keeps FC_LEVEL_RULES exactly). Hard
 * and Expert carry no hints (the spec's rule 5: an aid Normal lacks goes).
 *
 *   Easy    as today: 32 cards (Ace to 8), 5 free cells, Undo free and unlimited, free hints with the idle glow.
 *   Hard    Normal's 40 cards (Ace to 10) on 3 free cells, so the missing cell is the one change (FC_DEALS_HARD_V6:
 *           Normal's bank seeds the solver proves with 3 cells); Undo unlimited, a move; no hints.
 *   Expert  48 cards (Ace to Queen) on 2 free cells, only the deals the solver proves in 38 moves or fewer
 *           (FC_DEALS_EXPERT_V6; 52 cards on 2 cells averaged 18 for the average player, a cliff, Joe 23 Nov 2026); 3
 *           undos; no hints.
 *
 * Par moves and speed per level, set from 96 room deals (scripts/d6-ladder.ts, the skill-band bots under HUMAN_LIMITS):
 * Easy full within an eighth over par, nothing at twice par, speed by 60 s; Hard within an eighth, nothing at 1.5 ×,
 * speed by 33 s; Expert within a quarter, nothing at 1.5 ×, speed by 40 s (the elite's two-cell clears take 38–47 s).
 */
export const FC_LEVEL_RULES_V6: Readonly<Record<FcLevelName, FcLevelRules>> = {
  easy: { ...FC_LEVEL_RULES.easy, parFullEighths: 9 },
  hard: { lv: FC_LV_HARD, topRank: FC_SHORT_TOP_RANK, cells: 3, undoFree: false, undoLimit: -1, hintCost: 0, hintLimit: 0, speedFullS: 33, parZeroQuarters: 6, parFullEighths: 9 },
  expert: { lv: FC_LV_EXPERT, topRank: 12, cells: 2, undoFree: false, undoLimit: 3, hintCost: 0, hintLimit: 0, speedFullS: 40, parZeroQuarters: 6, parFullEighths: 10 },
};

/** A level's rules on a revision (rev 6: D6's; earlier: the levels before). */
export function fcLevelRulesFor(rev: number | null | undefined, level: FcLevelName): FcLevelRules {
  if (rev === FC_REV_TABLE) return { ...FC_LEVEL_RULES_V6[level], parFullEighths: 8 };
  return (rev ?? 0) >= FC_REV_PAR98 ? FC_LEVEL_RULES_V6[level] : FC_LEVEL_RULES[level];
}

export function fcLevelRulesOf(state: Pick<FcState, "lv"> & { rev?: number }): FcLevelRules | null {
  const level: FcLevelName | null = state.lv === FC_LV_EASY ? "easy" : state.lv === FC_LV_HARD ? "hard" : state.lv === FC_LV_EXPERT ? "expert" : null;
  return level ? fcLevelRulesFor(state.rev, level) : null;
}

/** Whether a level state has the Hint button (D6's Hard and Expert have none). Display and input mapping only. */
export function fcHintButtonOn(state: Pick<FcState, "lv"> & { rev?: number }): boolean {
  const r = fcLevelRulesOf(state);
  return Boolean(r) && r!.hintLimit !== 0;
}

/** The deal bank of each level ([deal seed, par]; freecellDealsLevels.data.ts, D6's freecellDealsLevelsV6.data.ts). */
const FC_LEVEL_BANKS: Readonly<Record<FcLevelName, readonly (readonly [number, number])[]>> = {
  easy: FC_DEALS_EASY,
  hard: FC_DEALS_HARD,
  expert: FC_DEALS_EXPERT,
};
const FC_LEVEL_BANKS_V6: Readonly<Record<FcLevelName, readonly (readonly [number, number])[]>> = {
  easy: FC_DEALS_EASY,
  hard: FC_DEALS_HARD_V6,
  expert: FC_DEALS_EXPERT_V6,
};

export function fcLevelBank(level: FcLevelName, rev: number | null = FC_REV_SHARE): readonly (readonly [number, number])[] {
  return ((rev ?? 0) >= FC_REV_PAR98 ? FC_LEVEL_BANKS_V6 : FC_LEVEL_BANKS)[level];
}

/** The bank entry a level deal's seed names (the seed is the index; any integer maps onto the bank). */
export function fcLevelDealOf(seed: number, level: FcLevelName, rev: number | null = FC_REV_SHARE): { index: number; dealSeed: number; par: number } {
  const bank = fcLevelBank(level, rev);
  const n = bank.length;
  const index = ((Math.trunc(seed) % n) + n) % n;
  const [dealSeed, par] = bank[index]!;
  return { index, dealSeed, par };
}

/** A level state from a deal seed and par (the bank script and the checks use it directly); `rev` 6 is D6's levels. */
export function fcLevelInitFrom(level: FcLevelName, dealSeed: number, par: number, deal = 0, rev: number = FC_REV_SHARE): FcState {
  const r6 = rev >= FC_REV_PAR98;
  const rules = fcLevelRulesFor(rev, level);
  const base = fcInitFrom(dealSeed, par, deal, rev === FC_REV_TABLE ? rev : r6 ? FC_REV_PAR98 : FC_REV_SHARE, rules.topRank, rules.cells);
  const state: FcState = {
    ...base, hist: [], undos: 0, resets: 0, note: 0, noteNeed: 0, noteCells: 0, noteTick: 0,
    lv: rules.lv, cards: 4 * rules.topRank, hints: 0, hintTick: 0,
  };
  return { ...state, start: fcPack(state) };
}

function initLevel(seed: number, level: FcLevelName, rev: number): FcState {
  const d = fcLevelDealOf(seed, level, rev);
  return fcLevelInitFrom(level, d.dealSeed, d.par, d.index, rev);
}

/** Whether a level state may still ask for a hint. */
export function fcHintsLeft(state: FcState): number {
  const rules = fcLevelRulesOf(state);
  if (!rules) return 0;
  return rules.hintLimit < 0 ? Infinity : Math.max(0, rules.hintLimit - (state.hints ?? 0));
}

/** Whether a level state may still undo (Expert: three). */
export function fcUndosLeft(state: FcState): number {
  const rules = fcLevelRulesOf(state);
  if (!rules || rules.undoLimit < 0) return Infinity;
  return Math.max(0, rules.undoLimit - (state.undos ?? 0));
}

function stepLevel(state: FcState, input: ArcadeInputEvent | null): FcState {
  if (state.ended) return state;
  const rules = fcLevelRulesOf(state)!;
  if (input && input.k === FC_INPUT_HINT) {
    const next = stepV2(state, null);
    if (next.ended || fcHintsLeft(state) <= 0) return { ...next, acted: 1 };
    return { ...next, acted: 1, hints: (state.hints ?? 0) + 1, hintTick: next.tick };
  }
  if (input && input.k === FC_INPUT_UNDO && fcUndosLeft(state) <= 0) return { ...stepV2(state, null), acted: 1 };
  const next = stepV2(state, input);
  // Easy: an undo is free (not a move for par).
  if (rules.undoFree && input && input.k === FC_INPUT_UNDO && (next.undos ?? 0) > (state.undos ?? 0)) return { ...next, moves: next.moves - 1 };
  return next;
}

const quarterWords = (q: number) => (q === 8 ? "twice" : q === 6 ? "one and a half times" : q === 5 ? "one and a quarter times" : `${q / 4} times`);
const eighthWords = (e: number) => (e === 8 ? "in the deal’s fewest moves (par)" : e === 9 ? "within an eighth over the deal’s fewest moves (par)" : e === 10 ? "within a quarter over the deal’s fewest moves (par)" : `within ${e / 8} times the deal’s fewest moves (par)`);

/** A level's spec (the help and the reveal; the parts of every level sum to 200); `rev` 6 is D6's levels. */
export function fcLevelSpec(level: FcLevelName, rev: number | null = FC_REV_SHARE): StdSpec {
  const rules = fcLevelRulesFor(rev, level);
  const cards = 4 * rules.topRank;
  return {
    field: "freecellRev",
    rev: rev === FC_REV_TABLE ? rev : (rev ?? 0) >= FC_REV_PAR98 ? FC_REV_PAR98 : FC_REV_SHARE,
    parts: [
      {
        key: "core", label: "Cards", max: fcCoreMax(rev), of: 2 * cards,
        how: `every card home scores, a card in a sorted run on the columns half as much; all ${cards} home for all of it${rules.hintCost ? `; each hint costs ${rules.hintCost}` : ""}`,
      },
      { key: "par", label: "Par moves", max: FC_PAR_MAX_V5, of: 1, how: `finish ${eighthWords(rules.parFullEighths ?? 8)} for all of it, nothing at ${quarterWords(rules.parZeroQuarters)} par` },
      { key: "speed", label: "Speed", max: fcSpeedMax(rev), of: 1, how: `finish within ${rules.speedFullS} s for all of it, falling to 0 at the buzzer` },
    ],
  };
}

function fcLevelParts(state: FcState): StdPart[] {
  const rules = fcLevelRulesOf(state)!;
  const level: FcLevelName = rules.lv === FC_LV_EASY ? "easy" : rules.lv === FC_LV_HARD ? "hard" : "expert";
  const spec = fcLevelSpec(level, state.rev);
  const cards = fcCardsOf(state);
  const home = fcHomeCount(state);
  const sorted = fcSortedCards(state.cols);
  const done = state.ended === 1;
  const hints = state.hints ?? 0;
  const cost = rules.hintCost * hints;
  const core = Math.max(0, stdLine(fcCoreMax(state.rev), 2 * home + sorted, 2 * cards) - cost);
  // In eighths of par (whole numbers): full at parFullEighths (8 before D6: at par), 0 at parZeroQuarters quarters.
  const par = done ? stdSpeedInt(FC_PAR_MAX_V5, 8 * state.moves, (rules.parFullEighths ?? 8) * state.par, 2 * rules.parZeroQuarters * state.par) : 0;
  const speed = done ? stdSpeedInt(fcSpeedMax(state.rev), state.finishTick, rules.speedFullS * 60, FC_RUN_TICKS) : 0;
  const hintText = cost ? ` · ${hints} ${hints === 1 ? "hint" : "hints"} (−${cost})` : "";
  return [
    stdPart(spec, "core", core, `${home} home · ${sorted} in sorted runs${hintText}`),
    stdPart(spec, "par", par, done ? `${state.moves} moves, par ${state.par}` : "not finished"),
    stdPart(spec, "speed", speed, done ? `finished in ${(state.finishTick / 60).toFixed(1)} s` : "not finished"),
  ];
}

const LEVEL_GAMES = new Map<string, ArcadeGame<FcState, ArcadeInputEvent | null>>();

/** A level's game: rev 5's play on the level's deal, cells, undo and hints (`rev` 6: D6's levels, FC_LEVEL_RULES_V6). */
export function freecellLevelGame(level: FcLevelName, rev: number | null = FC_REV_SHARE): ArcadeGame<FcState, ArcadeInputEvent | null> {
  const r = rev === FC_REV_TABLE ? rev : (rev ?? 0) >= FC_REV_PAR98 ? FC_REV_PAR98 : FC_REV_SHARE;
  const key = `${level}:${r}`;
  let g = LEVEL_GAMES.get(key);
  if (!g) {
    g = {
      ...freecellGameV5,
      init: (seed) => initLevel(seed, level, r),
      step: stepLevel,
      inputRanges: [
        inputRange(FC_INPUT_TAP, [0, 13], [0, 51]),
        inputRange(FC_INPUT_MOVE, [0, 13], [0, 51], [0, 13]),
        inputRange(FC_INPUT_UNDO),
        inputRange(FC_INPUT_RESET),
        inputRange(FC_INPUT_HINT),
      ],
    };
    LEVEL_GAMES.set(key, g);
  }
  return g;
}

/* ================================ freecellRev 8 (22 Dec 2026) ================================ */

/** The stamp rooms deal (FC_REV is the one before it, which freecellPreCosts deals). */
export const FC_REV_COSTS = 8;
export type FcPlayLevel = "easy" | "normal" | "hard" | "expert";
export const FC_PLAY_LEVELS: readonly FcPlayLevel[] = ["easy", "normal", "hard", "expert"];
/** The parts (docs/gameplay/games/freecell.md): cards home on a straight line, then a finish's moves and time. */
export const FC_V8_HOME_MAX = 130;
export const FC_V8_EFFICIENCY_MAX = 50;
export const FC_V8_SPEED_MAX = 20;
/** Each level's cards (Ace to `topRank`) and free cells. */
export const FC_V8_TABLE: Readonly<Record<FcPlayLevel, { topRank: number; cells: number }>> = {
  easy: { topRank: 8, cells: 5 },
  normal: { topRank: 10, cells: 4 },
  hard: { topRank: 10, cells: 3 },
  expert: { topRank: 12, cells: 2 },
};
/** Trial (Joe tunes these): Speed is full by this many seconds, falling to nothing at the buzzer. freecellRev 7's figures. */
export const FC_V8_SPEED_FULL_S: Readonly<Record<FcPlayLevel, number>> = { easy: 60, normal: 32, hard: 33, expert: 40 };

export function fcPlayLevelOf(level: string | null | undefined): FcPlayLevel {
  return level === "easy" || level === "hard" || level === "expert" ? level : "normal";
}

/* ---- freecellRev 9 (2 Jan 2027, the difficulty pass; docs/arcade-standard/freecell.md) ---- */

/**
 * freecellRev 8's play and costs on deals a level apart: a newcomer finishes Easy, and a finish is worth more the surer and quicker
 * it is. The home part is a straight line to FC_V9_HOME_MAX; the moves are full within a quarter over par and the time has a figure
 * of its own at each level. freecellRev 8 is unchanged.
 */
export const FC_REV_REACH = 9;
/** The stamp rooms deal. */
export const FC_REV_DEALT = FC_REV_REACH;
/** Whether a stamp plays freecellRev 8's rules (its table, costs and signed look). */
export const isFcCosts = (rev: number | null | undefined): boolean => rev === FC_REV_COSTS || rev === FC_REV_REACH;
export const FC_V9_HOME_MAX = 90;
export const FC_V9_EFFICIENCY_MAX = 40;
export const FC_V9_SPEED_MAX = 70;
export const FC_V9_TABLE: Readonly<Record<FcPlayLevel, { topRank: number; cells: number }>> = {
  easy: { topRank: 7, cells: 5 },
  normal: { topRank: 9, cells: 5 },
  hard: { topRank: 10, cells: 4 },
  expert: { topRank: 11, cells: 2 },
};
/** Speed is full by the first and nothing by the second (seconds). */
export const FC_V9_SPEED_S: Readonly<Record<FcPlayLevel, readonly [number, number]>> = { easy: [15, 60], normal: [28, 90], hard: [36, 85], expert: [42, 112] };
/** A level's cards and free cells on a stamp. */
export const fcPlayTable = (rev: number | null | undefined): typeof FC_V8_TABLE => (rev === FC_REV_REACH ? FC_V9_TABLE : FC_V8_TABLE);

/** A freecellRev 8 or 9 state's level, by its free cells and cards (one pair a level). */
function fcV8LevelOf(state: FcState): FcPlayLevel {
  const table = fcPlayTable(state.rev);
  return FC_PLAY_LEVELS.find((l) => table[l].cells === state.cells.length && (state.rev !== FC_REV_REACH || 4 * table[l].topRank === fcCardsOf(state))) ?? "normal";
}

/** A level's deals ([deal seed, par]): freecellRev 7's banks on freecellRev 8, its own on 9 (Hard's are Normal's of before). */
export function fcV8Bank(level: FcPlayLevel, rev: number = FC_REV_COSTS): readonly (readonly [number, number])[] {
  if (rev === FC_REV_REACH) return level === "hard" ? FC_DEALS_V4 : FC_V9_BANKS[level];
  return level === "normal" ? FC_DEALS_V4 : FC_LEVEL_BANKS_V6[level];
}

const FC_V8_SPECS = new Map<FcPlayLevel, StdSpec>();
export function fcV8Spec(level: FcPlayLevel): StdSpec {
  let spec = FC_V8_SPECS.get(level);
  if (!spec) {
    const cards = 4 * FC_V8_TABLE[level].topRank;
    spec = {
      field: "freecellRev",
      rev: FC_REV_COSTS,
      parts: [
        { key: "core", label: "Cards home", max: FC_V8_HOME_MAX, of: cards, how: `every card home scores; all ${cards} for all of it` },
        { key: "efficiency", label: "Efficiency", max: FC_V8_EFFICIENCY_MAX, of: 1, how: "for a finish: all of it in the deal’s fewest moves (par) or under, falling to nothing at one and a half times par" },
        { key: "speed", label: "Speed", max: FC_V8_SPEED_MAX, of: 1, how: `for a finish: all of it within ${FC_V8_SPEED_FULL_S[level]} s, falling to nothing at the buzzer` },
      ],
    };
    FC_V8_SPECS.set(level, spec);
  }
  return spec;
}
export const FC_STD_SPEC_V8: StdSpec = fcV8Spec("normal");

const FC_V9_SPECS = new Map<FcPlayLevel, StdSpec>();
export function fcV9Spec(level: FcPlayLevel): StdSpec {
  let spec = FC_V9_SPECS.get(level);
  if (!spec) {
    const cards = 4 * FC_V9_TABLE[level].topRank;
    const [full, none] = FC_V9_SPEED_S[level];
    spec = {
      field: "freecellRev",
      rev: FC_REV_REACH,
      parts: [
        { key: "core", label: "Cards home", max: FC_V9_HOME_MAX, of: cards, how: `every card home scores; all ${cards} for all of it` },
        { key: "efficiency", label: "Efficiency", max: FC_V9_EFFICIENCY_MAX, of: 1, how: "for a finish: all of it in up to a quarter more moves than the deal’s par, falling to nothing at one and a half times par" },
        { key: "speed", label: "Speed", max: FC_V9_SPEED_MAX, of: 1, how: `for a finish: all of it within ${full} s, falling to nothing at ${none} s` },
      ],
    };
    FC_V9_SPECS.set(level, spec);
  }
  return spec;
}
export const FC_STD_SPEC_V9: StdSpec = fcV9Spec("normal");

function fcV9Parts(state: FcState): StdPart[] {
  const level = fcV8LevelOf(state);
  const spec = fcV9Spec(level);
  const home = fcHomeCount(state);
  const cards = fcCardsOf(state);
  const done = state.ended === 1;
  const [full, none] = FC_V9_SPEED_S[level];
  // In quarters of par, so a quarter over it is a whole number.
  const efficiency = done ? stdSpeedInt(FC_V9_EFFICIENCY_MAX, 4 * state.moves, 5 * state.par, 6 * state.par) : 0;
  const speed = done ? stdSpeedInt(FC_V9_SPEED_MAX, state.finishTick, full * 60, none * 60) : 0;
  return [
    stdPart(spec, "core", stdLine(FC_V9_HOME_MAX, home, cards), `${home} of ${cards} home`),
    stdPart(spec, "efficiency", efficiency, done ? `${state.moves} moves, par ${state.par}` : "not finished"),
    stdPart(spec, "speed", speed, done ? `finished in ${(state.finishTick / 60).toFixed(1)} s` : "not finished"),
  ];
}

function fcV8Parts(state: FcState): StdPart[] {
  const level = fcV8LevelOf(state);
  const spec = fcV8Spec(level);
  const home = fcHomeCount(state);
  const cards = fcCardsOf(state);
  const done = state.ended === 1;
  // In halves of par, so one and a half times par is a whole number.
  const efficiency = done ? stdSpeedInt(FC_V8_EFFICIENCY_MAX, 2 * state.moves, 2 * state.par, 3 * state.par) : 0;
  const speed = done ? stdSpeedInt(FC_V8_SPEED_MAX, state.finishTick, FC_V8_SPEED_FULL_S[level] * 60, FC_RUN_TICKS) : 0;
  return [
    stdPart(spec, "core", stdLine(FC_V8_HOME_MAX, home, cards), `${home} of ${cards} home`),
    stdPart(spec, "efficiency", efficiency, done ? `${state.moves} moves, par ${state.par}` : "not finished"),
    stdPart(spec, "speed", speed, done ? `finished in ${(state.finishTick / 60).toFixed(1)} s` : "not finished"),
  ];
}

/** A freecellRev 8 (or 9) state from a deal seed and par. */
export function fcV8InitFrom(level: FcPlayLevel, dealSeed: number, par: number, deal = 0, rev: number = FC_REV_COSTS): FcState {
  const { topRank, cells } = fcPlayTable(rev)[level];
  const state: FcState = {
    ...fcInitFrom(dealSeed, par, deal, rev, topRank, cells), cards: 4 * topRank,
    hist: [], undos: 0, resets: 0, note: 0, noteNeed: 0, noteCells: 0, noteTick: 0,
  };
  return { ...state, start: fcPack(state) };
}

const V8_GAMES = new Map<string, ArcadeGame<FcState, ArcadeInputEvent | null>>();
export function freecellV8Game(level: string | null | undefined, rev: number = FC_REV_COSTS): ArcadeGame<FcState, ArcadeInputEvent | null> {
  const name = fcPlayLevelOf(level);
  const key = `${rev}:${name}`;
  let g = V8_GAMES.get(key);
  if (!g) {
    g = {
      ...freecellGameV2,
      init: (seed) => {
        const bank = fcV8Bank(name, rev);
        const index = ((Math.trunc(seed) % bank.length) + bank.length) % bank.length;
        return fcV8InitFrom(name, bank[index]![0], bank[index]![1], index, rev);
      },
      inputRanges: [
        inputRange(FC_INPUT_TAP, [0, 13], [0, 51]),
        inputRange(FC_INPUT_MOVE, [0, 13], [0, 51], [0, 13]),
        inputRange(FC_INPUT_UNDO),
        inputRange(FC_INPUT_RESET),
      ],
    };
    V8_GAMES.set(key, g);
  }
  return g;
}

/** What moving `count` cards at once needs now: the free cells it takes and those there are (null for a single card). Display only. */
export function fcStorage(state: FcState, count: number): { need: number; free: number } | null {
  if (count < 2) return null;
  const free = state.cells.filter((c) => c === NO_CARD).length;
  const empty = state.cols.filter((c) => c.length === 0).length;
  return { need: Math.ceil(count / (1 << empty)) - 1, free };
}

/** The storage preview's words while a run is held (freecellRev 8). */
export function fcStorageText(state: FcState, count: number): string {
  const s = fcStorage(state, count);
  if (!s) return "";
  return s.need <= 0 ? `${count} cards: no free cell needed` : `${count} cards need ${s.need} free cell${s.need === 1 ? "" : "s"}: you have ${s.free}`;
}

/** The game a puzzle plays: its level's (a level deal) or its revision's (Normal). */
export function freecellGameAt(rev: number | null | undefined, level: string | null | undefined): ArcadeGame<FcState, ArcadeInputEvent | null> {
  if (isFcCosts(rev)) return freecellV8Game(level, rev!);
  return level === "easy" || level === "hard" || level === "expert" ? freecellLevelGame(level, rev ?? null) : freecellGameFor(rev);
}
