/**
 * Minesweeper (`minesweeper`, Cards & Board, 30 Oct 2026; docs/arcade-standard/minesweeper.md): a 10 × 16 board with
 * 25 mines, played for 90 s on the deterministic arcade engine.
 *
 * The board is built in the sim from the room seed (`minesBoard`): a seeded start square in the middle of the board,
 * no mine on it or its eight neighbours (so the opening is revealed for you as a cascade), and the 25 mines placed
 * from the seed until the logic solver (`minesSolve`: single-square counts, overlapping pairs of counts and the mine
 * total, never a guess) clears every safe square from that opening (and the opening is 20–60 squares). Every board a seed deals is therefore solvable by
 * logic alone; everyone in a room plays the identical board and nothing random happens after the deal.
 *
 * Inputs (one a tick, kind MINES_INPUT_TAP): `a` the square, `b` 0 = reveal, 1 = flag. Revealing a mine costs 5,
 * marks it and play goes on; tapping a revealed number whose flags are all placed reveals its other neighbours (in
 * either mode). The run ends when every safe square is revealed or the 90 s are up.
 *
 * Score (the arcade scoring standard, `minesRev` 1): Safe squares 150 (a straight line on the safe squares you
 * revealed beyond the opening), No mines hit 20 (on the same line, only while no mine has been hit), Speed 30
 * (board cleared only: full by MINES_SPEED_FULL_TICKS, 0 at the buzzer); −5 a mine hit. Together 200.
 *
 * Integer maths only; the state is never mutated (arrays are copied when a move changes them).
 */
import { type ArcadeGame, type ArcadeInputEvent, type CanvasSize, inputRange, type InputRange, rngBelow, rngStep, rngValue, TICKS_PER_SECOND } from "./engine";
import { stdFinal, stdLine, stdPart, stdSpeed, stdBandParts, type StdPart, type StdSpec } from "./arcadeStandard";
import { bandCurve, type BandParts } from "./scoreBands";

/* ================================ Board ================================ */

export const MINES_COLS = 10;
export const MINES_ROWS = 16;
export const MINES_CELLS = MINES_COLS * MINES_ROWS;
export const MINES_COUNT = 25;
export const MINES_SAFE = MINES_CELLS - MINES_COUNT;

export const MINES_RUN_SECONDS = 90;
export const MINES_RUN_TICKS = MINES_RUN_SECONDS * TICKS_PER_SECOND;

/** The one revision so far (the arcade scoring standard from the start). */
export const MINES_REV_STD = 1;
/**
 * minesRev 2 (13 Nov 2026, Joe's decision): Minefield as a Logic game with 20 mines (12.5 % of the board, rev 1's
 * 25 were 15.6 %): the same 10 × 16 board, opening rule, logic-only proof and parts; every rev-1 round replays and
 * scores exactly as before (each count and line below is per revision).
 */
export const MINES_REV_LOGIC = 2;
/** Mines per revision (rev 1's 25, rev 2's 20). */
export const MINES_COUNT_V2 = 20;
export function minesCountFor(rev: number | null | undefined): number {
  return minesGeoFor(rev).count;
}
/** Safe squares on a revision's board. */
export function minesSafeFor(rev: number | null | undefined): number {
  const g = minesGeoFor(rev);
  return g.cells - g.count;
}

/**
 * The Logic overhaul's levels (15 Nov 2026; docs/arcade-standard/minesweeper.md "Levels"; Joe: "too-hard games: today's
 * becomes Hard"). minesRev 2, today's 20-mine board, is Hard exactly (dealt with the deal's `level: "hard"`); each other
 * level is its own revision, so the board's geometry and clock follow the stamp alone:
 *
 *   minesRev 3, Normal: 10 × 16, 16 mines (10 %), opening 20–60, 90 s.
 *   minesRev 4, Easy: 8 × 12, 9 mines, opening 25–40, 90 s.
 *   minesRev 5, Expert: 12 × 18, 30 mines, opening 10–20, 120 s (12 wide, not 10 × 22: the board is height-bound on a
 *   phone, so twelve columns keep the squares larger).
 *
 * Every board is dealt by the same rule as rev 2 (the logic solver clears it from the opening, never a guess).
 */
export const MINES_REV_NORMAL = 3;
export const MINES_REV_EASY = 4;
export const MINES_REV_EXPERT = 5;
/**
 * D4 (22 Nov 2026; docs/polish-plan-final/difficulty-spec.md, Joe's answer of 20 Nov: Expert back to 10 × 16 with 40
 * mines): the ladder is the mine count on Normal's own board (9, 16, 26, 40), the free opening shrinking as it climbs.
 *
 *   minesRev 6, Hard: 10 × 16, 26 mines, opening 12–24, 90 s.
 *   minesRev 7, Expert: 10 × 16, 40 mines, opening 6–12, 105 s (squares stay 36 px; rev 5's 12 × 18 drew about 31).
 *
 * Each is its own revision, so stored minesRev 2 and 5 rounds replay and score exactly as dealt.
 */
export const MINES_REV_HARD_D4 = 6;
export const MINES_REV_EXPERT_D4 = 7;
/**
 * 22 Dec 2026 (docs/gameplay/games/minesweeper.md): the four levels' boards, clocks and "full by" times unchanged, on a new
 * score. A cleared board pays 150, Speed 30 and Accuracy 20 less 5 a mine hit, and a hit costs nothing else. An uncleared one
 * pays up to 120 for the share of safe squares opened beyond the opening and up to 10 for opening them early, less 5 a mine
 * hit, never over 130. Each level is its own revision: minesRev 8 Easy, 9 Normal, 10 Hard, 11 Expert.
 */
