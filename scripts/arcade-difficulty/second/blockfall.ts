/**
 * Blockzone's second pair of hands (2 Jan 2027, after a second review found a master averaging 143): written apart from the
 * skill-band player, with its own eye for a board and its own clock, so the level settings are not tuned to one player's habits.
 * The legal landings come from the shared planner; how they are judged and how long they take do not.
 */
import { BF_ROWS, BF_W, type BfState } from "../../../src/lib/arcade/blockfall";
import { bfCandidates } from "../../blockfall/planner";
import { driveEvents } from "../../arcade-skill-bands/bot";
import { gameOf, play } from "../bands";
import type { Player, Strength } from "../lib";

/** Ticks to see and decide, ticks a gesture, how often the pick is careless, how many rows a clear is worth waiting for. */
const HANDS: Record<Strength, { think: number; hand: number; careless: number; greed: number }> = {
  beginner: { think: 84, hand: 20, careless: 0.2, greed: 0 },
  good: { think: 42, hand: 13, careless: 0.06, greed: 0.6 },
  master: { think: 21, hand: 10, careless: 0.01, greed: 1.6 },
};

/** The classic eye: how flat and whole the board is, read from row and column breaks, buried gaps and deep wells. */
function eye(b: readonly number[], rows: number, greed: number): number {
  let rowBreaks = 0, colBreaks = 0, gaps = 0, wells = 0, top = 0;
  const h: number[] = [];
  for (let x = 0; x < BF_W; x++) {
    let prev = 0, seen = false, height = 0;
    for (let y = 0; y < BF_ROWS; y++) {
      const c = b[y * BF_W + x] ? 1 : 0;
      if (c && !seen) { seen = true; height = BF_ROWS - y; }
      if (!c && seen) gaps++;
      if (c !== prev) colBreaks++;
      prev = c;
    }
    h.push(height);
    top = Math.max(top, height);
  }
  for (let y = BF_ROWS - top; y < BF_ROWS; y++) {
    let prev = 1;
    for (let x = 0; x < BF_W; x++) { const c = b[y * BF_W + x] ? 1 : 0; if (c !== prev) rowBreaks++; prev = c; }
    if (!prev) rowBreaks++;
  }
  for (let x = 0; x < BF_W; x++) {
    const d = Math.min(h[x - 1] ?? 99, h[x + 1] ?? 99) - h[x]!;
    if (d > 1) wells += (d * (d + 1)) / 2;
  }
  const high = Math.max(0, top - 9);
  return -3.2 * rowBreaks - 9.3 * colBreaks - 7.9 * gaps - 3.4 * wells - 4 * high * high + 3 * rows + 9 * greed * rows * Math.max(0, rows - 1);
}

export const player: Player = (puzzle, strength) => {
  const me = HANDS[strength];
  const game = gameOf(puzzle);
  let r = (puzzle.seed ^ 0x5bd1e995) >>> 0;
  const rnd = (): number => ((r = (Math.imul(r, 1664525) + 1013904223) >>> 0) / 4294967296);
  let piece = -1, go = -1;
  let queue: { t: number; k: number; a: number }[] = [];
  const { events } = driveEvents<BfState>(game, (s, t) => {
    if (s.pieces !== piece) { piece = s.pieces; queue = []; go = t + Math.round(me.think * (0.7 + 0.6 * rnd())); }
    if (go >= 0 && t >= go) {
      go = -1;
      const ranked = bfCandidates(s, false).filter((c) => c.after.ended !== 2).map((c) => ({ c, v: eye(c.after.board, c.lines, me.greed) })).sort((p, q) => q.v - p.v);
      const pick = ranked[rnd() < me.careless ? Math.min(ranked.length - 1, 1 + Math.floor(rnd() * 5)) : 0];
      let at = t;
      queue = (pick?.c.moves ?? []).map((m) => { const e = { t: at, k: m.k, a: m.a }; at += me.hand; return e; });
    }
    if (queue.length && queue[0]!.t <= t) { const e = queue.shift()!; return { k: e.k, a: e.a, b: 0, c: 0, d: 0 }; }
    return null;
  }, game.init(puzzle.seed) as BfState);
  return play(puzzle, { events });
};
