/**
 * What a player can do on a Coral Pop reef (bubbleRev 17): every place the gun can reach, with the steadiest angle for it,
 * and every shot the loaded bubble, the next one and the earned shots make there. Shared by the planning player that
 * proves the deals (coral-shots-oracle.ts) and the players the levels are tuned on (coral-shots-players.ts).
 */
import {
  BUB_BOMB, BUB_COLS, BUB_D, BUB_JOKER, BUB_LAGOON_H, BUB_LINE, BUB_R, BUB_ROW_H, BUB_SHOOTER_LIFT, BUB_SHOOTER_X, BUB_SPECIALS, BUB_SPEED, BUB_TOP, BUB_WALL, BUB_WORLD_W,
  bubCellX, bubRowCols, bubSpeed, bubV16Aim, bubV17Fired, bubV17See, bubV17SeeAt, type BubState, type BubV17Seen,
} from "../src/lib/arcade/bubble";
import { setLength } from "../src/lib/arcade/engine";

/** The release for an angle from straight up, in half degrees. */
export function shotAt(half: number): { a: number; b: number } {
  const r = (half * Math.PI) / 360;
  return { a: Math.round(BUB_SPEED * Math.sin(r)), b: -Math.round(BUB_SPEED * Math.cos(r)) };
}
export const WIDEST = 156;

const LEFT = (BUB_WALL + BUB_R) * 256;
const RIGHT = (BUB_WORLD_W - BUB_WALL - BUB_R) * 256;
const SPAN = RIGHT - LEFT;
/** A place on the unfolded path, folded back between the walls: bounces are exact mirrors in the sim's integers. */
function fold(x: number): number {
  let q = (x - LEFT) % (2 * SPAN);
  if (q < 0) q += 2 * SPAN;
  return LEFT + (q > SPAN ? 2 * SPAN - q : q);
}
/**
 * bubV16Aim's own answer, reached sooner: it jumps to the first tick near the reef and looks only at the cells beside the
 * shot (coral-shots-check proves the two agree).
 */
export function quickAim(grid: readonly number[], descents: number, vx: number, vy: number): number | null {
  if (vy >= 0) return null;
  const aimed = setLength(vx, vy, bubSpeed({ worldH: BUB_LAGOON_H }));
  const ceiling = BUB_TOP + BUB_R + descents * BUB_ROW_H;
  const reach = (BUB_D - 2) ** 2;
  let low = grid.length - 1;
  while (low >= 0 && !grid[low]) low--;
  const near = low < 0 ? ceiling : ceiling + Math.floor(low / BUB_COLS) * BUB_ROW_H + BUB_D;
  const x0 = BUB_SHOOTER_X * 256;
  const y0 = (BUB_LAGOON_H - BUB_SHOOTER_LIFT) * 256;
  const sx = Math.trunc(aimed.vx / 4);
  const sy = Math.trunc(aimed.vy / 4);
  for (let t = Math.max(0, Math.floor((y0 - (near + 2) * 256) / -aimed.vy) - 1); t < 5400; t++)
    for (let sub = 1; sub <= 4; sub++) {
      const x = Math.trunc(fold(x0 + t * aimed.vx + (sub === 4 ? aimed.vx : sub * sx)) / 256);
      const y = Math.trunc((y0 + t * aimed.vy + (sub === 4 ? aimed.vy : sub * sy)) / 256);
      let touched = y <= ceiling;
      const at = (y - ceiling) / BUB_ROW_H;
      for (let row = Math.max(0, Math.floor(at) - 1); row <= Math.floor(at) + 2 && row < 20 && !touched; row++) {
        const dy = ceiling + row * BUB_ROW_H - y;
        if (dy * dy > reach) continue;
        const mid = Math.round((x - bubCellX(row, 0)) / BUB_D);
        for (let col = Math.max(0, mid - 1); col <= mid + 1 && col < bubRowCols(row); col++) {
          const dx = bubCellX(row, col) - x;
          if (grid[row * BUB_COLS + col] && dx * dx + dy * dy <= reach) touched = true;
        }
      }
      if (!touched) continue;
      // The free cell nearest the shot that touches the ceiling or a bubble, lowest index first on a tie.
      let best = -1;
      let least = 58 * 58;
      for (let row = Math.max(0, Math.floor(at) - 2); row <= Math.floor(at) + 3 && row < 20; row++) {
        const dy = ceiling + row * BUB_ROW_H - y;
        for (let col = 0; col < bubRowCols(row); col++) {
          const i = row * BUB_COLS + col;
          const dx = bubCellX(row, col) - x;
          if (grid[i] || dx * dx + dy * dy >= least) continue;
          const o = row % 2;
          const held = row === 0 || (col > 0 && grid[i - 1]) || (col + 1 < bubRowCols(row) && grid[i + 1]) || sides(row - 1, col - 1 + o, grid) || sides(row + 1, col - 1 + o, grid);
          if (!held) continue;
          least = dx * dx + dy * dy;
          best = i;
        }
      }
      return best >= 0 ? best : (bubV16Aim(grid, descents, vx, vy)?.cell ?? null);
    }
  return null;
}
const sides = (row: number, col: number, grid: readonly number[]): boolean =>
  row >= 0 && row < 20 && [col, col + 1].some((c) => c >= 0 && c < bubRowCols(row) && Boolean(grid[row * BUB_COLS + c]));

