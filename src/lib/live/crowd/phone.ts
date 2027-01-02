/**
 * The phone's side of a room's shared field, and the TV's (docs/live/server-plan.md section 12). It keeps what the two-seat
 * phone keeps (../field/phone.ts): the **settled** game, from which everything shown as fact comes, and the **guess**
 * played on to this moment with this player's own inputs at once and everybody else's last known ones.
 *
 * A TV has seat -1: it says its ticket and nothing more, and draws `at(time(now) - TV_BEHIND_TICKS)`, where everything it
 * shows is already known. No socket, no timer and no clock of its own: the caller passes `now` and carries the messages.
 */
import { TICKS_PER_SECOND, type ArcadeInputEvent } from "@/lib/arcade/engine";
import { fieldChecksum } from "../field/game";
import { FIELD_MAX_EVENTS, FIELD_STILL_MS, type FieldClientMessage, type FieldSeatEvent, type FieldWireEvent, type LiveKept } from "../field/protocol";
import type { Opening, OwnSecret } from "../match/secrets";
import { CROWD_SEATS, crowdTick, type CrowdGame, type CrowdMove, type CrowdResult, type CrowdSetup } from "./game";
import { CROWD_IDLE_MS, CROWD_SEND_MS, readCrowdMessage, type CrowdServerMessage } from "./protocol";

/** How far behind now a TV draws: two of the server's frames, a slow line and a phone's own send. */
export const TV_BEHIND_TICKS = 24;
const CLOCK_SAMPLES = 24;
/** Settled states kept for a drawing that runs behind. */
const PAST = 90;

export class CrowdPhone<S extends { tick: number }> {
  /** This player's seat; -1 for a screen that only watches. */
  seat = -1;
  /** In the field, as the server last said. False: watching this one, or away for so long that the seat left it. */
  playing = false;
  phase: "joining" | "waiting" | "playing" | "done" | "refused" = "joining";
  /** The seats that are here, while the match gathers; and when it starts at the latest (server ms) if they are `enough`, or else is called off. */
  here: number[] = [];
  enough = false;
  by = 0;
  setup: CrowdSetup | null = null;
  /** `kept`: the main app's word on the record. Until it is "stored" nobody has won or lost by it. */
  done: { record: string | null; result: CrowdResult | null; kept: LiveKept } | null = null;
  refusal = "";
  settled: S | null = null;
  /** This player's own secrets that haven't opened, by hand. Only ever what the server told this phone. */
  own: readonly OwnSecret[] = [];
  readonly shown: (readonly number[] | undefined)[] = [];
  /** How often this copy differed from the server's (always 0, or there is a bug). */
  desyncs = 0;
  /** True when a TV's copy differed: it can't ask, so it must connect again. */
  lost = false;

  private past: S[] = [];
  private g = 0;
  private epoch = 0;
  private clock = { at: 0, tick: 0 };
  /** Round trips (a phone), or the bare one-way times of frames (a TV: `rtt` 0). */
  private samples: { rtt: number; offset: number }[] = [];
  private ahead: Map<number, ArcadeInputEvent>[] = [];
  private moves: CrowdMove[] = [];
  /** What has opened past the settled tick, by tick. */
  private opened = new Map<number, Opening>();
  private mine: ArcadeInputEvent[] = [];
  private unsent = 0;
  /** How many of this player's inputs the server is done with in this match: the next of `mine` is one more. */
  private counted = 0;
  private acked = 0;
  private lastSent = -Infinity;
  private guess: S[] = [];

  constructor(readonly game: CrowdGame<S>) {}

  /** The quickest recent round trip, ms (0 on a TV). */
  get rtt(): number {
    return Math.min(Infinity, ...this.samples.map((s) => s.rtt)) || 0;
  }

  /** The server's clock less this one's. A phone trusts its quickest round trip; a TV the frame that came with the least delay. */
  private offset(): number {
    if (!this.samples.length) return 0;
    if (this.seat < 0) return Math.max(...this.samples.map((s) => s.offset));
    return this.samples.reduce((a, b) => (b.rtt < a.rtt ? b : a)).offset;
  }

  time(now: number): number {
    return Math.min(this.game.runTicks, this.clock.tick + ((now + this.offset() - this.clock.at) * TICKS_PER_SECOND) / 1000);
  }

  startsIn(now: number): number {
    return Math.max(0, this.clock.at - now - this.offset());
  }

  /** The seats the start has named, which are not in the field until its first tick. */
  coming(): number[] {
    return this.moves.filter((move) => move[2] === 1).map((move) => move[1]);
  }

