/**
 * One seat's judge (Wave 0 PR 1, docs/wave-0/plan.md sections 1.5–1.7): it follows a phone, runs the seat's game from
 * the same seed with the same events on the same ticks, and holds the phone to the wall clock. Its log is the canonical
 * one; at the end it gives the answer string in today's exact format, which today's grader reads unchanged.
 *
 * The rules, in order, for every message:
 *  1. **The floor.** Ticks below `wall − grace` are stepped now with no new input (events already taken still apply on
 *     their ticks). Those ticks are final.
 *  2. **Events.** Numbered from 0 for the whole run, so a batch is idempotent: what the judge holds is skipped (and must
 *     match: a different event at the same index is a conflict), a gap is never filled out of order (the phone resends
 *     from the `ok.n` it gets). A new event must come after every event taken, on a tick the judge hasn't stepped past,
 *     with a kind and payload inside the game's own `inputRanges` (the rules `recordInput` holds the phone to). The first
 *     event that breaks a rule is refused with the rest of its batch, and the phone is told to rebuild (`sync`).
 *  3. **The phone's tick.** The judge steps to the tick the phone reports, but never more than `LIVE_AHEAD_TICKS` past
 *     wall time.
 *  4. **Checkpoints.** The phone's checkpoints are compared with the judge's own on their ticks; a difference is a
 *     desync (`sync`).
 *
 * The judge never trusts a phone's score, end or checkpoint for anything but comparison. Pure, with the clock passed in.
 * Kept apart from a later "sim host" (Party games), which runs a game with no phone to follow (plan 1.9).
 */
import { MAX_INPUT_EVENTS, type ArcadeInputEvent } from "@/lib/arcade/engine";
import type { LiveCheckpoint, LiveGameSpec } from "./games";
import {
  fromWire,
  liveCeilingTick,
  liveFloorPassesAt,
  liveFloorTick,
  liveWallTick,
  toWire,
  type EndMessage,
  type InMessage,
  type LogSlice,
  type OkMessage,
  type SyncReason,
} from "./protocol";
import { SnapshotRing } from "./replay";

/** What the judge counts, for `live_runs` (plan 1.7) and the checks. */
export interface SeatStats {
  /** Ticks stepped by the floor rather than by the phone's report. */
  forcedTicks: number;
  /** Events refused (each refusal ends its batch). */
  refused: number;
  /** Events refused because the floor had already stepped past their tick. */
  refusedForced: number;
  /** Batches whose overlap with the log differed from it. */
  conflicts: number;
  /** Events received again (an overlap that matched). */
  duplicates: number;
  /** Batches that started past the log's end (taken nothing; the phone resends). */
  gaps: number;
  /** Reports of a tick beyond wall time plus the allowance. */
  ahead: number;
  /** Checkpoints that differed from the judge's own. */
  desyncs: number;
  /** `sync` messages asked for. */
  syncs: number;
}

export interface ReceiveResult {
  ok: OkMessage;
  /** Set when the phone must rebuild from the canonical log. */
  sync: SyncReason | null;
}

export class SeatJudge<S = unknown, C extends LiveCheckpoint = LiveCheckpoint> {
  private state: S;
  private judged = 0;
  private readonly events: ArcadeInputEvent[] = [];
  /** Index of the first event not yet stepped. */
  private cursor = 0;
  private readonly checkpoints: C[] = [];
  /** The phone's checkpoints the judge hasn't reached yet: tick → checksum. */
  private readonly pendingCps = new Map<number, number>();
  /** The highest tick the floor (not the phone) stepped to. */
  private forcedThrough = 0;
  private phoneEnd: { tk: number; score: number } | null = null;
  readonly stats: SeatStats = { forcedTicks: 0, refused: 0, refusedForced: 0, conflicts: 0, duplicates: 0, gaps: 0, ahead: 0, desyncs: 0, syncs: 0 };
  readonly ring = new SnapshotRing<S>();

