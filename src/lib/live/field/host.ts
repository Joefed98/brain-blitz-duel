/**
 * The server's side of a live match, the same for every game (docs/live/server-plan.md 2): it runs the only copy of the
 * game that counts. No Cloudflare code and no timers, so the Durable Object (workers/) and the checks run the same class.
 *
 *  - **Time.** The server's clock decides which tick it is. The game is stepped when a message or the alarm arrives, up to
 *    the game's `delayTicks` behind real time; no timer runs, so the object isn't billed between messages.
 *  - **Inputs.** A phone dates each input with the tick it was made on. Inside the delay it lands on exactly that tick.
 *    Later than that the tick is settled for good, and the game's `late` rule says where the input goes instead. A settled
 *    tick never changes, whoever's connection is slow. An input made before the match opened is refused, and one that would
 *    land where it no longer counts (another turn: the game's `counts`) is dropped before the sim sees it.
 *  - **Secrecy.** A phone hears of the other player's input once it is settled, never while it could still be answered in
 *    time; and in an opener both play at once (the game's `sealed`) not before both have played.
 *  - **Storage.** Every input taken is stored before any phone is told so (rows.ts). After a restart the match goes on from
 *    the last one, after a short count, once the players are back.
 *  - **Leaving.** Away or silent for ten seconds and the other player wins. Each player's ten seconds are their own, counted
 *    from when they were last heard, and run out at that moment whenever the server next looks: a late return never beats a
 *    late alarm. A player who never came at all: in a ranked match they lose, in a friendly one there was no match.
 *  - **The end.** Whatever restarts it, a match is over by the round's own deadline (the ticket's `playBy`), as no match if
 *    it hasn't finished. The record is built once, checked by replaying it from the seed, stored, and only then sent to everyone.
 */
import { clampInt, TICKS_PER_SECOND, type ArcadeInputEvent } from "@/lib/arcade/engine";
import { ticketSetupKey, verifyLiveTicket } from "../match/ticket";
import { liveLogCap } from "./codec";
import { fieldChecksum, fieldNoResult, fieldResult, type AnyFieldGame, type FieldResult, type FieldSetup } from "./game";
import { fieldGameFor, type FieldGameLookup } from "./games";
import {
  decodeFieldMessage, FIELD_AHEAD_TICKS, FIELD_AWAY_MS, FIELD_COUNTDOWN_MS, FIELD_FRAME_MS, FIELD_HERE_MS, FIELD_MSG_RATE, FIELD_RESUME_MS, FIELD_AGAIN_MS, FIELD_SHOW_MS, FIELD_STORE_TICKS, FIELD_WAIT_MS,
  type FieldEcho, type FieldSeatEvent, type FieldServerMessage, type FieldWireEvent, type LiveKept,
} from "./protocol";
import { SecretDraw } from "../match/draw";
import type { OpenedAt, Opening, OwnSecret } from "../match/secrets";
import type { FieldSettlement } from "./settle";
import { encodeFieldRecord, FIELD_CHECKPOINT_TICKS, replayFieldRecord, type FieldCheckpoint } from "./record";

/** Whose match it is: the room, its game, the round, and the room's player slot at each seat. */
export interface FieldPlace {
  room: string;
  gi: number;
  round: number;
  slots: number[];
}

/** An input as taken: the seat, the tick its player made it on, and the input on the tick it was put. */
export type FieldTake = [seat: number, made: number, t: number, k: number, a: number, b: number, c: number, d: number];
/** A batch of them as stored: the tick settled when it was, and the number of each seat's last input so far. */
export interface FieldTaken {
  s: number;
  q: number[];
  ev: FieldTake[];
}

/** The match as stored: the head, and the inputs taken (rows.ts). */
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
  /** The round's own deadlines, server ms: no match begun by a first player after the first, and none still on after the second. */
  joinBy?: number;
  playBy?: number;
  /** Settled to this tick, on these inputs. */
  through: number;
  logs: ArcadeInputEvent[][];
  taken: FieldTaken[];
  /** Tick `tick` falls at server ms `at`; null until the match has begun. */
  clock: { at: number; tick: number } | null;
  /** While it waits for the players (before the start, or after a restart): until when. */
  waitUntil?: number;
  /** When each seat was last heard, as of the last save. */
  heard?: number[];
  /** How many of each seat's inputs came too late for the tick they were made on. */
  late?: number[];
  /** In a game with secrets: what has opened so far. Nothing unopened is ever stored. */
  opened?: OpenedAt[];
  /** Once over: the stored record, or null for a void match. `bad`: the record did not replay, and nothing is to be believed of it. `noShow`: the seat that never came to a ranked one. */
  done?: { record: string | null; result: FieldResult | null; bad?: string; why?: string; noShow?: number[] };
}

