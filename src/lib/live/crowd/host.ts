/**
 * The server's side of a room's shared field (docs/live/server-plan.md section 12): it runs the only copy that counts, for
 * up to 16 seats. No Cloudflare code and no timers, as the two-seat host (../field/host.ts), whose rules on time, late
 * inputs and storage it keeps. What a room needs that a pair doesn't:
 *
 *  - **It never waits for one phone.** It starts when everybody is in, or six seconds after the first came. A phone that
 *    drops is only quiet: after ten seconds its seat leaves the field, the match goes on, and it can come back in.
 *  - **Somebody new can come in** until the game's own cut-off; later than that they watch.
 *  - **One answer for everybody.** A frame is written once and goes to every phone and TV as it is, ten times a second at most.
 *  - **A TV** gets those frames and may say nothing.
 */
import { clampInt, TICKS_PER_SECOND, type ArcadeInputEvent } from "@/lib/arcade/engine";
import { fieldChecksum } from "../field/game";
import { decodeFieldMessage, FIELD_AHEAD_TICKS, FIELD_STORE_TICKS, type FieldSeatEvent, type FieldWireEvent } from "../field/protocol";
import { CROWD_CHECKPOINT_TICKS, CROWD_SEATS, crowdResult, crowdTick, encodeCrowdRecord, replayCrowdRecord, type AnyCrowdGame, type CrowdGameLookup, type CrowdMove, type CrowdResult, type CrowdSetup } from "./game";
import {
  CROWD_AWAY_MS, CROWD_CLOCK_MS, CROWD_COUNTDOWN_MS, CROWD_FEWEST, CROWD_FRAME_MS, CROWD_GATHER_MS, CROWD_MSG_RATE, CROWD_RESUME_MS, CROWD_WAIT_MS, crowdKey, verifyCrowdTicket,
  type CrowdServerMessage,
} from "./protocol";

/** The one row. */
export interface CrowdRow {
  key: string;
  room: string;
  gi: number;
  round: number;
  game: string;
  rev: number;
  seed: number;
  setup: CrowdSetup;
  t0: number;
  /** The seats worth waiting for before the start: everybody who was in the room as a ticket was made. */
  expect: number[];
  /** Settled to this tick: the state itself, and every input and coming and going up to it. */
  through: number;
  state: { tick: number };
  logs: ArcadeInputEvent[][];
  moves: CrowdMove[];
  checkpoints: [number, number][];
  /** Tick `tick` falls at server ms `at`; null until the match has begun. */
  clock: { at: number; tick: number } | null;
  /** Once over: the stored record, or null for a void match. */
  done?: { record: string | null; result: CrowdResult | null };
}

export interface CrowdStore {
  load(): CrowdRow | null;
  save(row: CrowdRow): void;
}

/** To one seat, to every seat and screen alike ("all"), or to every TV ("tv"). */
export type CrowdOut = { to: number | "all" | "tv"; msg: CrowdServerMessage };

export interface CrowdHostOptions {
  secret: string;
  store: CrowdStore;
  games: CrowdGameLookup;
  /** The seats whose sockets outlived the last host (Cloudflare put an idle object to sleep and woke it), and the time. */
  present?: readonly number[];
  now?: number;
}

interface Seat {
  in: boolean;
  /** The `start` it plays on (its `e`; 0: none since this host woke), and the inputs taken since. */
  e: number;
  got: number;
  heardAt: number;
  clockAt: number;
  windowAt: number;
  inWindow: number;
}

const wire = (seat: number, e: ArcadeInputEvent): FieldSeatEvent => [seat, e.t, e.k, e.a, e.b, e.c, e.d];

