/**
 * Lightbender on laserRev 5: the exact fewest mirrors. Server-only, pure.
 *
 * Follows the beam exactly as `traceBeam` does and decides each square the first time a beam crosses it (left empty, a
 * mirror either way, or the glass either way), so every layout whose pieces all meet a beam is found exactly once.
 * Mirrors are tried 0, 1, 2, … up to `max`; the first count with a layout is the par, and `layouts` holds all of them.
 * The one cut is safe: some dark gem that even a free choice on every undecided square can't reach with the mirrors left
 * and the glass in hand. On the way to one gem any piece need bend the beam at most twice: of its visits, every one but a
 * full about-turn can be cut short by turning, or not turning, at the first. So the bends allowed are twice the pieces.
 * `cut = false` searches without it (the check compares the two).
 */
import { laserStep, reflect, sideOf } from "./laser";
import { LASER_CELLS, type BeamDir, type LaserPuzzleData, type MirrorKind, type MirrorPlacement } from "./types";

const DIRS: BeamDir[] = ["U", "D", "L", "R"];
const NEXT = new Int16Array(LASER_CELLS * 4);
for (let c = 0; c < LASER_CELLS; c++) DIRS.forEach((d, i) => (NEXT[c * 4 + i] = laserStep(c, d) ?? -1));
/** Pieces: 1 "/", 2 "\", 3 GL, 4 GR. */
const KINDS: (MirrorKind | null)[] = [null, "/", "\\", "GL", "GR"];
const TURN = [[], ...(["/", "\\"] as const).map((k) => DIRS.map((d) => DIRS.indexOf(reflect(d, k)))), ...(["GL", "GR"] as const).map((k) => DIRS.map((d) => DIRS.indexOf(sideOf(d, k))))];

export type LaserGlassBoard = Pick<LaserPuzzleData, "source" | "dir" | "gems" | "bombs" | "blocks" | "directionalGems">;
export interface LaserGlassSolve {
  /** The fewest mirrors, or null when none up to `max` (or the budget ran out). */
  par: number | null;
  layouts: MirrorPlacement[][];
  /** The search ran to its end. */
  complete: boolean;
  steps: number;
}

