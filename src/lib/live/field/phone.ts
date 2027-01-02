/**
 * The phone's side of a live match, the same for every game (docs/live/server-plan.md 2.3). It keeps two games:
 *
 *  - the **settled** one, the server's inputs played to the server's settled tick: the score shown comes from here only;
 *  - the **guess**, played on from there to this very moment with the player's own inputs at once and the other player's
 *    last known ones. Every message from the server replaces it, so a wrong guess never lasts.
 *
 * No socket, no timer and no wall clock of its own: the caller passes `now` (its own ms) and carries the messages.
 */
import { TICKS_PER_SECOND, type ArcadeInputEvent } from "@/lib/arcade/engine";
import { FIELD_SETUP, fieldChecksum, type FieldGame, type FieldResult, type FieldSetup } from "./game";
import type { Opening, OwnSecret } from "../match/secrets";
import { FIELD_MAX_EVENTS, FIELD_STILL_MS, readFieldServerMessage, type FieldClientMessage, type FieldServerMessage, type FieldWireEvent, type LiveKept } from "./protocol";

const unwire = ([t, k, a, b, c, d]: readonly number[]): ArcadeInputEvent => ({ t: t!, k: k!, a: a!, b: b!, c: c!, d: d! });
/** Round trips remembered for the clock: the quickest of them is the truest. */
const CLOCK_SAMPLES = 24;
/** Settled states kept for a drawing that runs behind. */
const PAST = 64;

export class FieldPhone<S extends { tick: number }> {
  /** This player's seat, 0-based; -1 for someone who only watches. */
  seat = -1;
  phase: "joining" | "waiting" | "playing" | "done" | "refused" = "joining";
  setup: FieldSetup = FIELD_SETUP;
  /**
   * The record and its result, once over (null for a void match). `kept`: the main app's word on it. Until that is "stored"
   * the round isn't won or lost: only the reveal's stored score says so.
   */
  done: { record: string | null; result: FieldResult | null; kept: LiveKept } | null = null;
  refusal = "";
  /** The settled game, the last of `past`. */
  settled: S | null = null;
  /** The tick each seat's inputs are known to; -1 while that player is away. */
  known: number[] = [];
  /** What each other seat last showed (`show`), for drawing only. */
  readonly shown: (readonly number[] | undefined)[] = [];
  /** How often this phone's settled game differed from the server's (always 0, or there is a bug). */
  desyncs = 0;
  /** This player's own secrets that haven't opened, by hand. Only ever what the server told this phone. */
  own: readonly OwnSecret[] = [];
  /** When the server last said anything, on the caller's clock. */
  heardAt = 0;

  private past: S[] = [];
  private epoch = 0;
  private clock = { at: 0, tick: 0 };
  private samples: { rtt: number; offset: number }[] = [];
  /** The server's inputs past the settled tick, by seat and tick. */
  private ahead: Map<number, ArcadeInputEvent>[] = [];
  /** What has opened past the settled tick, by tick. */
  private opened = new Map<number, Opening>();
  /** This player's inputs the server hasn't answered for, oldest first, and how many of them are not sent yet. */
  private mine: ArcadeInputEvent[] = [];
  private unsent = 0;
  /** How many of this player's inputs the server has answered for in this match: the next of `mine` is one more. */
  private counted = 0;
  private acked = 0;
  private lastSent = -Infinity;
  /** The guess so far, one state a tick after the settled one; emptied when anything it was made from changes. */
  private guess: S[] = [];

  constructor(readonly game: FieldGame<S>) {}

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

  /**
   * The player's input: kind `k` and up to four whole numbers, dated the tick after this moment. One a tick: a game that
   * only cares for the newest position keeps the newest, one whose every press matters moves a second press to the next tick.
   */
  input(k: number, payload: readonly number[], now: number): void {
    if (this.phase !== "playing" || this.seat < 0) return;
    const last = this.mine[this.mine.length - 1];
    let t = Math.max(this.settled!.tick, Math.floor(this.time(now))) + 1;
    if (last && last.t >= t) t = last.t + (this.game.late === "queue" ? 1 : 0);
    if (t > this.game.runTicks) return;
    const [a = 0, b = 0, c = 0, d = 0] = payload;
    const event = { t, k, a, b, c, d };
    if (this.unsent > 0 && last!.t === t) this.mine[this.mine.length - 1] = event;
    else {
      this.mine.push(event);
      this.unsent++;
    }
    this.guess.length = Math.min(this.guess.length, Math.max(0, t - 1 - this.settled!.tick));
  }

