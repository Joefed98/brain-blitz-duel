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
 *
 * Every deadline is a moment on the server's clock, stored with the match: whenever the server next looks, what had run out
 * is settled as of then, in order, before anything new is heard. Inputs and comings and goings are stored before anybody is
 * told of them (../field/rows.ts).
 */
import { clampInt, TICKS_PER_SECOND, type ArcadeInputEvent } from "@/lib/arcade/engine";
import { fieldChecksum } from "../field/game";
import type { FieldTake } from "../field/host";
import { decodeFieldMessage, FIELD_AHEAD_TICKS, FIELD_HERE_MS, FIELD_AGAIN_MS, FIELD_SHOW_MS, FIELD_STORE_TICKS, type FieldSeatEvent, type FieldWireEvent, type LiveKept } from "../field/protocol";
import { SecretDraw } from "../match/draw";
import type { OpenedAt, Opening, OwnSecret } from "../match/secrets";
import { LiveMatchRows, type LiveRows } from "../field/rows";
import { CROWD_CHECKPOINT_TICKS, CROWD_SEATS, crowdField, crowdLogCap, crowdNoResult, crowdResult, crowdTick, decodeCrowdRecord, encodeCrowdRecord, replayCrowdRecord, type AnyCrowdGame, type CrowdGameLookup, type CrowdMove, type CrowdResult, type CrowdSetup } from "./game";
import {
  CROWD_AWAY_MS, CROWD_CLOCK_MS, CROWD_COUNTDOWN_MS, CROWD_FEWEST, CROWD_FRAME_MS, CROWD_GATHER_MS, CROWD_MSG_RATE, CROWD_RESUME_MS, CROWD_WAIT_MS, crowdKey, verifyCrowdTicket,
  type CrowdServerMessage,
} from "./protocol";

/** What was taken since the last, as stored: the tick settled then, the number of each seat's last input, the inputs, and who came and went. */
export interface CrowdTaken {
  s: number;
  q: number[];
  ev: FieldTake[];
  mv: CrowdMove[];
}

/** The match as stored: the head, and what was taken (../field/rows.ts). */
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
  /** The round's own deadlines, server ms: when the waiting ends, and no match still on after the second. */
  joinBy?: number;
  playBy?: number;
  /** A rated match under rules 1: whoever is there when the waiting ends runs, even alone. */
  ranked?: true;
  /** In one, the seats that had not come when it began, and haven't since. */
  never?: number[];
  /** The seats worth waiting for before the start: everybody who was in the room as a ticket was made. */
  expect: number[];
  /** Settled to this tick, on these inputs, and every coming and going, those still to happen included. */
  through: number;
  logs: ArcadeInputEvent[][];
  taken: CrowdTaken[];
  moves: CrowdMove[];
  /** Tick `tick` falls at server ms `at`; null until the match has begun. */
  clock: { at: number; tick: number } | null;
  /** While it gathers, before the start or after a restart: when that began. */
  since?: number;
  /** When each seat was last heard, as of the last save. */
  heard?: number[];
  /** How many of each seat's inputs came too late for the tick they were made on. */
  late?: number[];
  /** In a game with secrets: what has opened so far. Nothing unopened is ever stored. */
  opened?: OpenedAt[];
  /** Once over: the stored record, or null for a void match. `bad`: the record did not replay, and nothing is to be believed of it. `noShow`: the seats that never came to a ranked one. */
  done?: { record: string | null; result: CrowdResult | null; bad?: string; why?: string; noShow?: number[] };
}

export interface CrowdStore {
  load(): CrowdRow | null;
  /** The head, and the record once over. */
  save(row: CrowdRow): void;
  append(taken: CrowdTaken): void;
}

export class CrowdRows extends LiveMatchRows<CrowdRow> implements CrowdStore {
  constructor(rows: LiveRows) {
    super(rows, (record) => decodeCrowdRecord(record).logs);
  }
}

/** To one seat, to every seat and screen alike ("all"), or to every TV ("tv"). */
export type CrowdOut = { to: number | "all" | "tv"; msg: CrowdServerMessage };

