/**
 * The live room's host (Wave 0 PR 2): everything a live Durable Object does that isn't Cloudflare plumbing, so checks run
 * it in Bun. It wraps PR 1's pure `LiveRoom` (src/lib/live/match/room.ts) with:
 *
 *  - **A journal.** Every input that changes the room (a ticket connecting, a phone's message, a settle) is kept with its
 *    server time. The room is deterministic in those inputs, so replaying the journal rebuilds it exactly: that is how an
 *    object recovers after hibernating, being moved or a deploy of the live Worker (docs/wave-0/plan.md 1.6). The journal
 *    is written as one row every `LIVE_PERSIST_MS` (and at a settle), not one row a message: rows written are the price
 *    that matters (plan section 2, confirmed on Cloudflare's pricing page).
 *  - **"Acknowledged means stored."** An `ok` never counts an event that isn't in a stored journal row yet, so a phone
 *    keeps (and resends) everything a restart could lose. Losing unstored entries is therefore harmless: the phones resend
 *    them and the rebuilt judge takes them again.
 *  - **Settling.** A round whose seats have all ended, or whose deadline has passed, is settled once: the journal is
 *    stored first, then the round is marked settled and its answers kept in the outbox until the main app confirms them.
 *  - **The next wake.** The only deadlines that need the object's alarm are the rounds' settle deadlines (a quiet seat's
 *    floor matters only to the next message, which applies it, or to the settle, which plays the seat out).
 *
 * Nothing here calls `setTimeout`: a Durable Object with a timer can't hibernate, and is billed for duration while idle.
 */
import {
  decodeClientMessage,
  encodeMessage,
  liveGameFor,
  LiveRoom,
  verifyLiveTicket,
  type ClientMessage,
  type LiveConn,
  type ServerMessage,
  type SettledSeat,
} from "@/lib/live/match";

/** The journal is written at most this often (one row each time), and at every settle. */
export const LIVE_PERSIST_MS = 5_000;
/** ...or sooner, once the waiting entries reach this many characters (a row may hold 8 MB; a flooding phone stays far below). */
export const LIVE_PERSIST_CHARS = 1_000_000;
/** Rivals are sent to a round's players at most this often. */
export const LIVE_RIVAL_MS = 1_000;
/** Messages a second a socket may send; past it they are dropped, and past three times it the socket is closed. */
export const LIVE_MSG_RATE = 20;
/** A room with nothing unsettled and nothing waiting to be confirmed is cleared this long after its last activity. */
export const LIVE_IDLE_CLEAR_MS = 60 * 60 * 1000;

/** One journal entry: a ticket connecting, a phone's message, or a settle. */
export type JournalEntry =
  | { k: "c"; at: number; tok: string }
  | { k: "m"; at: number; r: number; s: number; raw: string }
  | { k: "s"; at: number };

/** Where a host keeps its rows (the object's SQLite storage, or memory in checks). */
export interface HostStore {
  journal(): JournalEntry[][];
  appendJournal(entries: JournalEntry[]): void;
  settledRounds(): number[];
  markSettled(round: number): void;
  outbox(): { round: number; seats: SettledSeat[] }[];
  putOutbox(round: number, seats: SettledSeat[]): void;
  deleteOutbox(round: number): void;
  clearJournal(): void;
  clearAll(): void;
}

/** A store in memory, for checks; counts rows written as the SQLite one would. */
export class MemoryStore implements HostStore {
  rowsWritten = 0;
  private readonly rows: string[] = [];
  private readonly settled = new Set<number>();
  private readonly box = new Map<number, string>();

