/**
 * A game played on one shared field (live server stage 1, 24 Dec 2026; docs/live/server-plan.md). One sim, several
 * seats: the server runs the only copy that counts, and every phone runs the same code to draw ahead of it.
 *
 * The rules are the arcade engine's (src/lib/arcade/engine.ts): 60 ticks a second, integers only, randomness seeded and
 * carried in the state, `step` pure. The one difference is that a tick takes an input per seat instead of one.
 * Pure: no React, no Supabase, no Cloudflare.
 */
import type { ArcadeInputEvent, InputRange } from "@/lib/arcade/engine";

/** What a finished match comes to. Seats are 0-based here; 1-based in tickets and stored rows (the player slot). */
export interface FieldResult {
  /** Each seat's points under the game's own win condition (goals, points), never the 0-200 score. */
  points: number[];
  /** The winning seat, or null for a draw. */
  winner: number | null;
  /** The tick the match ended on. */
  endTick: number;
}

export interface FieldGame<S extends { tick: number }> {
  /** The live game's id in tickets. Not a PuzzleType: no room deals it. */
  id: string;
  /** The rules' version stamp. */
  rev: number;
  seats: number;
  runTicks: number;
  /** The ranges a phone's input may take, as an arcade game declares them. */
  inputRanges: readonly InputRange[];
  init: (seed: number) => S;
  /** One tick. `inputs[seat]` is that seat's input on this tick, or null. */
  step: (state: S, inputs: readonly (ArcadeInputEvent | null)[]) => S;
  isOver: (state: S) => boolean;
  result: (state: S) => FieldResult;
  /** Every number that decides play, for the checksum two sims compare. */
  sums: (state: S) => number[];
}

/** FNV-1a over 32-bit integers: the same on every device. */
export function fieldChecksum(values: readonly number[]): number {
  let h = 0x811c9dc5;
  for (const value of values) {
    const v = value | 0;
    for (let shift = 0; shift < 32; shift += 8) {
      h ^= (v >>> shift) & 0xff;
      h = Math.imul(h, 0x01000193);
    }
  }
  return h >>> 0;
}