export class CrowdHost {
  private game: AnyCrowdGame | null = null;
  private row: CrowdRow | null;
  private state: { tick: number } = { tick: 0 };
  private readonly seats: Seat[] = Array.from({ length: CROWD_SEATS }, () => ({ in: false, e: 0, got: 0, heardAt: 0, clockAt: 0, windowAt: 0, inWindow: 0 }));
  /** Every seat's inputs not yet settled, by tick, and the last tick each holds. */
  private ahead: Map<number, ArcadeInputEvent>[] = Array.from({ length: CROWD_SEATS }, () => new Map());
  /** The match's clock while it runs; null while it gathers. */
  private clock: CrowdRow["clock"] = null;
  /** When this gathering began. */
  private since: number | null = null;
  private fresh: FieldSeatEvent[] = [];
  private freshMoves: CrowdMove[] = [];
  private lastFrame = 0;
  private marks = "";
  /** This run of the host, in every `start` and frame; and whether phones still hold another run's. */
  private g = 0;
  private stale = false;
  private lastE = 0;
  private readonly o: CrowdHostOptions;

  constructor(options: CrowdHostOptions) {
    this.o = options;
    const { store, present = [], now = 0 } = options;
    this.g = now;
    this.row = store.load();
    if (!this.row) return;
    this.open(this.row);
    if (this.row.done) return;
    for (const seat of present) Object.assign(this.seats[seat]!, { in: true, heardAt: now });
    // Asleep, the match's clock ran on. After a restart (no socket left) it waits for the players.
    if (present.length && this.row.clock) {
      this.clock = this.row.clock;
      this.stale = true;
    } else if (present.length) this.gather(now);
  }

  private open(row: CrowdRow): void {
    const game = this.o.games(row.game, row.rev);
    if (!game) throw new Error(`no crowd game ${row.game}@${row.rev}`);
    this.game = game;
    this.state = row.state;
    this.marks = game.marks(row.state).join();
  }

  get done(): CrowdRow["done"] {
    return this.row?.done;
  }

  /** The stored match, for the call that tells the main app. Null before the end. */
  finished(): CrowdRow | null {
    return this.row?.done ? this.row : null;
  }

  /** The room whose match this is, once a ticket has said. */
  get room(): string | undefined {
    return this.row?.room;
  }

  /** How everybody stands now, for the room's show channel; null when there is nothing to show. */
  standing(): { round: number; tick: number; points: number[]; places: number[]; seats: number[]; marks: number[] } | null {
    if (!this.row || (!this.clock && !this.done)) return null;
    if (this.done) return this.done.result ? { round: this.row.round, tick: this.done.result.endTick, points: this.done.result.points, places: this.done.result.places, seats: this.done.result.seats, marks: this.game!.marks(this.state) } : null;
    return { round: this.row.round, tick: this.state.tick, ...this.game!.standing(this.state), seats: crowdResult(this.game!, this.state, this.row.moves).seats, marks: this.game!.marks(this.state) };
  }

  /** A ticket for this match (`name`: `<room>:<game>:<round>`). The first good one sets it up; the rest must agree. */
  async admit(token: string, name: string, now: number): Promise<{ ok: true; seat: number } | { ok: false; why: string }> {
    const no = (why: string) => ({ ok: false as const, why });
    const check = await verifyCrowdTicket(token, this.o.secret, now);
    if (!check.ok) return check;
    const t = check.ticket;
    if (`${t.room}:${t.gi}:${t.round}` !== name) return no("another match");
    if (t.role === "tv" && t.dark) return no("the last round isn't shown");
    const game = this.o.games(t.game, t.rev);
    if (!game) return no("not a game for a room");
    const key = crowdKey(t);
    if (this.row && this.row.key !== key) return no("another match");
    const expect = t.slots.map((s) => s - 1);
    if (!this.row) {
      const setup: CrowdSetup = { level: t.level, deal: t.deal };
      this.row = {
        key, room: t.room, gi: t.gi, round: t.round, game: t.game, rev: t.rev, seed: t.seed, setup, t0: t.t0, expect, through: 0, state: game.init(t.seed, setup),
        logs: Array.from({ length: CROWD_SEATS }, () => []), moves: [], checkpoints: [], clock: null,
      };
      this.open(this.row);
      this.save();
    } else if (!this.row.clock) this.row.expect = [...new Set([...this.row.expect, ...expect])];
    return { ok: true, seat: t.role === "tv" ? -1 : t.slot - 1 };
  }

