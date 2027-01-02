/**
 * What the drawing of Coral Pop's bubbleRev 17 (earned shots, swinging roots) works out from the sim's own results: where a
 * swing has got to, and what an aimed shot would do to every bubble in the end. Reads the sim, never writes to it.
 */
import { BUB_COLS, BUB_V17_CHAIN_TICKS, BUB_V17_SWING_TICKS, type BubLastShot, type BubSettled, type BubWave } from "./bubble";

/** When each wave of a shot's result starts (its pops), and when its swings do, in ticks from the shot's end. */
export function waveTimes(waves: readonly BubWave[]): { pops: number; swings: number; end: number }[] {
  let at = 0;
  return waves.map((wave, k) => {
    const pops = at;
    const swings = pops + (k ? BUB_V17_CHAIN_TICKS : 0);
    at = swings + (wave.swings.length ? BUB_V17_SWING_TICKS : 0);
    return { pops, swings, end: at };
  });
}

export interface Swinging {
  cells: readonly number[];
  values: readonly number[];
  root: number;
  by: number;
  /** How far through the swing, 0 to 1. */
  p: number;
}
/** The reef part way through a shot's result: what hangs still, and what is swinging. Null once it has settled. */
export function swingStage(last: BubLastShot, tick: number): { grid: number[]; moving: Swinging[] } | null {
  const t = tick - last.tick;
  const times = waveTimes(last.waves);
  if (t >= (times[times.length - 1]?.end ?? 0)) return null;
  const grid = [...last.grid];
  const moving: Swinging[] = [];
  for (let w = 0; w < last.waves.length && times[w]!.pops <= t; w++) {
    const wave = last.waves[w]!;
    for (const i of [...wave.popped, ...wave.fallen]) grid[i] = 0;
    for (const { cells, root, by } of wave.swings) {
      const values = cells.map((i) => grid[i]!);
      for (const i of cells) grid[i] = 0;
      if (t >= times[w]!.end) cells.forEach((i, k) => (grid[i + by] = values[k]!));
      else moving.push({ cells, values, root, by, p: Math.max(0, (t - times[w]!.swings) / BUB_V17_SWING_TICKS) });
    }
  }
  return { grid, moving };
}

/** What a shot does to a bubble of the reef in the end. */
export type Fate = { kind: "pops"; chained: boolean } | { kind: "falls"; chained: boolean } | { kind: "swings"; to: number };
/** The fate of every bubble a settled shot touches, by the cell it hangs in now. */
export function fates(settled: BubSettled): Map<number, Fate> {
  const out = new Map<number, Fate>();
  /** The bubble now in a cell, by where it hung at first. */
  const first = new Map<number, number>();
  const was = (i: number) => first.get(i) ?? i;
  settled.waves.forEach((wave, w) => {
    for (const i of wave.popped) out.set(was(i), { kind: "pops", chained: w > 0 });
    for (const i of wave.fallen) out.set(was(i), { kind: "falls", chained: w > 0 });
    for (const { cells, by } of wave.swings) {
      const ids = cells.map(was);
      cells.forEach((i, k) => {
        first.set(i + by, ids[k]!);
        out.set(ids[k]!, { kind: "swings", to: i + by });
      });
    }
  });
  return out;
}

/** Where a root's bubble is after a shot's waves, or null once the root is cut. */
export function rootAfter(cell: number, waves: readonly BubWave[]): number | null {
  let now = cell;
  for (const wave of waves) {
    if (wave.popped.includes(now) || wave.fallen.includes(now)) return null;
    for (const { cells, by } of wave.swings) if (cells.includes(now)) {
      now += by;
      break;
    }
  }
  return now;
}
export const colOf = (cell: number): number => cell % BUB_COLS;
