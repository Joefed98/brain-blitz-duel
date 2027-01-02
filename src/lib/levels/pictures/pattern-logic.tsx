/**
 * The Pattern and Logic games' lever pictures (D4, 22 Nov 2026; plan section 6.1): a small drawing of what each level
 * changes, made from the level's own settings (GAME_LEVELS through gameLevelSettings; Normal from the game's own
 * numbers, NORMAL_NUMBERS, proved against real Normal deals by pattern-logic-pictures-check), never a hand-made image,
 * so a picture cannot drift from the game. Read by P2's slot
 * (src/lib/levels/leverPicture.tsx) through its glob of ./pictures/*.tsx and this file's named export LEVER_PICTURES;
 * nothing else imports it. Display only.
 *
 * Each picture is the board's own shape (columns × rows of squares, or posts, flasks, dials) with the level's counted
 * pieces marked on it: the cars, pegs, bombs, holes, crates, balls, numbers, mines, trees, walls or islands.
 */
import { TOWER_SCATTER_PEGS, towerScatterDealt } from "@/lib/duel/towerScatter";
import { killerDealt } from "@/lib/duel/killerSudoku";
import { KILLER_LEVELS } from "@/lib/duel/killerSudokuLevels";
import type { JSX, ReactNode } from "react";
import { gameLevelSettings } from "../gameLevels";
import { prePuzzlesBPinned } from "@/lib/duel/puzzlesB";
import { PIPES_AUTO_LEVELS } from "../pattern/pipes.levels";
import type { Level } from "../levels";
import { LIGHTUP_SIZE } from "@/lib/duel/lightUp";
import { SHIKAKU_SIZE } from "@/lib/duel/shikaku";
import { TENTS_SIZE } from "@/lib/duel/tents";
import { TR_SIZE } from "@/lib/duel/trail";
import { TRAIL_LEVELS } from "@/lib/duel/logicDec22/trailRules";
import { TRAIL_TURNS_LEVELS } from "@/lib/duel/puzzlesB/trail";
import { dealsAgreed } from "@/lib/duel/agreed/deals";
import { FLOOD_AGREED } from "@/lib/duel/agreed/flood";
import { LOOPLINE_AGREED } from "@/lib/duel/agreed/loopline";
import { POTIONS_AGREED } from "@/lib/duel/agreed/potions";
import { REGIONS_AGREED, REGIONS_NUMBERS_FROM } from "@/lib/duel/agreed/regions";
import { FLOOD_WIDE_LEVELS, floodWideDealt } from "@/lib/duel/floodWide";
import { levelPaceLive } from "@/lib/duel/levelPace";
import { logicDec22Live } from "@/lib/duel/logicDec22/live";
import { prePatternDec22Pinned } from "@/lib/duel/patternDec22";
import { BRIDGES_SIZE, FENCES_SIZE, FILLOMINO_SIZE, FLOOD_SIZE, LASER_COLS, PUSH_COLS, SAFE_DIALS, SAFE_TRIES, SLIDE_COLS, UNBLOCK_COLS } from "@/lib/duel/types";

export interface LeverPictureProps {
  level: Level;
  /** The drawing's width and height in CSS pixels (square). */
  size?: number | undefined;
}

type Picture = (props: LeverPictureProps) => JSX.Element;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/** Trail's dealt grid at a level (null: the rules before 22 Dec 2026). */
const trailNow = (level: Level) => (!logicDec22Live() ? null : (prePuzzlesBPinned() ? TRAIL_LEVELS : TRAIL_TURNS_LEVELS)[level]);

const INK = "var(--jz-text-2)";
const DIM = "var(--jz-text-3)";
const GOLD = "var(--jz-gold)";
const RED = "var(--jz-red)";

/** A square SVG with a 100-unit view box. */
function Frame({ size = 64, label, children }: { size?: number | undefined; label: string; children: ReactNode }): JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={label} data-lever-picture="">
      {children}
    </svg>
  );
}