export interface CrowdHostOptions {
  secret: string;
  store: CrowdStore;
  games: CrowdGameLookup;
  /** The seats whose sockets outlived the last host (Cloudflare put an idle object to sleep and woke it), and the time. */
  present?: readonly number[];
  /** When each of those was last heard, by seat; the stored match's own word when left out. */
  heard?: readonly (number | undefined)[];
  now?: number;
}

interface Seat {
  in: boolean;
  /** The `start` it plays on (its `e`; 0: none since this host woke), and the inputs taken since. */
  e: number;
  got: number;
  /** The number of its last input the server has, counted through the match. */
  seq: number;
  heardAt: number;
  clockAt: number;
  showAt: number;
  againAt: number;
  windowAt: number;
  inWindow: number;
  /** Its own secrets as it was last told them. */
  told: string;
  /** Its inputs taken and not yet settled, in order. `i`: which one it was since its `start` (0: from before it). */
  ahead: { i: number; made: number; e: ArcadeInputEvent }[];
}

const wire = (seat: number, e: ArcadeInputEvent): FieldSeatEvent => [seat, e.t, e.k, e.a, e.b, e.c, e.d];
const newSeat = (): Seat => ({ in: false, e: 0, got: 0, seq: 0, heardAt: 0, clockAt: 0, showAt: 0, againAt: 0, windowAt: 0, inWindow: 0, told: "", ahead: [] });

export class CrowdHost {
  private game: AnyCrowdGame | null = null;
  private row: CrowdRow | null;
  private state: { tick: number } = { tick: 0 };
  private checkpoints: [number, number][] = [];
  private readonly seats: Seat[] = Array.from({ length: CROWD_SEATS }, newSeat);
  /** The seats in the field at the settled tick. */
  private readonly field = new Set<number>();
  /** The match's clock while it runs; null while it gathers. */
  private clock: CrowdRow["clock"] = null;
  /** What the next frame carries, and what is taken and not yet stored. */
  private fresh: FieldSeatEvent[] = [];
  private freshMoves: CrowdMove[] = [];
  private freshOpened: OpenedAt[] = [];
  /** Draws this match's secrets, in a game that has any. */
  private draw: SecretDraw | null = null;
  private justOpened = false;
  private unsaved: { ev: FieldTake[]; mv: CrowdMove[] } = { ev: [], mv: [] };
  private lastFrame = 0;
  private marks = "";
  /** What everybody waiting was last told. */
  private waiting = "";
  /** This run of the host, in every `start` and frame; and whether phones still hold another run's. */
  private g = 0;
  private stale = false;
  private lastE = 0;
  private kept: LiveKept = "pending";
  private readonly o: CrowdHostOptions;

  constructor(options: CrowdHostOptions) {
    this.o = options;
    const { store, present = [], heard = [], now = 0 } = options;
    this.g = now;
    this.row = store.load();
    if (!this.row) return;
    this.open(this.row);
    this.seats.forEach((s, seat) => Object.assign(s, { in: present.includes(seat), heardAt: heard[seat] ?? this.row!.heard?.[seat] ?? (present.includes(seat) ? now : 0) }));
    if (this.row.done) return;
    // Asleep, the match's clock ran on. After a restart (no socket left) it waits for the players.
    if (present.length && this.row.clock && this.row.since === undefined) {
      this.clock = this.row.clock;
      this.stale = true;
    }
  }

  private open(row: CrowdRow): void {
    const game = this.o.games(row.game, row.rev);
    if (!game) throw new Error(`no crowd game ${row.game}@${row.rev}`);
    this.game = game;
    if (game.apart && (game.counts || game.secrets || game.view)) throw new Error("a game whose players are apart keeps nothing back");
    if (game.secrets && !row.done) this.draw = new SecretDraw(this.o.secret, row);
    this.state = game.init(row.seed, row.setup);
    if (row.done) {
      if (row.done.record) this.state = replayCrowdRecord(game, row.seed, row.setup, row.done.record).state;
      return;
    }
    // The match again from everything taken, up to the last tick anybody was told of.
    let through = row.through;
    const known = new Set(row.moves.map((m) => m.join()));
    for (const { s, q, ev, mv } of row.taken) {
      through = Math.max(through, s);
      q.forEach((n, seat) => (this.seats[seat]!.seq = n));
      for (const [seat, made, t, k, a, b, c, d] of ev) this.put(seat, 0, made, { t, k, a, b, c, d });
      for (const m of mv) if (!known.has(m.join())) row.moves.push(m);
    }
    row.taken = [];
    while (this.state.tick < through && !this.over()) this.tick();
    this.fresh = [];
    this.freshOpened = [];
    this.marks = game.marks(this.state).join();
  }

