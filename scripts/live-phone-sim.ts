/**
 * A simulated live phone for the Wave 0 checks (live-host-check, live-worker-check): plays a script of inputs on its own
 * copy of the game on any clock (simulated or real) and talks the live protocol, following the phone rules PR 4 must
 * implement (docs/wave-0/plan.md 1.4–1.5, with PR 2's "acknowledged means stored"):
 *
 *  - Frames: step to the live floor with no input (the hidden-app rule), then to wall time with the script's inputs.
 *  - Sends every `LIVE_BATCH_MS`: the events not sent yet (`sent`, at most 64), never waiting for acks (acks lag the
 *    journal by up to 5 s), plus new checkpoints and the tick reached.
 *  - `ok.n` is how many events the server has *stored*: `acked`. On a reconnect the phone resends from `acked`, since
 *    anything after it may have been lost with the server's memory.
 *  - `sync` replaces the phone's log and game with the server's (rebuilt from the seed).
 *  - `end` once the run is over and every event has been sent; again after a reconnect or sync.
 *  - `done`, or an `err` "round settled" on a reconnect, means the run is stored: stop reconnecting.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  fromWire,
  liveFloorTick,
  LIVE_BATCH_MS,
  LIVE_MAX_EVENTS_PER_MESSAGE,
  rebuildFromLog,
  toWire,
  type ClientMessage,
  type LiveCheckpoint,
  type LiveGameSpec,
  type ServerMessage,
  type WireCheckpoint,
} from "../src/lib/live/match";

export type Spec = LiveGameSpec<{ tick: number }, LiveCheckpoint>;

export class SimPhone {
  state: { tick: number };
  tick = 0;
  log: ArcadeInputEvent[] = [];
  cps: LiveCheckpoint[] = [];
  acked = 0;
  sent = 0;
  syncs = 0;
  /** The server's `done`: the run is settled and stored. */
  done = false;
  oks: number[] = [];
  private cursor = 0;
  private cpSent = 0;
  private endSent = false;
  private nextBatch = 0;

  constructor(
    readonly spec: Spec,
    readonly seed: number,
    readonly t0: number,
    private readonly script: ArcadeInputEvent[],
  ) {
    this.state = spec.game.init(seed);
  }

  get over(): boolean {
    return this.spec.game.isOver(this.state) || this.tick >= this.spec.game.runTicks;
  }

  get score(): number {
    return this.spec.game.score(this.state);
  }

  private stepTo(target: number, withInputs: boolean): void {
    const { game } = this.spec;
    while (this.tick < target && !game.isOver(this.state)) {
      const t = this.tick + 1;
      while (this.cursor < this.script.length && this.script[this.cursor]!.t < t) this.cursor++;
      let ev: ArcadeInputEvent | null = null;
      if (withInputs && this.cursor < this.script.length && this.script[this.cursor]!.t === t) {
        ev = { ...this.script[this.cursor]! };
        this.log.push(ev);
      }
      this.state = game.step(this.state, ev);
      this.tick = t;
      if (t % this.spec.interval === 0) this.cps.push(this.spec.checkpoint(this.state));
    }
  }

  /** One frame at `now` (the phone's clock, server ms). */
  frame(now: number): void {
    const run = this.spec.game.runTicks;
    this.stepTo(liveFloorTick(this.t0, now, run), false);
    this.stepTo(Math.max(0, Math.min(run, Math.floor(((now - this.t0) * 60) / 1000))), true);
  }

  hello(ticket: string): ClientMessage {
    return { v: 1, m: "hello", ticket, have: this.log.length, tk: this.tick };
  }

  /** The connection was lost: everything not stored is sent again. */
  reconnected(): void {
    this.sent = Math.min(this.sent, this.acked);
    this.endSent = false;
  }

  /** The messages due at `now` (a batch every `LIVE_BATCH_MS`, then `end`). */
  outgoing(now: number): ClientMessage[] {
    if (now < this.nextBatch) return [];
    this.nextBatch = now + LIVE_BATCH_MS;
    const out: ClientMessage[] = [];
    const ev = this.log.slice(this.sent, this.sent + LIVE_MAX_EVENTS_PER_MESSAGE).map(toWire);
    const cp: WireCheckpoint[] = this.cps.slice(this.cpSent, this.cpSent + 8).map((x) => [x.tick, x.checksum >>> 0]);
    const lastTick = ev.length ? ev[ev.length - 1]![0] : 0;
    out.push({ v: 1, m: "in", n: this.sent, ev, tk: Math.max(this.tick, lastTick), ...(cp.length ? { cp } : {}) });
    this.sent += ev.length;
    this.cpSent += cp.length;
    if (this.over && !this.endSent && this.sent >= this.log.length) {
      this.endSent = true;
      out.push({ v: 1, m: "end", tk: this.tick, score: this.score });
    }
    return out;
  }

  /** A message from the server. */
  receive(msg: ServerMessage): void {
    if (msg.m === "ok") {
      this.oks.push(msg.n);
      this.acked = Math.max(this.acked, msg.n);
    } else if (msg.m === "done" || (msg.m === "err" && msg.why === "round settled")) {
      // A reconnect after the settle is told the round is settled: its run was stored with the round.
      this.done = true;
    } else if (msg.m === "sync") {
      this.syncs++;
      this.log = msg.log.ev.map(fromWire);
      const rebuilt = rebuildFromLog(this.spec, this.seed, this.log, msg.log.through);
      this.state = rebuilt.state;
      this.tick = rebuilt.tick;
      this.cps = rebuilt.checkpoints;
      this.cpSent = this.cps.length;
      this.sent = this.log.length;
      this.acked = Math.min(this.acked, this.log.length);
      this.cursor = 0;
      this.endSent = false;
    }
  }

  /** What today's phone would send at the end: its own log as an answer. */
  answer(): string {
    return this.spec.encode({ seed: this.seed, claimedScore: this.score, events: this.log.filter((e) => e.t <= this.tick), endTick: this.tick, checkpoints: this.cps });
  }
}