export interface FieldStore {
  load(): FieldRow | null;
  /** The head, and the record once over. */
  save(row: FieldRow): void;
  /** Inputs just taken. Stored before anybody hears that they were. */
  append(taken: FieldTaken): void;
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
  /** When each of those was last heard, by seat; the stored match's own word when left out. */
  heard?: readonly (number | undefined)[];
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
  /** The number of its last input the server has, counted through the match. */
  seq: number;
  /** The phone's clock as last heard, and when. */
  c: number;
  heardAt: number;
  showAt: number;
  againAt: number;
  /** The rate window. */
  windowAt: number;
  inWindow: number;
  /** Its inputs taken and not yet settled, in order. */
  ahead: { made: number; e: ArcadeInputEvent }[];
  /** What its next frame carries: its own inputs just taken, others' just settled, and its own that didn't count. */
  ev: FieldSeatEvent[];
  no: number[];
  /** What has opened and it hasn't heard of; and its own secrets as it was last told them. */
  op: OpenedAt[];
  told: string;
  /** While the other's play is sealed: the last tick this seat may know of, and its checksum. */
  held: { tick: number; sum: number } | null;
}

/** The one match a round of a room is: the name of its Durable Object. */
export const fieldMatchName = (room: string, gi: number | string, round: number | string): string => `${room}:${gi}:${round}`;
const wire = (e: ArcadeInputEvent): FieldWireEvent => [e.t, e.k, e.a, e.b, e.c, e.d];
const newSeat = (): Seat => ({ in: false, e: 0, got: 0, tk: 0, seq: 0, c: 0, heardAt: 0, showAt: 0, againAt: 0, windowAt: 0, inWindow: 0, ahead: [], ev: [], no: [], op: [], told: "", held: null });

export class FieldHost {
  private game: AnyFieldGame | null = null;
  private row: FieldRow | null;
  private state: { tick: number } = { tick: 0 };
  private checkpoints: FieldCheckpoint[] = [];
  private seats: Seat[] = [];
  /** Everybody watching, as one more seat that never plays: what they may know is what neither player keeps to themselves. */
  private readonly watchers = newSeat();
  /** The row's clock while the match runs; null while it waits for the players. */
  private clock: FieldRow["clock"] = null;
  /** Inputs taken and not yet stored. */
  private unsaved: FieldTake[] = [];
  private lastFrame = 0;
  /** Draws this match's secrets, in a game that has any. */
  private draw: SecretDraw | null = null;
  private justOpened = false;
  private storedPoints = "";
  /** A player's time has run out and the other's silence is still in doubt: the match stands still here until then. */
  private pending = false;
  private kept: LiveKept = "pending";
  private readonly secret: string;
  private readonly store: FieldStore;
  private readonly games: FieldGameLookup;

  constructor({ secret, store, present = [], heard = [], now = 0, games = fieldGameFor }: FieldHostOptions) {
    this.secret = secret;
    this.store = store;
    this.games = games;
    this.row = store.load();
    if (!this.row) return;
    this.open(this.row);
    this.seats.forEach((s, seat) => Object.assign(s, { in: present.includes(seat), heardAt: heard[seat] ?? this.row!.heard?.[seat] ?? now }));
    // Asleep, the match's clock ran on, as it does for a silent player. After a restart (no socket left) it waits.
    if (present.length) this.clock = this.row.clock;
  }