/** The level's settings, or null at Normal. */
const settingsOf = (type: string, level: Level): Any => (level === "normal" ? null : gameLevelSettings<Any>(type, level));
/** The low end of a [min, max] range, or a plain number. */
const low = (v: unknown, fallback: number): number => (Array.isArray(v) ? Number(v[0]) : typeof v === "number" ? v : fallback);

/**
 * A board of `cols` × `rows` squares fitted to the frame, `marks` of them filled (spread evenly, the same every draw)
 * in `tone`.
 */
function Board({ cols, rows, marks = 0, tone = GOLD, label, size }: { cols: number; rows: number; marks?: number; tone?: string; label: string; size?: number | undefined }): JSX.Element {
  const cell = Math.min(90 / cols, 90 / rows);
  const x0 = (100 - cell * cols) / 2;
  const y0 = (100 - cell * rows) / 2;
  const cells = cols * rows;
  const marked = new Set<number>();
  for (let i = 0; i < Math.min(marks, cells); i++) {
    let c = Math.floor(((i + 0.5) * cells) / Math.max(1, marks)) % cells;
    while (marked.has(c)) c = (c + 1) % cells;
    marked.add(c);
  }
  return (
    <Frame size={size} label={label}>
      {Array.from({ length: cells }, (_, c) => (
        <rect
          key={c}
          x={x0 + (c % cols) * cell + 0.6}
          y={y0 + Math.floor(c / cols) * cell + 0.6}
          width={Math.max(0.5, cell - 1.2)}
          height={Math.max(0.5, cell - 1.2)}
          rx={Math.min(2, cell / 6)}
          fill={marked.has(c) ? tone : DIM}
        />
      ))}
    </Frame>
  );
}

/** Upright containers in a row: `count` of them, each holding `fill` marks (posts with rings, flasks, dials). */
function Row({ count, fill, tone = GOLD, label, size, hidden = false }: { count: number; fill: number; tone?: string; label: string; size?: number | undefined; hidden?: boolean }): JSX.Element {
  const w = 90 / count;
  const h = 70 / Math.max(1, fill);
  return (
    <Frame size={size} label={label}>
      {Array.from({ length: count }, (_, i) => (
        <g key={i}>
          <rect x={5 + i * w + w * 0.15} y={15} width={w * 0.7} height={72} rx={3} fill="none" stroke={DIM} strokeWidth={2} />
          {Array.from({ length: fill }, (_, k) => (
            <rect key={k} x={5 + i * w + w * 0.22} y={84 - (k + 1) * h + 1} width={w * 0.56} height={Math.max(1, h - 2)} rx={1.5} fill={hidden && k < fill - 1 ? DIM : k % 2 ? INK : tone} />
          ))}
        </g>
      ))}
    </Frame>
  );
}

/* ---------------------------------------------------------------- The numbers */

/** What a picture draws: a board of squares with some marked, or a row of containers with some filled. */
export type LeverNumbers =
  | { kind: "board"; cols: number; rows: number; marks: number; tone: "ink" | "gold" | "red"; label: string }
  | { kind: "row"; count: number; fill: number; hidden: boolean; label: string };

/**
 * Normal's numbers, the ones the level registry has no row for: the board's size from each game's own constants where
 * the game exports one, the rest written here. pattern-logic-pictures-check deals real Normal puzzles and fails if any
 * of these is no longer what Normal deals (the size exactly, a count inside the range Normal deals), so they can't
 * drift from the game.
 */
/**
 * What the agreed December games deal where it is not what the level registry's row says (22 Dec 2026): the fewest of
 * each count a level deals. Read only while those rules are dealt; proved at every level by
 * pattern-logic-pictures-check.
 */