export const MINES_REV_EASY_ACC = 8;
export const MINES_REV_NORMAL_ACC = 9;
export const MINES_REV_HARD_ACC = 10;
export const MINES_REV_EXPERT_ACC = 11;
/** True for the revisions scored on accuracy. */
export const minesOnAccuracy = (rev: number | null | undefined): boolean => (rev ?? MINES_REV_STD) >= MINES_REV_EASY_ACC;
/** The revision that keeps an older level's board on the new score. */
export const MINES_ACC_OF: Readonly<Record<number, number>> = {
  [MINES_REV_EASY]: MINES_REV_EASY_ACC,
  [MINES_REV_NORMAL]: MINES_REV_NORMAL_ACC,
  [MINES_REV_HARD_D4]: MINES_REV_HARD_ACC,
  [MINES_REV_EXPERT_D4]: MINES_REV_EXPERT_ACC,
};

/**
 * The blast (2 Jan 2027, docs/ranked-review-jan2: tapping every square, mines and all, scored 180 on every level). A mine now
 * locks the whole board for MINES_LOCK_TICKS (every tap in that time does nothing) and takes MINES_BLAST_COST points with no
 * floor, cleared or not: a clear pays 150 + 20 + Speed less 15 a mine. Boards, openings and proofs are the accuracy score's, but Easy has 11 mines (with 9, lucky
 * tapping still paid now and then) and Expert 35 (40 left a good player no finish).
 * Each level is its own revision: minesRev 12 Easy, 13 Normal, 14 Hard, 15 Expert; every older round replays as it was played.
 */
export const MINES_REV_EASY_BLAST = 12;
export const MINES_REV_NORMAL_BLAST = 13;
export const MINES_REV_HARD_BLAST = 14;
export const MINES_REV_EXPERT_BLAST = 15;
/** True for the revisions whose mines lock the board and cost 15. */
export const minesBlasts = (rev: number | null | undefined): boolean => (rev ?? MINES_REV_STD) >= MINES_REV_EASY_BLAST;
/** The blast's revision for a level dealt on the accuracy score. */
export const MINES_BLAST_OF: Readonly<Record<number, number>> = {
  [MINES_REV_EASY_ACC]: MINES_REV_EASY_BLAST,
  [MINES_REV_NORMAL_ACC]: MINES_REV_NORMAL_BLAST,
  [MINES_REV_HARD_ACC]: MINES_REV_HARD_BLAST,
  [MINES_REV_EXPERT_ACC]: MINES_REV_EXPERT_BLAST,
};
export const MINES_LOCK_SECONDS = 3;
export const MINES_LOCK_TICKS = MINES_LOCK_SECONDS * TICKS_PER_SECOND;
export const MINES_BLAST_COST = 15;

export interface MinesGeo {
  rev: number;
  cols: number;
  rows: number;
  cells: number;
  count: number;
  openMin: number;
  openMax: number;
  runTicks: number;
  speedFullTicks: number;
  worldW: number;
  worldH: number;
  boardX: number;
  boardY: number;
  boardW: number;
  boardH: number;
}

function geo(rev: number, cols: number, rows: number, count: number, openMin: number, openMax: number, seconds: number, fullS: number): MinesGeo {
  const boardW = cols * 36;
  const boardH = rows * 36;
  const worldW = Math.max(380, boardW + 20);
  const boardY = 44 + 8;
  return {
    rev,
    cols,
    rows,
    cells: cols * rows,
    count,
    openMin,
    openMax,
    runTicks: seconds * TICKS_PER_SECOND,
    speedFullTicks: fullS * TICKS_PER_SECOND,
    worldW,
    worldH: boardY + boardH + 8 + 8,
    boardX: Math.round((worldW - boardW) / 2),
    boardY,
    boardW,
    boardH,
  };
}

/** "Full by" times for the levels' speed parts: the near-perfect bots' median clear (docs/arcade-standard/minesweeper.md). */
export const MINES_SPEED_FULL_S_V3 = 37;
export const MINES_SPEED_FULL_S_EASY = 22;
export const MINES_SPEED_FULL_S_EXPERT = 50;
/** D4's Hard and Expert "full by" times, set from the elite's clears under the human limits (scripts/pattern-logic-human-tune.ts). */
export const MINES_SPEED_FULL_S_HARD_D4 = 49;
export const MINES_SPEED_FULL_S_EXPERT_D4 = 69;

const GEOS: Readonly<Record<number, MinesGeo>> = {
  1: geo(1, 10, 16, 25, 20, 60, 90, 50),
  2: geo(2, 10, 16, 20, 20, 60, 90, 37),
  3: geo(3, 10, 16, 16, 20, 60, 90, MINES_SPEED_FULL_S_V3),
  4: geo(4, 8, 12, 9, 25, 40, 90, MINES_SPEED_FULL_S_EASY),
  5: geo(5, 12, 18, 34, 8, 16, 120, MINES_SPEED_FULL_S_EXPERT),
  6: geo(6, 10, 16, 26, 12, 24, 90, MINES_SPEED_FULL_S_HARD_D4),
  7: geo(7, 10, 16, 40, 6, 12, 105, MINES_SPEED_FULL_S_EXPERT_D4),
  // The accuracy score's revisions; their "full by" times are trial values.
  8: geo(8, 8, 12, 9, 25, 40, 90, MINES_SPEED_FULL_S_EASY),
  9: geo(9, 10, 16, 16, 20, 60, 90, MINES_SPEED_FULL_S_V3),
  10: geo(10, 10, 16, 26, 12, 24, 90, MINES_SPEED_FULL_S_HARD_D4),
  11: geo(11, 10, 16, 40, 6, 12, 105, MINES_SPEED_FULL_S_EXPERT_D4),
  // The blast's revisions: clocks and "full by" times set from a beginner's, a good player's and a master's own clears
  // (docs/design/difficulty/puzzle-levels-jan-2027.md).
  12: geo(12, 8, 12, 11, 25, 40, 65, 21),
  13: geo(13, 10, 16, 16, 20, 60, 70, 29),
  14: geo(14, 10, 16, 26, 12, 24, 95, 56),
  15: geo(15, 10, 16, 35, 6, 12, 110, 72),
};

