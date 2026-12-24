/**
 * The server's side of a shared-field match (live server stage 1; docs/live/server-plan.md 2): it runs the only game that
 * counts. No Cloudflare code and no timers, so the Durable Object (workers/live-field/) and the checks run the same class.
 *
 *  - **Time.** The server's clock decides which tick it is. The game is stepped when a message or the alarm arrives, up to
 *    `FIELD_DELAY_TICKS` behind real time; no timer runs, so the object isn't billed between messages.
 *  - **Inputs.** A phone dates each input with the tick it was made on. Inside the delay it lands on exactly that tick.
 *    Later than that the tick is settled for good: the phone's newest position takes effect on the next open tick. A
 *    settled tick never changes, whoever's connection is slow.
 *  - **Storage.** The match so far is one row, rewritten every two seconds and at every point before anybody hears of it.
 *    After a restart the match goes on from that row, after a short count, once the players are back.
 *  - **The end.** The record is built once, checked by replaying it from the seed, stored, and only then sent to everyone.
 */
import { clampInt, TICKS_PER_SECOND, type ArcadeInputEvent } from "@/lib/arcade/engine";
import { verifyLiveTicket, type LiveTicket } from "../match/ticket";
import { fieldChecksum, type FieldResult } from "./game";
import { fieldGameFor, type AnyFieldGame } from "./games";
import {
  decodeFieldMessage, FIELD_AHEAD_TICKS, FIELD_COUNTDOWN_MS, FIELD_DELAY_TICKS, FIELD_FRAME_MS, FIELD_MSG_RATE, FIELD_RESUME_MS, FIELD_STORE_TICKS, FIELD_WAIT_MS,
  type FieldEcho, type FieldSeatEvent, type FieldServerMessage, type FieldWireEvent,
} from "./protocol";
import { encodeFieldRecord, FIELD_CHECKPOINT_TICKS, replayFieldRecord, type FieldCheckpoint } from "./record";

/** The one row. */
export interface FieldRow {
  /** The match every ticket must be for. */
  key: string;
  game: string;
  rev: number;
  seed: number;
  /** Settled to this tick, on these inputs. */
  through: number;
  logs: ArcadeInputEvent[][];
  /** Tick `tick` falls at server ms `at`; null before both players are in. */
  clock: { at: number; tick: number } | null;
  /** Once over: the stored record, or null for a void match. */
  done?: { record: string | null; result: FieldResult | null };
}

export interface FieldStore {
  load(): FieldRow | null;
  save(row: FieldRow): void;
}

/** What the host wants done: messages to seats, and sockets to close. */
export type FieldOut = { seat: number; msg: FieldServerMessage };

interface Seat {
  in: boolean;
  /** The `start` it is playing on (its `now`; 0: none since this host woke), the inputs taken since, and its phone's tick. */
  e: number;
  got: number;
  tk: number;
  /** The phone's clock as last heard, and when. */
  c: number;
  heardAt: number;
  /** The rate window. */
  windowAt: number;
  inWindow: number;
}

/** The one match a round of a room is: the name of its Durable Object. */
export const fieldMatchName = (room: string, gi: number | string, round: number | string): string => `${room}:${gi}:${round}`;
const matchKey = (t: LiveTicket): string => [t.room, t.gi, t.round, t.type, t.rev, t.seed].join("|");
const wire = (e: ArcadeInputEvent): FieldWireEvent => [e.t, e.k, e.a, e.b, e.c, e.d];

export class FieldHost {
  private game: AnyFieldGame | null = null;
  private row: FieldRow | null;
  private state: { tick: number } = { tick: 0 };
  private checkpoints: FieldCheckpoint[] = [];
  private seats: Seat[] = [];
  /** The first log entry of each seat not yet settled. */
  private cursor: number[] = [];
  /** The row's clock while the match runs; null while it waits for the players. */
  private clock: FieldRow["clock"] = null;
  private waitUntil: number | null = null;
  private fresh: FieldSeatEvent[] = [];
  private lastFrame = 0;
  private storedPoints = "";

  /** `present`: the seats whose sockets outlived the last host (Cloudflare put an idle object to sleep and woke it). */
  constructor(private readonly secret: string, private readonly store: FieldStore, present: readonly number[] = []) {
    this.row = store.load();
    if (!this.row) return;
    this.open(this.row);
    for (const seat of present) this.seats[seat]!.in = true;
    // Asleep, the match's clock ran on, as it does for a silent player. After a restart (no socket left) it waits.
    if (present.length) this.clock = this.row.clock;
  }

  private open(row: FieldRow): void {
    const game = fieldGameFor(row.game, row.rev);
    if (!game) throw new Error(`no field game ${row.game}@${row.rev}`);
    this.game = game;
    this.seats = Array.from({ length: game.seats }, () => ({ in: false, e: 0, got: 0, tk: 0, c: 0, heardAt: 0, windowAt: 0, inWindow: 0 }));
    this.cursor = row.logs.map(() => 0);
    this.state = game.init(row.seed);
    while (this.state.tick < row.through) this.tick();
    this.storedPoints = game.result(this.state).points.join();
  }

