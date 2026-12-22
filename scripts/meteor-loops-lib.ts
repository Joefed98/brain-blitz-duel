/** Hand-built boards for meteor-loops-check: a snakeRev 18 state with the tail, stars and rocks a test needs. */
import type { Level } from "@/lib/levels/levels";
import { isSnakeLoops, LOOP_DX, LOOP_DY, snakeLoopsFor, snakeLoopStepTicks, type SnakeLoopsState } from "@/lib/arcade/snakeLoops";

export const COLS = 19;
export const ROWS = 34;
export const at = (row: number, col: number) => row * COLS + col;

export interface Board {
  /** The tail as moves from its oldest square: "r3 u2" is three right, then two up. The head is where it ends. */
  from: [number, number];
  path: string;
  level?: Level;
  singles?: number[];
  group?: number[];
  gold?: number;
  rocks?: number[];
  warps?: number[];
  /** Squares laid since the last reset (all of the tail when left out). */
  trail?: number;
  over?: Partial<SnakeLoopsState>;
  lp?: Partial<SnakeLoopsState["lp"]>;
}

const LETTER: Record<string, number> = { u: 0, r: 1, d: 2, l: 3 };
export const dirsOf = (path: string): number[] => path.trim().split(/\s+/).filter(Boolean).flatMap((p) => Array<number>(Number(p.slice(1) || 1)).fill(LETTER[p[0]!]!));

/** Five single stars well out of the way, so no test meets one by accident and none is topped up. */
const FAR = [at(33, 1), at(33, 3), at(33, 5), at(33, 7), at(33, 9)];

export function board(b: Board): SnakeLoopsState {
  const base = snakeLoopsFor(b.level ?? "easy").init(1);
  if (!isSnakeLoops(base)) throw new Error("not snakeRev 18");
  const dirs = dirsOf(b.path);
  let [row, col] = b.from;
  const cells = [at(row, col)];
  for (const d of dirs) { row += LOOP_DY[d]!; col += LOOP_DX[d]!; cells.push(at(row, col)); }
  const body = cells.reverse();
  const dir = dirs[dirs.length - 1] ?? 0;
  const singles = [...(b.singles ?? []), ...FAR].slice(0, Math.max(5, b.singles?.length ?? 0));
  return {
    ...base,
    body,
    dir,
    nextDir: dir,
    warps: b.warps ?? [],
    rocks: b.rocks ?? [],
    rockSlots: [],
    pellet: singles[0]!,
    acted: 1,
    ...b.over,
    lp: { ...base.lp, trail: b.trail ?? body.length - 1, singles, group: b.group ?? [], gold: b.gold ?? -1, groups: [], ...b.lp },
  };
}

/** Plays moves ("u1 l2") by the real step function, one press on the tick before each turn. Stops at a crash or the end. */
export function go(state: SnakeLoopsState, path: string): SnakeLoopsState {
  const game = snakeLoopsFor(state.lp.level);
  let s = state;
  for (const d of dirsOf(path)) {
    const used = s.graceUsed ?? 0;
    const due = snakeLoopStepTicks(s) - s.sinceMove;
    for (let i = 1; i <= due; i++) {
      s = game.step(s, i === due && d !== s.dir ? { t: s.tick + 1, k: 4, a: d, b: 0, c: 0, d: 0 } : null) as SnakeLoopsState;
    }
    if (game.isOver(s) || (s.graceUsed ?? 0) > used) return s;
  }
  return s;
}

/**
 * The fewest protected moves that let a head get clear after an empty crossing, for one shape: `loop` and the rest of the
 * bright tail all turn dangerous at once and nothing moves off (the tail may be growing). Clear means outside every
 * square the shape walls in. `dir` is the way the head came in.
 */
export function movesToClear(tail: readonly (readonly [number, number])[], head: readonly [number, number], dir: number): number {
  const key = (x: number, y: number) => (y + 64) * 128 + x + 64;
  const wall = new Set(tail.map(([x, y]) => key(x, y)));
  // Beyond the shape: flood from outside its box.
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [x, y] of tail) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const out = new Set<number>([key(x0 - 1, y0 - 1)]);
  const stack: [number, number][] = [[x0 - 1, y0 - 1]];
  while (stack.length) {
    const [x, y] = stack.pop()!;
    for (let d = 0; d < 4; d++) {
      const nx = x + LOOP_DX[d]!, ny = y + LOOP_DY[d]!;
      if (nx < x0 - 1 || nx > x1 + 1 || ny < y0 - 1 || ny > y1 + 1 || wall.has(key(nx, ny)) || out.has(key(nx, ny))) continue;
      out.add(key(nx, ny));
      stack.push([nx, ny]);
    }
  }
  // The route whose last step on the tail comes soonest.
  for (let safe = 0; safe < 12; safe++) {
    const seen = new Set<number>();
    let edge: [number, number, number][] = [[head[0], head[1], dir]];
    for (let n = 1; n <= 40 && edge.length; n++) {
      const next: [number, number, number][] = [];
      for (const [x, y, d] of edge) for (const turn of [0, 1, 3]) {
        const nd = (d + turn) & 3;
        const nx = x + LOOP_DX[nd]!, ny = y + LOOP_DY[nd]!;
        const k = key(nx, ny);
        if (n > safe && wall.has(k)) continue;
        if (n > safe && (out.has(k) || nx < x0 || nx > x1 || ny < y0 || ny > y1)) return safe;
        const mark = (n <= safe ? n * 100000 : 0) + k * 4 + nd + (n <= safe ? 10_000_000 : 0);
        if (seen.has(mark)) continue;
        seen.add(mark);
        next.push([nx, ny, nd]);
      }
      edge = next;
    }
  }
  return 12;
}