const DEC22_LOWS: Readonly<Record<"unblock" | "flow" | "iceslide" | "shikaku", Readonly<Record<Level, number>>>> = {
  unblock: { easy: 6, normal: 9, hard: 13, expert: 14 },
  flow: { easy: 5, normal: 9, hard: 10, expert: 12 },
  iceslide: { easy: 0, normal: 2, hard: 3, expert: 4 },
  shikaku: { easy: 10, normal: 16, hard: 18, expert: 21 },
};
const dec22Low = (type: keyof typeof DEC22_LOWS, level: Level): number | null =>
  (type === "shikaku" ? logicDec22Live() : !prePatternDec22Pinned()) ? DEC22_LOWS[type][level] : null;

/**
 * What the level pace's boards are where they left the tables above (2 Jan 2027): a board's rows and the fewest of its count a
 * level deals. Read only while that pace is dealt; proved at every level by pattern-logic-pictures-check.
 */
type PaceGame = "push" | "gravity" | "sudoku" | "nonogram" | "tents" | "shikaku" | "lightup" | "trail" | "fences" | "fillomino" | "bridges";
const PACE_BOARDS: Readonly<Record<PaceGame, Readonly<Record<Level, { rows: number; count: number }>>>> = {
  push: { easy: { rows: PUSH_COLS, count: 3 }, normal: { rows: PUSH_COLS, count: 4 }, hard: { rows: PUSH_COLS, count: 5 }, expert: { rows: PUSH_COLS, count: 7 } },
  gravity: { easy: { rows: 2, count: 3 }, normal: { rows: 2, count: 6 }, hard: { rows: 2, count: 7 }, expert: { rows: 2, count: 8 } },
  sudoku: { easy: { rows: 6, count: 26 }, normal: { rows: 6, count: 19 }, hard: { rows: 6, count: 14 }, expert: { rows: 6, count: 9 } },
  nonogram: { easy: { rows: 5, count: 0 }, normal: { rows: 8, count: 0 }, hard: { rows: 10, count: 0 }, expert: { rows: 14, count: 0 } },
  tents: { easy: { rows: 6, count: 6 }, normal: { rows: 9, count: 12 }, hard: { rows: 9, count: 12 }, expert: { rows: 10, count: 14 } },
  shikaku: { easy: { rows: 7, count: 10 }, normal: { rows: 9, count: 13 }, hard: { rows: 10, count: 14 }, expert: { rows: 11, count: 15 } },
  lightup: { easy: { rows: 5, count: 9 }, normal: { rows: 8, count: 18 }, hard: { rows: 10, count: 22 }, expert: { rows: 11, count: 24 } },
  trail: { easy: { rows: 5, count: 9 }, normal: { rows: 5, count: 6 }, hard: { rows: 6, count: 15 }, expert: { rows: 6, count: 13 } },
  fences: { easy: { rows: 5, count: 11 }, normal: { rows: 6, count: 13 }, hard: { rows: 6, count: 13 }, expert: { rows: 7, count: 17 } },
  fillomino: { easy: { rows: 6, count: 11 }, normal: { rows: 7, count: 16 }, hard: { rows: 7, count: 15 }, expert: { rows: 8, count: 20 } },
  bridges: { easy: { rows: 6, count: 6 }, normal: { rows: 7, count: 10 }, hard: { rows: 7, count: 12 }, expert: { rows: 8, count: 13 } },
};
/** The level pace's board at a level (null: the rules before it). */
const paceBoard = (type: PaceGame, level: Level) => (levelPaceLive() ? PACE_BOARDS[type][level] : null);

