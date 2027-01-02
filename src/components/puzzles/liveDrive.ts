/**
 * A game's own stage, played in a live race (docs/live/races.md). Null everywhere else, and then ArcadeCanvasStage runs its own
 * clock and its own sim exactly as it always has. With one, the stage still reads the thumbs, draws the run and makes its
 * sounds, but the ticks come from the race's clock and the state from the race the whole room shares; nothing is submitted.
 */
import { createContext } from "react";
import type { ArcadeInputEvent } from "@/lib/arcade/engine";

export interface LiveDrive {
  /** The run as it is now: on its first frame, and wherever the race has moved on without this screen. */
  state(): { tick: number };
  /** The ticks to play this frame (`time`: the frame's own, ms). Call it once a frame. */
  ticks(time: number): number;
  /** Plays the next tick with what was pressed for it, and gives the run after it. */
  step(input: ArcadeInputEvent | null): { tick: number };
  /** Changes whenever what is held has to be said again: the race started, or this player is back in it. */
  readonly turn: number;
}

export const LiveDriveContext = createContext<LiveDrive | null>(null);