/** A revision's board (a stamp no server dealt reads as rev 1's). */
export function minesGeoFor(rev: number | null | undefined): MinesGeo {
  return GEOS[rev ?? MINES_REV_STD] ?? GEOS[MINES_REV_STD]!;
}

/** Every revision whose rules this file knows (the reveal's parts and the checks walk them). */
export const MINES_REVS: readonly number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];

/* ================================ World ================================ */

/**
 * World units: a 36 px square, the board in a metal frame under a 44 px HUD row. 380 wide with an 8 px frame and 8 px
 * under it since 3 Nov 2026 (390, 12 and 18 until then; display only: the sim never reads the world's size, taps reach
 * it as squares), so the board, at the largest scale that fits the play screen's width, grows into the gap above the
 * Reveal / Flag buttons.
 */
export const MINES_WORLD_W = 380;
export const MINES_CELL = 36;
export const MINES_BOARD_W = MINES_COLS * MINES_CELL;
export const MINES_BOARD_H = MINES_ROWS * MINES_CELL;
export const MINES_BOARD_X = Math.round((MINES_WORLD_W - MINES_BOARD_W) / 2);
export const MINES_HUD_H = 44;
export const MINES_FRAME = 8;
export const MINES_BOARD_Y = MINES_HUD_H + MINES_FRAME;
/** The world ends 8 px below the frame (the hex background runs on), so the frame never lines the world's edge. */
export const MINES_WORLD_H = MINES_BOARD_Y + MINES_BOARD_H + MINES_FRAME + 8;

/** The square under a world point, or −1 off the board (`g`: the revision's board; rev 1's when left out). */
export function minesCellAt(x: number, y: number, g: MinesGeo = minesGeoFor(1)): number {
  const col = Math.floor((x - g.boardX) / MINES_CELL);
  const row = Math.floor((y - g.boardY) / MINES_CELL);
  if (col < 0 || col >= g.cols || row < 0 || row >= g.rows) return -1;
  return row * g.cols + col;
}

export function minesCellX(cell: number, g: MinesGeo = minesGeoFor(1)): number {
  return g.boardX + (cell % g.cols) * MINES_CELL;
}

export function minesCellY(cell: number, g: MinesGeo = minesGeoFor(1)): number {
  return g.boardY + Math.floor(cell / g.cols) * MINES_CELL;
}

/* ================================ Inputs ================================ */

export const MINES_INPUT_TAP = 1;
export const MINES_MODE_REVEAL = 0;
export const MINES_MODE_FLAG = 1;
export const MINES_INPUT_RANGES: readonly InputRange[] = [inputRange(MINES_INPUT_TAP, [0, MINES_CELLS - 1], [0, 1])];
/** A revision's input ranges (its own square count). */
export function minesInputRangesFor(rev: number | null | undefined): readonly InputRange[] {
  const g = minesGeoFor(rev);
  return g.cells === MINES_CELLS ? MINES_INPUT_RANGES : [inputRange(MINES_INPUT_TAP, [0, g.cells - 1], [0, 1])];
}

/* ================================ Neighbours ================================ */

type Nbrs = readonly (readonly number[])[];
const NBR_TABLES = new Map<string, Nbrs>();
/** Each square's neighbours on a cols × rows board (cached per size). */
function nbrsOf(cols: number, rows: number): Nbrs {
  const id = `${cols}x${rows}`;
  const hit = NBR_TABLES.get(id);
  if (hit) return hit;
  const table = Array.from({ length: cols * rows }, (_, cell) => {
    const row = Math.floor(cell / cols);
    const col = cell % cols;
    const out: number[] = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const r = row + dr;
        const c = col + dc;
        if (r >= 0 && r < rows && c >= 0 && c < cols) out.push(r * cols + c);
      }
    }
    return out;
  });
  NBR_TABLES.set(id, table);
  return table;
}
const NEIGHBOURS: Nbrs = nbrsOf(MINES_COLS, MINES_ROWS);
const nbrsFor = (g: MinesGeo): Nbrs => (g.cols === MINES_COLS && g.rows === MINES_ROWS ? NEIGHBOURS : nbrsOf(g.cols, g.rows));

export function minesNeighbours(cell: number, g: MinesGeo = minesGeoFor(1)): readonly number[] {
  return nbrsFor(g)[cell] ?? [];
}

/** Each square's count of neighbouring mines (9 on a mine itself). */
export function minesNumbers(mines: readonly number[], g: MinesGeo = minesGeoFor(1)): number[] {
  const nb = nbrsFor(g);
  const nums = new Array<number>(g.cells).fill(0);
  for (let cell = 0; cell < g.cells; cell++) {
    if (mines[cell]) {
      nums[cell] = 9;
      continue;
    }
    let n = 0;
    for (const x of nb[cell]!) n += mines[x] ? 1 : 0;
    nums[cell] = n;
  }
  return nums;
}

/* ================================ Logic solver ================================ */

/** The squares a reveal of `cell` opens: the square, and the cascade through every 0 it reaches. */
function floodFrom(cell: number, nums: readonly number[], known: Uint8Array, out: number[], nbrs: Nbrs = NEIGHBOURS): void {
  const stack = [cell];
  while (stack.length > 0) {
    const c = stack.pop()!;
    if (known[c] !== 0) continue;
    known[c] = 1;
    out.push(c);
    if (nums[c] === 0) for (const nb of nbrs[c]!) if (known[nb] === 0) stack.push(nb);
  }
}

export interface MinesSolve {
  /** True when logic alone revealed every safe square from the opening. */
  solved: boolean;
  /** Safe squares revealed (the opening included). */
  revealed: number;
  /**
   * The order a logical player could reveal the board in, the opening's cascade first: each step the squares it
   * opened (a step's first square is the one tapped). The perfect bots and the checks play it.
   */
  steps: number[][];
}