export interface Spot {
  key: number | string;
  /** Half degrees: the middle of the widest run of angles that do the same, and how wide it is. */
  aim: number;
  width: number;
}
/** Runs of neighbouring angles that do the same, the widest for each result; `least` half degrees wide at least. */
function runs(read: (half: number) => number | string | null, step: number, least: number): Spot[] {
  const best = new Map<number | string, Spot>();
  let key: number | string | null = null;
  let from = -WIDEST;
  for (let h = -WIDEST; h <= WIDEST + step; h += step) {
    const now = h > WIDEST ? null : read(h);
    if (now === key) continue;
    const width = h - step - from;
    if (key !== null && width >= least && width > (best.get(key)?.width ?? -1)) best.set(key, { key, aim: Math.round((from + h - step) / 2), width });
    key = now;
    from = h;
  }
  return [...best.values()];
}
export const cellSpots = (s: BubState, step = 1, least = 2): Spot[] =>
  runs((h) => {
    const { a, b } = shotAt(h);
    return quickAim(s.grid, s.descents, a, b);
  }, step, least);

export interface Option {
  swap: boolean;
  /** 0 the coloured bubble, else the seat fired (1 Joker, 2 Mine, 3 Torpedo). */
  arm: number;
  aim: number;
  width: number;
  seen: BubV17Seen;
  after: BubState;
}
const swapped = (s: BubState): BubState => {
  const queue = [...s.queue];
  queue[s.queueAt] = s.queue[s.queueAt + 1]!;
  queue[s.queueAt + 1] = s.queue[s.queueAt]!;
  return { ...s, queue };
};

/** Every different shot open now. `arms` leaves the earned shots out when false. */
export function options(s: BubState, step = 1, least = 2, arms = true, spots = cellSpots(s, step, least)): Option[] {
  const out: Option[] = [];
  const add = (base: BubState, swap: boolean, arm: number) => {
    for (const spot of spots) {
      const seen = bubV17SeeAt(base, spot.key as number);
      // An earned shot that does nothing is never worth weighing.
      if (arm && !seen.settled.waves[0]!.popped.length) continue;
      out.push({ swap, arm, aim: spot.aim, width: spot.width, seen, after: bubV17Fired(base, seen) });
    }
  };
  add(s, false, 0);
  if (s.queue[s.queueAt] !== s.queue[s.queueAt + 1]) add(swapped(s), true, 0);
  if (!arms) return out;
  for (const value of [BUB_JOKER, BUB_BOMB]) {
    const k = BUB_SPECIALS.indexOf(value as never);
    if (s.seats![k]) add({ ...s, arm: k + 1 }, false, k + 1);
  }
  if (s.seats![2]) {
    const base = { ...s, arm: BUB_SPECIALS.indexOf(BUB_LINE) + 1 };
    const seenAt = new Map<string, BubV17Seen>();
    for (const spot of runs((h) => {
      const { a, b } = shotAt(h);
      const seen = bubV17See(base, a, b);
      if (!seen?.settled.waves[0]!.popped.length) return null;
      const key = seen.settled.waves[0]!.popped.join();
      seenAt.set(key, seen);
      return key;
    }, Math.max(2, step), Math.max(2, least))) {
      const seen = seenAt.get(spot.key as string)!;
      out.push({ swap: false, arm: 3, aim: spot.aim, width: spot.width, seen, after: bubV17Fired(base, seen) });
    }
  }
  return out;
}