  get done(): FieldRow["done"] {
    return this.row?.done;
  }

  /**
   * A phone's ticket. `name` is the match this host is for (`fieldMatchName`), so a ticket opens its own match only. The
   * first valid one sets the match up; every later one must carry the same setup.
   */
  async admit(token: string, name: string, now: number): Promise<{ ok: true; seat: number } | { ok: false; why: string }> {
    const check = await verifyLiveTicket(token, this.secret, now);
    if (!check.ok) return { ok: false, why: check.reason };
    const t = check.ticket;
    if (fieldMatchName(t.room, t.gi, t.round) !== name) return { ok: false, why: "another match" };
    const game = fieldGameFor(t.type, t.rev);
    if (!game) return { ok: false, why: "not a shared-field game" };
    if (t.seat > game.seats) return { ok: false, why: "no such seat" };
    if (this.row && this.row.key !== matchKey(t)) return { ok: false, why: "another match" };
    if (!this.row) {
      this.row = { key: matchKey(t), game: t.type, rev: t.rev, seed: t.seed, through: 0, logs: Array.from({ length: game.seats }, () => []), clock: null };
      this.open(this.row);
      this.store.save(this.row);
    }
    return { ok: true, seat: t.seat - 1 };
  }

  /** A seat's new connection (it replaces any older one). */
  join(seat: number, c: number, now: number): FieldOut[] {
    Object.assign(this.seats[seat]!, { in: true, e: 0, c, heardAt: now });
    if (this.done) return [{ seat, msg: this.doneMessage() }];
    if (!this.clock) {
      this.waitUntil ??= now + FIELD_WAIT_MS;
      if (!this.seats.every((s) => s.in)) return this.all((i) => ({ v: 1, m: "wait", in: this.present(), ...this.echo(i, now) }));
      return this.begin(now);
    }
    this.advance(now);
    return this.done ? this.all(() => this.doneMessage()) : [{ seat, msg: this.startMessage(seat, now) }];
  }

  leave(seat: number): void {
    this.seats[seat]!.in = false;
  }

  /** A message from a seat that has said hello. "flood" asks for its socket to be closed. */
  receive(seat: number, raw: unknown, now: number): FieldOut[] | "flood" {
    const s = this.seats[seat]!;
    if (now - s.windowAt >= 1000) Object.assign(s, { windowAt: now, inWindow: 0 });
    if (++s.inWindow > FIELD_MSG_RATE) return "flood";
    if (this.done) return [{ seat, msg: this.doneMessage() }];
    const decoded = decodeFieldMessage(raw);
    if (!decoded.ok) return [{ seat, msg: { v: 1, m: "err", why: decoded.why } }];
    const { msg } = decoded;
    s.c = msg.c;
    s.heardAt = now;
    if (this.clock && (msg.m === "again" || s.e === 0)) return [{ seat, msg: this.startMessage(seat, now) }];
    // Settle first, so an input is judged against the clock and not against how lately anybody else spoke.
    const out = this.wake(now);
    if (this.done || msg.m !== "in" || msg.e !== s.e) return out;
    for (const e of msg.ev) this.take(seat, e, now);
    s.got += msg.ev.length;
    s.tk = Math.min(msg.tk, this.wallTick(now) + FIELD_AHEAD_TICKS);
    return [...out, ...this.frame(now)];
  }

  /** One input onto its tick: never a settled one, never far ahead, and one a tick, the newest winning. */
  private take(seat: number, [t, k, a, b, c, d]: FieldWireEvent, now: number): void {
    const range = this.game!.inputRanges.find((r) => r.k === k);
    if (!range) return;
    const log = this.row!.logs[seat]!;
    const last = log[log.length - 1];
    const next = this.state.tick + 1;
    const ceiling = Math.max(next, Math.min(this.game!.runTicks, this.wallTick(now) + FIELD_AHEAD_TICKS));
    const event: ArcadeInputEvent = {
      t: Math.max(clampInt(t, next, ceiling), last?.t ?? 0), k,
      a: clampInt(a, ...range.a), b: clampInt(b, ...range.b), c: clampInt(c, ...range.c), d: clampInt(d, ...range.d),
    };
    if (last && last.t === event.t) log[log.length - 1] = event;
    else log.push(event);
    this.fresh.push([seat, ...wire(event)]);
  }

  private wallTick(now: number): number {
    const c = this.clock;
    return c ? c.tick + Math.max(0, Math.floor(((now - c.at) * TICKS_PER_SECOND) / 1000)) : this.state.tick;
  }