/**
 * The logic solver: from the opening, reveals what the counts prove safe and marks what they prove mined, using
 * (1) a single count (all its mines found → the rest are safe; as many hidden as mines left → all mines),
 * (2) two overlapping counts (the difference of their mines left equals the hidden squares only one of them sees →
 * those are mines and the other's own squares safe) and (3) the mine total (none left → all safe; as many hidden as
 * left → all mines). Never a guess. Deterministic (fixed scan order).
 */
export function minesSolve(mines: readonly number[], start: number, count: number = MINES_COUNT, g: MinesGeo = minesGeoFor(1)): MinesSolve {
  const NEIGHBOURS = nbrsFor(g);
  const MINES_CELLS = g.cells;
  const MINES_COLS = g.cols;
  const safe = MINES_CELLS - count;
  const nums = minesNumbers(mines, g);
  const known = new Uint8Array(MINES_CELLS); // 0 hidden, 1 safe (revealed), 2 mine (proved)
  const steps: number[][] = [];
  let revealed = 0;
  let minesKnown = 0;
  const reveal = (cell: number) => {
    if (known[cell] !== 0 || mines[cell]) return;
    const opened: number[] = [];
    floodFrom(cell, nums, known, opened, NEIGHBOURS);
    revealed += opened.length;
    steps.push(opened);
  };
  const mark = (cell: number) => {
    if (known[cell] !== 0) return;
    known[cell] = 2;
    minesKnown += 1;
  };
  reveal(start);
  const hiddenOf = (cell: number): number[] => NEIGHBOURS[cell]!.filter((nb) => known[nb] === 0);
  const leftOf = (cell: number): number => nums[cell]! - NEIGHBOURS[cell]!.filter((nb) => known[nb] === 2).length;
  for (let guard = 0; guard < 4 * MINES_CELLS && revealed < safe; guard++) {
    let progress = false;
    // (1) single counts.
    for (let cell = 0; cell < MINES_CELLS; cell++) {
      if (known[cell] !== 1 || nums[cell] === 0) continue;
      const hidden = hiddenOf(cell);
      if (hidden.length === 0) continue;
      const left = leftOf(cell);
      if (left === 0) {
        for (const h of hidden) reveal(h);
        progress = true;
      } else if (left === hidden.length) {
        for (const h of hidden) mark(h);
        progress = true;
      }
    }
    if (progress) continue;
    // (2) overlapping pairs of counts.
    const front: { cell: number; hidden: number[]; left: number }[] = [];
    for (let cell = 0; cell < MINES_CELLS; cell++) {
      if (known[cell] !== 1 || nums[cell] === 0) continue;
      const hidden = hiddenOf(cell);
      if (hidden.length > 0) front.push({ cell, hidden, left: leftOf(cell) });
    }
    for (let i = 0; i < front.length && !progress; i++) {
      const a = front[i]!;
      for (let j = 0; j < front.length && !progress; j++) {
        if (i === j) continue;
        const b = front[j]!;
        const ar = Math.floor(a.cell / MINES_COLS), ac = a.cell % MINES_COLS;
        const br = Math.floor(b.cell / MINES_COLS), bc = b.cell % MINES_COLS;
        if (Math.abs(ar - br) > 2 || Math.abs(ac - bc) > 2) continue;
        const onlyA = a.hidden.filter((h) => !b.hidden.includes(h));
        const onlyB = b.hidden.filter((h) => !a.hidden.includes(h));
        if (onlyA.length === a.hidden.length) continue; // no overlap
        if (onlyB.length > 0 && b.left - a.left === onlyB.length) {
          for (const h of onlyB) mark(h);
          for (const h of onlyA) reveal(h);
          progress = true;
        } else if (onlyA.length === 0 && onlyB.length > 0 && b.left === a.left) {
          for (const h of onlyB) reveal(h);
          progress = true;
        }
      }
    }
    if (progress) continue;
    // (3) the mine total.
    const hiddenAll: number[] = [];
    for (let cell = 0; cell < MINES_CELLS; cell++) if (known[cell] === 0) hiddenAll.push(cell);
    const minesLeft = count - minesKnown;
    if (minesLeft === 0) {
      for (const h of hiddenAll) reveal(h);
      progress = hiddenAll.length > 0;
    } else if (minesLeft === hiddenAll.length) {
      for (const h of hiddenAll) mark(h);
      progress = true;
    }
    if (!progress) break;
  }
  return { solved: revealed === safe, revealed, steps };
}

/* ================================ The deal ================================ */

/** Boards tried per seed before the fallback (the check finds the first solvable try well within this). */
export const MINES_MAX_TRIES = 600;
/** The opening a deal reveals for you, in safe squares: boards outside this range are dealt again, so rooms feel alike. */
export const MINES_OPENING_MIN = 20;
export const MINES_OPENING_MAX = 60;

/** The seed whose board stands in if a seed's tries all fail (never seen; minesweeper-check proves it solvable). */
export const MINES_FALLBACK_SEED = 1;

export interface MinesBoard {
  mines: number[];
  start: number;
  /** The try that gave the board (0-based), for the checks. */
  tries: number;
}

function mixSeed(seed: number): number {
  let x = (seed | 0) ^ 0x6d696e65;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return (x ^ (x >>> 16)) | 0;
}

function tryBoard(rng: number, count: number = MINES_COUNT, g: MinesGeo = minesGeoFor(1)): { rng: number; mines: number[]; start: number } {
  // The start square sits in the middle of the board: rows 5 … rows − 6, columns 2 … cols − 3 (rev 1's rule, per size).
  let r = rngBelow(rng, g.rows - 10);
  const row = 5 + r.value;
  r = rngBelow(r.state, g.cols - 4);
  const col = 2 + r.value;
  const start = row * g.cols + col;
  const banned = new Set<number>([start, ...nbrsFor(g)[start]!]);
  const pool: number[] = [];
  for (let cell = 0; cell < g.cells; cell++) if (!banned.has(cell)) pool.push(cell);
  const mines = new Array<number>(g.cells).fill(0);
  let state = r.state;
  for (let i = 0; i < count; i++) {
    const pick = rngBelow(state, pool.length - i);
    state = pick.state;
    const j = i + pick.value;
    const t = pool[i]!;
    pool[i] = pool[j]!;
    pool[j] = t;
    mines[pool[i]!] = 1;
  }
  return { rng: state, mines, start };
}