  journal(): JournalEntry[][] {
    return this.rows.map((r) => JSON.parse(r) as JournalEntry[]);
  }
  appendJournal(entries: JournalEntry[]): void {
    this.rows.push(JSON.stringify(entries));
    this.rowsWritten++;
  }
  settledRounds(): number[] {
    return [...this.settled].sort((a, b) => a - b);
  }
  markSettled(round: number): void {
    this.settled.add(round);
    this.rowsWritten++;
  }
  outbox(): { round: number; seats: SettledSeat[] }[] {
    return [...this.box].map(([round, json]) => ({ round, seats: JSON.parse(json) as SettledSeat[] }));
  }
  putOutbox(round: number, seats: SettledSeat[]): void {
    this.box.set(round, JSON.stringify(seats));
    this.rowsWritten++;
  }
  deleteOutbox(round: number): void {
    if (this.box.delete(round)) this.rowsWritten++;
  }
  clearJournal(): void {
    this.rowsWritten += this.rows.length;
    this.rows.length = 0;
  }
  clearAll(): void {
    this.rowsWritten += this.rows.length + this.settled.size + this.box.size;
    this.rows.length = 0;
    this.settled.clear();
    this.box.clear();
  }
  /** Forgets the last `n` journal rows (a check's stand-in for writes lost in a crash). */
  get journalRows(): number {
    return this.rows.length;
  }
}

export type HostConnect = { ok: true; conn: LiveConn } | { ok: false; reason: string };

const seatKey = (round: number, seat: number) => `${round}:${seat}`;

export class RoomHost {
  private room: LiveRoom;
  private pending: JournalEntry[] = [];
  private pendingSince: number | null = null;
  private pendingChars = 0;
  /** Events stored per seat: what an `ok` may report. */
  private readonly stored = new Map<string, number>();
  private readonly seats = new Set<string>();
  private readonly deadlines = new Map<number, number>();
  private readonly settled = new Set<number>();
  private readonly lastRival = new Map<number, number>();
  private replaying = false;
  lastActivity = 0;

  private constructor(
    readonly roomId: string,
    readonly gameIndex: number,
    private readonly secret: string,
    private readonly store: HostStore,
  ) {
    this.room = new LiveRoom(roomId, gameIndex);
  }

  /** A host rebuilt from its store: every stored journal entry replayed in order. */
  static async open(roomId: string, gameIndex: number, secret: string, store: HostStore): Promise<RoomHost> {
    const host = new RoomHost(roomId, gameIndex, secret, store);
    for (const round of store.settledRounds()) host.settled.add(round);
    host.replaying = true;
    for (const row of store.journal()) {
      for (const entry of row) {
        if (entry.k === "c") await host.connect(entry.tok, entry.at);
        else if (entry.k === "m") {
          const decoded = decodeClientMessage(entry.raw);
          if (decoded.ok) host.handle({ round: entry.r, seat: entry.s, role: "player" }, decoded.msg, entry.at);
        } else host.settle(entry.at);
      }
    }
    host.replaying = false;
    // Everything replayed was stored.
    for (const key of host.seats) {
      const [round, seat] = key.split(":").map(Number) as [number, number];
      host.stored.set(key, host.room.seatJudge(round, seat)?.taken ?? 0);
    }
    return host;
  }

  private journal(entry: JournalEntry): void {
    if (this.replaying) return;
    if (this.pendingSince === null) this.pendingSince = entry.at;
    this.pending.push(entry);
    this.pendingChars += JSON.stringify(entry).length + 1;
  }

  /** A ticket from a phone's `hello`. A settled round is refused, even after the journal has been cleared. */
  async connect(token: string, nowMs: number): Promise<HostConnect> {
    const peek = await verifyLiveTicket(token, this.secret, nowMs);
    if (peek.ok && this.settled.has(peek.ticket.round)) return { ok: false, reason: "round settled" };
    const result = await this.room.connect(token, this.secret, nowMs);
    if (!result.ok || !peek.ok) return result.ok ? { ok: false, reason: "ticket refused" } : result;
    this.journal({ k: "c", at: nowMs, tok: token });
    const spec = liveGameFor(peek.ticket.type, peek.ticket.rev, peek.ticket.level);
    if (spec && !this.deadlines.has(result.conn.round)) this.deadlines.set(result.conn.round, LiveRoom.deadline(peek.ticket, spec.game.runTicks));
    this.lastActivity = nowMs;
    return result;
  }