  /**
   * The message to send now, if one is due: every `sendMs`, and at once for a press that must not wait. Call it on a timer
   * of 50 ms or less, or on every frame.
   */
  outgoing(now: number): FieldClientMessage | null {
    // Waiting for the other player: a word now and then, so the server knows this one is there and not only connected.
    if (this.phase === "waiting" && this.seat >= 0 && now - this.lastSent >= FIELD_STILL_MS - 5) {
      this.lastSent = now;
      return { v: 1, m: "again", c: Math.floor(now) };
    }
    if (this.phase !== "playing" || this.seat < 0) return null;
    const urgent = this.unsent > 0 && this.game.late === "queue";
    // A timer that fires a hair early still counts.
    if (!urgent && now - this.lastSent < this.game.sendMs - 5) return null;
    this.lastSent = now;
    const n = this.counted + this.mine.length - this.unsent + 1;
    const fresh = this.unsent ? this.mine.slice(-this.unsent).slice(0, FIELD_MAX_EVENTS) : [];
    this.unsent -= fresh.length;
    const ev = fresh.map((e): FieldWireEvent => [e.t, e.k, e.a, e.b, e.c, e.d]);
    return { v: 1, m: "in", e: this.epoch, tk: Math.max(0, Math.floor(this.time(now))), ev, c: Math.floor(now), n };
  }

  /** Something for the others to see and nothing else (a cue as it is aimed): at most 16 whole numbers, a few times a second. */
  show(d: number[], now: number): FieldClientMessage | null {
    return this.phase === "playing" && this.seat >= 0 ? { v: 1, m: "show", d, c: Math.floor(now) } : null;
  }

  /** A message from the server. Answers with one to send back, if any. */
  receive(raw: unknown, now: number): FieldClientMessage | null {
    const msg = readFieldServerMessage(raw);
    if (!msg) return null;
    this.heardAt = now;
    if ("held" in msg) this.sync(msg, now);
    switch (msg.m) {
      case "wait":
        if (this.phase !== "waiting") this.lastSent = now;
        this.phase = "waiting";
        this.seat = msg.seat;
        return null;
      case "start":
        this.restart(msg);
        return null;
      case "show":
        this.shown[msg.seat] = msg.d;
        return null;
      case "f": {
        if (this.phase !== "playing") return null;
        for (const [seat, ...e] of [...msg.ev, ...(msg.on ?? [])]) if (e[0] > this.settled!.tick) this.ahead[seat]!.set(e[0], unwire(e));
        for (const [t, values] of msg.op ?? []) if (t > this.settled!.tick) this.opened.set(t, values);
        for (const t of msg.no ?? []) this.ahead[this.seat]?.delete(t);
        if (this.seat >= 0) this.counted += this.mine.splice(0, msg.ack - this.acked).length;
        this.acked = msg.ack;
        this.known = msg.tk;
        this.settle(msg.thr);
        if (fieldChecksum(this.game.sums(this.settled!)) === msg.sum) return null;
        this.desyncs++;
        return this.seat >= 0 ? { v: 1, m: "again", c: Math.floor(now) } : null;
      }
      case "own":
        this.own = msg.own;
        return null;
      case "done":
        this.phase = "done";
        this.done = { record: msg.record, result: msg.result, kept: msg.kept };
        return null;
      case "err":
        this.phase = "refused";
        this.refusal = msg.why;
        return null;
    }
  }

  private sync(msg: { now: number; c: number; held: number }, now: number): void {
    if (!msg.c) {
      // Nobody hears a watcher's clock: all it has is when the server said it spoke, truest in the quickest message. With a
      // seat, 0 is a host just woken that hasn't heard this phone's clock yet.
      if (this.seat < 0 && this.phase === "playing") this.samples.push({ rtt: now - msg.now, offset: msg.now - now });
      if (this.samples.length > CLOCK_SAMPLES) this.samples.shift();
      return;
    }
    const rtt = Math.max(0, now - msg.c - msg.held);
    this.samples.push({ rtt, offset: msg.now + rtt / 2 - now });
    if (this.samples.length > CLOCK_SAMPLES) this.samples.shift();
  }

