/**
 * The server's side of a live match, the same for every game (docs/live/server-plan.md 2): it runs the only copy of the
 * game that counts. No Cloudflare code and no timers, so the Durable Object (workers/) and the checks run the same class.
 *
 *  - **Time.** The server's clock decides which tick it is. The game is stepped when a message or the alarm arrives, up to
 *    the game's `delayTicks` behind real time; no timer runs, so the object isn't billed between messages.
 *  - **Inputs.** A phone dates each input with the tick it was made on. Inside the delay it lands on exactly that tick.
 *    Later than that the tick is settled for good, and the game's `late` rule says where the input goes instead. A settled
 *    tick never changes, whoever's connection is slow.
 *  - **Storage.** The match so far is one row, rewritten every two seconds and at every point before anybody hears of it.
 *    After a restart the match goes on from that row, after a short count, once the players are back.
 *  - **Leaving.** Away or silent for ten seconds and the other player wins. A player who never came at all: in a ranked match
 *    they lose, in a friendly one there was no match.
 *  - **The end.** The record is built once, checked by replaying it from the seed, stored, and only then sent to everyone.
 */
import { clampInt, TICKS_PER_SECOND, type ArcadeInputEvent } from "@/lib/arcade/engine";
import { ticketSetupKey, verifyLiveTicket } from "../match/ticket";
import { fieldChecksum, fieldResult, type AnyFieldGame, type FieldResult, type FieldSetup } from "./game";
import { fieldGameFor, type FieldGameLookup } from "./games";
import {
  decodeFieldMessage, FIELD_AHEAD_TICKS, FIELD_AWAY_MS, FIELD_COUNTDOWN_MS, FIELD_FRAME_MS, FIELD_HERE_MS, FIELD_MSG_RATE, FIELD_RESUME_MS, FIELD_STORE_TICKS, FIELD_WAIT_MS,
  type FieldEcho, type FieldSeatEvent, type FieldServerMessage, type FieldWireEvent,
} from "./protocol";
import type { FieldSettlement } from "./settle";
import { encodeFieldRecord, FIELD_CHECKPOINT_TICKS, replayFieldRecord, type FieldCheckpoint } from "./record";

/** Whose match it is: the room, its game, the round, and the room's player slot at each seat. */
export interface FieldPlace {
  room: string;
  gi: number;
  round: number;
  slots: number[];
}

/** The one row. */
export interface FieldRow extends FieldPlace {
  /** The match every ticket must be for (`ticketSetupKey`). */
  key: string;
  game: string;
  rev: number;
  seed: number;
  setup: FieldSetup;
  ranked: boolean;
  /** Tick 0 never falls before this server ms (the round's own start). */
  t0: number;
  /** Settled to this tick, on these inputs. */
  through: number;
  logs: ArcadeInputEvent[][];
  /** Tick `tick` falls at server ms `at`; null until the match has begun. */
  clock: { at: number; tick: number } | null;
  /** Once over: the stored record, or null for a void match. */
  done?: { record: string | null; result: FieldResult | null };
}

export interface FieldStore {
  load(): FieldRow | null;
  save(row: FieldRow): void;
}

/** A message to a seat, or to everybody watching (`FIELD_WATCHERS`). */
export type FieldOut = { seat: number; msg: FieldServerMessage };
export const FIELD_WATCHERS = -1;