const BOARD_CACHE = new Map<number | string, MinesBoard>();

/**
 * The seed's board: the first try the logic solver clears (cached; the same on every device and the server). `rev`
 * picks the mine count (rev 1's boards are exactly as before; rev 2 runs the same tries with 20 mines).
 */
export function minesBoard(seed: number, rev: number = MINES_REV_STD): MinesBoard {
  const g = minesGeoFor(rev);
  const count = g.count;
  const cacheKey = count === MINES_COUNT ? seed : `${rev}:${seed}`;
  const hit = BOARD_CACHE.get(cacheKey);
  if (hit) return hit;
  let rng = mixSeed(seed);
  let found: MinesBoard | null = null;
  for (let tries = 0; tries < MINES_MAX_TRIES; tries++) {
    const t = tryBoard(rng, count, g);
    rng = rngStep(t.rng ^ rngValue(t.rng));
    const proof = minesSolve(t.mines, t.start, count, g);
    const opening = proof.steps[0]?.length ?? 0;
    if (proof.solved && opening >= g.openMin && opening <= g.openMax) {
      found = { mines: t.mines, start: t.start, tries };
      break;
    }
  }
  if (!found)
    found = seed === MINES_FALLBACK_SEED ? { ...tryBoard(mixSeed(seed), count, g), tries: -1 } : { ...minesBoard(MINES_FALLBACK_SEED, rev), tries: -1 };
  if (BOARD_CACHE.size > 64) BOARD_CACHE.clear();
  BOARD_CACHE.set(cacheKey, found);
  return found;
}

/* ================================ State ================================ */

/** A square as the player sees it. */
export const MINES_HIDDEN = 0;
export const MINES_OPEN = 1;
export const MINES_FLAG = 2;
/** A mine the player revealed (it cost 5 and stays shown). */
export const MINES_BOOM = 3;

export interface MinesState {
  rev: number;
  tick: number;
  seed: number;
  mines: readonly number[];
  nums: readonly number[];
  /** Each square: hidden, open, flagged or a revealed mine. */
  open: readonly number[];
  start: number;
  /** Safe squares open, and how many the opening revealed for you. */
  revealed: number;
  opening: number;
  hits: number;
  flags: number;
  /** Taps that opened at least one square, and chords played (counters for the reveal). */
  reveals: number;
  chords: number;
  /** The tick the last safe square opened (0 until cleared). */
  clearedTick: number;
  /** The last square that opened and when (the renderer's gold ripple on the last one), the last mine hit. */
  lastOpen: number;
  lastOpenTick: number;
  lastHit: number;
  lastHitTick: number;
  /** Any input at all (a run without input scores 0). */
  acted: number;
  /** The accuracy score only: the ticks left on the clock as each safe square opened, added up. */
  early?: number;
}

function initFor(seed: number, rev: number): MinesState {
  const board = minesBoard(seed, rev);
  const g = minesGeoFor(rev);
  const nums = minesNumbers(board.mines, g);
  const known = new Uint8Array(g.cells);
  const opened: number[] = [];
  floodFrom(board.start, nums, known, opened, nbrsFor(g));
  const open = new Array<number>(g.cells).fill(MINES_HIDDEN);
  for (const c of opened) open[c] = MINES_OPEN;
  return {
    rev,
    tick: 0,
    seed,
    mines: board.mines,
    nums,
    open,
    start: board.start,
    revealed: opened.length,
    opening: opened.length,
    hits: 0,
    flags: 0,
    reveals: 0,
    chords: 0,
    clearedTick: 0,
    lastOpen: -1,
    lastOpenTick: 0,
    lastHit: -1,
    lastHitTick: 0,
    acted: 0,
    ...(minesOnAccuracy(rev) ? { early: 0 } : {}),
  };
}

/** Opens `cell` on a copied board (a mine is marked and counted; a 0 cascades). Returns safe squares opened. */
function openSquare(s: MinesState, open: number[], cell: number, tick: number, out: { hits: number; last: number; hit: number }): number {
  if (open[cell] !== MINES_HIDDEN) return 0;
  if (s.mines[cell]) {
    open[cell] = MINES_BOOM;
    out.hits += 1;
    out.hit = cell;
    return 0;
  }
  let count = 0;
  const stack = [cell];
  while (stack.length > 0) {
    const c = stack.pop()!;
    if (open[c] !== MINES_HIDDEN || s.mines[c]) continue;
    open[c] = MINES_OPEN;
    count += 1;
    out.last = c;
    if (s.nums[c] === 0) for (const nb of nbrsFor(minesGeoFor(s.rev))[c]!) if (open[nb] === MINES_HIDDEN) stack.push(nb);
  }
  void tick;
  return count;
}

/** Flags and revealed mines round a square (what a chord counts). */
export function minesMarkedAround(open: readonly number[], cell: number, g: MinesGeo = minesGeoFor(1)): number {
  let n = 0;
  for (const nb of nbrsFor(g)[cell]!) if (open[nb] === MINES_FLAG || open[nb] === MINES_BOOM) n += 1;
  return n;
}