  /** A phone's message (after its `hello` connected). Replies with `ok.n` held to what is stored. */
  handle(conn: LiveConn, msg: ClientMessage, nowMs: number): ServerMessage[] {
    if (msg.m === "ping") return [{ v: 1, m: "pong", c: msg.c, now: nowMs }];
    const key = seatKey(conn.round, conn.seat);
    this.seats.add(key);
    this.journal({ k: "m", at: nowMs, r: conn.round, s: conn.seat, raw: encodeMessage(msg) });
    const replies = this.room.handle(conn, msg, nowMs);
    this.lastActivity = nowMs;
    if (!this.stored.has(key)) this.stored.set(key, 0);
    return replies.map((reply) => (reply.m === "ok" ? { ...reply, n: Math.min(reply.n, this.stored.get(key) ?? 0) } : reply));
  }

  /** Writes the journal if it has waited long enough (or `force`); then every seat's stored count is what it holds. */
  flush(nowMs: number, force = false): boolean {
    if (!this.pending.length || this.pendingSince === null) return false;
    if (!force && nowMs - this.pendingSince < LIVE_PERSIST_MS && this.pendingChars < LIVE_PERSIST_CHARS) return false;
    this.store.appendJournal(this.pending);
    this.pending = [];
    this.pendingSince = null;
    this.pendingChars = 0;
    for (const key of this.seats) {
      const [round, seat] = key.split(":").map(Number) as [number, number];
      this.stored.set(key, this.room.seatJudge(round, seat)?.taken ?? 0);
    }
    return true;
  }

  /** Events stored for a seat (what an `ok` may report). */
  storedFor(round: number, seat: number): number {
    return this.stored.get(seatKey(round, seat)) ?? 0;
  }

  /** The rounds ready to settle now: stored, marked settled and put in the outbox. */
  settle(nowMs: number): { round: number; seats: SettledSeat[] }[] {
    this.journal({ k: "s", at: nowMs });
    const seats = this.room.settle(nowMs);
    if (this.replaying) {
      for (const s of seats) this.settled.add(s.round);
      return [];
    }
    if (!seats.length) return [];
    this.flush(nowMs, true);
    const byRound = new Map<number, SettledSeat[]>();
    for (const s of seats) byRound.set(s.round, [...(byRound.get(s.round) ?? []), s]);
    const out: { round: number; seats: SettledSeat[] }[] = [];
    for (const [round, list] of byRound) {
      if (!this.settled.has(round)) this.store.markSettled(round);
      this.settled.add(round);
      this.store.putOutbox(round, list);
      out.push({ round, seats: list });
    }
    return out;
  }

  /** Is any round's seat ended in the replies (so a settle may be due now, not only at the deadline)? */
  static endedIn(replies: ServerMessage[]): boolean {
    return replies.some((r) => r.m === "done");
  }

  /** Rivals for one socket, at most once a `LIVE_RIVAL_MS` per round (read only: not journaled). */
  rivalsDue(round: number, nowMs: number): boolean {
    const last = this.lastRival.get(round) ?? 0;
    if (nowMs - last < LIVE_RIVAL_MS) return false;
    this.lastRival.set(round, nowMs);
    return true;
  }

  rivals(conn: LiveConn, nowMs: number): ServerMessage[] {
    return this.room.rivals(conn, nowMs);
  }

  /** The room's pure core, for checks. */
  get core(): LiveRoom {
    return this.room;
  }

  /** When the object must wake next for a settle, or null. */
  nextSettleAt(): number | null {
    let next: number | null = null;
    for (const [round, at] of this.deadlines) if (!this.settled.has(round) && (next === null || at < next)) next = at;
    return next;
  }

  /** Nothing unsettled, nothing waiting to be confirmed: the journal can go. */
  idle(): boolean {
    for (const round of this.deadlines.keys()) if (!this.settled.has(round)) return false;
    return this.store.outbox().length === 0;
  }

  get pendingEntries(): number {
    return this.pending.length;
  }
}

/** A socket's rate window (in memory only: a hibernation simply starts a new window). */
export class RateWindow {
  private start = 0;
  private count = 0;

  /** "ok", "drop" (over the rate: ignore it) or "close" (far over it). */
  take(nowMs: number): "ok" | "drop" | "close" {
    if (nowMs - this.start >= 1000) {
      this.start = nowMs;
      this.count = 0;
    }
    this.count++;
    if (this.count > LIVE_MSG_RATE * 3) return "close";
    if (this.count > LIVE_MSG_RATE) return "drop";
    return "ok";
  }
}
