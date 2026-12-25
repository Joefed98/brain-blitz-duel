/**
 * Slider `wordSlideRev 8` (the Word gameplay build, 22 Dec 2026, docs/gameplay/games/wordslide.md), shared by the phone
 * and the server, pure. Every row a real word:
 *
 * - no Undo: sliding back is a move like any other;
 * - padlocks: only a row that reads as a word locks, each lock spends one of the deal's padlocks for the round,
 *   unlocking is free and gives nothing back (Easy has no limit). A locked row stays put and columns skip it;
 * - Expert's linked columns: sliding either of a pair slides both, one move;
 * - the last row: while exactly one row is not a word, any two of its letters swap for one move, whether the other rows
 *   are locked or not;
 * - Reset puts the starting grid back for one move; the moves made and the padlocks spent stay spent.
 *
 * The answer is the comma list of actions: "r2+" / "c1-" slides, "L2" locks or unlocks row 2, "S213" swaps columns 1 and
 * 3 of row 2, "X" resets. The server replays it with its dictionary (every lock and swap checked); the phone, which only
 * offers legal ones, replays it without.
 */
import { roomFor } from "../longRound";
import type { Level } from "@/lib/levels/levels";
import { markedRowWord, shiftToken, type SlideShift } from "../wordSlide";
import { playScoreHelp } from "./score";
import type { PuzzleInstructions } from "../instructions";

/** Trial (Joe's tuning): each level's board. `padlocks` null: no limit. `par` is the proven fewest moves, inclusive. */
export const SLIDER_PLAY: Readonly<Record<Level, { size: number; padlocks: number | null; links: number; par: readonly [number, number]; fullByMs: number }>> = {
  easy: { size: 4, padlocks: null, links: 0, par: [2, 3], fullByMs: 33_000 },
  normal: { size: 5, padlocks: 2, links: 0, par: [5, 7], fullByMs: 33_000 },
  hard: { size: 6, padlocks: 1, links: 0, par: [6, 7], fullByMs: 40_000 },
  expert: { size: 7, padlocks: 1, links: 2, par: [6, 6], fullByMs: 45_000 },
};
/** Every level's clock. */
export const SLIDER_PLAY_CLOCK_MS = 100_000;
/** The moves (as a multiple of par) at which move efficiency reaches 0. */
export const SLIDER_PLAY_ZERO_AT = 2;

export interface SliderBoard {
  grid: string[];
  size?: number;
  /** Locks for the round; absent: no limit (Easy). */
  padlocks?: number;
  /** Expert: pairs of columns that slide together. */
  links?: readonly (readonly [number, number])[];
}

export type SliderAction = SlideShift | "X" | { lock: number } | { row: number; swap: [number, number] };

export function parseSliderAction(token: string, size: number): SliderAction | null {
  if (token === "X") return "X";
  const m = /^(?:([rc])([0-6])([+-])|L([0-6])|S([0-6])([0-6])([0-6]))$/.exec(token);
  if (!m) return null;
  const fits = (...ds: (string | undefined)[]) => ds.every((d) => Number(d) < size);
  if (m[1]) return fits(m[2]) ? { axis: m[1] as "r" | "c", index: Number(m[2]), dir: m[3] === "+" ? 1 : -1 } : null;
  if (m[4]) return fits(m[4]) ? { lock: Number(m[4]) } : null;
  return fits(m[5], m[6], m[7]) && m[6] !== m[7] ? { row: Number(m[5]), swap: [Number(m[6]), Number(m[7])] } : null;
}

/** The actions of a stored answer (at most 600, unknown ones dropped). */
export function decodeSliderActions(raw: string, size: number): string[] {
  if (typeof raw !== "string" || !raw) return [];
  return raw.split(",").slice(0, roomFor(600)).filter((t) => parseSliderAction(t, size) !== null);
}

export const sliderSwapToken = (row: number, a: number, b: number) => `S${row}${Math.min(a, b)}${Math.max(a, b)}`;
export { shiftToken as sliderShiftToken };

/** The columns a column slide moves: the column, and its linked partner. */
export function sliderColumns(links: SliderBoard["links"], col: number): number[] {
  const pair = links?.find((p) => p.includes(col));
  return pair ? [...pair] : [col];
}

