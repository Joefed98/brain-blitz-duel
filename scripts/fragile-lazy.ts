/**
 * Fragile's lazy hands (27 Dec 2026): play that aims at nothing, which must never pay (fragile-check). Codex's review found
 * that launching a heap of globes and letting them fall, or sweeping one finger up and down, could earn the juggling points.
 */
import { FR_INPUT, FR_RACK_X, FR_RACK_Y, FRAGILE_LEVELS, fragileInit, fragileStep, type FragileRev, type FragileState } from "../src/lib/arcade/fragile";
import type { Level } from "../src/lib/levels/levels";

/** Where the finger is and whether it is down, at a tick. */
export type LazyHand = (tick: number, level: Level) => { x: number; y: number; down: boolean };

const wave = (t: number, period: number): number => {
  const q = (t % period) / period;
  return q < 0.5 ? q * 2 : 2 - q * 2;
};
const OFF = { x: FR_RACK_X, y: 100, down: false };
/** A launch every 28 ticks, a little to the left and right in turn. */
const launch = (t: number) => ({ x: FR_RACK_X + (Math.floor(t / 28) % 2 ? 3 : -3) * (t % 28), y: FR_RACK_Y + 4 - (t % 28) * 14, down: t % 28 < 6 });

/** Up they all go, and nobody touches them again: the hall's own number at once, the whole rack, or a finger left on the floor under them. */
export const HEAPS: Record<string, LazyHand> = {
  "as many as the hall wants, then nothing": (t, level) => (Math.floor(t / 28) < FRAGILE_LEVELS[level].up ? launch(t) : OFF),
  "the whole rack": (t) => launch(t),
  "the whole rack, a thumb resting under them": (t, level) => (Math.floor(t / 28) < FRAGILE_LEVELS[level].up ? launch(t) : { x: FR_RACK_X, y: 610, down: true }),
};
/** One finger up and down without looking: how fast, how far across it wanders, how high it goes. */
export const SWEEPS: Record<string, LazyHand> = Object.fromEntries(
  [24, 34, 48, 70].flatMap((period) =>
    [0, 60, 150].flatMap((wander) =>
      [120, 350].map((top) => [
        `a sweep every ${period} ticks, ${wander} px across, up to ${top}`,
        (t: number) => ({ x: 195 + Math.round(wander * (2 * wave(t, period * 7) - 1)), y: Math.round(690 - (690 - top) * wave(t, period)), down: true }),
      ]),
    ),
  ),
);

export function lazyRun(seed: number, level: Level, hand: LazyHand, rev: FragileRev = 1): FragileState {
  let s = fragileInit(seed, level, rev);
  while (!s.ended) {
    const h = hand(s.tick, level);
    s = fragileStep(s, { t: s.tick + 1, k: FR_INPUT, a: h.x, b: h.y, c: h.down ? 1 : 0, d: 0 });
  }
  return s;
}
