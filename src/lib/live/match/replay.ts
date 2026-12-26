/**
 * Rebuilding a seat's game from its log (Wave 0 PR 1, docs/wave-0/plan.md sections 1.5 and 1.9): what a phone does on a
 * `sync`, what the live Worker does when an object wakes from storage, and, later, what a watcher does with a delayed
 * log. Determinism makes the log the state: the game's own `init` and `step`, the events on their ticks, nothing else.
 *
 * The snapshot ring keeps a state every `every` ticks (the sims' `step` is pure and returns new objects, so a kept
 * reference never changes), so a later rollback (Versus attacks arriving late) replays from the snapshot before a tick
 * instead of from the seed. Pure.
 */
import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import type { LiveCheckpoint, LiveGameSpec } from "./games";

/** States kept every `every` ticks, the newest `capacity` of them. */
export class SnapshotRing<S> {
  private readonly ticks: number[] = [];
  private readonly states: S[] = [];

  constructor(
    readonly every = 30,
    readonly capacity = 20,
  ) {}

  /** Keeps the state if its tick is on the ring's step; tick 0 (the seed's state) is always kept. */
  note(tick: number, state: S): void {
    if (tick % this.every !== 0) return;
    if (this.ticks.length && this.ticks[this.ticks.length - 1]! >= tick) this.dropFrom(tick);
    this.ticks.push(tick);
    this.states.push(state);
    if (this.ticks.length > this.capacity) {
      this.ticks.shift();
      this.states.shift();
    }
  }

  /** The newest kept state at or before `tick`, or null. */
  atOrBefore(tick: number): { tick: number; state: S } | null {
    for (let i = this.ticks.length - 1; i >= 0; i--) if (this.ticks[i]! <= tick) return { tick: this.ticks[i]!, state: this.states[i]! };
    return null;
  }

  /** Forgets every state from `tick` on (a rollback rewrote them). */
  dropFrom(tick: number): void {
    while (this.ticks.length && this.ticks[this.ticks.length - 1]! >= tick) {
      this.ticks.pop();
      this.states.pop();
    }
  }

  get size(): number {
    return this.ticks.length;
  }
}

export interface Rebuilt<S, C extends LiveCheckpoint> {
  state: S;
  /** The tick the rebuild reached (`through`, or earlier if the game ended). */
  tick: number;
  checkpoints: C[];
}

/**
 * Plays a seat's game from the seed through `through`, each event on its own tick (events must be in strictly increasing
 * tick order, as every log is). Stops early if the game ends.
 */
export function rebuildFromLog<S, C extends LiveCheckpoint>(
  spec: LiveGameSpec<S, C>,
  seed: number,
  events: readonly ArcadeInputEvent[],
  through: number,
  ring?: SnapshotRing<S>,
  from?: { tick: number; state: S },
): Rebuilt<S, C> {
  const { game, checkpoint, interval } = spec;
  const last = Math.min(through, game.runTicks);
  let state = from ? from.state : game.init(seed);
  let tick = from ? from.tick : 0;
  if (!from) ring?.note(0, state);
  let cursor = 0;
  while (cursor < events.length && events[cursor]!.t <= tick) cursor++;
  const checkpoints: C[] = [];
  while (tick < last && !game.isOver(state)) {
    const t = tick + 1;
    const event = cursor < events.length && events[cursor]!.t === t ? events[cursor++]! : null;
    state = game.step(state, event);
    tick = t;
    ring?.note(t, state);
    if (t % interval === 0) checkpoints.push(checkpoint(state));
  }
  return { state, tick, checkpoints };
}