export const NORMAL_NUMBERS = {
  unblock: { cols: UNBLOCK_COLS, get cars() { return dec22Low("unblock", "normal") ?? 10; } },
  blockparty: { cols: 7, pieces: 9, pegs: 16 },
  // pipesRev 7 (26 Dec 2026): smaller boards at every level but Easy.
  pipes: { get cols() { return prePuzzlesBPinned() ? 7 : PIPES_AUTO_LEVELS.normal.cols; }, get rows() { return prePuzzlesBPinned() ? 7 : PIPES_AUTO_LEVELS.normal.rows; }, scrambled: 0.8 },
  flow: { cols: 9, rows: 9, get pairs() { return dec22Low("flow", "normal") ?? 10; } },
  iceslide: { cols: SLIDE_COLS, rows: SLIDE_COLS, holes: 2 },
  push: { get crates() { return paceBoard("push", "normal")?.count ?? 5; } },
  laser: { bombs: 3, maxBombs: 4, shots: 3 },
  gravity: { balls: 6, get boards() { return paceBoard("gravity", "normal")?.rows ?? 3; } },
  // Box Six as Killer Sudoku (sudokuRev 2, the Logic redesign, 14 Dec 2026): Normal gives 3 digits (killerSudokuLevels.ts).
  sudoku: { get givens() { return paceBoard("sudoku", "normal")?.count ?? KILLER_LEVELS.normal.givens; } },
  // towerRev 2 (the scattered start, towerScatter.ts) deals four posts every time; before it Normal dealt 3 or 4.
  tower: { get pegs() { return towerScatterDealt() ? TOWER_SCATTER_PEGS : 3; }, maxPegs: 4, discs: 9 },
  tubes: { flasks: 10, capacity: 5, colours: 8 },
  // Safe Cracker allows as many tries as you like since safeRev 1 (22 Dec 2026).
  safe: { dials: SAFE_DIALS, get tries() { return logicDec22Live() ? Infinity : SAFE_TRIES; } },
  nonogram: { cols: 8, rows: 8 },
  flood: { get cols() { return dealsAgreed("flood") ? FLOOD_AGREED.cols : FLOOD_SIZE; }, get rows() { return dealsAgreed("flood") ? FLOOD_AGREED.levels.normal.rows : FLOOD_SIZE; }, colours: 5 },
  minesweeper: { cols: 10, rows: 16, mines: 16 },
  tents: { rows: 9, trees: 12 },
  shikaku: { get rows() { return paceBoard("shikaku", "normal")?.rows ?? 11; }, get rects() { return paceBoard("shikaku", "normal")?.count ?? dec22Low("shikaku", "normal") ?? 17; } },
  lightup: { get rows() { return paceBoard("lightup", "normal")?.rows ?? 10; }, get walls() { return paceBoard("lightup", "normal")?.count ?? 20; } },
  // Trail's crossing counts (trailRev 1, 22 Dec 2026), then its smaller grid (trailRev 2, 26 Dec 2026).
  trail: { get size() { return trailNow("normal")?.size ?? TR_SIZE; }, get givens() { return trailNow("normal")?.givens ?? 10; } },
  fences: { size: FENCES_SIZE, get clues() { return dealsAgreed("fences") ? LOOPLINE_AGREED.levels.normal.minClues : 15; } },
  fillomino: { size: FILLOMINO_SIZE, get givens() { return dealsAgreed("fillomino") ? REGIONS_NUMBERS_FROM.normal : 16; } },
  bridges: { size: BRIDGES_SIZE, islands: 10 },
} as const;

const N = NORMAL_NUMBERS;
const board = (cols: number, rows: number, marks: number, tone: "ink" | "gold" | "red", label: string): LeverNumbers => ({ kind: "board", cols, rows, marks, tone, label });
const row = (count: number, fill: number, label: string, hidden = false): LeverNumbers => ({ kind: "row", count, fill, hidden, label });

