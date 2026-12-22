/** Slider `wordSlideRev 8`: the server's replay and grade (rules in slider.ts, the deal in sliderDeal.server.ts). */
import type { Graded } from "../resultShape";
import type { WordSlidePuzzleData } from "../types";
import { markedRowWord, wsRows } from "../wordSlide";
import { checkWordSlideRow } from "../wordSlide.server";
import { playEfficiency, playFinish, playSpeed, playUnfinished } from "./score";
import { decodeSliderActions, replaySlider, sliderSlide, SLIDER_PLAY_ZERO_AT, type SliderBoard } from "./slider";
import type { PlayInput } from "./grade.server";

const isRowWord = (size: number) => (w: string) => checkWordSlideRow(w, size).valid;

export function replaySliderFor(p: WordSlidePuzzleData, answer: string) {
  const size = p.size ?? 5;
  return replaySlider(p, decodeSliderActions(answer, size), isRowWord(size));
}

/** The fewest free slides (nothing locked, links kept) from `from` to `to`, or null past `limit` (at most 7). */
export function sliderDistance(from: readonly string[], to: readonly string[], board: SliderBoard, limit: number): number | null {
  const size = board.size ?? 5;
  const shifts = (["r", "c"] as const).flatMap((axis) =>
    Array.from({ length: size }, (_, index) => index)
      .filter((i) => axis === "r" || !board.links?.some((p) => p[1] === i))
      .flatMap((index) => ([1, -1] as const).map((dir) => ({ axis, index, dir }))),
  );
  const free = new Set<number>();
  const a = from.join("");
  const b = to.join("");
  if (a === b) return 0;
  const seen = [new Map([[a, 0]]), new Map([[b, 0]])] as const;
  const edge = [[a], [b]];
  for (let depth = 1; depth <= limit; depth++) {
    const side = edge[0]!.length <= edge[1]!.length ? 0 : 1;
    const next: string[] = [];
    let best: number | null = null;
    for (const g of edge[side]!) {
      const d = seen[side].get(g)! + 1;
      const cells = [...g];
      for (const s of shifts) {
        const n = sliderSlide(cells, s, free, size, board.links).join("");
        if (seen[side].has(n)) continue;
        seen[side].set(n, d);
        next.push(n);
        const other = seen[1 - side]!.get(n);
        if (other !== undefined) best = Math.min(best ?? Infinity, d + other);
      }
    }
    if (best !== null) return best;
    edge[side] = next;
    if (!next.length) return null;
  }
  return null;
}

/**
 * The grade: every row a word is a finish (150 + speed + moves against the frozen par). Otherwise the share done is the
 * larger of the slides the board has come closer to the dealt words and the rows made into words.
 */
export function gradeSliderPlay(p: WordSlidePuzzleData, { answer, msLeft, limitMs }: PlayInput): Graded {
  const size = p.size ?? 5;
  const replay = replaySliderFor(p, answer);
  const valid = isRowWord(size);
  const validRows = wsRows(size).filter((r) => valid(markedRowWord(replay.grid, r, size)));
  const isCorrect = validRows.length === size;
  const facts: Record<string, unknown> = { solved: isCorrect, moves: replay.moves, par: p.par, rows: validRows.length, validRows, padlocksUsed: replay.spent };
  const base = { answer, correctCount: validRows.length, errors: null, reactionAvgMs: null, storedMs: msLeft, isCorrect };
  if (isCorrect) {
    const s = playFinish(playSpeed(limitMs - msLeft, limitMs, p.fullByMs ?? limitMs), playEfficiency(replay.moves, p.par, SLIDER_PLAY_ZERO_AT * p.par), "par moves");
    return { ...base, score: s.score, extra: { ...facts, parts: s.parts, standard: 1 } };
  }
  const left = replay.moves ? sliderDistance(replay.grid, [...(p.words ?? []).join("")], p, p.par - 1) : null;
  const closer = left === null ? 0 : p.par - left;
  const s = playUnfinished(Math.max(closer / p.par, validRows.length / size));
  return { ...base, score: s.score, extra: { ...facts, otherWordRows: validRows.length, slidesCloser: closer, slidesFromStart: p.par, parts: s.parts, standard: 1 } };
}