function applyTap(s: MinesState, cell: number, mode: number, tick: number): MinesState {
  const state = s.open[cell];
  if (state === MINES_OPEN) {
    // A chord: a revealed number whose flags (and revealed mines) are all placed opens its other neighbours.
    const n = s.nums[cell]!;
    const g = minesGeoFor(s.rev);
    if (n === 0 || minesMarkedAround(s.open, cell, g) !== n) return s;
    const hidden = nbrsFor(g)[cell]!.filter((nb) => s.open[nb] === MINES_HIDDEN);
    if (hidden.length === 0) return s;
    const open = s.open.slice();
    const out = { hits: 0, last: -1, hit: -1 };
    let count = 0;
    for (const nb of hidden) count += openSquare(s, open, nb, tick, out);
    return settle(s, open, count, out, tick, 1);
  }
  if (mode === MINES_MODE_FLAG) {
    if (state === MINES_HIDDEN || state === MINES_FLAG) {
      const open = s.open.slice();
      open[cell] = state === MINES_HIDDEN ? MINES_FLAG : MINES_HIDDEN;
      return { ...s, open, flags: s.flags + (state === MINES_HIDDEN ? 1 : -1) };
    }
    return s;
  }
  if (state !== MINES_HIDDEN) return s; // a flag protects its square from a reveal tap
  const open = s.open.slice();
  const out = { hits: 0, last: -1, hit: -1 };
  const count = openSquare(s, open, cell, tick, out);
  return settle(s, open, count, out, tick, 0);
}

function settle(s: MinesState, open: number[], count: number, out: { hits: number; last: number; hit: number }, tick: number, chord: number): MinesState {
  const revealed = s.revealed + count;
  return {
    ...s,
    open,
    revealed,
    hits: s.hits + out.hits,
    reveals: s.reveals + (count > 0 && !chord ? 1 : 0),
    chords: s.chords + chord,
    clearedTick: revealed >= minesSafeFor(s.rev) && s.clearedTick === 0 ? tick : s.clearedTick,
    lastOpen: out.last >= 0 ? out.last : s.lastOpen,
    lastOpenTick: out.last >= 0 ? tick : s.lastOpenTick,
    lastHit: out.hit >= 0 ? out.hit : s.lastHit,
    lastHitTick: out.hit >= 0 ? tick : s.lastHitTick,
    ...(s.early === undefined ? {} : { early: s.early + count * (minesGeoFor(s.rev).runTicks - tick) }),
  };
}

/** Ticks the blast still locks the board at `tick` (0 before minesRev 12, and when no mine was hit lately). */
export function minesLockLeft(s: Pick<MinesState, "rev" | "hits" | "lastHitTick">, tick: number): number {
  return minesBlasts(s.rev) && s.hits > 0 ? Math.max(0, s.lastHitTick + MINES_LOCK_TICKS - tick) : 0;
}

function step(s: MinesState, input: ArcadeInputEvent | null): MinesState {
  if (isOver(s)) return s;
  const tick = s.tick + 1;
  let next: MinesState = s;
  if (input && input.k === MINES_INPUT_TAP) {
    const cell = input.a;
    if (minesLockLeft(s, tick) > 0) {
      // The blast has the board: the tap does nothing.
    } else if (cell >= 0 && cell < minesGeoFor(s.rev).cells) next = applyTap(s, cell, input.b === MINES_MODE_FLAG ? MINES_MODE_FLAG : MINES_MODE_REVEAL, tick);
    if (!next.acted) next = { ...next, acted: 1 };
  }
  return next === s ? { ...s, tick } : { ...next, tick };
}

export function minesCleared(s: Pick<MinesState, "revealed"> & { rev?: number }): boolean {
  return s.revealed >= minesSafeFor(s.rev);
}

function isOver(s: MinesState): boolean {
  return minesCleared(s) || s.tick >= minesGeoFor(s.rev).runTicks;
}

/* ================================ Score ================================ */

export const MINES_CORE_MAX = 150;
export const MINES_CLEAN_MAX = 20;
export const MINES_SPEED_MAX = 30;
export const MINES_HIT_COST = 5;
/** The accuracy score's uncleared board (trial values): for the share opened, for opening early, and the most both can pay. */
export const MINES_SHARE_MAX = 120;
export const MINES_EARLY_MAX = 10;
export const MINES_UNCLEARED_MAX = 130;
/**
 * Speed is full for a board cleared within this many seconds and falls in a straight line to 0 at the buzzer. Set
 * from the near-perfect skill-band level's median clear time on the tuning seeds (docs/arcade-standard/minesweeper.md).
 */
export const MINES_SPEED_FULL_S = 50;
export const MINES_SPEED_FULL_TICKS = MINES_SPEED_FULL_S * TICKS_PER_SECOND;
/** minesRev 2's "full by" time: the near-perfect level's median clear on rev 2's tuning seeds (minesweeper.md). */
export const MINES_SPEED_FULL_S_V2 = 37;
export const MINES_SPEED_FULL_TICKS_V2 = MINES_SPEED_FULL_S_V2 * TICKS_PER_SECOND;
export function minesSpeedFullTicksFor(rev: number | null | undefined): number {
  return minesGeoFor(rev).speedFullTicks;
}

/** The core's straight line for the help and LIVE_BANDS, in per mille of the safe squares beyond the opening (150 at all). */
export const MINES_V1_BAND_CURVE = bandCurve([0, 1000], [0, MINES_CORE_MAX]);

export const MINES_STD_SPEC: StdSpec = {
  field: "minesRev",
  rev: MINES_REV_STD,
  parts: [
    { key: "core", label: "Safe squares", max: MINES_CORE_MAX, item: "safe square", how: "uncover the safe squares beyond the opening, each worth the same" },
    { key: "clean", label: "No mines hit", max: MINES_CLEAN_MAX, how: "the same again for each safe square, all of it lost on your first mine" },
    { key: "speed", label: "Speed", max: MINES_SPEED_MAX, how: `clear the board within ${MINES_SPEED_FULL_S} s for all of it, falling to 0 at the buzzer` },
  ],
};