/** The grid after a slide (the same array when nothing would move: a locked row, or a column with one free row). */
export function sliderSlide(grid: string[], shift: SlideShift, locked: ReadonlySet<number>, size: number, links?: SliderBoard["links"]): string[] {
  if (shift.axis === "r") {
    if (locked.has(shift.index)) return grid;
    const next = [...grid];
    for (let k = 0; k < size; k++) next[shift.index * size + k] = grid[shift.index * size + ((k - shift.dir + size) % size)]!;
    return next;
  }
  const rows = Array.from({ length: size }, (_, r) => r).filter((r) => !locked.has(r));
  const n = rows.length;
  if (n < 2) return grid;
  const next = [...grid];
  for (const c of sliderColumns(links, shift.index)) rows.forEach((r, k) => (next[r * size + c] = grid[rows[(k - shift.dir + n) % n]! * size + c]!));
  return next;
}

export interface SliderReplay {
  grid: string[];
  moves: number;
  locked: number[];
  /** Padlocks spent so far (never given back). */
  spent: number;
}

/**
 * Replays an answer. `isWord` (the server's dictionary) refuses a lock on a row that is not a word, and a swap unless its
 * row is the only one that is not; without it (the phone, which only offers legal ones) they apply as sent. A refused or
 * empty action costs nothing.
 */
export function replaySlider(p: SliderBoard, tokens: readonly string[], isWord?: (word: string) => boolean): SliderReplay {
  const size = p.size ?? 5;
  const locked = new Set<number>();
  const word = (g: string[], r: number) => !isWord || isWord(markedRowWord(g, r, size));
  let grid = p.grid;
  let moves = 0;
  let spent = 0;
  for (const token of tokens) {
    const a = parseSliderAction(token, size);
    if (!a) continue;
    if (a === "X") {
      grid = p.grid;
      locked.clear();
      moves++;
    } else if ("lock" in a) {
      if (locked.delete(a.lock)) continue;
      if ((p.padlocks !== undefined && spent >= p.padlocks) || !word(grid, a.lock)) continue;
      locked.add(a.lock);
      spent++;
    } else if ("swap" in a) {
      if (isWord && (word(grid, a.row) || !Array.from({ length: size }, (_, r) => r).every((r) => r === a.row || word(grid, r)))) continue;
      const [x, y] = a.swap.map((c) => a.row * size + c) as [number, number];
      if (grid[x] === grid[y]) continue;
      grid = [...grid];
      [grid[x], grid[y]] = [grid[y]!, grid[x]!];
      moves++;
    } else {
      const next = sliderSlide(grid, a, locked, size, p.links);
      if (next === grid) continue;
      grid = next;
      moves++;
    }
  }
  return { grid, moves, locked: [...locked].sort(), spent };
}

const padlockWords = (n: number | null) => (n === null ? "as many padlocks as you like" : `${n} padlock${n === 1 ? "" : "s"}`);

/** The "?" help and the round intro (wordSlideRev 8). */
export const SLIDER_PLAY_INSTRUCTIONS: PuzzleInstructions = {
  goal: "Slide rows and columns until every row is a word.",
  how: [
    { action: "Swipe a row or column;", detail: "letters wrap round. Each slide is a move." },
    { action: "Lock a finished word", detail: "and columns slide past it. The padlock at the top shows how many you have left.", normalOnly: true },
    { action: "One row left?", detail: "Tap two of its letters to swap them, one move." },
    { action: "The flag", detail: "shows the fewest moves that solve the board, beside your own moves.", helpOnly: true },
    { action: "A padlock", detail: "is spent when you lock a row. Unlocking is free but does not give it back.", helpOnly: true },
    { action: "Changed your mind?", detail: "Slide back; that is a move too.", helpOnly: true },
    { action: "Reset", detail: "asks first: tap it twice. It puts the starting grid back for one move; your earlier moves still count and spent padlocks stay spent.", helpOnly: true },
    { action: "Words are checked", detail: "against a standard British English dictionary.", helpOnly: true },
    {
      action: "Levels:",
      detail: `Easy is a 4 by 4 grid with ${padlockWords(SLIDER_PLAY.easy.padlocks)}; Hard a 6 by 6 grid with ${padlockWords(SLIDER_PLAY.hard.padlocks)}; Expert a 7 by 7 grid with ${padlockWords(SLIDER_PLAY.expert.padlocks)} and two pairs of linked columns that slide together. Every level has ${SLIDER_PLAY_CLOCK_MS / 1000} seconds.`,
      helpOnly: true,
    },
  ],
  score: playScoreHelp({
    finish: "make every row a word",
    levels: SLIDER_PLAY,
    skill: { label: "Moves", how: "finish in the fewest moves for all of it, less for each move over, nothing at twice as many" },
    unfinished: "by how many slides closer to the answer words you are, or by the rows you made into words, whichever is more",
  }),
};