  /** A seat's new connection (it replaces any older one). */
  join(seat: number, now: number): CrowdOut[] {
    Object.assign(this.seats[seat]!, { in: true, e: 0, heardAt: now });
    if (this.done) return [{ to: seat, msg: this.doneMessage() }];
    if (!this.clock) {
      this.gather(now);
      const waited = this.wake(now);
      return waited.length ? waited : [{ to: "all", msg: this.waitMessage(now) }];
    }
    const out = this.wake(now);
    if (this.done) return out;
    this.come(seat, now);
    return [...out, { to: seat, msg: this.startMessage(seat, now) }];
  }

  /** What a TV that has just come is sent; after that it gets what goes to "all" and "tv". */
  watch(now: number): CrowdServerMessage {
    return this.done ? this.doneMessage() : this.clock ? this.startMessage(-1, now) : this.waitMessage(now);
  }

  leave(seat: number): void {
    if (this.seats[seat]) this.seats[seat]!.in = false;
  }

  /** A message from a seat that has said hello. "flood" asks for its socket to be closed. */
  receive(seat: number, raw: unknown, now: number): CrowdOut[] | "flood" {
    const s = this.seats[seat]!;
    if (now - s.windowAt >= 1000) Object.assign(s, { windowAt: now, inWindow: 0 });
    if (++s.inWindow > CROWD_MSG_RATE) return "flood";
    if (this.done) return [{ to: seat, msg: this.doneMessage() }];
    const decoded = decodeFieldMessage(raw);
    if (!decoded.ok) return [{ to: seat, msg: { v: 1, m: "err", why: decoded.why } }];
    const { msg } = decoded;
    s.heardAt = now;
    if (msg.m === "show") return [{ to: "all", msg: { v: 1, m: "show", seat, d: msg.d } }];
    const out = this.wake(now);
    if (this.done || !this.clock) return out;
    if (now - s.clockAt >= CROWD_CLOCK_MS) {
      s.clockAt = now;
      out.push({ to: seat, msg: { v: 1, m: "t", now, c: msg.c, held: 0 } });
    }
    // Quiet long enough to be out of the field, and now back.
    this.come(seat, now);
    if (msg.m === "again" || s.e === 0) return [...out, { to: seat, msg: this.startMessage(seat, now) }];
    if (msg.m !== "in" || msg.e !== s.e) return out;
    if (this.playing(seat)) for (const e of msg.ev) this.take(seat, e, now);
    s.got += msg.ev.length;
    return [...out, ...this.frame(now)];
  }

  /** Whether the seat is in the field, its last coming or going counted even if it isn't settled yet. */
  private playing(seat: number): boolean {
    return this.lastMove(seat)?.[2] === 1;
  }

  private lastMove(seat: number): CrowdMove | undefined {
    return this.row!.moves.filter(([, s]) => s === seat).at(-1);
  }

  /** Puts a seat in the field on the next tick, if it is out and may come in. */
  private come(seat: number, now: number): void {
    const last = this.lastMove(seat);
    const tick = Math.max(this.state.tick + 1, this.wallTick(now) + 1, (last?.[0] ?? 0) + 1);
    if (last?.[2] === 1 || (!last && tick > this.game!.enterTicks) || tick > this.game!.runTicks) return;
    this.move([tick, seat, 1]);
  }

  private move(move: CrowdMove): void {
    this.row!.moves.push(move);
    this.freshMoves.push(move);
  }

  /** One input onto its tick: never a settled one, never far ahead, and one a tick. */
  private take(seat: number, [t, k, a, b, c, d]: FieldWireEvent, now: number): void {
    const game = this.game!;
    const range = game.inputRanges.find((r) => r.k === k);
    if (!range) return;
    const mine = this.ahead[seat]!;
    const last = Math.max(0, ...mine.keys());
    const next = this.state.tick + 1;
    const ceiling = Math.max(next, Math.min(game.runTicks, this.wallTick(now) + FIELD_AHEAD_TICKS));
    const tick = Math.max(clampInt(t, next, ceiling), last ? last + (game.late === "queue" ? 1 : 0) : 0);
    if (tick > Math.min(game.runTicks, ceiling + TICKS_PER_SECOND)) return;
    const event: ArcadeInputEvent = { t: tick, k, a: clampInt(a, ...range.a), b: clampInt(b, ...range.b), c: clampInt(c, ...range.c), d: clampInt(d, ...range.d) };
    mine.set(tick, event);
    this.fresh.push(wire(seat, event));
  }