export function solveLaserGlass(board: LaserGlassBoard, glass: boolean, max: number, budget = 20_000_000, limit = 200, min = 0, cut = true): LaserGlassSolve {
  // 0 open, 1 wall, 2 bomb, 3 a square no piece can stand on.
  const kind = new Uint8Array(LASER_CELLS);
  for (const c of board.blocks) kind[c] = 1;
  for (const c of board.bombs) kind[c] = 2;
  for (const c of [...board.gems, board.source]) kind[c] = 3;
  const gemAt = new Int8Array(LASER_CELLS).fill(-1);
  board.gems.forEach((c, i) => (gemAt[c] = i));
  const from = board.gems.map((c) => {
    const g = board.directionalGems?.find((x) => x.cell === c);
    return g ? DIRS.indexOf(g.from) : -1;
  });
  const all = (1 << board.gems.length) - 1;
  // 0 undecided, 5 left empty, else a piece.
  const put = new Uint8Array(LASER_CELLS);
  const seen = new Uint8Array(LASER_CELLS * 4);
  const heads: number[] = [];
  const cost = new Int8Array(LASER_CELLS * 4);
  let left = 0, glassLeft = glass, lit = 0, steps = 0, spent = false;
  let layouts: MirrorPlacement[][] = [];
  const buckets: number[][] = Array.from({ length: 24 }, () => []);

  /** Whether every dark gem is still in reach of the beam on undecided square `cell` (on, turned or split) or a branch waiting. */
  const reach = (cell: number, h: number): boolean => {
    let need = all & ~lit;
    if (!need || !cut) return true;
    const most = 2 * left + (glassLeft ? 2 : 0);
    cost.fill(127);
    for (let i = 0; i <= most; i++) buckets[i]!.length = 0;
    for (const d of left > 0 || glassLeft ? [h, TURN[1]![h]!, TURN[2]![h]!] : [h]) {
      cost[cell * 4 + d] = 0;
      buckets[0]!.push(cell * 4 + d);
    }
    for (const s of heads) if (cost[s]! > 0) { cost[s] = 0; buckets[0]!.push(s); }
    for (let k = 0; k <= most; k++) {
      const list = buckets[k]!;
      for (let q = 0; q < list.length; q++) {
        const s = list[q]!;
        if (cost[s] !== k) continue;
        const c = NEXT[s]!, d = s & 3;
        if (c < 0 || kind[c] === 1 || kind[c] === 2) continue;
        const g = gemAt[c]!;
        if (g >= 0 && need & (1 << g) && (from[g] === -1 || from[g] === d)) {
          need &= ~(1 << g);
          if (!need) return true;
        }
        const p = put[c]!;
        const go = (nd: number, w: number) => {
          const t = c * 4 + nd;
          if (k + w <= most && k + w < cost[t]!) { cost[t] = k + w; buckets[k + w]!.push(t); }
        };
        if (p === 1 || p === 2) go(TURN[p]![d]!, 0);
        else {
          go(d, 0);
          if (p >= 3 && p <= 4) go(TURN[p]![d]!, 0);
          else if (p === 0 && kind[c] === 0) {
            go(TURN[1]![d]!, 1);
            go(TURN[2]![d]!, 1);
          }
        }
      }
    }
    return false;
  };

  /** Follows the beam leaving (state) onwards; every way it can end is explored before returning. */
  const walk = (start: number): void => {
    if (spent || layouts.length >= limit) return;
    let s = start;
    const marked: number[] = [];
    const wasLit = lit;
    const back = () => { for (const m of marked) seen[m] = 0; lit = wasLit; };
    for (;;) {
      if (seen[s]) break;
      seen[s] = 1;
      marked.push(s);
      const c = NEXT[s]!, d = s & 3;
      if (c < 0 || kind[c] === 1) break;
      if (kind[c] === 2) return back();
      const g = gemAt[c]!;
      if (g >= 0 && (from[g] === -1 || from[g] === d)) lit |= 1 << g;
      const p = put[c]!;
      if (p === 1 || p === 2) { s = c * 4 + TURN[p]![d]!; continue; }
      if (p === 3 || p === 4) {
        heads.push(c * 4 + TURN[p]![d]!);
        walk(c * 4 + d);
        heads.pop();
        return back();
      }
      if (p === 0 && kind[c] === 0) {
        if (++steps > budget) spent = true;
        else if (left === 0 && !glassLeft) { put[c] = 5; walk(c * 4 + d); put[c] = 0; }
        else if (reach(c, d)) {
          put[c] = 5;
          walk(c * 4 + d);
          if (left > 0) {
            left--;
            for (const k of [1, 2]) if (!spent && layouts.length < limit) { put[c] = k; walk(c * 4 + TURN[k]![d]!); }
            left++;
          }
          if (glassLeft) {
            glassLeft = false;
            for (const k of [3, 4]) if (!spent && layouts.length < limit) {
              put[c] = k;
              heads.push(c * 4 + TURN[k]![d]!);
              walk(c * 4 + d);
              heads.pop();
            }
            glassLeft = true;
          }
          put[c] = 0;
        }
        return back();
      }
      s = c * 4 + d;
    }
    // This beam has ended: the next branch, or the shot is over.
    if (heads.length) {
      const next = heads.pop()!;
      walk(next);
      heads.push(next);
    } else if (lit === all && left === 0) {
      const out: MirrorPlacement[] = [];
      for (let c = 0; c < LASER_CELLS; c++) if (put[c]! >= 1 && put[c]! <= 4) out.push({ cell: c, kind: KINDS[put[c]!]! });
      layouts.push(out);
    }
    back();
  };

  for (let k = min; k <= max; k++) {
    left = k;
    layouts = [];
    walk(board.source * 4 + DIRS.indexOf(board.dir));
    if (spent) return { par: null, layouts, complete: false, steps };
    if (layouts.length) return { par: k, layouts, complete: layouts.length < limit, steps };
  }
  return { par: null, layouts: [], complete: true, steps };
}
