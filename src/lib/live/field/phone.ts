/**
 * The phone's side of a shared-field match (live server stage 1; docs/live/server-plan.md 2.3). It keeps two games:
 *
 *  - the **settled** one, the server's inputs played to the server's settled tick: the score shown comes from here only;
 *  - the **guess**, played on from there to this very moment with the player's own inputs at once and the other player's
 *    paddle where it was last heard of. It is thrown away and played again on every frame drawn, so a wrong guess never lasts.
 *
 * No socket, no timer and no wall clock of its own: the caller passes `now` (its own ms) and carries the messages.
 */
import { TICKS_PER_SECOND, type ArcadeInputEvent } from "@/lib/arcade/engine";
import { fieldChecksum, type FieldGame, type FieldResult } from "./game";
import { FIELD_MAX_EVENTS, readFieldServerMessage, type FieldClientMessage, type FieldServerMessage, type FieldWireEvent } from "./protocol";

const unwire = ([t, k, a, b, c, d]: readonly number[]): ArcadeInputEvent => ({ t: t!, k: k!, a: a!, b: b!, c: c!, d: d! });
/** Round trips remembered for the clock: the quickest of them is the truest. */
const CLOCK_SAMPLES = 24;
/** Settled states kept for a drawing that runs a little behind. */
const PAST = 64;

export class FieldPhone<S extends { tick: number }> {
  seat = -1;
  phase: "joining" | "waiting" | "playing" | "done" | "refused" = "joining";
  /** The stored record and its result, once over (null for a void match). */
  done: { record: string | null; result: FieldResult | null } | null = null;
  refusal = "";
  /** The settled game, the last of `past`. */
  settled: S | null = null;
  /** The tick each seat's inputs are known to; -1 while that player is away. */
  known: number[] = [];
  /** How often this phone's settled game differed from the server's (always 0, or there is a bug). */
  desyncs = 0;

  private past: S[] = [];
  private epoch = 0;
  private clock = { at: 0, tick: 0 };
  private samples: { rtt: number; offset: number }[] = [];
  /** The server's inputs past the settled tick, by seat and tick. */
  private ahead: Map<number, ArcadeInputEvent>[] = [];
  /** This player's inputs the server hasn't answered for, oldest first, and how many of them are not sent yet. */
  private mine: ArcadeInputEvent[] = [];
  private unsent = 0;
  private acked = 0;

  constructor(private readonly game: FieldGame<S>) {}

  /** The quickest recent round trip, ms. */
  get rtt(): number {
    return this.best()?.rtt ?? 0;
  }

  private best(): { rtt: number; offset: number } | undefined {
    return this.samples.reduce<{ rtt: number; offset: number } | undefined>((a, b) => (a && a.rtt <= b.rtt ? a : b), undefined);
  }

  /** The match's tick at this moment, with its fraction (drawing only); negative in the count before a start. */
  time(now: number): number {
    const server = now + (this.best()?.offset ?? 0);
    return Math.min(this.game.runTicks, this.clock.tick + ((server - this.clock.at) * TICKS_PER_SECOND) / 1000);
  }

  /** Ms until the match starts, or resumes; 0 once it runs. */
  startsIn(now: number): number {
    return Math.max(0, this.clock.at - now - (this.best()?.offset ?? 0));
  }

  hello(ticket: string, now: number): FieldClientMessage {
    if (!this.done) this.phase = "joining";
    return { v: 1, m: "hello", ticket, c: Math.floor(now) };
  }

  /** The player's paddle (or whatever `k` is) goes to `a` now: at most one input a tick, the newest. */
  input(k: number, a: number, now: number): void {
    if (this.phase !== "playing") return;
    const t = Math.max(this.settled!.tick, Math.floor(this.time(now))) + 1;
    if (t > this.game.runTicks) return;
    const event = { t, k, a, b: 0, c: 0, d: 0 };
    if (this.unsent > 0 && this.mine[this.mine.length - 1]!.t >= t) this.mine[this.mine.length - 1] = { ...event, t: this.mine[this.mine.length - 1]!.t };
    else {
      this.mine.push(event);
      this.unsent++;
    }
  }

