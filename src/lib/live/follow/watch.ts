/**
 * The watcher's side of Follow (stage 3 PR 8): the followed player's game, rebuilt from the round's deal (the puzzle every
 * phone in the room holds) and stepped by their streamed inputs, the same sim and start state the server replays
 * (followSourceFor in src/lib/replay/steppers.ts). It runs FOLLOW_BUFFER_MS behind the newest input so it moves smoothly,
 * and catches up a few ticks a frame when it falls behind. Display only: it never touches this phone's own run, a grade or
 * a stored score. Pure; follow-check proves that a stored run streamed in pieces gives the same state at every tick as the
 * server's replay.
 */
import { MAX_CATCH_UP_TICKS, TICKS_PER_SECOND, type ArcadeGame, type ArcadeInputEvent, type InputRange } from "@/lib/arcade/engine";
import { followSourceFor } from "@/lib/replay/steppers";
import type { PuzzleData } from "@/lib/duel/types";
import { FOLLOW_BUFFER_MS } from "../budget";
import { FollowBuffer } from "./wire";

/* eslint-disable @typescript-eslint/no-explicit-any */
/** How far behind the newest input the view plays, in ticks. */
export const FOLLOW_BUFFER_TICKS = Math.round((FOLLOW_BUFFER_MS * TICKS_PER_SECOND) / 1000);
/** Ticks stepped in one frame at most while catching up (a new watcher starts from tick 0). */
export const FOLLOW_CATCH_UP_TICKS = MAX_CATCH_UP_TICKS * 10;

export class FollowSim {
  readonly buffer: FollowBuffer;
  private readonly game: ArcadeGame<any, any>;
  private readonly ranges: readonly InputRange[];
  private eventAt = 0;
  private tapAt = 0;
  state: any;
  /** Ticks stepped so far. */
  ticks = 0;

  private constructor(game: ArcadeGame<any, any>, taps: boolean, seed: number) {
    this.game = game;
    this.ranges = game.inputRanges ?? [];
    this.buffer = new FollowBuffer(taps);
    this.state = game.init(seed);
  }

  /** A follower for this round's puzzle, or null when its game can't be followed. */
  static for(puzzle: PuzzleData): FollowSim | null {
    const source = followSourceFor(puzzle);
    if (!source) return null;
    const seed = "seed" in puzzle ? Number((puzzle as { seed: number }).seed) : 1;
    return new FollowSim(source.game, source.taps, seed);
  }

  get runTicks(): number {
    return this.game.runTicks;
  }
  get over(): boolean {
    return this.ticks >= this.game.runTicks || this.game.isOver(this.state);
  }
  score(): number {
    return this.game.score(this.state);
  }

  /** The input for the next tick, from the buffer (an event outside the game's ranges counts as none, as the server drops it). */
  private inputFor(tick: number): unknown {
    if (this.buffer.tapGame) {
      const taps = this.buffer.taps;
      while (this.tapAt < taps.length && taps[this.tapAt]! < tick) this.tapAt++;
      return taps[this.tapAt] === tick;
    }
    const events = this.buffer.events;
    while (this.eventAt < events.length && events[this.eventAt]!.t < tick) this.eventAt++;
    const ev: ArcadeInputEvent | undefined = events[this.eventAt];
    if (!ev || ev.t !== tick) return null;
    const range = this.ranges.find((r) => r.k === ev.k);
    if (!range) return null;
    const fit = (v: number, b: readonly [number, number] | undefined) => (b ? Math.min(b[1], Math.max(b[0], v)) : 0);
    return { t: ev.t, k: ev.k, a: fit(ev.a, range.a), b: fit(ev.b, range.b), c: fit(ev.c, range.c), d: fit(ev.d, range.d) };
  }

  /** Steps one tick (only up to the newest tick the sender reported). Returns whether it stepped. */
  stepOne(): boolean {
    if (this.over || this.ticks >= this.buffer.tick) return false;
    const tick = this.ticks + 1;
    this.state = this.game.step(this.state, this.inputFor(tick));
    this.ticks = tick;
    return true;
  }

  /**
   * Steps towards `target` (the newest tick less the buffer), at most `max` ticks now. Returns the ticks stepped. The
   * target never passes the newest reported tick, so no input can still be on its way.
   */
  advanceTo(target: number, max = FOLLOW_CATCH_UP_TICKS): number {
    const goal = Math.min(target, this.buffer.tick);
    let n = 0;
    while (n < max && this.ticks < goal && this.stepOne()) n++;
    return n;
  }
}

/** Where the view should be: the newest reported tick, carried on by the time since it arrived, less the buffer. Pure. */
export function followTarget(reportedTick: number, receivedAtMs: number, nowMs: number): number {
  const carried = reportedTick + Math.floor(((nowMs - receivedAtMs) * TICKS_PER_SECOND) / 1000);
  return Math.max(0, carried - FOLLOW_BUFFER_TICKS);
}