  constructor(
    readonly spec: LiveGameSpec<S, C>,
    readonly seed: number,
    readonly seat: number,
    /** The seat's tick 0, server ms. */
    readonly t0: number,
  ) {
    this.state = spec.game.init(seed);
    this.ring.note(0, this.state);
  }

  get runTicks(): number {
    return this.spec.game.runTicks;
  }

  /** The judged tick. */
  get tick(): number {
    return this.judged;
  }

  /** Events taken so far (the `n` an `ok` reports). */
  get taken(): number {
    return this.events.length;
  }

  get ended(): boolean {
    return this.judged >= this.runTicks || this.spec.game.isOver(this.state);
  }

  /** The live judged score. */
  get score(): number {
    return this.spec.game.score(this.state);
  }

  get current(): S {
    return this.state;
  }

  /** What the phone said at its end (its own score, for comparison only), or null. */
  get phoneReport(): { tk: number; score: number } | null {
    return this.phoneEnd;
  }

  wall(nowMs: number): number {
    return liveWallTick(this.t0, nowMs, this.runTicks);
  }

  /** Steps the seat's game to `target`, applying taken events on their ticks. */
  private stepTo(target: number): void {
    const { game, checkpoint, interval } = this.spec;
    const last = Math.min(target, this.runTicks);
    while (this.judged < last && !game.isOver(this.state)) {
      const t = this.judged + 1;
      const event = this.cursor < this.events.length && this.events[this.cursor]!.t === t ? this.events[this.cursor++]! : null;
      this.state = game.step(this.state, event);
      this.judged = t;
      this.ring.note(t, this.state);
      if (t % interval === 0) {
        const cp = checkpoint(this.state);
        this.checkpoints.push(cp);
        const phone = this.pendingCps.get(t);
        if (phone !== undefined) {
          this.pendingCps.delete(t);
          if (phone !== cp.checksum >>> 0) this.stats.desyncs++;
        }
      }
    }
  }

  /** Rule 1: the wall-clock floor. Returns true when it stepped. */
  private applyFloor(nowMs: number): boolean {
    const floor = liveFloorTick(this.t0, nowMs, this.runTicks);
    if (this.judged >= floor || this.ended) return false;
    const from = this.judged;
    this.stepTo(floor);
    this.stats.forcedTicks += this.judged - from;
    this.forcedThrough = Math.max(this.forcedThrough, this.judged);
    return this.judged > from;
  }

  /** The alarm's work: the floor, with no message. */
  tickAlarm(nowMs: number): void {
    this.applyFloor(nowMs);
  }

  /** When the floor will next pass the judged tick (server ms), or null once the seat has ended. */
  nextDeadline(): number | null {
    return this.ended ? null : liveFloorPassesAt(this.t0, this.judged);
  }

  private ok(nowMs: number): OkMessage {
    return { v: 1, m: "ok", n: this.events.length, tk: this.judged, wall: this.wall(nowMs) };
  }

  private syncFor(reason: SyncReason): SyncReason {
    this.stats.syncs++;
    // The phone's checkpoints before a rebuild came from a game that is about to be replaced.
    this.pendingCps.clear();
    return reason;
  }

  /** Is this event inside the game's declared ranges (`recordInput`'s rules)? */
  private inRange(event: ArcadeInputEvent): boolean {
    const range = (this.spec.game.inputRanges ?? []).find((r) => r.k === event.k);
    if (!range) return false;
    const fits = (v: number, [lo, hi]: readonly [number, number]) => v >= lo && v <= hi;
    return fits(event.a, range.a) && fits(event.b, range.b) && fits(event.c, range.c) && fits(event.d, range.d);
  }