  /** The message due every FIELD_SEND_MS while playing. */
  outgoing(now: number): FieldClientMessage | null {
    if (this.phase !== "playing") return null;
    const fresh = this.unsent ? this.mine.slice(-this.unsent).slice(0, FIELD_MAX_EVENTS) : [];
    this.unsent -= fresh.length;
    const ev = fresh.map((e): FieldWireEvent => [e.t, e.k, e.a, e.b, e.c, e.d]);
    return { v: 1, m: "in", e: this.epoch, tk: Math.max(0, Math.floor(this.time(now))), ev, c: Math.floor(now) };
  }

  /** A message from the server. Answers with one to send back, if any. */
  receive(raw: unknown, now: number): FieldClientMessage | null {
    const msg = readFieldServerMessage(raw);
    if (!msg) return null;
    if ("held" in msg) this.sync(msg, now);
    switch (msg.m) {
      case "wait":
        this.phase = "waiting";
        return null;
      case "start":
        this.restart(msg);
        return null;
      case "f": {
        if (this.phase !== "playing") return null;
        for (const [seat, ...e] of msg.ev) if (e[0] > this.settled!.tick) this.ahead[seat]!.set(e[0], unwire(e));
        this.mine.splice(0, msg.ack - this.acked);
        this.acked = msg.ack;
        this.known = msg.tk;
        this.settle(msg.thr);
        if (fieldChecksum(this.game.sums(this.settled!)) === msg.sum) return null;
        this.desyncs++;
        return { v: 1, m: "again", c: Math.floor(now) };
      }
      case "done":
        this.phase = "done";
        this.done = { record: msg.record, result: msg.result };
        return null;
      case "err":
        this.phase = "refused";
        this.refusal = msg.why;
        return null;
    }
  }

  private sync(msg: { now: number; c: number; held: number }, now: number): void {
    // 0: a host just woken hasn't heard this phone's clock yet.
    if (!msg.c) return;
    const rtt = Math.max(0, now - msg.c - msg.held);
    this.samples.push({ rtt, offset: msg.now + rtt / 2 - now });
    if (this.samples.length > CLOCK_SAMPLES) this.samples.shift();
  }

  private restart(msg: Extract<FieldServerMessage, { m: "start" }>): void {
    this.phase = "playing";
    this.seat = msg.seat;
    this.epoch = msg.now;
    this.clock = { at: msg.at, tick: msg.tick };
    this.mine = [];
    this.unsent = this.acked = 0;
    this.known = msg.logs.map(() => msg.thr);
    this.ahead = msg.logs.map((log) => new Map(log.map((e) => [e[0], unwire(e)])));
    this.settled = this.game.init(msg.seed);
    this.past = [this.settled];
    this.settle(msg.thr);
  }

  private settle(tick: number): void {
    let s = this.settled!;
    while (s.tick < tick && !this.game.isOver(s)) {
      const t = s.tick + 1;
      s = this.game.step(s, this.ahead.map((m) => m.get(t) ?? null));
      for (const m of this.ahead) m.delete(t);
      this.past.push(s);
    }
    if (this.past.length > PAST) this.past.splice(0, this.past.length - PAST);
    this.settled = s;
  }

  /** The recent settled states and the guess played on to now, one state a tick, oldest first. */
  frames(now: number): S[] {
    if (!this.settled) return [];
    const out = [...this.past];
    let s = this.settled;
    const target = Math.ceil(this.time(now));
    // An input the server will take late lands on its next open tick; the guess does the same.
    const mine = new Map(this.mine.map((e) => [Math.max(e.t, this.settled!.tick + 1), e]));
    while (s.tick < target && !this.game.isOver(s)) {
      const t = s.tick + 1;
      s = this.game.step(s, this.ahead.map((m, seat) => (seat === this.seat ? mine.get(t) : undefined) ?? m.get(t) ?? null));
      out.push(s);
    }
    return out;
  }
}