  private open(row: FieldRow): void {
    const game = this.games(row.game, row.rev);
    if (!game) throw new Error(`no field game ${row.game}@${row.rev}`);
    this.game = game;
    if (game.secrets && game.sealed) throw new Error("a sealed opener and secrets in one game");
    if (game.secrets && !row.done) this.draw = new SecretDraw(this.secret, row);
    this.seats = Array.from({ length: game.seats }, newSeat);
    this.state = game.init(row.seed, row.setup);
    if (row.done) return;
    // The match again from every input taken, up to the last tick anybody was told of.
    let through = row.through;
    for (const { s, q, ev } of row.taken) {
      through = Math.max(through, s);
      q.forEach((n, seat) => (this.seats[seat]!.seq = n));
      for (const [seat, made, t, k, a, b, c, d] of ev) this.put(seat, made, { t, k, a, b, c, d });
    }
    row.taken = [];
    while (this.state.tick < through && !game.isOver(this.state)) this.tick();
    // Every phone starts again from the stored match, so all it is still owed is what is sealed.
    for (const s of this.everybody()) Object.assign(s, { ev: s.held ? s.ev.filter((e) => e[1] > s.held!.tick) : [], no: [], op: [] });
    this.storedPoints = game.standing(this.state).points.join();
  }

  private everybody(): Seat[] {
    return [...this.seats, this.watchers];
  }

  get done(): FieldRow["done"] {
    return this.row?.done;
  }

  /** What the main app is told once the match is over (settle.ts), or null before then. */
  settlement(): FieldSettlement | null {
    if (!this.row?.done) return null;
    const { room, gi, round, slots, game, rev, seed, setup, ranked, late, done } = this.row;
    const { record, result, why, noShow } = done;
    return { room, gi, round, slots, game, rev, seed, setup, ranked, record, result, ...(late?.some(Boolean) ? { late } : {}), ...(why ? { why } : {}), ...(noShow ? { noShow } : {}) };
  }

  /** What the main app said of the finished match: everybody still here is told. */
  told(kept: LiveKept): FieldOut[] {
    this.kept = kept;
    return this.done ? this.all(() => this.doneMessage()) : [];
  }

