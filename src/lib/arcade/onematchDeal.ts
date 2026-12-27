/**
 * One Match's deal (server only): five boards from the room seed, each bigger than the last.
 *
 * Every board is played from every bomb (and with the loose bomb turned every way) before it is kept, so what is known of
 * it is proved, not hoped: exactly one bomb takes the whole board; a match dropped blind takes no more than the level's
 * share of it on average; at least two wrong bombs nearly do it; and above Easy the quick trick (light the one bomb no arm points at)
 * does not find it. Hard's winning chain needs the loose bomb turned; Expert's also needs its slow fuses to be slow.
 */
import type { ArcadeInputEvent } from "./engine";
import { rngBelow } from "./engine";
import {
  OM_BOARDS,
  OM_DX,
  OM_DY,
  OM_INPUT,
  OM_LOOSE,
  OM_MAX_BEATS,
  OM_SLOW,
  OM_SLOW_BEATS,
  OM_UNIT,
  ONE_MATCH_LEVEL_SPECS,
  omArms,
  omChain,
  omLoose,
  omTurned,
  type OneMatchBoard,
  type OneMatchLevel,
  type OneMatchLevelSpec,
} from "./onematch";

const ONE = [1, 2, 4, 8] as const;
const TWO = [3, 5, 6, 9, 10, 12] as const;
const THREE = [7, 11, 13, 14] as const;
/** A wrong bomb that blows at least this much is a near miss (per cent); a board has at least OM_NEAR of them. */
export const OM_NEAR_SHARE = 65;
export const OM_NEAR = 2;

/** The most changes tried on one scatter of bombs, each way, before a new scatter. */
const WALK = 140;

export interface OneMatchWin {
  start: number;
  turns: number;
}
interface Try extends OneMatchWin {
  count: number;
  gaps: number;
  beats: number;
}

/** Every bomb lit, with the loose bomb turned every way that differs. */
export function omTries(board: OneMatchBoard): Try[] {
  const loose = omLoose(board);
  const arms = loose < 0 ? 0 : omArms(board.cells[loose]!);
  const ways = loose < 0 ? 1 : arms === 5 || arms === 10 ? 2 : 4;
  const out: Try[] = [];
  for (let turns = 0; turns < ways; turns++)
    for (let start = 0; start < board.cells.length; start++) {
      if (!board.cells[start]) continue;
      const c = omChain(board, start, turns);
      out.push({ start, turns, count: c.count, gaps: c.gaps, beats: c.beats });
    }
  return out;
}

const LIT = new Uint8Array(64);
const GONE = new Uint8Array(64);
const WAVES: number[][] = Array.from({ length: 200 }, () => []);
/** How many bombs a match on `start` takes, as `omChain` counts them, without the rest of its story (the search's inner loop). */
export function omCount(board: OneMatchBoard, start: number, slow = true): number {
  const { w, h, cells } = board;
  const n = w * h;
  LIT.fill(255, 0, n);
  GONE.fill(0, 0, n);
  LIT[start] = 0;
  WAVES[0]!.push(start);
  let count = 0;
  let last = 0;
  for (let t = 0; t <= last; t++) {
    const wave = WAVES[t]!;
    // A bomb is on two waves when a plain blast beat the one that lit it first: only the earlier one is its own.
    let live = 0;
    for (const i of wave) if (LIT[i] === t && !GONE[i]) (GONE[i] = 1), (wave[live++] = i);
    count += live;
    for (let q = 0; q < live; q++) {
      const i = wave[q]!;
      const arms = cells[i]!;
      for (let k = 0; k < 4; k++) {
        if (!(arms & (1 << k))) continue;
        const dx = OM_DX[k]!;
        const step = dx + OM_DY[k]! * w;
        let left = dx > 0 ? w - 1 - (i % w) : dx < 0 ? i % w : k === 0 ? (i / w) | 0 : h - 1 - ((i / w) | 0);
        for (let j = i + step; left > 0; left--, j += step) {
          if (!cells[j] || GONE[j]) continue;
          const at = t + 1 + (slow && cells[j]! & OM_SLOW ? OM_SLOW_BEATS : 0);
          if (at < LIT[j]!) {
            LIT[j] = at;
            WAVES[at]!.push(j);
            if (at > last) last = at;
          }
          break;
        }
      }
    }
    wave.length = 0;
  }
  return count;
}

/** The bombs no arm reaches as the board stands. */
export function omUnpointed(board: OneMatchBoard): number[] {
  const { w, h, cells } = board;
  const hit = new Set<number>();
  cells.forEach((c, i) => {
    if (!c) return;
    for (let k = 0; k < 4; k++) {
      if (!(omArms(c) & (1 << k))) continue;
      let x = (i % w) + OM_DX[k]!;
      let y = Math.trunc(i / w) + OM_DY[k]!;
      while (x >= 0 && y >= 0 && x < w && y < h) {
        if (cells[y * w + x]) {
          hit.add(y * w + x);
          break;
        }
        x += OM_DX[k]!;
        y += OM_DY[k]!;
      }
    }
  });
  return cells.map((c, i) => (c && !hit.has(i) ? i : -1)).filter((i) => i >= 0);
}

