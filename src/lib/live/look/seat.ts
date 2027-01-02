/**
 * One watched player, as their phone's packets arrive (src/lib/live/look): an arcade game played again from its log, a little behind
 * the newest news (playClock.ts), or a puzzle's board kept up to theirs under a key of its own. Display only. Pure of React and network.
 */
import { patchStageState } from "@/lib/duel/stageState";
import type { PuzzleData } from "@/lib/duel/types";
import { FollowSim } from "../follow/watch";
import { PlayClock } from "./playClock";
import { decodeLook } from "./wire";

export class LookSeat {
  readonly clock = new PlayClock();
  readonly sim: FollowSim | null;
  /** A puzzle's board, in src/lib/duel/stageState.ts. */
  readonly boardKey: string;
  /** The score the picture has reached (an arcade game), or the newest said. */
  private said: number | null = null;
  far: number | null = null;
  /** Something to show has arrived. */
  heard = false;
  ended = false;
  heardAt = 0;
  /** Goes up with each change to a puzzle's board. */
  rev = 0;
  private boardRev = -1;
  private steppedAt = -Infinity;

  constructor(
    readonly seat: number,
    puzzle: PuzzleData,
    readonly arcade: boolean,
    boardKey: string,
  ) {
    this.sim = arcade ? FollowSim.for(puzzle) : null;
    this.boardKey = boardKey;
  }

  /** A packet off the wire. Whether it was one, from this seat. */
  hear(raw: unknown, nowMs: number): boolean {
    const packet = decodeLook(raw, String(this.seat));
    if (!packet) return false;
    this.heardAt = nowMs;
    if (packet.sc !== undefined) this.said = packet.sc;
    if (packet.far !== undefined) this.far = packet.far / 1_000;
    if (packet.a && this.sim?.buffer.accept(packet.a)) {
      this.clock.hear(this.sim.buffer.tick, nowMs);
      this.heard = true;
    }
    const b = packet.b;
    // A change made to a board this phone doesn't have yet waits for the whole of it.
    if (b && !this.arcade && (b.f === 0 || b.f <= this.boardRev) && b.r >= this.boardRev) {
      this.boardRev = b.r;
      patchStageState(this.boardKey, b.v);
      this.rev++;
      this.heard = true;
    }
    if (packet.end) this.ended = true;
    return true;
  }

  /** Brings an arcade game's picture up to now. Whether it leapt (a new look starts from the beginning). */
  step(nowMs: number): boolean {
    if (!this.sim || !this.heard) return false;
    this.steppedAt = nowMs;
    return this.sim.advanceTo(this.clock.at(nowMs)) > 30;
  }

  /** The number on the tab: for the player on the screen what the picture shows, so the two never disagree; else what their phone last said. */
  score(nowMs: number): number | null {
    if (!this.arcade) return null;
    return this.sim && nowMs - this.steppedAt < 500 ? Math.max(0, Math.round(this.sim.score())) : this.said;
  }
}