  private restart(msg: Extract<FieldServerMessage, { m: "start" }>): void {
    this.phase = "playing";
    this.seat = msg.seat;
    this.setup = msg.setup;
    this.epoch = msg.now;
    this.clock = { at: msg.at, tick: msg.tick };
    // Presses the server never answered for go again, under their own numbers: made when they were, or as play resumes when
    // the server has gone back to before them. A position says nothing once it is old.
    const kept = this.game.late === "queue" ? this.mine.slice(Math.max(0, msg.seq - this.counted)) : [];
    const wentBack = msg.tick > 0 && msg.tick >= msg.thr;
    this.mine = kept.map((e) => (wentBack ? { ...e, t: Math.min(e.t, msg.tick + 1) } : e));
    this.counted = msg.seq;
    this.unsent = this.mine.length;
    this.acked = 0;
    this.known = msg.logs.map(() => msg.thr);
    this.ahead = msg.logs.map((log) => new Map(log.map((e) => [e[0], unwire(e)])));
    this.own = [];
    this.opened = new Map(msg.op ?? []);
    this.settled = this.game.init(msg.seed, msg.setup);
    this.past = [this.settled];
    this.settle(msg.thr);
  }

  private settle(tick: number): void {
    this.guess = [];
    let s = this.settled!;
    while (s.tick < tick && !this.game.isOver(s)) {
      const t = s.tick + 1;
      s = this.game.step(s, this.ahead.map((m) => m.get(t) ?? null), this.opened.get(t) ?? null);
      for (const m of [...this.ahead, this.opened]) m.delete(t);
      this.past.push(s);
    }
    if (this.past.length > PAST) this.past.splice(0, this.past.length - PAST);
    this.settled = s;
  }

  /** This player's unanswered inputs on the ticks the server will put them. */
  private mineByTick(): Map<number, ArcadeInputEvent> {
    const out = new Map<number, ArcadeInputEvent>();
    let next = this.settled!.tick + 1;
    for (const e of this.mine) {
      const t = Math.max(e.t, next);
      out.set(t, e);
      if (this.game.late === "queue") next = t + 1;
    }
    return out;
  }

  /** The recent settled states and the guess played on to now, one state a tick, oldest first. */
  frames(now: number): S[] {
    if (!this.settled) return [];
    const target = Math.ceil(this.time(now));
    let s = this.guess[this.guess.length - 1] ?? this.settled;
    if (s.tick < target && !this.game.isOver(s)) {
      const mine = this.mineByTick();
      while (s.tick < target && !this.game.isOver(s)) {
        const t = s.tick + 1;
        // Something opens next and nobody has said what: it can't be guessed, so the picture waits there.
        if (this.game.secrets?.opens(s).length && !this.opened.has(t)) break;
        s = this.game.step(s, this.ahead.map((m, seat) => (seat === this.seat ? mine.get(t) : undefined) ?? m.get(t) ?? null), this.opened.get(t) ?? null);
        this.guess.push(s);
      }
    }
    return [...this.past, ...this.guess];
  }

  /** The state on tick `tick` (its whole part), or the nearest there is. */
  at(tick: number, now: number): S | null {
    const frames = this.frames(now);
    if (!frames.length) return null;
    const i = Math.floor(tick) - frames[0]!.tick;
    return frames[Math.min(frames.length - 1, Math.max(0, i))]!;
  }
}

/**
 * How far behind now to draw another player so that nothing they do is drawn before it is known: eased, so a late message
 * never makes them lurch. `lag(now)` in ticks. Draw their board, or the table on their turn, at `phone.time(now) - lag`.
 */
export class FieldLag<S extends { tick: number }> {
  private value = 0;
  /** `seat`: whose news it follows. */
  constructor(private readonly phone: FieldPhone<S>, private readonly seat: (phone: FieldPhone<S>) => number = (p) => 1 - p.seat) {}

  lag(now: number): number {
    const { phone } = this;
    const known = Math.max(phone.settled?.tick ?? 0, phone.known[this.seat(phone)] ?? 0);
    const target = Math.min(phone.game.delayTicks + 15, Math.max(0, phone.time(now) - known));
    this.value += (target - this.value) * (target > this.value ? 0.2 : 0.02);
    return this.value;
  }
}