  private wallTick(now: number): number {
    const c = this.clock;
    return c ? c.tick + Math.max(0, Math.floor(((now - c.at) * TICKS_PER_SECOND) / 1000)) : this.state.tick;
  }

  /** Settles every tick that is due, storing as it goes. */
  private advance(now: number): void {
    const game = this.game!;
    const row = this.row!;
    const target = Math.min(game.runTicks, this.wallTick(now) - game.delayTicks);
    while (this.state.tick < target && !game.isOver(this.state)) {
      this.state = crowdTick(game, this.state, (seat, tick) => {
        const e = this.ahead[seat]!.get(tick);
        if (!e) return null;
        this.ahead[seat]!.delete(tick);
        row.logs[seat]!.push(e);
        return e;
      }, row.moves);
      if (this.state.tick % CROWD_CHECKPOINT_TICKS === 0) row.checkpoints.push([this.state.tick, fieldChecksum(game.sums(this.state))]);
    }
    if (game.isOver(this.state) || this.state.tick >= game.runTicks) return this.finish(false);
    const marks = game.marks(this.state).join();
    if (marks === this.marks && this.state.tick - row.through < FIELD_STORE_TICKS) return;
    this.marks = marks;
    this.save();
  }

  private save(): void {
    const row = this.row!;
    row.through = this.state.tick;
    row.state = this.state;
    this.o.store.save({ ...row, moves: row.moves.filter(([t]) => t <= row.through) });
  }

  /** The match is over here: played out, or stopped because everybody has gone. */
  private finish(stopped: boolean): void {
    const game = this.game!;
    const row = this.row!;
    const endTick = this.state.tick;
    row.moves = row.moves.filter(([t]) => t <= endTick);
    const record = encodeCrowdRecord({ seed: row.seed, endTick, stopped, moves: row.moves, logs: row.logs, checkpoints: row.checkpoints });
    const replay = replayCrowdRecord(game, row.seed, row.setup, record);
    // The replay is the arbiter. A difference would be a bug in this file; it is logged, never hidden.
    if (replay.flagged) console.error("[crowd] the record does not replay", { reason: replay.reason, key: row.key });
    row.done = { record, result: replay.result };
    this.save();
  }

  /** The seats a start waits for: those in the room, or after a restart those who were still in the field. */
  private wanted(): number[] {
    const { clock, expect } = this.row!;
    return clock ? this.seats.flatMap((_, seat) => (this.playing(seat) ? [seat] : [])) : expect;
  }

  private begin(now: number): CrowdOut[] {
    const row = this.row!;
    const first = row.clock === null;
    this.clock = row.clock = { at: first ? Math.max(row.t0, now + CROWD_COUNTDOWN_MS) : now + CROWD_RESUME_MS, tick: this.state.tick };
    this.since = null;
    // Phones have nothing to say while they gather, so everybody's silence counts from here. A seat still away leaves the field ten seconds on.
    for (const s of this.seats) s.heardAt = now;
    this.seats.forEach((s, seat) => s.in && this.come(seat, now));
    this.save();
    return this.startAll(now);
  }

  /** The gathering has begun: at the first arrival, a TV's or an alarm's look included, never before the round's own start. */
  private gather(now: number): number {
    return (this.since ??= this.row!.clock ? now : Math.max(now, this.row!.t0));
  }

  private startAll(now: number): CrowdOut[] {
    this.fresh = [];
    this.freshMoves = [];
    return [...this.seats.flatMap((s, seat): CrowdOut[] => (s.in ? [{ to: seat, msg: this.startMessage(seat, now) }] : [])), { to: "tv", msg: this.startMessage(-1, now) }];
  }

