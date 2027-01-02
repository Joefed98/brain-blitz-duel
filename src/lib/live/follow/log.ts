/**
 * The live run's input log, for Follow (stage 3 PR 8). The playing stage registers a reader of its own log (the same places
 * that publish the live score: ArcadeCanvasStage and the games with their own frame loop, through useFollowLog); the Follow
 * stream reads it while someone follows this player. Read only: nothing here reaches a sim or changes a log. Imports
 * nothing heavy, so the game code that registers reaches no live or network module.
 */
import type { ArcadeInputEvent } from "@/lib/arcade/engine";

export interface FollowLog {
  /** The last tick the stage's sim has run. */
  tick: number;
  /** A tap game's tap ticks, in order. */
  taps?: readonly number[];
  /** Every other game's recorded input events, in order. */
  events?: readonly ArcadeInputEvent[];
  /** The sim as it stands at that tick, to be read and never touched (how far along a course it is, show/pictured.ts). */
  state?: unknown;
}

let reader: (() => FollowLog | null) | null = null;

/** The playing stage registers its log's reader; returns the release (only its own registration is cleared). */
export function registerFollowLog(read: () => FollowLog | null): () => void {
  reader = read;
  return () => {
    if (reader === read) reader = null;
  };
}

/** The current run's log, or null when no stage is playing. Never throws. */
export function readFollowLog(): FollowLog | null {
  try {
    return reader ? reader() : null;
  } catch {
    return null;
  }
}
