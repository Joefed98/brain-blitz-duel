/**
 * How a watched arcade game lies in its picture: as the player's own screen lays it (src/styles.css "data-retro-view", orbit.tsx
 * useRaceHeight). Most keep their world's shape, as large as fits; the retro cabinets and Orbit's race take the screen's.
 */
import type { PuzzleData } from "@/lib/duel/types";
import { isOrbitRace } from "@/lib/arcade/orbitRace";

interface Fit {
  /** The view to draw, in the game's own units. */
  width: number;
  height: number;
  /** Picture px to one of them, across and down. */
  sx: number;
  sy: number;
}

/** The first stamp whose screen fills the slot, for the cabinets that do (breaker.tsx, pinball.tsx, snake.tsx). */
const CABINETS: Readonly<Record<string, readonly [stamp: string, from: number]>> = { breaker: ["brkRev", 15], pinball: ["pinRev", 10], snake: ["snakeRev", 17] };

/** The view for a picture w by h px, or null for the world's own shape. */
export function fitOf(puzzle: PuzzleData, worldW: number, w: number, h: number): Fit | null {
  const shape = w / h;
  const cabinet = CABINETS[puzzle.type];
  if (cabinet && Number((puzzle as unknown as Record<string, unknown>)[cabinet[0]] ?? 0) >= cabinet[1]) return shape <= 2 / 3 && shape >= 5 / 11 ? { width: w, height: h, sx: 1, sy: 1 } : null;
  if (puzzle.type === "orbit" && isOrbitRace(puzzle.orbitRev) && h > w) {
    const height = Math.min(1000, Math.max(700, Math.round((worldW * h) / w)));
    return { width: worldW, height, sx: w / worldW, sy: h / height };
  }
  return null;
}