/** Whether a board may be dealt at a level: null, or what is wrong with it (onematch-check reads it too). */
export function omBoardFault(board: OneMatchBoard, spec: OneMatchLevelSpec): string | null {
  const tries = omTries(board);
  const bombs = board.cells.filter(Boolean).length;
  const wins = tries.filter((t) => t.count === bombs);
  if (wins.length !== 1) return `${wins.length} ways to take the board`;
  const win = wins[0]!;
  if (win.gaps < spec.gaps) return "too few gaps";
  if (tries.some((t) => t.beats > OM_MAX_BEATS)) return "too long a chain";
  if (spec.loose !== omLoose(board) >= 0) return "the loose bomb";
  if (spec.loose && win.turns === 0) return "the loose bomb need not turn";
  if (spec.loose && win.start === omLoose(board)) return "the loose bomb is the start";
  const as = tries.filter((t) => t.turns === win.turns);
  if (tries.reduce((n, t) => n + t.count, 0) * 100 > spec.blind * tries.length * bombs) return "a blind match does too well";
  if (as.filter((t) => t.count < bombs && t.count * 100 >= OM_NEAR_SHARE * bombs).length < OM_NEAR) return "no near misses";
  if (spec.gaps > 0) {
    const bare = omUnpointed(board);
    if (bare.length === 1 && bare[0] === win.start) return "the quick trick finds it";
  }
  if (board.cells.filter((c) => c & OM_SLOW).length !== spec.slow) return "slow fuses";
  if (spec.slow) {
    const plain = { ...board, cells: board.cells.map((c) => c & ~OM_SLOW) };
    if (omChain(plain, win.start, win.turns).count === bombs) return "the slow fuses do not matter";
  }
  return null;
}

/** A board of `bombs` bombs, or null when this stretch of the seed gives none. */
function tryBoard(draw: (bound: number) => number, spec: OneMatchLevelSpec, bombs: number): OneMatchBoard | null {
  const n = spec.w * spec.h;
  const pick = <T>(list: readonly T[]): T => list[draw(list.length)]!;
  const roll = () => {
    const p = draw(100);
    return p < spec.arms[0] ? pick(ONE) : p < spec.arms[0] + spec.arms[1] ? pick(TWO) : pick(THREE);
  };
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = draw(i + 1);
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  const spots = order.slice(0, bombs);
  const cells = new Array<number>(n).fill(0);
  spots.forEach((at, i) => (cells[at] = roll() | (i < spec.slow ? OM_SLOW : 0)));
  const board: OneMatchBoard = { w: spec.w, h: spec.h, cells };
  const best = () => {
    let most = 0;
    for (const at of spots) most = Math.max(most, omCount(board, at));
    return most;
  };
  // Redraw one bomb's arms at a time, keeping what does no worse, until one match takes the lot; then go on the same way
  // among the boards one match takes, until one of them is a board to deal.
  let most = best();
  for (let k = 0; k < WALK && most < bombs; k++) step();
  if (most < bombs) return null;
  for (let k = 0; k < WALK; k++) {
    if (finish()) return board;
    step();
  }
  return null;

  function step(): void {
    const at = pick(spots);
    const was = cells[at]!;
    cells[at] = roll() | (was & OM_SLOW);
    const now = best();
    if (now >= most) most = now;
    else cells[at] = was;
  }
  function finish(): boolean {
    const starts = spots.filter((at) => omCount(board, at) === bombs);
    if (starts.length !== 1) return false;
    const start = starts[0]!;
    if (spec.slow && omCount(board, start, false) === bombs) return false;
    if (!spec.loose) return omBoardFault(board, spec) === null;
    // Loosen one bomb and turn it away: the first (in the seed's own order) that leaves one way to take the board.
    for (const at of spots) {
      const was = cells[at]!;
      if (at === start || omArms(was) === 5 || omArms(was) === 10) continue;
      cells[at] = omTurned(omArms(was), 1 + draw(3)) | (was & OM_SLOW) | OM_LOOSE;
      if (omBoardFault(board, spec) === null) return true;
      cells[at] = was;
    }
    return false;
  }
}

/** The round's five boards. The same seed and level always deal the same boards. */
export function dealOneMatch(seed: number, level: OneMatchLevel): OneMatchBoard[] {
  const spec = ONE_MATCH_LEVEL_SPECS[level];
  let state = (seed >>> 0 || 1) | 0;
  const draw = (bound: number): number => {
    const next = rngBelow(state, bound);
    state = next.state;
    return next.value;
  };
  const boards: OneMatchBoard[] = [];
  for (let i = 0; i < OM_BOARDS; i++) {
    let board: OneMatchBoard | null = null;
    while (!board) board = tryBoard(draw, spec, spec.bombs[i]!);
    boards.push(board);
  }
  return boards;
}

/** The one bomb that takes a dealt board, and the loose bomb's turns. */
export function omWin(board: OneMatchBoard): OneMatchWin {
  const bombs = board.cells.filter(Boolean).length;
  const win = omTries(board).find((t) => t.count === bombs)!;
  return { start: win.start, turns: win.turns };
}

/** What a thumb does to win a board from `tick`: the taps, the drag up to the bomb, the release. One event a tick. */
export function omWinEvents(board: OneMatchBoard, win: OneMatchWin, tick: number): ArcadeInputEvent[] {
  const out: ArcadeInputEvent[] = [];
  let t = tick;
  const push = (a: number, b: number, c: number) => out.push({ t: t++, k: OM_INPUT, a, b, c, d: 0 });
  const mid = (i: number): [number, number] => [(i % board.w) * OM_UNIT + OM_UNIT / 2, Math.trunc(i / board.w) * OM_UNIT + OM_UNIT / 2];
  for (let q = 0; q < win.turns; q++) {
    push(...mid(omLoose(board)), 2);
    t += 5;
  }
  const [a, b] = mid(win.start);
  const from = [(board.w * OM_UNIT) / 2, (board.h + 1) * OM_UNIT];
  for (let k = 0; k <= 10; k++) push(Math.trunc(from[0]! + ((a - from[0]!) * k) / 10), Math.trunc(from[1]! + ((b - from[1]!) * k) / 10), 1);
  push(a, b, 0);
  return out;
}