  /** A batch from the phone. */
  receive(msg: InMessage, nowMs: number): ReceiveResult {
    this.applyFloor(nowMs);
    if (this.ended) return { ok: this.ok(nowMs), sync: null };

    // Rule 2: events.
    const have = this.events.length;
    if (msg.n > have) {
      this.stats.gaps++;
      return { ok: this.ok(nowMs), sync: null };
    }
    const overlap = Math.min(have - msg.n, msg.ev.length);
    for (let i = 0; i < overlap; i++) {
      const held = this.events[msg.n + i]!;
      const [t, k, a, b, c, d] = msg.ev[i]!;
      if (held.t !== t || held.k !== k || held.a !== a || held.b !== b || held.c !== c || held.d !== d) {
        this.stats.conflicts++;
        return { ok: this.ok(nowMs), sync: this.syncFor("conflict") };
      }
    }
    this.stats.duplicates += overlap;
    let sync: SyncReason | null = null;
    for (let i = overlap; i < msg.ev.length; i++) {
      const event = fromWire(msg.ev[i]!);
      const lastTick = this.events.length ? this.events[this.events.length - 1]!.t : 0;
      if (this.events.length >= MAX_INPUT_EVENTS || event.t <= lastTick || !this.inRange(event) || event.t > this.runTicks) {
        this.stats.refused++;
        sync = this.syncFor("refused");
        break;
      }
      if (event.t <= this.judged) {
        this.stats.refused++;
        const forced = event.t <= this.forcedThrough;
        if (forced) this.stats.refusedForced++;
        sync = this.syncFor(forced ? "forced" : "refused");
        break;
      }
      this.events.push(event);
    }

    // Rule 4: the phone's checkpoints (compared now if already reached, else when reached).
    if (!sync) {
      for (const [tick, sum] of msg.cp ?? []) {
        if (tick > this.judged) {
          this.pendingCps.set(tick, sum >>> 0);
          continue;
        }
        const mine = this.checkpoints.find((cp) => cp.tick === tick);
        if (mine && (mine.checksum >>> 0) !== sum >>> 0) {
          this.stats.desyncs++;
          sync = this.syncFor("desync");
          break;
        }
      }
    }

    // Rule 3: the phone's tick, held to the ceiling. Nothing more is taken from a batch that broke a rule.
    if (!sync) {
      const ceiling = liveCeilingTick(this.wall(nowMs), this.runTicks);
      if (msg.tk > ceiling) this.stats.ahead++;
      const desyncsBefore = this.stats.desyncs;
      this.stepTo(Math.min(msg.tk, ceiling));
      if (this.stats.desyncs > desyncsBefore) sync = this.syncFor("desync");
    }
    return { ok: this.ok(nowMs), sync };
  }

  /** The phone's end: its tick is taken as a report, its score kept for comparison only. */
  end(msg: EndMessage, nowMs: number): ReceiveResult {
    this.phoneEnd = { tk: msg.tk, score: msg.score };
    return this.receive({ v: 1, m: "in", n: this.events.length, ev: [], tk: msg.tk }, nowMs);
  }

  /** Plays the seat out to its end with no further input (the run's settle deadline, or a seat that never came back). */
  finish(): void {
    const from = this.judged;
    this.stepTo(this.runTicks);
    this.stats.forcedTicks += this.judged - from;
    this.forcedThrough = Math.max(this.forcedThrough, this.judged);
  }

  /** The canonical log from event `from`: every event taken, to the tick the log runs to. */
  log(from = 0): LogSlice {
    const ev = this.events.slice(from).map(toWire);
    const lastTick = this.events.length ? this.events[this.events.length - 1]!.t : 0;
    return { seat: this.seat, from, ev, through: Math.max(this.judged, lastTick) };
  }

  /** The canonical events (a copy). */
  canonicalEvents(): ArcadeInputEvent[] {
    return this.events.map((e) => ({ ...e }));
  }

  /** The run's answer in today's exact format (the format the grader reads); only once the seat has ended. */
  answer(): string {
    if (!this.ended) throw new Error("the seat's run has not ended");
    return this.spec.encode({
      seed: this.seed,
      claimedScore: this.score,
      events: this.events.filter((e) => e.t <= this.judged),
      endTick: this.judged,
      checkpoints: this.checkpoints.slice(),
    });
  }
}
