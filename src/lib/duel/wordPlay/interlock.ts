/**
 * Interlock `tileGridRev 6` (the Word gameplay build, 22 Dec 2026, docs/gameplay/games/tilegrid.md), shared by the phone
 * and the server, pure. Every tile in one connected crossword of real words, as before; new:
 *
 * - a few squares are required crossings: each needs a tile with a real word across and a real word down through it (and,
 *   on Hard, a named letter);
 * - no points for long words and none lost for lifting a tile; 20 for accuracy, less 5 for each Done that fails;
 * - unfinished, the largest connected group of real words: 80 % for its tiles, 20 % for the crossings it fills.
 *
 * The answer is the grid, then each full grid whose Done failed ("grid|failed|failed"): the server judges them all again.
 */
import type { Level } from "@/lib/levels/levels";
import type { PuzzleInstructions } from "../instructions";
import { decodeTileGrid, fitsTray, placedCount, tileGridConnected, tileGridRuns, tileGridSize, tileGridTiles, type TileRun } from "../tileGrid";
import type { TileGridPuzzleData } from "../types";
import { playScoreHelp } from "./score";

/**
 * Trial (Joe's tuning): each level's board side, the lengths of the words its boards are built from (any real words that
 * use every tile finish), its required crossings, whether one names its letter, whether words are checked only on Done,
 * the clock and the full-speed time.
 */
export const INTERLOCK_PLAY: Readonly<
  Record<Level, { size: number; lengths: readonly number[]; tiles: number; crossings: number; letter?: boolean; onDone?: boolean; timeLimitMs: number; fullByMs: number }>
> = {
  easy: { size: 6, lengths: [6, 5], tiles: 10, crossings: 1, timeLimitMs: 120_000, fullByMs: 45_000 },
  normal: { size: 7, lengths: [6, 6, 5], tiles: 15, crossings: 2, timeLimitMs: 100_000, fullByMs: 50_000 },
  hard: { size: 8, lengths: [6, 6, 5, 5], tiles: 19, crossings: 1, letter: true, timeLimitMs: 90_000, fullByMs: 50_000 },
  expert: { size: 8, lengths: [6, 6, 5, 5, 5], tiles: 23, crossings: 3, onDone: true, timeLimitMs: 70_000, fullByMs: 50_000 },
};
/** Easy on the level pace (paceRev 1, 2 Jan 2027, levelPace.ts): a five-letter word and a four-letter one, so a beginner is done inside the round. */
export const INTERLOCK_PACE_EASY = { ...INTERLOCK_PLAY.easy, lengths: [5, 4], tiles: 8 } as const;
/** Accuracy points a failed Done costs, and how many the answer keeps (the next ones cost nothing more). */
export const INTERLOCK_PLAY_MISS = 5;
export const INTERLOCK_PLAY_MISSES_KEPT = 4;
/** The unfinished share: tiles in the group, then required crossings. */
export const INTERLOCK_PLAY_SHARE = { tiles: 0.8, crossings: 0.2 } as const;

/** A required crossing: its square and, on Hard, the letter it needs. */
export interface Crossing {
  cell: number;
  letter?: string;
}

export const encodeInterlock = (grid: string, failed: readonly string[]): string => [grid, ...failed.slice(0, INTERLOCK_PLAY_MISSES_KEPT)].join("|");
export function decodeInterlock(answer: string, size: number): { cells: string[]; failed: string[][] } {
  const [grid, ...failed] = String(answer ?? "").split("|");
  return { cells: decodeTileGrid(grid ?? "", size), failed: failed.slice(0, INTERLOCK_PLAY_MISSES_KEPT).map((f) => decodeTileGrid(f, size)) };
}

/** Which required crossings hold: their letter, with a real word across and a real word down through them. */
export function filledCrossings(cells: readonly string[], runs: readonly TileRun[], crossings: readonly Crossing[], good: (word: string) => boolean): boolean[] {
  const through = (cell: number, horizontal: boolean) => runs.some((r) => r.horizontal === horizontal && r.word.length >= 3 && r.cells.includes(cell) && good(r.word));
  return crossings.map((c) => !!cells[c.cell] && (!c.letter || cells[c.cell] === c.letter) && through(c.cell, true) && through(c.cell, false));
}

export interface InterlockVerdict {
  /** Every tile used, connected, every run a real word of three letters or more, every required crossing filled. */
  finished: boolean;
  placed: number;
  /** The best connected group of real words: its tiles, its words and the required crossings it fills. */
  group: number[];
  words: string[];
  filled: number;
  /** The unfinished round's share, 0 to 1. */
  share: number;
}