export interface FieldHostOptions {
  /** The ticket secret. */
  secret: string;
  store: FieldStore;
  /** The seats whose sockets outlived the last host (Cloudflare put an idle object to sleep and woke it), and the time. */
  present?: readonly number[];
  now?: number;
  /** The games it runs; the registry's unless a check or the try-it page passes its own. */
  games?: FieldGameLookup;
}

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
  private readonly secret: string;
  private readonly store: FieldStore;
  private readonly games: FieldGameLookup;

  constructor({ secret, store, present = [], now = 0, games = fieldGameFor }: FieldHostOptions) {
    this.secret = secret;
    this.store = store;
    this.games = games;
    this.row = store.load();
    if (!this.row) return;
    this.open(this.row);
    for (const seat of present) Object.assign(this.seats[seat]!, { in: true, heardAt: now });
    // Asleep, the match's clock ran on, as it does for a silent player. After a restart (no socket left) it waits.
    if (present.length) this.clock = this.row.clock;
  }

  private open(row: FieldRow): void {
    const game = this.games(row.game, row.rev);
    if (!game) throw new Error(`no field game ${row.game}@${row.rev}`);
    this.game = game;
    this.seats = Array.from({ length: game.seats }, () => ({ in: false, e: 0, got: 0, tk: 0, c: 0, heardAt: 0, windowAt: 0, inWindow: 0 }));
    this.cursor = row.logs.map(() => 0);
    this.state = game.init(row.seed, row.setup);
    if (row.done) return;
    while (this.state.tick < row.through) this.tick();
    this.storedPoints = game.standing(this.state).points.join();
  }

  get done(): FieldRow["done"] {
    return this.row?.done;
  }

  /** What the main app is told once the match is over (settle.ts), or null before then. */
  settlement(): FieldSettlement | null {
    if (!this.row?.done) return null;
    const { room, gi, round, slots, game, rev, seed, setup, ranked, done } = this.row;
    return { room, gi, round, slots, game, rev, seed, setup, ranked, ...done };
  }

  /**
   * A phone's ticket. `name` is the match this host is for (`fieldMatchName`), so a ticket opens its own match only. The
   * first valid player's sets the match up; every later one must carry the same setup. Someone watching gets the seat
   * `FIELD_WATCHERS`, and is refused in the room's last round (the ticket's `dark`).
   */
  async admit(token: string, name: string, now: number): Promise<{ ok: true; seat: number } | { ok: false; why: string }> {
    const no = (why: string) => ({ ok: false as const, why });
    const check = await verifyLiveTicket(token, this.secret, now, ["player", "watch"]);
    if (!check.ok) return no(check.reason);
    const t = check.ticket;
    if (fieldMatchName(t.room, t.gi, t.round) !== name) return no("another match");
    const game = this.games(t.type, t.rev);
    if (!game) return no("not a shared-field game");
    const key = ticketSetupKey(t);
    if (this.row && this.row.key !== key) return no("another match");
    if (t.role === "watch") return t.dark ? no("the last round isn't shown") : !this.row ? no("nobody is playing yet") : { ok: true, seat: FIELD_WATCHERS };
    if (t.seat > game.seats) return no("no such seat");
    const slots = t.field?.slots ?? Array.from({ length: game.seats }, (_, i) => i + 1);
    if (slots.length !== game.seats) return no("another match");
    if (!this.row) {
      const setup: FieldSetup = { level: t.level, decider: t.field?.decider ?? false, ...(t.field?.mustWin ? { mustWin: true } : {}) };
      this.row = { room: t.room, gi: t.gi, round: t.round, slots, key, game: t.type, rev: t.rev, seed: t.seed, setup, ranked: t.field?.ranked ?? false, t0: t.t0, through: 0, logs: Array.from({ length: game.seats }, () => []), clock: null };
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
      this.waitUntil ??= now + this.waitMs();
      if (!this.seats.every((s) => s.in)) return this.all((i) => ({ v: 1, m: "wait", in: this.present(), ...this.echo(i, now) }));
      return this.begin(now);
    }
    const out = this.wake(now);
    return this.done ? out : [...out, { seat, msg: this.startMessage(seat, now) }];
  }

  /** What someone who has just come to watch is sent; after that they get what goes to `FIELD_WATCHERS`. */
  watch(c: number, now: number): FieldServerMessage {
    if (this.done) return this.doneMessage();
    const echo = { now, c, held: 0 };
    return this.clock ? { ...this.startMessage(FIELD_WATCHERS, now), ...echo } : { v: 1, m: "wait", in: this.present(), ...echo };
  }

  leave(seat: number): void {
    const s = this.seats[seat];
    if (s) s.in = false;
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
    if (msg.m === "show") return this.all(() => ({ v: 1, m: "show", seat, d: msg.d })).filter((o) => o.seat !== seat);
    if (this.clock && (msg.m === "again" || s.e === 0)) return [{ seat, msg: this.startMessage(seat, now) }];
    // Settle first, so an input is judged against the clock and not against how lately anybody else spoke.
    const out = this.wake(now);
    if (this.done || msg.m !== "in" || msg.e !== s.e) return out;
    for (const e of msg.ev) this.take(seat, e, now);
    s.got += msg.ev.length;
    s.tk = Math.min(msg.tk, this.wallTick(now) + FIELD_AHEAD_TICKS);
    return [...out, ...this.frame(now)];
  }

  /** One input onto its tick: never a settled one, never far ahead, and one a tick. */
  private take(seat: number, [t, k, a, b, c, d]: FieldWireEvent, now: number): void {
    const game = this.game!;
    const range = game.inputRanges.find((r) => r.k === k);
    if (!range) return;
    const log = this.row!.logs[seat]!;
    const last = log[log.length - 1];
    const next = this.state.tick + 1;
    const ceiling = Math.max(next, Math.min(game.runTicks, this.wallTick(now) + FIELD_AHEAD_TICKS));
    const queued = game.late === "queue";
    const tick = Math.max(clampInt(t, next, ceiling), last ? last.t + (queued ? 1 : 0) : 0);
    // A queue can run ahead by a burst of presses after a stall, no further.
    if (tick > ceiling + TICKS_PER_SECOND) return;
    const event: ArcadeInputEvent = { t: tick, k, a: clampInt(a, ...range.a), b: clampInt(b, ...range.b), c: clampInt(c, ...range.c), d: clampInt(d, ...range.d) };
    if (last && last.t === tick) log[log.length - 1] = event;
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
    const game = this.game!;
    const row = this.row!;
    const target = this.wallTick(now) - game.delayTicks;
    while (this.state.tick < target && !game.isOver(this.state)) this.tick();
    if (game.isOver(this.state)) return this.finish([]);
    const points = game.standing(this.state).points.join();
    if (points === this.storedPoints && this.state.tick - row.through < FIELD_STORE_TICKS) return;
    this.storedPoints = points;
    row.through = this.state.tick;
    this.store.save({ ...row, logs: row.logs.map((log) => log.filter((e) => e.t <= row.through)) });
  }

  /** The match is over here: played out, or ended because the seats in `left` have gone. */
  private finish(left: number[]): void {
    const game = this.game!;
    const row = this.row!;
    const result = fieldResult(game, this.state, left);
    row.through = result.endTick;
    row.logs = row.logs.map((log) => log.filter((e) => e.t <= result.endTick));
    const record = encodeFieldRecord({ seed: row.seed, points: result.points, logs: row.logs, endTick: result.endTick, checkpoints: this.checkpoints, left });
    const replay = replayFieldRecord(game, row.seed, row.setup, record);
    // The replay is the arbiter, here as everywhere. A difference would be a bug in this file; it is logged, never hidden.
    if (replay.flagged) console.error("[field] the record does not replay", { reason: replay.reason, key: row.key });
    row.done = { record, result: replay.result };
    this.store.save(row);
  }

  private begin(now: number): FieldOut[] {
    const row = this.row!;
    const at = row.clock ? now + FIELD_RESUME_MS : Math.max(row.t0, now + FIELD_COUNTDOWN_MS);
    this.clock = row.clock = { at, tick: this.state.tick };
    this.waitUntil = null;
    this.store.save(row);
    return this.all((seat) => this.startMessage(seat, now));
  }

  private waitMs(): number {
    return this.row!.clock ? FIELD_AWAY_MS : FIELD_WAIT_MS;
  }

  /** Whatever is due now: the alarm's call, and the first step of every message. */
  wake(now: number): FieldOut[] {
    if (!this.row || this.done) return [];
    if (this.clock) {
      this.advance(now);
      if (!this.done && this.seats.every((s) => now - s.heardAt < FIELD_AWAY_MS)) return [];
    } else {
      this.waitUntil ??= now + this.waitMs();
      if (now < this.waitUntil) return [];
    }
    if (!this.done) {
      const left = this.seats.flatMap((s, seat) => ((this.clock ? now - s.heardAt < FIELD_HERE_MS : s.in) ? [] : [seat]));
      if (!left.length) return this.begin(now);
      const played = this.row.clock !== null;
      if (played || (this.row.ranked && left.length < this.seats.length)) this.finish(left);
      else {
        // Somebody never came to a friendly match: no match was played, and nothing is scored.
        this.row.done = { record: null, result: null };
        this.store.save(this.row);
      }
    }
    return this.all(() => this.doneMessage());
  }

  /** When the alarm must call `wake` if nobody speaks. It only ever moves later while the players do, so set it once. */
  nextWake(): number | null {
    if (!this.row || this.done) return null;
    if (!this.clock) return this.waitUntil;
    const end = this.clock.at + Math.ceil(((this.game!.runTicks - this.clock.tick + this.game!.delayTicks + 1) * 1000) / TICKS_PER_SECOND);
    return Math.min(end, FIELD_AWAY_MS + Math.min(...this.seats.map((s) => s.heardAt)));
  }

  private frame(now: number): FieldOut[] {
    if (!this.clock || now - this.lastFrame < FIELD_FRAME_MS) return [];
    this.lastFrame = now;
    const ev = this.fresh;
    this.fresh = [];
    const sum = fieldChecksum(this.game!.sums(this.state));
    const tk = this.seats.map((s) => (s.in ? s.tk : -1));
    return this.all((seat) => ({ v: 1, m: "f", thr: this.state.tick, sum, ev, ack: this.seats[seat]?.got ?? 0, tk, ...this.echo(seat, now) }));
  }

  private startMessage(seat: number, now: number): Extract<FieldServerMessage, { m: "start" }> {
    const { at, tick } = this.clock!;
    const s = this.seats[seat];
    if (s) Object.assign(s, { e: now, got: 0, tk: this.state.tick });
    const { seed, setup, logs } = this.row!;
    return { v: 1, m: "start", seat, seed, setup, at, tick, thr: this.state.tick, logs: logs.map((log) => log.map(wire)), ...this.echo(seat, now) };
  }

  private doneMessage(): FieldServerMessage {
    return { v: 1, m: "done", ...this.done! };
  }

  private present(): number[] {
    return this.seats.map((s) => (s.in ? 1 : 0));
  }

  private echo(seat: number, now: number): FieldEcho {
    const s = this.seats[seat];
    return { now, c: s?.c ?? 0, held: s ? now - s.heardAt : 0 };
  }

  /** The same kind of message to every seat that is in, and to the watchers. */
  private all(make: (seat: number) => FieldServerMessage): FieldOut[] {
    return [...this.seats.flatMap((s, seat) => (s.in ? [{ seat, msg: make(seat) }] : [])), { seat: FIELD_WATCHERS, msg: make(FIELD_WATCHERS) }];
  }
}
