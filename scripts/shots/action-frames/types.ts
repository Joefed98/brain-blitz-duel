import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";

/** One run for the frame tool: the dealt fields a game's adapter needs, and the input log. */
export interface ActionFrameRun {
  seed: number;
  level: string;
  events: ArcadeInputEvent[];
  data?: Record<string, unknown>;
}
