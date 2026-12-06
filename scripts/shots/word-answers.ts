/**
 * Full answers for the fixed intro examples of the word games: the screenshot tool
 * (scripts/shots/capture.ts, "full" phase) swaps one into the practice grade request
 * instead of an empty answer, so each reveal is shown at its fullest. Reads the
 * example's server-side solution (dev tool only).
 */
import { encodeStrikeout } from "../../src/lib/duel/strikeout";
import { encodeCodeword } from "../../src/lib/duel/codeword";
import { encodeSwapword, type SwSwap } from "../../src/lib/duel/swapword";
import { wsEncode } from "../../src/lib/duel/wordSearch";
import { encodeTileGrid } from "../../src/lib/duel/tileGrid";
import { applyShift, shiftToken, wordSlideSize, type SlideShift } from "../../src/lib/duel/wordSlide";
import type { PuzzleData } from "../../src/lib/duel/types";

/** The fullest honest answer for a word game's intro example, or null for other games. */
export function wordAnswer(puzzle: PuzzleData): string | null {
  const p = puzzle as PuzzleData & Record<string, unknown>;
  switch (p.type) {
    case "wordsmith":
      return (p.words ?? []).map((w) => w.word).join(",");
    case "wordhunt":
      // A strong real run: the 30 longest words (the board allows hundreds).
      return (p.words ?? [])
        .slice(0, 30)
        .map((w) => `${w.word}:${w.path.join("-")}`)
        .join(",");
    case "tilegrid":
      return p.solution ? encodeTileGrid(p.solution) : "";
    case "wordsearch":
      return wsEncode((p.placements ?? []).map((pl) => [...pl.cells]));
    case "letterwheel":
      return (p.words ?? []).join(",");
    case "strikeout":
      if ((p.strikeoutRev ?? 1) >= 2) return (p.words ?? []).map((word, i) => `${i}${word.toUpperCase()}`).join(",");
      return encodeStrikeout(
        (p.words ?? []).map((word, row) => ({
          kind: "solve" as const,
          row,
          word: word.toUpperCase(),
        })),
      );
    case "codeword": {
      const given = new Set(p.givens.map((g) => g.n));
      const sol = p.solution ?? "";
      return encodeCodeword(
        [...sol].flatMap((letter, i) => (given.has(i + 1) ? [] : [{ n: i + 1, letter }])),
      );
    }
    case "swapword":
      return encodeSwapword(swapwordSwaps(puzzle));
    default:
      return null;
  }
}

/**
 * Swapword's swaps from the start to the solution, never moving a tile already home: a swap sending both tiles home
 * first, else one sending a tile home that leaves the most such pairs (reaches the example's minimum of 11).
 */
export function swapwordSwaps(puzzle: PuzzleData): SwSwap[] {
  const p = puzzle as PuzzleData & { start?: string; solution?: string };
  const sol = p.solution ?? "";
  const board = [...(p.start ?? "")];
  const swaps: SwSwap[] = [];
  const pairsIn = (b: string[], wrong: number[]) => {
    let n = 0;
    for (const x of wrong) for (const y of wrong) if (x < y && b[x] !== sol[x] && b[x] === sol[y] && b[y] === sol[x]) n++;
    return n;
  };
  for (let guard = 0; guard < board.length; guard++) {
    const wrong = board.flatMap((ch, i) => (ch !== sol[i] ? [i] : []));
    if (!wrong.length) break;
    let pick: SwSwap | null = null;
    for (const i of wrong) for (const j of wrong) if (!pick && i < j && board[i] === sol[j] && board[j] === sol[i]) pick = [i, j];
    if (!pick) {
      let best = -1;
      for (const i of wrong)
        for (const j of wrong) {
          if (i === j || board[j] !== sol[i]) continue;
          const next = [...board];
          [next[i], next[j]] = [next[j]!, next[i]!];
          const score = pairsIn(next, wrong);
          if (score > best) [best, pick] = [score, [Math.min(i, j), Math.max(i, j)]];
        }
    }
    if (!pick) break;
    const [i, j] = pick;
    [board[i], board[j]] = [board[j]!, board[i]!];
    swaps.push(pick);
  }
  return swaps;
}

/**
 * Slider: a shortest line of shifts (tokens such as "r2+") from the dealt grid to the dealt words, by a
 * meet-in-the-middle search (the example's par is at most 8, so 4 + 4 slides from each end).
 */
export function wordSlideLine(puzzle: PuzzleData): string[] {
  const p = puzzle as PuzzleData & { grid?: string[]; words?: string[]; par?: number; size?: number };
  const size = wordSlideSize(p as never);
  const start = (p.grid ?? []).join("");
  const goal = (p.words ?? []).join("");
  if (!start || start === goal) return [];
  const shifts: SlideShift[] = [];
  for (const axis of ["r", "c"] as const)
    for (let index = 0; index < size; index++) for (const dir of [1, -1] as const) shifts.push({ axis, index, dir });
  const step = (state: string, s: SlideShift) => applyShift([...state], s, new Set(), size).join("");
  const grow = (from: string, depth: number, invert: boolean) => {
    const seen = new Map<string, SlideShift[]>([[from, []]]);
    let frontier = [from];
    for (let d = 0; d < depth; d++) {
      const next: string[] = [];
      for (const state of frontier)
        for (const s of shifts) {
          const to = step(state, invert ? { ...s, dir: (-s.dir) as 1 | -1 } : s);
          if (seen.has(to)) continue;
          seen.set(to, [...seen.get(state)!, s]);
          next.push(to);
        }
      frontier = next;
    }
    return seen;
  };
  const half = Math.ceil((p.par ?? 8) / 2);
  const ahead = grow(start, half, false);
  const back = grow(goal, (p.par ?? 8) - half, true);
  let best: SlideShift[] | null = null;
  for (const [state, line] of ahead) {
    const rest = back.get(state);
    if (!rest) continue;
    const whole = [...line, ...[...rest].reverse()];
    if (!best || whole.length < best.length) best = whole;
  }
  if (!best) throw new Error("wordslide: no line to the dealt words within par");
  return best.map(shiftToken);
}