/** Each game's numbers at a level: the level's own settings, or Normal's. */
export const LEVER_NUMBERS: Readonly<Record<string, (level: Level) => LeverNumbers>> = {
  /** Gridlock: the lot (squares a side) and its cars. */
  unblock: (level) => {
    const s = settingsOf("unblock", level);
    const n = s?.cols ?? N.unblock.cols;
    const cars = dec22Low("unblock", level) ?? low(s?.cars, N.unblock.cars);
    return board(n, n, cars * 2, "ink", `a ${n} by ${n} lot, ${cars} or more cars`);
  },
  /** Tessellate: the board and its pegs. */
  blockparty: (level) => {
    const s = settingsOf("blockparty", level);
    const n = s?.cols ?? N.blockparty.cols;
    const pieces = s?.pieces?.length ?? N.blockparty.pieces;
    return board(n, n, s?.pegs ?? N.blockparty.pegs, "ink", `a ${n} by ${n} board, ${pieces} pieces`);
  },
  /** Pipeline: the tiles on the board. */
  pipes: (level) => {
    const s = prePuzzlesBPinned() ? settingsOf("pipes", level) : PIPES_AUTO_LEVELS[level];
    const cols = s?.cols ?? N.pipes.cols;
    const rows = s?.rows ?? N.pipes.rows;
    return board(cols, rows, Math.round(cols * rows * (s?.scrambled ?? N.pipes.scrambled)), "ink", `${cols * rows} tiles`);
  },
  /** Chroma Lines: the board and its pairs of dots. */
  flow: (level) => {
    const s = settingsOf("flow", level);
    const cols = s?.cols ?? N.flow.cols;
    const rows = s?.rows ?? N.flow.rows;
    const pairs = dec22Low("flow", level) ?? s?.minPairs ?? N.flow.pairs;
    return board(cols, rows, pairs * 2, "gold", `a ${cols} by ${rows} board, ${pairs} or more pairs`);
  },
  /** Skid: the rink and its holes. */
  iceslide: (level) => {
    const s = settingsOf("iceslide", level);
    const cols = s?.cols ?? N.iceslide.cols;
    const rows = s?.rows ?? N.iceslide.rows;
    const holes = dec22Low("iceslide", level) ?? low(s?.holes, N.iceslide.holes);
    return board(cols, rows, holes, "red", `a ${cols} by ${rows} rink, ${holes === 0 ? "no holes" : `${holes} or more holes`}`);
  },
  /** Heave: the warehouse and its crates. */
  push: (level) => {
    const crates = paceBoard("push", level)?.count ?? settingsOf("push", level)?.crates ?? N.push.crates;
    return board(PUSH_COLS, PUSH_COLS, crates, "ink", `${crates} crates to push home`);
  },
  /** Lightbender: the board and its bombs. */
  laser: (level) => {
    const s = settingsOf("laser", level);
    const bombs = s?.minBombs ?? N.laser.bombs;
    const most = s?.maxBombs ?? N.laser.maxBombs;
    return board(LASER_COLS, LASER_COLS, bombs, "red", `${bombs === most ? bombs : `${bombs} or more`} bomb${bombs === 1 && bombs === most ? "" : "s"}, ${s?.shots ?? N.laser.shots} shots`);
  },
  /** Topsy-Turvy: the balls on each board. */
  gravity: (level) => {
    const s = settingsOf("gravity", level);
    const balls = s?.balls ?? N.gravity.balls;
    const boards = paceBoard("gravity", level)?.rows ?? s?.boards ?? N.gravity.boards;
    return row(boards, balls, `${boards} boards of ${balls} marbles`);
  },
  /** Box Six: the numbers given at the start. */
  sudoku: (level) => {
    // Killer Sudoku (sudokuRev 2): the level's own givens and cages; pinned to the stamp before, today's numbers.
    if (killerDealt()) {
      const k = { ...KILLER_LEVELS[level], givens: paceBoard("sudoku", level)?.count ?? KILLER_LEVELS[level].givens };
      return board(6, 6, k.givens, "ink", `${k.givens === 0 ? "No" : k.givens} ${k.givens === 1 ? "digit" : "digits"} given, cages of ${k.sizes[0]} to ${k.sizes[1]}${k.clashes === "check" ? ", clashes on Check" : ""}`);
    }
    const s = settingsOf("sudoku", level);
    const givens = low(s?.givens, 13);
    return board(6, 6, givens, "ink", `${givens} or more numbers given${s?.clashes === "check" ? ", clashes on Check" : ""}`);
  },
  /** Hanoi: the posts and their rings. */
  tower: (level) => {
    const s = settingsOf("tower", level);
    // towerRev 2 (the scattered start, towerScatter.ts): four posts at every level.
    const scatter = towerScatterDealt();
    const pegs = scatter ? TOWER_SCATTER_PEGS : (s?.pegs ?? N.tower.pegs);
    const most = scatter ? TOWER_SCATTER_PEGS : (s?.pegs ?? N.tower.maxPegs);
    const discs = s?.discs ?? N.tower.discs;
    return row(pegs, Math.ceil(discs / pegs), `${pegs === most ? pegs : `${pegs} or ${most}`} posts, ${discs} rings`);
  },
  /** Polypotions: the flasks and their layers (hidden layers grey). */
  tubes: (level) => {
    if (dealsAgreed("tubes")) {
      const a = POTIONS_AGREED.levels[level];
      return row(a.flasks, a.capacity, `${a.flasks} flasks, ${a.colours} colours`);
    }
    const s = settingsOf("tubes", level);
    const flasks = s?.flasks ?? N.tubes.flasks;
    return row(flasks, s?.capacity ?? N.tubes.capacity, `${flasks} flasks, ${s?.colours ?? N.tubes.colours} colours${s?.hidden ? ", layers hidden" : ""}`, s?.hidden === true);
  },
  /** Safe Cracker: the dials and the tries. */
  safe: (level) => {
    const s = settingsOf("safe", level);
    const dials = s?.dials ?? N.safe.dials;
    if (N.safe.tries === Infinity) return row(dials, SAFE_TRIES, `${dials} dials`);
    const tries = s?.tries ?? N.safe.tries;
    return row(dials, tries, `${dials} dials`);
  },
  /** Mosaic: the picture's size. */
  nonogram: (level) => {
    const s = settingsOf("nonogram", level);
    const cols = s?.cols ?? N.nonogram.cols;
    const rows = paceBoard("nonogram", level)?.rows ?? s?.rows ?? N.nonogram.rows;
    return board(cols, rows, Math.round(cols * rows * 0.55), "ink", `a ${cols} by ${rows} picture`);
  },
  /** Colour Flood: the board and its blocked squares. */
  flood: (level) => {
    if (dealsAgreed("flood")) {
      const a = FLOOD_AGREED.levels[level];
      return board(FLOOD_AGREED.cols, a.rows, a.stones, "ink", `a ${FLOOD_AGREED.cols} by ${a.rows} board in ${a.colours} colours`);
    }
    // The redesign's 10-wide boards (floodWide.ts): Normal, Hard and Expert from their own table; Easy as before.
    const s = floodWideDealt() && level !== "easy" ? FLOOD_WIDE_LEVELS[level as "normal" | "hard" | "expert"] : settingsOf("flood", level);
    const cols = s?.cols ?? N.flood.cols;
    const rows = s?.rows ?? N.flood.rows;
    return board(cols, rows, s?.blocked ?? 0, "ink", `a ${cols} by ${rows} board in ${s?.colours ?? N.flood.colours} colours`);
  },
  /** Minefield: the board and its mines. */
  minesweeper: (level) => {
    const s = settingsOf("minesweeper", level);
    const cols = s?.cols ?? N.minesweeper.cols;
    const rows = s?.rows ?? N.minesweeper.rows;
    const mines = s?.mines ?? N.minesweeper.mines;
    return board(cols, rows, mines, "red", `${mines} mines on a ${cols} by ${rows} board`);
  },
  /** Tents and Trees: the board and its trees. */
  tents: (level) => {
    const s = settingsOf("tents", level);
    const now = paceBoard("tents", level);
    const rows = now?.rows ?? s?.height ?? N.tents.rows;
    const trees = now?.count ?? low(s?.pairs, N.tents.trees);
    return board(TENTS_SIZE, rows, trees, "ink", `an ${TENTS_SIZE} by ${rows} board, ${trees} or more trees`);
  },
  /** Shikaku: the board and its numbers (one a rectangle). */
  shikaku: (level) => {
    const s = settingsOf("shikaku", level);
    const now = paceBoard("shikaku", level);
    const rows = now?.rows ?? s?.height ?? N.shikaku.rows;
    const rects = now?.count ?? dec22Low("shikaku", level) ?? low(s?.rects, N.shikaku.rects);
    return board(SHIKAKU_SIZE, rows, rects, "ink", `a ${SHIKAKU_SIZE} by ${rows} board, ${rects} or more rectangles`);
  },
  /** Lamplighter: the board and its walls. */
  lightup: (level) => {
    const s = settingsOf("lightup", level);
    const now = paceBoard("lightup", level);
    const rows = now?.rows ?? s?.height ?? N.lightup.rows;
    const walls = now?.count ?? low(s?.walls, N.lightup.walls);
    return board(LIGHTUP_SIZE, rows, walls, "ink", `a ${LIGHTUP_SIZE} by ${rows} board, ${walls} or more walls`);
  },
  /** Trail: the board and the numbers shown. */
  trail: (level) => {
    const s = settingsOf("trail", level);
    const now = trailNow(level);
    const n = now?.size ?? s?.size ?? N.trail.size;
    const givens = paceBoard("trail", level)?.count ?? now?.givens ?? s?.givens ?? N.trail.givens;
    return board(n, n, givens, "gold", `1 to ${n * n}, ${givens} numbers shown`);
  },
  /** Loopline: the grid and its numbered squares. */
  fences: (level) => {
    if (dealsAgreed("fences")) {
      const a = LOOPLINE_AGREED.levels[level];
      const now = paceBoard("fences", level);
      const [n, clues] = [now?.rows ?? a.size, now?.count ?? a.minClues];
      return board(n, n, clues, "ink", `a ${n} by ${n} grid, ${clues} or more numbers`);
    }
    const s = settingsOf("fences", level);
    const n = s?.size ?? N.fences.size;
    const clues = s?.minClues ?? N.fences.clues;
    return board(n, n, clues, "ink", `a ${n} by ${n} grid, ${clues} or more numbers`);
  },
  /** Regions: the grid and the numbers shown. */
  fillomino: (level) => {
    if (dealsAgreed("fillomino")) {
      const now = paceBoard("fillomino", level);
      const [n, givens] = [now?.rows ?? REGIONS_AGREED.levels[level].size, now?.count ?? REGIONS_NUMBERS_FROM[level]];
      return board(n, n, givens, "ink", `a ${n} by ${n} grid, ${givens} or more numbers shown`);
    }
    const s = settingsOf("fillomino", level);
    const n = s?.size ?? N.fillomino.size;
    const givens = low(s?.givens, N.fillomino.givens);
    return board(n, n, givens, "ink", `a ${n} by ${n} grid, ${givens} or more numbers shown`);
  },
  /** Island Link: the sea and its islands. */
  bridges: (level) => {
    const s = settingsOf("bridges", level);
    const now = paceBoard("bridges", level);
    const n = now?.rows ?? s?.size ?? N.bridges.size;
    const islands = now?.count ?? low(s?.islands, N.bridges.islands);
    return board(n, n, islands, "gold", `${islands} or more islands on a ${n} by ${n} sea`);
  },
};

const TONES = { ink: INK, gold: GOLD, red: RED } as const;

/** A game's picture at a level, drawn from its numbers. */
function pictureOf(type: string): Picture {
  return ({ level, size }) => {
    const n = LEVER_NUMBERS[type]!(level);
    return n.kind === "board"
      ? <Board cols={n.cols} rows={n.rows} marks={n.marks} tone={TONES[n.tone]} label={n.label} size={size} />
      : <Row count={n.count} fill={n.fill} hidden={n.hidden} label={n.label} size={size} />;
  };
}

export const LEVER_PICTURES: Readonly<Record<string, Picture>> = Object.fromEntries(Object.keys(LEVER_NUMBERS).map((type) => [type, pictureOf(type)]));