  /** Whatever is due now: the alarm's call, and the first step of every message. */
  wake(now: number): CrowdOut[] {
    if (!this.row || this.done) return [];
    if (this.clock) {
      this.advance(now);
      if (!this.done) {
        this.seats.forEach((s, seat) => {
          if (now - s.heardAt >= CROWD_AWAY_MS && this.playing(seat)) this.move([Math.max(this.state.tick + 1, this.wallTick(now) + 1), seat, 0]);
        });
        if (this.seats.every((s) => now - s.heardAt >= CROWD_AWAY_MS)) this.finish(true);
      }
      if (this.done) return this.endAll();
      if (!this.stale) return [];
      this.stale = false;
      return this.startAll(now);
    }
    if (this.since === null) return [];
    const here = this.seats.filter((s) => s.in).length;
    const wanted = this.wanted();
    if (here >= CROWD_FEWEST && wanted.every((seat) => this.seats[seat]!.in)) return this.begin(now);
    if (here >= CROWD_FEWEST && now - this.since >= CROWD_GATHER_MS) return this.begin(now);
    if (now - this.since < CROWD_WAIT_MS) return [];
    if (this.row.clock && here) return this.begin(now);
    if (this.row.clock) this.finish(true);
    else {
      // One player and nobody else: no match was played, and nothing is scored.
      this.row.done = { record: null, result: null };
      this.save();
    }
    return this.endAll();
  }

  private endAll(): CrowdOut[] {
    return [{ to: "all", msg: this.doneMessage() }];
  }

  /** When the alarm must call `wake` if nobody speaks. While players do, it only ever moves later. */
  nextWake(now: number): number | null {
    if (!this.row || this.done) return null;
    if (!this.clock) {
      const since = this.gather(now);
      const enough = this.seats.filter((s) => s.in).length >= CROWD_FEWEST;
      return since + (enough || now - since < CROWD_GATHER_MS ? CROWD_GATHER_MS : CROWD_WAIT_MS);
    }
    const end = this.clock.at + Math.ceil(((this.game!.runTicks - this.clock.tick + this.game!.delayTicks + 1) * 1000) / TICKS_PER_SECOND);
    return Math.min(end, CROWD_AWAY_MS + Math.max(...this.seats.map((s) => s.heardAt)));
  }

  private frame(now: number): CrowdOut[] {
    if (now - this.lastFrame < CROWD_FRAME_MS) return [];
    this.lastFrame = now;
    const [ev, mv] = [this.fresh, this.freshMoves];
    this.fresh = [];
    this.freshMoves = [];
    return [{ to: "all", msg: { v: 1, m: "f", g: this.g, thr: this.state.tick, sum: fieldChecksum(this.game!.sums(this.state)), ev, mv, ack: this.seats.map((s) => s.got), now } }];
  }

  private startMessage(seat: number, now: number): CrowdServerMessage {
    const { seed, setup, moves } = this.row!;
    const { at, tick } = this.clock!;
    const s = this.seats[seat];
    // Two starts in one millisecond must still differ.
    const e = (this.lastE = Math.max(now, this.lastE + 1));
    if (s) Object.assign(s, { e, got: 0 });
    const thr = this.state.tick;
    const ev = this.ahead.flatMap((mine, i) => [...mine.values()].map((x) => wire(i, x)));
    return { v: 1, m: "start", g: this.g, e, seat, playing: seat >= 0 && this.playing(seat), seed, setup, at, tick, thr, state: this.state, ev, mv: moves.filter(([t]) => t > thr), now };
  }

  private waitMessage(now: number): CrowdServerMessage {
    return { v: 1, m: "wait", in: this.seats.flatMap((s, seat) => (s.in ? [seat] : [])), by: this.gather(now) + CROWD_GATHER_MS, now };
  }

  private doneMessage(): CrowdServerMessage {
    return { v: 1, m: "done", ...this.done! };
  }
}
