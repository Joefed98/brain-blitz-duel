/**
 * All-Rounder's four levels (rounderRev 1; docs/arcade-standard/allrounder.md): the same five controls, asked for more exactly. Plain
 * numbers: the sim reads them, and gameLevels.ts offers them.
 */
import type { Level } from "@/lib/levels/levels";

export interface RounderLevel {
  /** Sprint: ticks between strides once he has settled, what the kick takes off them, and how far off a clean step may be. */
  pace: number;
  kick: number;
  clean: number;
  /** Long jump: the most wind (tenths of a metre a second), the run-up's stretches of gold, their length, the gaps, and the ticks forgiven at each end. */
  wind: number;
  pushes: number;
  push: readonly [number, number];
  rest: readonly [number, number];
  edge: number;
  /** High jump: px from the light that still count as on it, and how much further loses it altogether. */
  near: number;
  far: number;
  /** Hammer: the gold's width, per cent. */
  gold: number;
  /** Vault: ticks off that cost nothing, and what each one after costs (per cent of the table in arVaultHeight). */
  free: number;
  cost: number;
}

export const ROUNDER_LEVELS: Readonly<Record<Level, RounderLevel>> = {
  easy: { pace: 21, kick: 2, clean: 2, wind: 8, pushes: 3, push: [32, 44], rest: [18, 24], edge: 5, near: 14, far: 60, gold: 120, free: 1, cost: 75 },
  normal: { pace: 20, kick: 3, clean: 1, wind: 18, pushes: 3, push: [28, 48], rest: [16, 26], edge: 3, near: 9, far: 46, gold: 100, free: 1, cost: 110 },
  hard: { pace: 19, kick: 3, clean: 1, wind: 26, pushes: 4, push: [18, 36], rest: [13, 22], edge: 2, near: 7, far: 42, gold: 88, free: 1, cost: 125 },
  expert: { pace: 18, kick: 4, clean: 1, wind: 34, pushes: 4, push: [14, 34], rest: [11, 20], edge: 2, near: 6, far: 36, gold: 82, free: 1, cost: 135 },
};