/** minesRev 2's spec: rev 1's parts, its own revision and "full by" time. */
export const MINES_STD_SPEC_V2: StdSpec = {
  field: "minesRev",
  rev: MINES_REV_LOGIC,
  parts: [
    MINES_STD_SPEC.parts[0]!,
    MINES_STD_SPEC.parts[1]!,
    { key: "speed", label: "Speed", max: MINES_SPEED_MAX, how: `clear the board within ${MINES_SPEED_FULL_S_V2} s for all of it, falling to 0 at the buzzer` },
  ],
};
/** The levels' specs (minesRev 3–5): rev 1's parts, each its own revision and "full by" time. */
function levelSpec(rev: number): StdSpec {
  const g = minesGeoFor(rev);
  return {
    field: "minesRev",
    rev,
    parts: [
      MINES_STD_SPEC.parts[0]!,
      MINES_STD_SPEC.parts[1]!,
      { key: "speed", label: "Speed", max: MINES_SPEED_MAX, how: `clear the board within ${g.speedFullTicks / TICKS_PER_SECOND} s for all of it, falling to 0 at the buzzer` },
    ],
  };
}
export const MINES_STD_SPEC_V3 = levelSpec(MINES_REV_NORMAL);
export const MINES_STD_SPEC_EASY = levelSpec(MINES_REV_EASY);
export const MINES_STD_SPEC_EXPERT = levelSpec(MINES_REV_EXPERT);
export const MINES_STD_SPEC_HARD_D4 = levelSpec(MINES_REV_HARD_D4);
export const MINES_STD_SPEC_EXPERT_D4 = levelSpec(MINES_REV_EXPERT_D4);
const ACC_SPECS = new Map([...Object.values(MINES_ACC_OF), ...Object.values(MINES_BLAST_OF)].map((rev) => [rev, accuracySpec(rev)]));
function accuracySpec(rev: number): StdSpec {
  if (minesBlasts(rev))
    return {
      field: "minesRev",
      rev,
      parts: [
        { key: "core", label: "Safe squares", max: MINES_CORE_MAX, item: "safe square", how: "reveal every safe square before time runs out" },
        { key: "clean", label: "Accuracy", max: MINES_CLEAN_MAX, how: `${MINES_BLAST_COST} less for each mine hit on a cleared board, and past 20 it comes off the rest` },
        { key: "speed", label: "Speed", max: MINES_SPEED_MAX, how: `clear the board within ${accuracyFullS(MINES_REV_NORMAL_BLAST)} s for all of it, falling to 0 at the buzzer (Easy ${accuracyFullS(MINES_REV_EASY_BLAST)} s, Hard ${accuracyFullS(MINES_REV_HARD_BLAST)} s, Expert ${accuracyFullS(MINES_REV_EXPERT_BLAST)} s)` },
      ],
    };
  return {
    field: "minesRev",
    rev,
    parts: [
      { key: "core", label: "Safe squares", max: MINES_CORE_MAX, item: "safe square", how: "reveal every safe square before time runs out" },
      { key: "clean", label: "Accuracy", max: MINES_CLEAN_MAX, how: `${MINES_HIT_COST} less for each mine hit on a cleared board` },
      { key: "speed", label: "Speed", max: MINES_SPEED_MAX, how: `clear the board within ${accuracyFullS(MINES_REV_NORMAL_ACC)} s for all of it, falling to 0 at the buzzer (Easy ${accuracyFullS(MINES_REV_EASY_ACC)} s, Hard ${accuracyFullS(MINES_REV_HARD_ACC)} s, Expert ${accuracyFullS(MINES_REV_EXPERT_ACC)} s)` },
    ],
  };
}
/** A level's "full by" time in seconds. */
function accuracyFullS(rev: number): number {
  return minesGeoFor(rev).speedFullTicks / TICKS_PER_SECOND;
}
export const MINES_STD_SPEC_ACC = ACC_SPECS.get(MINES_REV_NORMAL_ACC)!;
export const MINES_STD_SPEC_BLAST = ACC_SPECS.get(MINES_REV_NORMAL_BLAST)!;

export function minesStdSpecFor(rev: number | null | undefined): StdSpec {
  const accuracy = ACC_SPECS.get(minesGeoFor(rev).rev);
  if (accuracy) return accuracy;
  switch (minesGeoFor(rev).rev) {
    case MINES_REV_LOGIC:
      return MINES_STD_SPEC_V2;
    case MINES_REV_NORMAL:
      return MINES_STD_SPEC_V3;
    case MINES_REV_EASY:
      return MINES_STD_SPEC_EASY;
    case MINES_REV_EXPERT:
      return MINES_STD_SPEC_EXPERT;
    case MINES_REV_HARD_D4:
      return MINES_STD_SPEC_HARD_D4;
    case MINES_REV_EXPERT_D4:
      return MINES_STD_SPEC_EXPERT_D4;
    default:
      return MINES_STD_SPEC;
  }
}

/** The safe squares the player must reveal (beyond the opening), and how many they have. */
export function minesProgress(s: Pick<MinesState, "revealed" | "opening"> & { rev?: number }): { got: number; of: number } {
  return { got: Math.max(0, s.revealed - s.opening), of: Math.max(1, minesSafeFor(s.rev) - s.opening) };
}