  private over(): boolean {
    return this.game!.isOver(this.state) || this.state.tick >= this.game!.runTicks;
  }

  get done(): CrowdRow["done"] {
    return this.row?.done;
  }

  /** The stored match, for the call that tells the main app. Null before the end. */
  finished(): CrowdRow | null {
    return this.row?.done ? this.row : null;
  }

  /** What the main app said of the finished match: everybody still here is told. */
  told(kept: LiveKept): CrowdOut[] {
    this.kept = kept;
    return this.done ? this.endAll() : [];
  }

  /** When a seat was last heard: the Durable Object keeps it with the seat's socket, which outlives this host. */
  heardAt(seat: number): number {
    return this.seats[seat]?.heardAt ?? 0;
  }

  /** The room whose match this is, once a ticket has said. */
  get room(): string | undefined {
    return this.row?.room;
  }

  /** How everybody stands now, for the room's show channel; null when there is nothing to show. */
  standing(): { gi: number; round: number; tick: number; points: number[]; places: number[]; seats: number[]; marks: number[] } | null {
    if (!this.row || (!this.clock && !this.done)) return null;
    const { gi, round, moves } = this.row;
    const marks = this.game!.marks(this.state);
    if (!this.done) return { gi, round, tick: this.state.tick, ...this.game!.standing(this.state), seats: crowdResult(this.game!, this.state, moves).seats, marks };
    const { result, bad } = this.done;
    return result && !bad ? { gi, round, tick: result.endTick, points: result.points, places: result.places, seats: result.seats, marks } : null;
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
      if (t.joinBy !== undefined && now >= t.joinBy) return no("the round has gone on without you");
      const setup: CrowdSetup = { level: t.level, deal: t.deal, ...(t.rules ? { rules: t.rules } : {}) };
      this.row = {
        key, room: t.room, gi: t.gi, round: t.round, game: t.game, rev: t.rev, seed: t.seed, setup, ...(t.ranked ? { ranked: true as const } : {}), t0: t.t0, ...(t.joinBy === undefined ? {} : { joinBy: t.joinBy }), ...(t.playBy === undefined ? {} : { playBy: t.playBy }),
        expect, through: 0, logs: Array.from({ length: CROWD_SEATS }, () => []), taken: [], moves: [], clock: null,
      };
      this.open(this.row);
      this.save();
    } else if (!this.row.clock && t.role === "player") this.row.expect = [...new Set([...this.row.expect, ...expect])];
    return { ok: true, seat: t.role === "tv" ? -1 : t.slot - 1 };
  }

  /** A seat's new connection (it replaces any older one). */
  join(seat: number, now: number): CrowdOut[] {
    return this.whisper(this.joined(seat, now));
  }

  private joined(seat: number, now: number): CrowdOut[] {
    // What had run out by now is settled first, on when this seat was last heard and not on its coming back.
    const out = this.due(now);
    Object.assign(this.seats[seat]!, { in: true, e: 0, heardAt: now });
    if (this.done) return [...out, { to: seat, msg: this.doneMessage() }];
    if (!this.clock) {
      this.gather(now);
      const begun = this.gathered(now);
      return begun.length ? begun : [{ to: seat, msg: { v: 1, m: "you", seat } }, this.waitAll(now)];
    }
    const row = this.row!;
    if (row.never?.includes(seat)) {
      // Late, but here: they lose this race and haven't left.
      row.never = row.never.filter((n) => n !== seat);
      this.save();
    }
    this.come(seat, now);
    return [...out, { to: seat, msg: this.startMessage(seat, now) }];
  }

  /** What a TV that has just come is sent; after that it gets what goes to "all" and "tv". */
  watch(now: number): CrowdServerMessage {
    return this.done ? this.doneMessage() : this.clock ? this.startMessage(-1, now) : this.waitMessage(now);
  }

  /** A seat's connection has gone. Those still waiting for the start are told when that changes it. */
  leave(seat: number, now?: number): CrowdOut[] {
    if (!this.seats[seat]) return [];
    this.seats[seat]!.in = false;
    return now === undefined || !this.row || this.done || this.clock ? [] : this.news(now);
  }

  /** A message from a seat that has said hello. "flood" asks for its socket to be closed. */
  receive(seat: number, raw: unknown, now: number): CrowdOut[] | "flood" {
    const out = this.heard(seat, raw, now);
    return out === "flood" ? out : this.whisper(out);
  }

  private heard(seat: number, raw: unknown, now: number): CrowdOut[] | "flood" {
    const s = this.seats[seat]!;
    if (now - s.windowAt >= 1000) Object.assign(s, { windowAt: now, inWindow: 0 });
    if (++s.inWindow > CROWD_MSG_RATE) return "flood";
    if (this.done) return [{ to: seat, msg: this.doneMessage() }];
    const decoded = decodeFieldMessage(raw);
    if (!decoded.ok) return [{ to: seat, msg: { v: 1, m: "err", why: decoded.why } }];
    const { msg } = decoded;
    const out = this.due(now);
    if (this.done) return out;
    s.heardAt = now;
    if (!this.clock) {
      const begun = this.gathered(now);
      return begun.length ? begun : [...out, ...this.news(now)];
    }
    if (msg.m === "show") {
      if (now - s.showAt < FIELD_SHOW_MS || !this.playing(seat)) return out;
      s.showAt = now;
      if (this.game!.view) return out;
      return [...out, { to: "all", msg: { v: 1, m: "show", seat, d: msg.d } }];
    }
    if (now - s.clockAt >= CROWD_CLOCK_MS) {
      s.clockAt = now;
      out.push({ to: seat, msg: { v: 1, m: "t", now, c: msg.c, held: 0 } });
    }
    // Quiet long enough to be out of the field, and now back.
    this.come(seat, now);
    if (msg.m === "again" || s.e === 0) {
      if (now - s.againAt < FIELD_AGAIN_MS) return out;
      s.againAt = now;
      return [...out, { to: seat, msg: this.startMessage(seat, now) }];
    }
    if (msg.m !== "in" || msg.e !== s.e) return out;
    msg.ev.forEach((e, i) => {
      s.got++;
      // One sent again after a lost line: it is in already.
      if (msg.n !== undefined && msg.n + i <= s.seq) return;
      s.seq = msg.n === undefined ? s.seq + 1 : msg.n + i;
      if (this.playing(seat)) this.take(seat, e, now);
    });
    this.mind(now);
    return [...out, ...this.frame(now)];
  }

  /** Whether the seat is in the field, its last coming or going counted even if it isn't settled yet. */
  private playing(seat: number): boolean {
    return this.lastMove(seat)?.[2] === 1;
  }

  private lastMove(seat: number): CrowdMove | undefined {
    return this.row!.moves.filter(([, s, kind]) => s === seat && kind < 2).at(-1);
  }

  /** In a game that `minds`: says so when somebody in the field has gone quiet, or is heard again. */
  private mind(now: number): void {
    if (!this.game!.minds || !this.clock || this.done) return;
    this.seats.forEach((s, seat) => {
      if (!this.playing(seat)) return;
      const last = this.row!.moves.filter(([, who]) => who === seat).at(-1)!;
      const quiet = !s.in || now - s.heardAt >= FIELD_HERE_MS;
      if (quiet === (last[2] === 2)) return;
      this.move([Math.max(this.state.tick + 1, this.wallTick(now) + 1, last[0] + 1), seat, quiet ? 2 : 3]);
    });
  }

  /** Puts a seat in the field on the next tick, if it is out and may come in. */
  private come(seat: number, now: number): void {
    const last = this.lastMove(seat);
    const tick = this.after(seat, Math.max(this.state.tick + 1, this.wallTick(now) + 1, (last?.[0] ?? 0) + 1));
    if (last?.[2] === 1 || (!last && tick > this.game!.enterTicks) || tick > this.game!.runTicks) return;
    this.move([tick, seat, 1]);
  }

  /** Tick `tick`, or the one after the seat's last news if that is still to come: one thing a tick. */
  private after(seat: number, tick: number): number {
    return this.game!.minds ? Math.max(tick, 1 + Math.max(0, ...this.row!.moves.filter(([, who]) => who === seat).map(([t]) => t))) : tick;
  }

  private move(move: CrowdMove): void {
    this.row!.moves.push(move);
    this.freshMoves.push(move);
    this.unsaved.mv.push(move);
  }

  /** One input onto its tick: never a settled one, never far ahead, one a tick, and none before the match opens. */
  private take(seat: number, [t, k, a, b, c, d]: FieldWireEvent, now: number): void {
    const game = this.game!;
    const range = game.inputRanges.find((r) => r.k === k);
    if (!range || this.realTick(now) + FIELD_AHEAD_TICKS < this.clock!.tick) return;
    const s = this.seats[seat]!;
    const last = s.ahead[s.ahead.length - 1]?.e.t ?? 0;
    const next = this.state.tick + 1;
    const ceiling = Math.max(next, Math.min(game.runTicks, this.wallTick(now) + FIELD_AHEAD_TICKS));
    const tick = Math.max(clampInt(t, next, ceiling), last ? last + (game.late === "queue" ? 1 : 0) : 0);
    if (tick > Math.min(game.runTicks, ceiling + TICKS_PER_SECOND)) return;
    // As long as the record, and whatever grades it, can hold: the rest is refused here, before it is played.
    if (tick !== last && this.row!.logs[seat]!.length + s.ahead.length >= crowdLogCap(game)) return;
    const e: ArcadeInputEvent = { t: tick, k, a: clampInt(a, ...range.a), b: clampInt(b, ...range.b), c: clampInt(c, ...range.c), d: clampInt(d, ...range.d) };
    if (t < next) {
      const late = (this.row!.late ??= this.seats.map(() => 0));
      late[seat]!++;
    }
    const made = Math.min(t, tick);
    this.put(seat, s.got, made, e);
    this.unsaved.ev.push([seat, made, e.t, e.k, e.a, e.b, e.c, e.d]);
    if (game.apart) this.fresh.push(wire(seat, e));
  }

  /** An input among its seat's unsettled ones; a newer one on the same tick takes its place. */
  private put(seat: number, i: number, made: number, e: ArcadeInputEvent): void {
    const { ahead } = this.seats[seat]!;
    if (ahead[ahead.length - 1]?.e.t === e.t) ahead.pop();
    ahead.push({ i, made, e });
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
    const row = this.row!;
    crowdField(this.field, row.moves, this.state.tick + 1);
    this.state = crowdTick(game, this.state, (seat, tick) => {
      const { ahead } = this.seats[seat]!;
      if (ahead[0]?.e.t !== tick) return null;
      const { e, made } = ahead.shift()!;
      // From before it came in, or after it left: not played, and not in the record either.
      if (!this.field.has(seat) || (game.counts && !game.counts(this.state, seat, e, made))) return null;
      row.logs[seat]!.push(e);
      if (!game.apart) this.fresh.push(wire(seat, e));
      return e;
    }, row.moves, this.opening(this.state.tick + 1));
    if (this.state.tick % CROWD_CHECKPOINT_TICKS === 0) this.checkpoints.push([this.state.tick, fieldChecksum(game.sums(this.state))]);
  }

  /** What opens on tick `t`, or null: drawn, or as it was stored before a restart. */
  private opening(t: number): Opening | null {
    const asks = this.game!.secrets?.opens(this.state) ?? [];
    if (!asks.length) return null;
    const opened = (this.row!.opened ??= []);
    let at = opened.find(([tick]) => tick === t);
    if (!at) opened.push((at = [t, this.draw!.open(asks)]));
    this.freshOpened.push(at);
    this.justOpened = true;
    return at[1];
  }

  /** Settles every tick that is due, storing as it goes. */
  private advance(now: number): void {
    const game = this.game!;
    const row = this.row!;
    const target = Math.min(game.runTicks, this.wallTick(now) - game.delayTicks);
    while (this.state.tick < target && !this.over()) this.tick();
    if (this.over()) return this.finish(false);
    const marks = game.marks(this.state).join();
    if (marks === this.marks && !this.justOpened && this.state.tick - row.through < FIELD_STORE_TICKS) return;
    this.marks = marks;
    this.save();
  }

  private save(): void {
    const row = this.row!;
    this.flush();
    row.through = this.state.tick;
    this.justOpened = false;
    row.heard = this.seats.map((s) => s.heardAt);
    this.o.store.save(row);
  }

  /** What has been taken so far, stored: called before anything that tells anybody of it. */
  private flush(): void {
    const { ev, mv } = this.unsaved;
    if (!ev.length && !mv.length) return;
    this.o.store.append({ s: this.state.tick, q: this.seats.map((s) => s.seq), ev, mv });
    this.unsaved = { ev: [], mv: [] };
  }

  /** The match is over here: played out, or stopped because everybody has gone. */
  private finish(stopped: boolean): void {
    const game = this.game!;
    const row = this.row!;
    const endTick = this.state.tick;
    row.moves = row.moves.filter(([t]) => t <= endTick);
    const result = crowdResult(game, this.state, row.moves);
    const why = crowdNoResult(game, row.setup, !!row.ranked, this.state, stopped, result, row.moves, row.logs);
    if (why) return this.void(why);
    const final = { checksum: fieldChecksum(game.sums(this.state)), places: result.places };
    const record = encodeCrowdRecord({ seed: row.seed, endTick, stopped, moves: row.moves, logs: row.logs, checkpoints: this.checkpoints, final, ...(game.secrets ? { opened: (row.opened ?? []).map(([, values]) => values) } : {}) });
    const replay = replayCrowdRecord(game, row.seed, row.setup, record);
    // The replay is the arbiter. A difference would be a bug in this file: nobody is told a result, and the main app keeps
    // the record to be looked at.
    if (replay.flagged) console.error("[crowd] the record does not replay", { reason: replay.reason, key: row.key });
    row.done = { record, result: replay.result, ...(replay.flagged ? { bad: replay.reason ?? "changed" } : {}), ...(row.never?.length ? { noShow: row.never } : {}) };
    this.save();
  }

  /** No match was played, and nothing is scored. */
  private void(why: string): void {
    this.row!.done = { record: null, result: null, why };
    this.save();
  }

  /** The seats a start waits for: those in the room, or after a restart those who were still in the field. */
  private wanted(): number[] {
    const { clock, expect } = this.row!;
    return clock ? this.seats.flatMap((_, seat) => (this.playing(seat) ? [seat] : [])) : expect;
  }

  /** The seats there at `at`: connected, and heard lately. */
  private here(at: number): number[] {
    return this.seats.flatMap((s, seat) => (s.in && at - s.heardAt < FIELD_HERE_MS ? [seat] : []));
  }

  private begin(now: number): CrowdOut[] {
    const row = this.row!;
    const first = row.clock === null;
    this.clock = row.clock = { at: first ? Math.max(row.t0, now + CROWD_COUNTDOWN_MS) : now + CROWD_RESUME_MS, tick: this.state.tick };
    delete row.since;
    if (first && row.ranked) row.never = row.expect.filter((seat) => !this.seats[seat]!.heardAt);
    // Everybody's silence counts from here. A seat still away leaves the field ten seconds on.
    for (const s of this.seats) s.heardAt = now;
    this.seats.forEach((s, seat) => s.in && this.come(seat, now));
    this.save();
    return this.startAll(now);
  }

  /** The gathering has begun: at the first arrival, a TV's or an alarm's look included, never before the round's own start. Stored, so however often the server restarts it ends when it was going to. */
  private gather(now: number): number {
    const row = this.row!;
    if (row.since === undefined) {
      row.since = row.clock ? now : Math.max(now, row.t0);
      this.save();
    }
    return row.since;
  }

  /** When the waiting ends, whoever has come. */
  private giveUpAt(since: number): number {
    return since + CROWD_WAIT_MS;
  }

  /** The fewest it can go ahead with once the waiting ends: in a ranked match the one who came, so that a no-show loses to them. */
  private fewest(): number {
    return this.row!.clock || this.row!.ranked ? 1 : CROWD_FEWEST;
  }

  /** The waiting match begun, if everybody it waits for is there, or enough of them and long enough waited. */
  private gathered(now: number): CrowdOut[] {
    const here = this.here(now);
    if (here.length < CROWD_FEWEST) return [];
    return this.wanted().every((seat) => here.includes(seat)) || now - this.gather(now) >= CROWD_GATHER_MS ? this.begin(now) : [];
  }

  private startAll(now: number): CrowdOut[] {
    this.fresh = [];
    this.freshMoves = [];
    this.freshOpened = [];
    return [...this.seats.flatMap((s, seat): CrowdOut[] => (s.in ? [{ to: seat, msg: this.startMessage(seat, now) }] : [])), { to: "tv", msg: this.startMessage(-1, now) }];
  }

  /** Whatever is due now: the alarm's call. */
  wake(now: number): CrowdOut[] {
    return this.whisper(this.due(now));
  }

  /** Each phone's own secrets, when they aren't what it was last told. A new `start` has made it forget. */
  private whisper(out: CrowdOut[]): CrowdOut[] {
    const { secrets, view } = this.game ?? {};
    if (!secrets || view || !this.clock || this.done) return out;
    for (const { to, msg } of out) if (msg.m === "start" && typeof to === "number") this.seats[to]!.told = "[]";
    const held = secrets.held(this.state);
    return [...out, ...this.seats.flatMap((s, seat): CrowdOut[] => {
      if (!s.in || !s.e) return [];
      const own = held.filter((ask) => ask.seat === seat).map((ask): OwnSecret => [ask.hand, this.draw!.draw(ask)]);
      const told = JSON.stringify(own);
      if (told === s.told) return [];
      s.told = told;
      return [{ to: seat, msg: { v: 1, m: "own", own } }];
    })];
  }

  /** Whatever is due now: the first step of every message too. */
  private due(now: number): CrowdOut[] {
    if (!this.row || this.done) return [];
    const { playBy = Infinity } = this.row;
    if (this.clock) {
      this.play(now);
      if (!this.done && now >= playBy) this.void("it ran out of time");
      if (this.done) return this.endAll();
      this.mind(now);
      if (!this.stale) return [];
      this.stale = false;
      return this.startAll(now);
    }
    if (this.row.since === undefined && !this.row.clock) return [];
    const until = Math.min(this.giveUpAt(this.gather(now)), playBy);
    if (now < until) return this.gathered(now);
    // Who was there at that moment, whenever this looks.
    const here = this.here(until).length;
    if (until === playBy) this.void("it ran out of time");
    else if (here >= this.fewest()) return this.begin(now);
    else if (this.row.clock) this.finish(true);
    // One player and nobody else: no match was played, and nothing is scored.
    else this.void("nobody came to play against");
    return this.endAll();
  }

  /** The running match brought up to now: each seat leaves the field when its ten seconds are up, and with the last of them it ends. */
  private play(now: number): void {
    const stop = Math.min(now, this.row!.playBy ?? Infinity);
    const out = this.seats.map((s, seat) => ({ seat, at: s.heardAt + CROWD_AWAY_MS })).sort((a, b) => a.at - b.at);
    for (const { seat, at } of out) {
      if (at > stop) break;
      if (!this.playing(seat)) continue;
      this.advance(at);
      if (this.done) return;
      this.move([this.after(seat, Math.max(this.state.tick + 1, this.wallTick(at) + 1)), seat, 0]);
    }
    const last = out[out.length - 1]!.at;
    this.advance(Math.min(stop, last));
    if (!this.done && last <= stop) this.finish(true);
  }

  private endAll(): CrowdOut[] {
    return [{ to: "all", msg: this.doneMessage() }];
  }

  /** When the alarm must call `wake` if nobody speaks. While players do, it only ever moves later. */
  nextWake(now: number): number | null {
    if (!this.row || this.done) return null;
    const { playBy = Infinity } = this.row;
    if (!this.clock) {
      const since = this.gather(now);
      const start = since + CROWD_GATHER_MS;
      return Math.min(now < start ? start : Infinity, this.giveUpAt(since), playBy);
    }
    const end = this.clock.at + Math.ceil(((this.game!.runTicks - this.clock.tick + this.game!.delayTicks + 1) * 1000) / TICKS_PER_SECOND);
    return Math.min(end, playBy, CROWD_AWAY_MS + Math.max(...this.seats.map((s) => s.heardAt)));
  }

  private frame(now: number): CrowdOut[] {
    if (now - this.lastFrame < CROWD_FRAME_MS) return [];
    this.lastFrame = now;
    this.flush();
    const [ev, mv, op] = [this.fresh, this.freshMoves, this.freshOpened];
    this.fresh = [];
    this.freshMoves = [];
    this.freshOpened = [];
    const { apart, view } = this.game!;
    // A phone goes on playing its own inputs until they are settled: only then does everybody hear of them.
    const ack = this.seats.map((s) => {
      const open = apart ? undefined : s.ahead.find(({ i }) => i > 0);
      return open ? open.i - 1 : s.got;
    });
    if (view) {
      const picture = (seat: number): CrowdServerMessage => ({ v: 1, m: "v", g: this.g, state: view(this.state, seat), ack: ack[seat] ?? 0, playing: seat >= 0 && this.playing(seat), now });
      return [...this.seats.flatMap((s, seat): CrowdOut[] => (s.in && s.e ? [{ to: seat, msg: picture(seat) }] : [])), { to: "tv", msg: picture(-1) }];
    }
    return [{ to: "all", msg: { v: 1, m: "f", g: this.g, thr: this.state.tick, sum: fieldChecksum(this.game!.sums(this.state)), ev, mv, ack, ...(op.length ? { op } : {}), now } }];
  }

  private startMessage(seat: number, now: number): CrowdServerMessage {
    const { seed, setup, moves } = this.row!;
    const { at, tick } = this.clock!;
    const s = this.seats[seat];
    this.flush();
    // Two starts in one millisecond must still differ.
    const e = (this.lastE = Math.max(now, this.lastE + 1));
    if (s) {
      Object.assign(s, { e, got: 0 });
      for (const mine of s.ahead) mine.i = 0;
    }
    const thr = this.state.tick;
    const { view } = this.game!;
    if (view) return { v: 1, m: "start", g: this.g, e, seat, playing: seat >= 0 && this.playing(seat), seed: 0, setup, at, tick, thr, state: view(this.state, seat), ev: [], mv: [], seq: s?.seq ?? 0, now };
    const ev = this.seats.flatMap(({ ahead }, i) => (i === seat || this.game!.apart ? ahead.map((x) => wire(i, x.e)) : []));
    return { v: 1, m: "start", g: this.g, e, seat, playing: seat >= 0 && this.playing(seat), seed, setup, at, tick, thr, state: this.state, ev, mv: moves.filter(([t]) => t > thr), seq: s?.seq ?? 0, now };
  }

  private waitMessage(now: number): Extract<CrowdServerMessage, { m: "wait" }> {
    const since = this.gather(now);
    const here = this.here(now);
    const soon = here.length >= CROWD_FEWEST;
    return { v: 1, m: "wait", in: here, enough: soon || (!this.row!.clock && here.length >= this.fewest()), by: soon ? Math.min(since + CROWD_GATHER_MS, this.giveUpAt(since)) : this.giveUpAt(since), now };
  }

  private waitAll(now: number): CrowdOut {
    const msg = this.waitMessage(now);
    this.waiting = `${msg.in.join()}:${msg.by}`;
    return { to: "all", msg };
  }

  /** The waiting again, for everybody, if who is there has changed since they were told. */
  private news(now: number): CrowdOut[] {
    const msg = this.waitMessage(now);
    return `${msg.in.join()}:${msg.by}` === this.waiting ? [] : [this.waitAll(now)];
  }

  private doneMessage(): CrowdServerMessage {
    const { record, result, bad } = this.done!;
    return bad ? { v: 1, m: "done", record: null, result: null, kept: "held" } : { v: 1, m: "done", record, result, kept: this.kept };
  }
}