  /** While the match gathers: how long until it starts without those who aren't here, ms. */
  waitLeft(now: number): number {
    return Math.max(0, this.by - now - this.offset());
  }

  hello(ticket: string, now: number): FieldClientMessage {
    if (!this.done) this.phase = "joining";
    this.lost = false;
    return { v: 1, m: "hello", ticket, c: Math.floor(now) };
  }

  /** The player's input, dated the tick after this moment: one a tick, as the two-seat phone's. */
  input(k: number, payload: readonly number[], now: number): void {
    if (this.phase !== "playing" || !this.playing) return;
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

  /** The message to send now, if one is due. Call it on every frame, or on a timer of 50 ms or less. Always null on a TV. */
  outgoing(now: number): FieldClientMessage | null {
    if (this.phase === "waiting" && this.seat >= 0 && now - this.lastSent >= FIELD_STILL_MS - 5) {
      // Only so the server knows this player is there, and not only connected.
      this.lastSent = now;
      return { v: 1, m: "again", c: Math.floor(now) };
    }
    if (this.phase !== "playing" || this.seat < 0) return null;
    if (now - this.lastSent < (this.unsent ? CROWD_SEND_MS : CROWD_IDLE_MS) - 5) return null;
    this.lastSent = now;
    const n = this.counted + this.mine.length - this.unsent + 1;
    const fresh = this.unsent ? this.mine.slice(-this.unsent).slice(0, FIELD_MAX_EVENTS) : [];
    this.unsent -= fresh.length;
    return { v: 1, m: "in", e: this.epoch, tk: Math.max(0, Math.floor(this.time(now))), ev: fresh.map((e): FieldWireEvent => [e.t, e.k, e.a, e.b, e.c, e.d]), c: Math.floor(now), n };
  }

  /** Something for the others to see and nothing else: at most 16 whole numbers, a few times a second. */
  show(d: number[], now: number): FieldClientMessage | null {
    return this.phase === "playing" && this.playing ? { v: 1, m: "show", d, c: Math.floor(now) } : null;
  }

  /** A message from the server. Answers with one to send back, if any. */
  receive(raw: unknown, now: number): FieldClientMessage | null {
    const msg = readCrowdMessage(raw);
    if (!msg) return null;
    switch (msg.m) {
      case "wait":
        if (this.phase !== "waiting") this.lastSent = now;
        this.phase = "waiting";
        this.here = msg.in;
        this.enough = msg.enough;
        this.by = msg.by;
        return null;
      case "you":
        this.seat = msg.seat;
        return null;
      case "t":
        this.sample(Math.max(0, now - msg.c - msg.held), msg.now, now);
        return null;
      case "start":
        this.restart(msg, now);
        return null;
      case "show":
        if (msg.seat !== this.seat) this.shown[msg.seat] = msg.d;
        return null;
      case "f":
        return this.phase === "playing" && msg.g === this.g ? this.frame(msg, now) : null;
      case "own":
        this.own = msg.own;
        return null;
      case "v":
        if (this.phase === "playing" && msg.g === this.g) this.picture(msg, now);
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

  private sample(rtt: number, server: number, now: number): void {
    this.samples.push({ rtt, offset: server + rtt / 2 - now });
    if (this.samples.length > CLOCK_SAMPLES) this.samples.shift();
  }

  private frame(msg: Extract<CrowdServerMessage, { m: "f" }>, now: number): FieldClientMessage | null {
    if (this.seat < 0) this.sample(0, msg.now, now);
    this.learn(msg.ev, msg.mv);
    for (const [t, values] of msg.op ?? []) if (t > this.settled!.tick) this.opened.set(t, values);
    const ack = msg.ack[this.seat] ?? 0;
    this.counted += this.mine.splice(0, Math.max(0, ack - this.acked)).length;
    this.acked = Math.max(this.acked, ack);
    this.settle(msg.thr);
    if (fieldChecksum(this.game.sums(this.settled!)) === msg.sum) return null;
    this.desyncs++;
    if (this.seat >= 0) return { v: 1, m: "again", c: Math.floor(now) };
    this.lost = true;
    return null;
  }

  /** The match as this screen may see it: nothing to work out, and nothing to compare. */
  private picture(msg: Extract<CrowdServerMessage, { m: "v" }>, now: number): void {
    if (this.seat < 0) this.sample(0, msg.now, now);
    this.playing = msg.playing;
    this.counted += this.mine.splice(0, Math.max(0, msg.ack - this.acked)).length;
    this.acked = Math.max(this.acked, msg.ack);
    const state = msg.state as S;
    if (state.tick <= this.settled!.tick) return;
    this.settled = state;
    this.past.push(state);
    if (this.past.length > PAST) this.past.shift();
  }

  /** In a game with a `view`: the two pictures either side of tick `tick`, and how far it is from the first to the second (0 to 1). */
  between(tick: number): [from: S, to: S, part: number] | null {
    const { past } = this;
    const after = past.findIndex((s) => s.tick > tick);
    const to = past[after] ?? past[past.length - 1];
    if (!to) return null;
    const from = past[after - 1] ?? to;
    return [from, to, to.tick > from.tick ? Math.max(0, (tick - from.tick) / (to.tick - from.tick)) : 0];
  }

  private learn(ev: readonly FieldSeatEvent[], mv: readonly CrowdMove[]): void {
    const { tick } = this.settled!;
    for (const [seat, t, k, a, b, c, d] of ev) if (t > tick) this.ahead[seat]!.set(t, { t, k, a, b, c, d });
    for (const move of mv) {
      if (move[0] > tick && !this.moves.some((m) => m.join() === move.join())) this.moves.push(move);
      if (move[1] === this.seat && move[2] < 2) this.playing = move[2] === 1;
    }
  }

  private restart(msg: Extract<CrowdServerMessage, { m: "start" }>, now: number): void {
    this.phase = "playing";
    this.seat = msg.seat;
    this.playing = msg.playing;
    this.setup = msg.setup;
    this.g = msg.g;
    this.epoch = msg.e;
    this.clock = { at: msg.at, tick: msg.tick };
    // Until a round trip has been timed, the start's own time will do; it is thrown away for a phone's first true one.
    if (!this.samples.length) this.sample(this.seat < 0 ? 0 : 60_000, msg.now + (this.seat < 0 ? 0 : -30_000), now);
    // Presses the server never answered for go again, under their own numbers (../field/phone.ts).
    const kept = this.game.late === "queue" && msg.playing ? this.mine.slice(Math.max(0, msg.seq - this.counted)) : [];
    const wentBack = msg.tick > 0 && msg.tick >= msg.thr;
    this.mine = kept.map((e) => (wentBack ? { ...e, t: Math.min(e.t, msg.tick + 1) } : e));
    this.counted = msg.seq;
    this.unsent = this.mine.length;
    this.acked = 0;
    this.ahead = Array.from({ length: CROWD_SEATS }, () => new Map());
    this.moves = [];
    this.opened.clear();
    this.own = [];
    this.guess = [];
    this.settled = msg.state as S;
    this.past = [this.settled];
    this.learn(msg.ev, msg.mv);
    this.playing = msg.playing;
  }

  private settle(tick: number): void {
    this.guess = [];
    let s = this.settled!;
    while (s.tick < tick && !this.game.isOver(s)) {
      const t = s.tick + 1;
      s = crowdTick(this.game, s, (seat) => this.ahead[seat]!.get(t) ?? null, this.moves, this.opened.get(t) ?? null);
      for (const m of [...this.ahead, this.opened]) m.delete(t);
      this.past.push(s);
    }
    this.moves = this.moves.filter(([t]) => t > s.tick);
    if (this.past.length > PAST) this.past.splice(0, this.past.length - PAST);
    this.settled = s;
  }

  /** The recent settled states and the guess played on to now, one state a tick, oldest first. */
  frames(now: number): S[] {
    if (!this.settled) return [];
    if (this.game.view) return [...this.past];
    const target = Math.ceil(this.time(now));
    let s = this.guess[this.guess.length - 1] ?? this.settled;
    if (s.tick < target && !this.game.isOver(s)) {
      const mine = this.mineByTick();
      while (s.tick < target && !this.game.isOver(s)) {
        const t = s.tick + 1;
        // Something opens next and nobody has said what: it can't be guessed, so the picture waits there.
        if (this.game.secrets?.opens(s).length && !this.opened.has(t)) break;
        s = crowdTick(this.game, s, (seat) => (seat === this.seat ? mine.get(t) : undefined) ?? this.ahead[seat]!.get(t) ?? null, this.moves, this.opened.get(t) ?? null);
        this.guess.push(s);
      }
    }
    return [...this.past, ...this.guess];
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

  /** The state on tick `tick` (its whole part), or the nearest there is. */
  at(tick: number, now: number): S | null {
    if (this.game.view) return this.between(tick)?.[0] ?? null;
    const frames = this.frames(now);
    if (!frames.length) return null;
    const i = Math.floor(tick) - frames[0]!.tick;
    return frames[Math.min(frames.length - 1, Math.max(0, i))]!;
  }
}