  /** When a seat was last heard: the Durable Object keeps it with the seat's socket, which outlives this host. */
  heardAt(seat: number): number {
    return this.seats[seat]?.heardAt ?? 0;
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
      const { joinBy, playBy } = t.field ?? {};
      if (joinBy !== undefined && now >= joinBy) return no("the round has gone on without you");
      const setup: FieldSetup = { level: t.level, decider: t.field?.decider ?? false, ...(t.field?.mustWin ? { mustWin: true } : {}), ...(t.field?.rules ? { rules: t.field.rules } : {}) };
      this.row = {
        room: t.room, gi: t.gi, round: t.round, slots, key, game: t.type, rev: t.rev, seed: t.seed, setup, ranked: t.field?.ranked ?? false, t0: t.t0,
        ...(joinBy === undefined ? {} : { joinBy }), ...(playBy === undefined ? {} : { playBy }),
        through: 0, logs: Array.from({ length: game.seats }, () => []), taken: [], clock: null, waitUntil: now + FIELD_WAIT_MS,
      };
      this.open(this.row);
      this.save();
    }
    return { ok: true, seat: t.seat - 1 };
  }

  /** A seat's new connection (it replaces any older one). */
  join(seat: number, c: number, now: number): FieldOut[] {
    return this.whisper(this.joined(seat, c, now));
  }

  private joined(seat: number, c: number, now: number): FieldOut[] {
    // What had run out by now is settled first, on when this seat was last heard and not on its coming back.
    const s = this.seats[seat]!;
    const out = this.look(now, seat);
    Object.assign(s, { in: true, e: 0, c, heardAt: now });
    if (this.done) return [...out.filter((o) => o.seat !== seat), { seat, msg: this.doneMessage() }];
    if (this.clock) return [...out, { seat, msg: this.startMessage(seat, now) }];
    const begun = this.gathered(now);
    return begun.length ? begun : this.all((i) => ({ v: 1, m: "wait", in: this.present(), seat: i, ...this.echo(i, now) }));
  }

  /** What someone who has just come to watch is sent; after that they get what goes to `FIELD_WATCHERS`. */
  watch(c: number, now: number): FieldServerMessage {
    if (this.done) return this.doneMessage();
    const echo = { now, c, held: 0 };
    return this.clock ? { ...this.startMessage(FIELD_WATCHERS, now), ...echo } : { v: 1, m: "wait", in: this.present(), seat: FIELD_WATCHERS, ...echo };
  }

  leave(seat: number): void {
    const s = this.seats[seat];
    if (s) s.in = false;
  }

  /** A message from a seat that has said hello. "flood" asks for its socket to be closed. */
  receive(seat: number, raw: unknown, now: number): FieldOut[] | "flood" {
    const out = this.heard(seat, raw, now);
    return out === "flood" ? out : this.whisper(out);
  }

  private heard(seat: number, raw: unknown, now: number): FieldOut[] | "flood" {
    const s = this.seats[seat]!;
    if (now - s.windowAt >= 1000) Object.assign(s, { windowAt: now, inWindow: 0 });
    if (++s.inWindow > FIELD_MSG_RATE) return "flood";
    if (this.done) return [{ seat, msg: this.doneMessage() }];
    const decoded = decodeFieldMessage(raw);
    if (!decoded.ok) return [{ seat, msg: { v: 1, m: "err", why: decoded.why } }];
    const { msg } = decoded;
    // Settle first, so an input is judged against the clock and not against how lately anybody else spoke, and a player's
    // silence by when they were last heard and not by this message.
    const out = this.look(now, seat);
    if (this.done) return out;
    Object.assign(s, { c: msg.c, heardAt: now });
    if (!this.clock) return this.gathered(now);
    if (this.pending) return out;
    if (msg.m === "show") {
      if (now - s.showAt < FIELD_SHOW_MS || this.game!.sealed?.(this.state)) return out;
      s.showAt = now;
      return [...out, ...this.all(() => ({ v: 1, m: "show", seat, d: msg.d })).filter((o) => o.seat !== seat)];
    }
    if (msg.m === "again" || s.e === 0) {
      if (now - s.againAt < FIELD_AGAIN_MS) return out;
      s.againAt = now;
      return [...out, { seat, msg: this.startMessage(seat, now) }];
    }
    if (msg.m !== "in" || msg.e !== s.e) return out;
    msg.ev.forEach((e, i) => {
      s.got++;
      // One sent again after a lost line: it is in already.
      if (msg.n !== undefined && msg.n + i <= s.seq) return;
      s.seq = msg.n === undefined ? s.seq + 1 : msg.n + i;
      this.take(seat, e, now);
    });
    s.tk = Math.min(msg.tk, this.wallTick(now) + FIELD_AHEAD_TICKS);
    return [...out, ...this.frame(now)];
  }

  /** One input onto its tick: never a settled one, never far ahead, one a tick, and none before the match opens. */
  private take(seat: number, [t, k, a, b, c, d]: FieldWireEvent, now: number): void {
    const game = this.game!;
    const range = game.inputRanges.find((r) => r.k === k);
    if (!range || this.realTick(now) + FIELD_AHEAD_TICKS < this.clock!.tick) return;
    const { ahead } = this.seats[seat]!;
    const last = ahead[ahead.length - 1]?.e.t ?? 0;
    const next = this.state.tick + 1;
    const ceiling = Math.max(next, Math.min(game.runTicks, this.wallTick(now) + FIELD_AHEAD_TICKS));
    const queued = game.late === "queue";
    const tick = Math.max(clampInt(t, next, ceiling), last ? last + (queued ? 1 : 0) : 0);
    // A queue can run ahead by a burst of presses after a stall, no further.
    if (tick > ceiling + TICKS_PER_SECOND || tick > game.runTicks) return;
    // The log is as long as a record can hold (codec.ts): the rest is refused here, before it is played.
    if (tick !== last && this.row!.logs[seat]!.length + ahead.length >= liveLogCap(game.runTicks)) return;
    const e: ArcadeInputEvent = { t: tick, k, a: clampInt(a, ...range.a), b: clampInt(b, ...range.b), c: clampInt(c, ...range.c), d: clampInt(d, ...range.d) };
    if (t < next) {
      const late = (this.row!.late ??= this.seats.map(() => 0));
      late[seat]!++;
    }
    const made = Math.min(t, tick);
    this.put(seat, made, e);
    this.unsaved.push([seat, made, ...wire(e)]);
    this.seats[seat]!.ev.push([seat, ...wire(e)]);
  }

  /** An input among its seat's unsettled ones; a newer one on the same tick takes its place. */
  private put(seat: number, made: number, e: ArcadeInputEvent): void {
    const { ahead } = this.seats[seat]!;
    if (ahead[ahead.length - 1]?.e.t === e.t) ahead.pop();
    ahead.push({ made, e });
  }

  /** The tick of the wall clock, before the start too, when it is below the clock's own first. */
  private realTick(now: number): number {
    const c = this.clock!;
    return c.tick + Math.floor(((now - c.at) * TICKS_PER_SECOND) / 1000);
  }
  private wallTick(now: number): number {
    return this.clock ? Math.max(this.clock.tick, this.realTick(now)) : this.state.tick;
  }

  private tick(): void {
    const game = this.game!;
    const t = this.state.tick + 1;
    const inputs = this.seats.map((s, seat) => {
      if (s.ahead[0]?.e.t !== t) return null;
      const { made, e } = s.ahead.shift()!;
      if (game.counts && !game.counts(this.state, seat, e, made)) {
        s.no.push(t);
        return null;
      }
      this.row!.logs[seat]!.push(e);
      return e;
    });
    const sealed = game.sealed?.(this.state) ?? false;
    this.everybody().forEach((s, i) => {
      const others = inputs.flatMap((e, seat): FieldSeatEvent[] => (e && seat !== i ? [[seat, ...wire(e)]] : []));
      if (!others.length) return;
      // From the first thing the other has done in a sealed opener, this seat's copy stands still.
      if (sealed) s.held ??= { tick: t - 1, sum: fieldChecksum(game.sums(this.state)) };
      s.ev.push(...others);
    });
    this.state = game.step(this.state, inputs, this.opening(t));
    if (!game.sealed?.(this.state)) for (const s of this.everybody()) s.held = null;
    if (t % FIELD_CHECKPOINT_TICKS === 0) this.checkpoints.push({ tick: t, checksum: fieldChecksum(game.sums(this.state)) });
  }

  /** What opens on tick `t`, or null: drawn, or as it was stored before a restart. */
  private opening(t: number): Opening | null {
    const asks = this.game!.secrets?.opens(this.state) ?? [];
    if (!asks.length) return null;
    const opened = (this.row!.opened ??= []);
    let at = opened.find(([tick]) => tick === t);
    if (!at) opened.push((at = [t, this.draw!.open(asks)]));
    for (const s of this.everybody()) s.op.push(at);
    this.justOpened = true;
    return at[1];
  }

  /** Each phone's own secrets, when they aren't what it was last told. A new `start` has made it forget. */
  private whisper(out: FieldOut[]): FieldOut[] {
    const { secrets } = this.game ?? {};
    if (!secrets || !this.clock || this.done) return out;
    for (const { seat, msg } of out) if (msg.m === "start") this.seat(seat).told = "[]";
    const held = secrets.held(this.state);
    return [...out, ...this.seats.flatMap((s, seat): FieldOut[] => {
      if (!s.in || !s.e) return [];
      const own = held.filter((ask) => ask.seat === seat).map((ask): OwnSecret => [ask.hand, this.draw!.draw(ask)]);
      const told = JSON.stringify(own);
      if (told === s.told) return [];
      s.told = told;
      return [{ seat, msg: { v: 1, m: "own", own } }];
    })];
  }

  /** Settles every tick that is due, storing as it goes. */
  private advance(now: number): void {
    const game = this.game!;
    const row = this.row!;
    const target = this.wallTick(now) - game.delayTicks;
    while (this.state.tick < target && !game.isOver(this.state)) this.tick();
    if (game.isOver(this.state)) return this.finish([]);
    const points = game.standing(this.state).points.join();
    if (points === this.storedPoints && !this.justOpened && this.state.tick - row.through < FIELD_STORE_TICKS) return;
    this.storedPoints = points;
    this.save();
  }

  private save(): void {
    const row = this.row!;
    this.flush();
    row.through = this.state.tick;
    this.justOpened = false;
    row.heard = this.seats.map((s) => s.heardAt);
    this.store.save(row);
  }

  /** The inputs taken so far, stored: called before anything that tells a phone of them. */
  private flush(): void {
    if (!this.unsaved.length) return;
    this.store.append({ s: this.state.tick, q: this.seats.map((s) => s.seq), ev: this.unsaved });
    this.unsaved = [];
  }

  /** The match is over here: played out, or ended because the seats in `left` have gone (`noShow`: or never came). */
  private finish(left: number[], noShow: number[] = []): void {
    const game = this.game!;
    const row = this.row!;
    const result = fieldResult(game, this.state, left);
    const why = fieldNoResult(game, row.setup, row.ranked, this.state, result, row.logs, noShow);
    if (why) return this.void(why);
    const final = { checksum: fieldChecksum(game.sums(this.state)), winner: result.winner };
    const record = encodeFieldRecord({ seed: row.seed, points: result.points, logs: row.logs, endTick: result.endTick, checkpoints: this.checkpoints, left, final, ...(game.secrets ? { opened: (row.opened ?? []).map(([, values]) => values) } : {}) });
    const replay = replayFieldRecord(game, row.seed, row.setup, record);
    // The replay is the arbiter, here as everywhere. A difference would be a bug in this file: nobody is told a result, and
    // the main app keeps the record to be looked at.
    if (replay.flagged) console.error("[field] the record does not replay", { reason: replay.reason, key: row.key });
    row.done = { record, result: replay.result, ...(replay.flagged ? { bad: replay.reason ?? "changed" } : {}), ...(row.setup.rules && noShow.length ? { noShow } : {}) };
    this.save();
  }

  /** No match was played, and nothing is scored: somebody never came, or it ran out of time. */
  private void(why: string): void {
    this.row!.done = { record: null, result: null, why };
    this.save();
  }

  private begin(now: number): FieldOut[] {
    const row = this.row!;
    const at = row.clock ? now + FIELD_RESUME_MS : Math.max(row.t0, now + FIELD_COUNTDOWN_MS);
    this.clock = row.clock = { at, tick: this.state.tick };
    delete row.waitUntil;
    // Everybody was heard just now. Whoever doesn't answer the start is silent from here.
    for (const s of this.seats) s.heardAt = now;
    this.save();
    return this.all((seat) => this.startMessage(seat, now));
  }

  private here(s: Seat, now: number): boolean {
    return s.in && now - s.heardAt < FIELD_HERE_MS;
  }

  /** The match waiting for its players: it begins once everybody is there, heard lately and not only connected. */
  private gathered(now: number): FieldOut[] {
    return this.seats.every((s) => this.here(s, now)) ? this.begin(now) : [];
  }

  /** Whatever is due now: the alarm's call. */
  wake(now: number): FieldOut[] {
    return this.whisper(this.look(now, FIELD_WATCHERS));
  }

  /** Whatever is due now, `speaker` having just spoken: the first step of every message. */
  private look(now: number, speaker: number): FieldOut[] {
    if (!this.row || this.done) return [];
    if (this.clock) this.play(now, speaker);
    else {
      // After a restart: ten seconds for the players to come back, from the first time anybody looks, whatever restarts since.
      if (this.row.waitUntil === undefined) {
        this.row.waitUntil = now + FIELD_AWAY_MS;
        this.save();
      }
      const { waitUntil, playBy = Infinity, clock } = this.row;
      if (now < Math.min(waitUntil, playBy)) return [];
      // Who was there at that moment, whenever this looks: coming in after it is too late, however late the alarm.
      const left = this.seats.flatMap((s, seat) => (this.here(s, waitUntil) ? [] : [seat]));
      if (playBy <= waitUntil) this.void("it ran out of time");
      else if (!left.length) return this.begin(now);
      else if (clock || (this.row.ranked && left.length < this.seats.length)) this.finish(left, clock ? [] : left);
      else this.void("somebody never came");
    }
    return this.done ? this.all(() => this.doneMessage()) : [];
  }

  /** The running match brought up to now: ticks, silences and the deadline, each at its own moment and in that order. */
  private play(now: number, speaker: number): void {
    const { playBy = Infinity } = this.row!;
    const out = this.seats.map((s) => s.heardAt + FIELD_AWAY_MS);
    const first = Math.min(...out);
    const stop = Math.min(now, first, playBy);
    this.advance(stop);
    if (this.done || now < Math.min(first, playBy)) return;
    if (playBy <= first) return this.void("it ran out of time");
    // Somebody's ten seconds ran out at `first`. The rest: gone too, there, or not known yet.
    const gone = (seat: number): boolean => out[seat] === first || out[seat]! <= now;
    const there = (seat: number): boolean => out[seat] !== first && (this.seats[seat]!.heardAt > first - FIELD_HERE_MS || (seat === speaker && out[seat]! > now));
    const left = this.seats.flatMap((_, seat) => (there(seat) ? [] : [seat]));
    this.pending = !left.every(gone);
    if (!this.pending) this.finish(left);
  }

  /** When the alarm must call `wake` if nobody speaks. It only ever moves later while the players do, so set it once. */
  nextWake(): number | null {
    if (!this.row || this.done) return null;
    const { playBy = Infinity, waitUntil } = this.row;
    if (!this.clock) return waitUntil === undefined ? null : Math.min(waitUntil, playBy);
    const end = this.clock.at + Math.ceil(((this.game!.runTicks - this.clock.tick + this.game!.delayTicks + 1) * 1000) / TICKS_PER_SECOND);
    const out = this.seats.map((s) => s.heardAt + FIELD_AWAY_MS).sort((a, b) => a - b);
    return Math.min(end, playBy, out[this.pending ? 1 : 0]!);
  }

  private frame(now: number): FieldOut[] {
    if (!this.clock || now - this.lastFrame < FIELD_FRAME_MS) return [];
    this.lastFrame = now;
    this.flush();
    const sum = fieldChecksum(this.game!.sums(this.state));
    return this.all((seat) => {
      const s = this.seat(seat);
      const at = s.held ?? { tick: this.state.tick, sum };
      const { ev, on, no } = this.news(s, seat, at.tick);
      const op = s.op.splice(0);
      // Another seat's inputs are known to the settled tick and no further.
      const tk = this.seats.map((o, i) => (!o.in ? -1 : i === seat ? o.tk : Math.min(o.tk, at.tick)));
      return { v: 1, m: "f", thr: at.tick, sum: at.sum, ev, ...(on.length ? { on } : {}), ...(no.length ? { no } : {}), ack: s.got, tk, ...(op.length ? { op } : {}), ...this.echo(seat, now) };
    });
  }

  /** What this seat may hear now of what it is owed; the rest waits until the opener is unsealed. */
  private news(s: Seat, seat: number, through: number): { ev: FieldSeatEvent[]; on: FieldSeatEvent[]; no: number[] } {
    const { ev, no } = s;
    const own = (e: FieldSeatEvent): boolean => e[0] === seat;
    const on = ev.filter((e) => !own(e) && e[1] <= through);
    Object.assign(s, { ev: ev.filter((e) => !own(e) && e[1] > through), no: [] });
    return { ev: ev.filter(own), on, no };
  }

  private seat(seat: number): Seat {
    return this.seats[seat] ?? this.watchers;
  }

  private startMessage(seat: number, now: number): Extract<FieldServerMessage, { m: "start" }> {
    const { at, tick } = this.clock!;
    const s = this.seat(seat);
    this.flush();
    if (s !== this.watchers) Object.assign(s, { e: now, got: 0, tk: this.state.tick });
    const thr = s.held?.tick ?? this.state.tick;
    const { seed, setup, logs, opened } = this.row!;
    s.op = [];
    // What it is owed is all in here, but for what is still sealed, or (for those watching) what others there are still owed.
    if (s !== this.watchers) this.news(s, seat, thr);
    const known = logs.map((log, i) => (i === seat ? [...log, ...this.seats[i]!.ahead.map(({ e }) => e)] : log.filter((e) => e.t <= thr)).map(wire));
    return { v: 1, m: "start", seat, seed, setup, at, tick, thr, logs: known, seq: s.seq, ...(opened?.length ? { op: opened } : {}), ...this.echo(seat, now) };
  }

  private doneMessage(): Extract<FieldServerMessage, { m: "done" }> {
    const { record, result, bad } = this.done!;
    return bad ? { v: 1, m: "done", record: null, result: null, kept: "held" } : { v: 1, m: "done", record, result, kept: this.kept };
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