  private tick(): void {
    const t = this.state.tick + 1;
    const inputs = this.row!.logs.map((log, seat) => {
      const e = log[this.cursor[seat]!];
      if (!e || e.t !== t) return null;
      this.cursor[seat]!++;
      return e;
    });
    this.state = this.game!.step(this.state, inputs);
    if (t % FIELD_CHECKPOINT_TICKS === 0) this.checkpoints.push({ tick: t, checksum: fieldChecksum(this.game!.sums(this.state)) });
  }

  /** Settles every tick that is due, storing as it goes. */
  private advance(now: number): void {
    if (!this.clock || this.done) return;
    this.settleTo(this.wallTick(now) - FIELD_DELAY_TICKS);
  }

  private settleTo(target: number): void {
    const game = this.game!;
    const row = this.row!;
    while (this.state.tick < target && !game.isOver(this.state)) this.tick();
    if (game.isOver(this.state)) return this.finish();
    const points = game.result(this.state).points.join();
    if (points === this.storedPoints && this.state.tick - row.through < FIELD_STORE_TICKS) return;
    this.storedPoints = points;
    row.through = this.state.tick;
    this.store.save({ ...row, logs: row.logs.map((log) => log.filter((e) => e.t <= row.through)) });
  }

  private finish(): void {
    const game = this.game!;
    const row = this.row!;
    const result = game.result(this.state);
    row.through = result.endTick;
    row.logs = row.logs.map((log) => log.filter((e) => e.t <= result.endTick));
    const record = encodeFieldRecord({ seed: row.seed, points: result.points, logs: row.logs, endTick: result.endTick, checkpoints: this.checkpoints });
    const replay = replayFieldRecord(game, row.seed, record);
    // The replay is the arbiter, here as everywhere. A difference would be a bug in this file; it is logged, never hidden.
    if (replay.flagged) console.error("[field] the record does not replay", { reason: replay.reason, key: row.key });
    row.done = { record, result: replay.result };
    this.store.save(row);
  }

  private begin(now: number): FieldOut[] {
    this.clock = this.row!.clock = { at: now + (this.state.tick ? FIELD_RESUME_MS : FIELD_COUNTDOWN_MS), tick: this.state.tick };
    this.waitUntil = null;
    this.store.save(this.row!);
    return this.all((seat) => this.startMessage(seat, now));
  }

  /** Whatever is due now: the alarm's call, and the first step of every message. */
  wake(now: number): FieldOut[] {
    if (!this.row || this.done) return [];
    if (!this.clock) {
      if (this.waitUntil === null) this.waitUntil = now + FIELD_WAIT_MS;
      if (now < this.waitUntil) return [];
      if (this.state.tick === 0) {
        // Somebody never came: no match was played, and nothing is scored here.
        this.row.done = { record: null, result: null };
        this.store.save(this.row);
      } else if (this.seats.some((s) => s.in)) return this.begin(now);
      else this.settleTo(this.game!.runTicks);
    } else this.advance(now);
    return this.done ? this.all(() => this.doneMessage()) : [];
  }

  /** When the alarm must call `wake` if nobody speaks: only to end a match nobody is left in. */
  nextWake(): number | null {
    if (!this.row || this.done) return null;
    if (!this.clock) return this.waitUntil;
    return this.clock.at + Math.ceil(((this.game!.runTicks - this.clock.tick + FIELD_DELAY_TICKS + 1) * 1000) / TICKS_PER_SECOND);
  }

  private frame(now: number): FieldOut[] {
    if (!this.clock || now - this.lastFrame < FIELD_FRAME_MS) return [];
    this.lastFrame = now;
    const ev = this.fresh;
    this.fresh = [];
    const sum = fieldChecksum(this.game!.sums(this.state));
    return this.all((seat) => ({ v: 1, m: "f", thr: this.state.tick, sum, ev, ack: this.seats[seat]!.got, tk: this.seats.map((s) => (s.in ? s.tk : -1)), ...this.echo(seat, now) }));
  }

  private startMessage(seat: number, now: number): FieldServerMessage {
    const { at, tick } = this.clock!;
    Object.assign(this.seats[seat]!, { e: now, got: 0, tk: this.state.tick });
    return { v: 1, m: "start", seat, seed: this.row!.seed, at, tick, thr: this.state.tick, logs: this.row!.logs.map((log) => log.map(wire)), ...this.echo(seat, now) };
  }

  private doneMessage(): FieldServerMessage {
    return { v: 1, m: "done", ...this.done! };
  }

  private present(): number[] {
    return this.seats.map((s) => (s.in ? 1 : 0));
  }

  private echo(seat: number, now: number): FieldEcho {
    const s = this.seats[seat]!;
    return { now, c: s.c, held: now - s.heardAt };
  }

  private all(make: (seat: number) => FieldServerMessage): FieldOut[] {
    return this.seats.flatMap((s, seat) => (s.in ? [{ seat, msg: make(seat) }] : []));
  }
}