export function minesParts(s: MinesState): { core: number; clean: number; speed: number; penalty: number; total: number } {
  const { got, of } = minesProgress(s);
  if (minesOnAccuracy(s.rev)) {
    if (!minesCleared(s)) {
      const early = Math.floor((MINES_EARLY_MAX * (s.early ?? 0)) / (of * minesGeoFor(s.rev).runTicks));
      const core = Math.min(MINES_UNCLEARED_MAX, stdLine(MINES_SHARE_MAX, got, of) + early);
      const penalty = (minesBlasts(s.rev) ? MINES_BLAST_COST : MINES_HIT_COST) * s.hits;
      return { core, clean: 0, speed: 0, penalty, total: core - penalty };
    }
    if (minesBlasts(s.rev)) {
      const speed = stdSpeed(MINES_SPEED_MAX, s.clearedTick, minesSpeedFullTicksFor(s.rev), minesGeoFor(s.rev).runTicks);
      // 15 a mine off the Accuracy 20 first, then off the rest of the score, with no floor.
      const cost = MINES_BLAST_COST * s.hits;
      const clean = Math.max(0, MINES_CLEAN_MAX - cost);
      const penalty = cost - (MINES_CLEAN_MAX - clean);
      return { core: MINES_CORE_MAX, clean, speed, penalty, total: MINES_CORE_MAX + clean + speed - penalty };
    }
    const clean = Math.max(0, MINES_CLEAN_MAX - MINES_HIT_COST * s.hits);
    const speed = s.clearedTick > 0 ? stdSpeed(MINES_SPEED_MAX, s.clearedTick, minesSpeedFullTicksFor(s.rev), minesGeoFor(s.rev).runTicks) : 0;
    return { core: MINES_CORE_MAX, clean, speed, penalty: 0, total: MINES_CORE_MAX + clean + speed };
  }
  const core = stdLine(MINES_CORE_MAX, got, of);
  const clean = s.hits === 0 ? stdLine(MINES_CLEAN_MAX, got, of) : 0;
  const speed = minesCleared(s) && s.clearedTick > 0 ? stdSpeed(MINES_SPEED_MAX, s.clearedTick, minesSpeedFullTicksFor(s.rev), minesGeoFor(s.rev).runTicks) : 0;
  const penalty = MINES_HIT_COST * s.hits;
  return { core, clean, speed, penalty, total: core + clean + speed - penalty };
}

export function minesScore(s: MinesState): number {
  return stdFinal(minesParts(s).total, Boolean(s.acted));
}

const secs = (ticks: number) => `${(ticks / TICKS_PER_SECOND).toFixed(1)} s`;

/** The standard's parts list (the reveal's lines and arcade-standard-check). */
export function minesStdParts(state: unknown): StdPart[] | null {
  const s = state as Partial<MinesState> | null;
  if (!s || typeof s.rev !== "number" || !MINES_REVS.includes(s.rev) || !Array.isArray(s.open)) return null;
  const st = s as MinesState;
  const p = minesParts(st);
  const { got, of } = minesProgress(st);
  const spec = minesStdSpecFor(st.rev);
  return [
    stdPart(spec, "core", p.core, `${got} of ${of} revealed`),
    stdPart(spec, "clean", p.clean, st.hits === 0 ? "no mine hit" : `${st.hits} ${st.hits === 1 ? "mine" : "mines"} hit${p.penalty ? ` (−${p.penalty})` : ""}`),
    stdPart(spec, "speed", p.speed, minesCleared(st) ? `cleared in ${secs(st.clearedTick)}` : "not cleared"),
  ];
}

/** BandParts for the band tables and bots (the skill-band tool's units). */
export function minesBandParts(s: MinesState): BandParts {
  const p = minesParts(s);
  const { got, of } = minesProgress(s);
  return stdBandParts(minesStdSpecFor(s.rev), { core: p.core, features: { clean: p.clean, speed: p.speed }, penalty: p.penalty }, got, `${got} of ${of} safe squares`, minesCleared(s), `${s.hits} mines hit`);
}

/* ================================ Checkpoints ================================ */

export const MINES_CHECKPOINT_INTERVAL = 300;

export interface MinesCheckpoint {
  tick: number;
  revealed: number;
  hits: number;
  flags: number;
  checksum: number;
}

export function minesCheckpoint(s: MinesState): MinesCheckpoint {
  let h = 0x811c9dc5 | 0;
  const cells = minesGeoFor(s.rev).cells;
  for (let i = 0; i < cells; i++) h = Math.imul(h ^ (s.open[i]! + 1), 0x01000193);
  h = Math.imul(h ^ s.revealed, 0x01000193);
  h = Math.imul(h ^ s.hits, 0x01000193);
  h = Math.imul(h ^ s.tick, 0x01000193);
  return { tick: s.tick, revealed: s.revealed, hits: s.hits, flags: s.flags, checksum: h >>> 0 };
}

/* ================================ The game ================================ */

export const minesweeperGame: ArcadeGame<MinesState, ArcadeInputEvent | null> = {
  key: "minesweeper",
  runTicks: MINES_RUN_TICKS,
  init: (seed: number) => initFor(seed, MINES_REV_STD),
  step,
  isOver,
  score: minesScore,
  // The phone draws with minesweeper.renderer.ts; the sim never draws.
  draw: (_ctx: CanvasRenderingContext2D, _state: MinesState, _size: CanvasSize) => {},
  inputRanges: MINES_INPUT_RANGES,
};

/** minesRev 2's game: rev 1's rules on a 20-mine board. */
export const minesweeperGameV2: ArcadeGame<MinesState, ArcadeInputEvent | null> = {
  ...minesweeperGame,
  init: (seed: number) => initFor(seed, MINES_REV_LOGIC),
};

/** The levels' games (minesRev 3–7): rev 2's rules on each level's board and clock. */
const LEVEL_GAMES = new Map<number, ArcadeGame<MinesState, ArcadeInputEvent | null>>();
function levelGame(rev: number): ArcadeGame<MinesState, ArcadeInputEvent | null> {
  let game = LEVEL_GAMES.get(rev);
  if (!game) {
    const g = minesGeoFor(rev);
    game = { ...minesweeperGame, runTicks: g.runTicks, init: (seed: number) => initFor(seed, rev), inputRanges: minesInputRangesFor(rev) };
    LEVEL_GAMES.set(rev, game);
  }
  return game;
}

export function minesweeperGameFor(rev?: number | null): ArcadeGame<MinesState, ArcadeInputEvent | null> {
  const r = minesGeoFor(rev).rev;
  if (r === MINES_REV_STD) return minesweeperGame;
  if (r === MINES_REV_LOGIC) return minesweeperGameV2;
  return levelGame(r);
}