export function judgeInterlock(p: TileGridPuzzleData, cells: string[], isWord: (word: string) => boolean): InterlockVerdict {
  const size = tileGridSize(p);
  const tiles = tileGridTiles(p);
  const crossings = p.crossings ?? [];
  const placed = placedCount(cells);
  const none: InterlockVerdict = { finished: false, placed, group: [], words: [], filled: 0, share: 0 };
  if (!fitsTray(cells, p.tray)) return { ...none, placed: 0 };
  const runs = tileGridRuns(cells, size);
  const good = runs.filter((r) => r.word.length >= 3 && isWord(r.word));
  const bad = new Set(runs.filter((r) => !good.includes(r)).flatMap((r) => r.cells));
  // A tile in a run that is no word earns nothing; the rest of a real word still does.
  const counted = new Set(good.flatMap((r) => r.cells).filter((c) => !bad.has(c)));
  const holds = filledCrossings(cells, runs, crossings, isWord);
  let best = none;
  const seen = new Set<number>();
  for (const from of counted) {
    if (seen.has(from)) continue;
    const group = [from];
    seen.add(from);
    for (const at of group) {
      for (const r of good)
        if (r.cells.includes(at))
          for (const c of r.cells)
            if (counted.has(c) && !seen.has(c)) {
              seen.add(c);
              group.push(c);
            }
    }
    const filled = crossings.filter((c, i) => holds[i] && group.includes(c.cell)).length;
    const share = (INTERLOCK_PLAY_SHARE.tiles * group.length) / tiles + (crossings.length ? (INTERLOCK_PLAY_SHARE.crossings * filled) / crossings.length : 0);
    if (share > best.share) best = { finished: false, placed, group, words: good.filter((r) => r.cells.some((c) => group.includes(c))).map((r) => r.word), filled, share };
  }
  const finished = placed === tiles && good.length > 0 && good.length === runs.length && tileGridConnected(cells, size) && holds.every(Boolean);
  return { ...best, finished };
}

const N = INTERLOCK_PLAY.normal;
const E = INTERLOCK_PLAY.easy;
const H = INTERLOCK_PLAY.hard;
const X = INTERLOCK_PLAY.expert;

/** The round intro's score line. */
export const INTERLOCK_PLAY_INTRO = "Use every tile and fill the crosses; bonuses for speed and a clean Done. Up to {max}.";

/** The "?" help and the round intro (tileGridRev 6). */
export const INTERLOCK_PLAY_INSTRUCTIONS: PuzzleInstructions = {
  goal: "Build one crossword with every tile and fill each cross.",
  how: [
    { action: "Tap a tile,", detail: "then a square to place it, or drag it." },
    { action: "Each hollow cross", detail: "needs a word across and a word down through it. It fills when both are real." },
    { action: "Tap Done", detail: "when every tile is down. All of them must connect, in words of 3+ letters." },
    { action: "Moving tiles is free.", detail: "Drag a placed tile back to the rack, or double-tap it, to take it back. Clear empties the grid.", helpOnly: true },
    { action: "Tiles in a real word", detail: `have mint edges; a run that isn’t a word turns coral (on Expert, only after Done). A Done that fails costs ${INTERLOCK_PLAY_MISS} accuracy points; fix it and tap Done again.`, helpOnly: true },
    { action: "Any crossword counts", detail: "if every tile is used and every cross is filled; it need not be ours.", helpOnly: true },
    { action: "Words are checked", detail: "against a standard British English dictionary.", helpOnly: true },
    {
      action: "Levels:",
      detail: `Easy is ${E.tiles} tiles on a ${E.size} by ${E.size} board with one cross, ${E.timeLimitMs / 1000} seconds; Normal ${N.tiles} tiles and two crosses; Hard ${H.tiles} tiles on ${H.size} by ${H.size} with one cross that needs its own letter, ${H.timeLimitMs / 1000} seconds; Expert ${X.tiles} tiles and three linked crosses, words checked only on Done, ${X.timeLimitMs / 1000} seconds.`,
      helpOnly: true,
    },
  ],
  score: playScoreHelp({
    finish: "use every tile in one crossword with every cross filled",
    levels: INTERLOCK_PLAY,
    skill: { label: "Accuracy", how: `all of it, less ${INTERLOCK_PLAY_MISS} for each Done that fails` },
    unfinished: "your largest connected group of real words: mostly its tiles, then the crosses it fills",
  }),
};
