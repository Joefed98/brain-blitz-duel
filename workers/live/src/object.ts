/**
 * The live room's Durable Object (Wave 0 PR 2; docs/wave-0/plan.md 1.2–1.7): one per room game (`<room id>:<game
 * index>`), placed near London. Cloudflare plumbing only: sockets on the WebSocket Hibernation API, the SQLite rows the
 * host's journal and outbox live in, the one alarm, and the call that tells the main app a round is settled. Everything
 * that decides anything is in host.ts (and PR 1's judge under it), so checks run it in Bun.
 *
 * Cost rules this file keeps (Cloudflare's pricing and lifecycle pages, read 13 Dec 2026):
 *  - `ctx.acceptWebSocket` (hibernation), never `ws.accept()`: an object that waits on hibernatable sockets with no timer,
 *    no pending I/O and no running handler is not billed for duration, even before it hibernates.
 *  - No `setTimeout` / `setInterval` anywhere (a timer stops hibernation).
 *  - One journal row every 5 s at most, one `setAlarm` only when the earliest wake moves earlier (each is a row written).
 */
import { DurableObject } from "cloudflare:workers";
import { decodeClientMessage, encodeMessage, type LiveConn, type ServerMessage, type SettledSeat } from "@/lib/live/match";
import { LIVE_IDLE_CLEAR_MS, RateWindow, RoomHost, type HostStore, type JournalEntry } from "./host";
import { LIVE_SIGNATURE_HEADER, signBody } from "./sign";

export interface Env {
  LIVE_ROOM: DurableObjectNamespace;
  LIVE_FIELD_MATCH: DurableObjectNamespace;
  /** "on" lets live games in (field.ts), "drain" only those already dealt (index.ts); anything else refuses every match. */
  LIVE_FIELD?: string;
  LIVE_CROWD_MATCH: DurableObjectNamespace;
  /** "on" lets a whole room's match in (rooms.ts), "drain" as above; anything else refuses every one. */
  LIVE_CROWD?: string;
  LIVE_SHOW_ROOM: DurableObjectNamespace;
  /** "on" lets a room's TV and phones onto its show channel (rooms.ts); anything else refuses every one. */
  LIVE_SHOW?: string;
  LIVE_HMAC_KEY?: string;
  APP_SETTLE_URL?: string;
}

interface Attachment {
  conn: LiveConn | null;
}

/** How long to wait before telling the main app again after a failed call. */
const NOTIFY_RETRY_MS = 30_000;

/** The host's rows in the object's SQLite storage. */
class SqlStore implements HostStore {
  constructor(private readonly sql: SqlStorage) {
    sql.exec("CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)");
    sql.exec("CREATE TABLE IF NOT EXISTS journal (id INTEGER PRIMARY KEY AUTOINCREMENT, entries TEXT NOT NULL)");
    sql.exec("CREATE TABLE IF NOT EXISTS settled (round INTEGER PRIMARY KEY)");
    sql.exec("CREATE TABLE IF NOT EXISTS outbox (round INTEGER PRIMARY KEY, seats TEXT NOT NULL)");
  }
  meta(k: string): string | null {
    const row = this.sql.exec("SELECT v FROM meta WHERE k = ?", k).toArray()[0];
    return row ? String(row["v"]) : null;
  }
  setMeta(k: string, v: string): void {
    this.sql.exec("INSERT OR REPLACE INTO meta (k, v) VALUES (?, ?)", k, v);
  }
  journal(): JournalEntry[][] {
    return this.sql.exec("SELECT entries FROM journal ORDER BY id").toArray().map((r) => JSON.parse(String(r["entries"])) as JournalEntry[]);
  }
  appendJournal(entries: JournalEntry[]): void {
    this.sql.exec("INSERT INTO journal (entries) VALUES (?)", JSON.stringify(entries));
  }
  settledRounds(): number[] {
    return this.sql.exec("SELECT round FROM settled ORDER BY round").toArray().map((r) => Number(r["round"]));
  }
  markSettled(round: number): void {
    this.sql.exec("INSERT OR IGNORE INTO settled (round) VALUES (?)", round);
  }
  outbox(): { round: number; seats: SettledSeat[] }[] {
    return this.sql.exec("SELECT round, seats FROM outbox ORDER BY round").toArray().map((r) => ({ round: Number(r["round"]), seats: JSON.parse(String(r["seats"])) as SettledSeat[] }));
  }
  putOutbox(round: number, seats: SettledSeat[]): void {
    this.sql.exec("INSERT OR REPLACE INTO outbox (round, seats) VALUES (?, ?)", round, JSON.stringify(seats));
  }
  deleteOutbox(round: number): void {
    this.sql.exec("DELETE FROM outbox WHERE round = ?", round);
  }
  clearJournal(): void {
    this.sql.exec("DELETE FROM journal");
  }
  clearAll(): void {
    for (const table of ["journal", "settled", "outbox", "meta"]) this.sql.exec(`DELETE FROM ${table}`);
  }
}

export class LiveRoomObject extends DurableObject<Env> {
  private store: SqlStore;
  private host: RoomHost | null = null;
  /** The alarm as last set or read (null: none; undefined: not read yet). */
  private alarmAt: number | null | undefined = undefined;
  private readonly rates = new WeakMap<WebSocket, RateWindow>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.store = new SqlStore(ctx.storage.sql);
    void ctx.blockConcurrencyWhile(async () => {
      const room = this.store.meta("room");
      const gi = this.store.meta("gi");
      if (room !== null && gi !== null) this.host = await RoomHost.open(room, Number(gi), this.secret(), this.store);
    });
  }

  private secret(): string {
    return this.env.LIVE_HMAC_KEY ?? "";
  }

  /** A phone's WebSocket upgrade, already routed here by `?room=&gi=` (index.ts checked their shape). */
  override async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const room = url.searchParams.get("room") ?? "";
    const gi = url.searchParams.get("gi") ?? "";
    if (!this.host) {
      this.store.setMeta("room", room);
      this.store.setMeta("gi", gi);
      this.host = await RoomHost.open(room, Number(gi), this.secret(), this.store);
    } else if (this.host.roomId !== room || String(this.host.gameIndex) !== gi) {
      return new Response("wrong room", { status: 400 });
    }
    const pair = new WebSocketPair();
    const server = pair[1];
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ conn: null } satisfies Attachment);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  private send(ws: WebSocket, messages: ServerMessage[]): void {
    for (const m of messages) {
      try {
        ws.send(encodeMessage(m));
      } catch {
        // A socket that closed meanwhile: the phone reconnects and says hello.
      }
    }
  }

  private connOf(ws: WebSocket): LiveConn | null {
    return ((ws.deserializeAttachment() as Attachment | null) ?? { conn: null }).conn;
  }

  async webSocketMessage(ws: WebSocket, data: string | ArrayBuffer): Promise<void> {
    const host = this.host;
    if (!host) {
      ws.close(1011, "room not set up");
      return;
    }
    let rate = this.rates.get(ws);
    if (!rate) this.rates.set(ws, (rate = new RateWindow()));
    const now = Date.now();
    const verdict = rate.take(now);
    if (verdict === "close") {
      ws.close(4429, "too many messages");
      return;
    }
    if (verdict === "drop") return;
    const decoded = decodeClientMessage(data);
    if (!decoded.ok) {
      this.send(ws, [{ v: 1, m: "err", why: decoded.reason }]);
      return;
    }
    const msg = decoded.msg;
    let conn = this.connOf(ws);
    let replies: ServerMessage[];
    if (msg.m === "hello") {
      const result = await host.connect(msg.ticket, now);
      if (!result.ok) {
        this.send(ws, [{ v: 1, m: "err", why: result.reason }]);
        ws.close(4401, "ticket refused");
        return;
      }
      conn = result.conn;
      ws.serializeAttachment({ conn } satisfies Attachment);
      // One socket a seat: a newer one replaces any older.
      for (const other of this.ctx.getWebSockets()) {
        const c = other === ws ? null : this.connOf(other);
        if (c && c.round === conn.round && c.seat === conn.seat) other.close(4000, "replaced");
      }
      replies = host.handle(conn, msg, now);
      await this.wantAlarm(host.nextSettleAt());
    } else {
      if (!conn) {
        this.send(ws, [{ v: 1, m: "err", why: "hello first" }]);
        return;
      }
      replies = host.handle(conn, msg, now);
    }
    host.flush(now);
    this.send(ws, replies);
    if (RoomHost.endedIn(replies) && host.settle(now).length) await this.wantAlarm(now);
    if (host.rivalsDue(conn.round, now)) {
      for (const other of this.ctx.getWebSockets()) {
        const c = this.connOf(other);
        if (c && c.round === conn.round) this.send(other, host.rivals(c, now));
      }
    }
  }

  async webSocketClose(ws: WebSocket, code: number, _reason: string, _wasClean: boolean): Promise<void> {
    try {
      ws.close(code === 1005 || code === 1006 ? 1000 : code, "closed");
    } catch {
      // Already closed.
    }
  }

  async webSocketError(_ws: WebSocket, _error: unknown): Promise<void> {}

  /** Sets the alarm only when the wake moves earlier (each set is a row written). */
  private async wantAlarm(at: number | null): Promise<void> {
    if (at === null) return;
    if (this.alarmAt === undefined) this.alarmAt = await this.ctx.storage.getAlarm();
    if (this.alarmAt === null || at < this.alarmAt) {
      await this.ctx.storage.setAlarm(at);
      this.alarmAt = at;
    }
  }

  /** Tells the main app a round is settled; true once it answered 2xx. */
  private async notify(round: number, seats: SettledSeat[], now: number): Promise<boolean> {
    const url = this.env.APP_SETTLE_URL ?? "";
    const host = this.host;
    if (!url || !host) return false;
    const body = JSON.stringify({ v: 1, room: host.roomId, gi: host.gameIndex, round, at: now, seats });
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json", [LIVE_SIGNATURE_HEADER]: await signBody(body, this.secret()) },
        body,
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  /** The wake: settle what is due, tell the main app, clear an idle room, and set the next wake. */
  override async alarm(): Promise<void> {
    this.alarmAt = null;
    const host = this.host;
    if (!host) return;
    const now = Date.now();
    host.settle(now);
    host.flush(now, true);
    let retry: number | null = null;
    for (const item of this.store.outbox()) {
      if (await this.notify(item.round, item.seats, now)) this.store.deleteOutbox(item.round);
      else if (this.env.APP_SETTLE_URL) retry = now + NOTIFY_RETRY_MS;
    }
    // A room with nothing left to do is cleared an hour after its last activity (without a settle URL, its outbox too).
    const quietFor = now - host.lastActivity;
    const nothingDue = host.nextSettleAt() === null;
    if (nothingDue && quietFor >= LIVE_IDLE_CLEAR_MS && (host.idle() || !this.env.APP_SETTLE_URL)) {
      await this.ctx.storage.deleteAll();
      this.host = null;
      return;
    }
    const next = [host.nextSettleAt(), retry, nothingDue ? host.lastActivity + LIVE_IDLE_CLEAR_MS : null].filter((x): x is number => x !== null);
    if (next.length) await this.wantAlarm(Math.max(now + 1000, Math.min(...next)));
  }

  /** For the main app through a Durable Object binding (PR 3): a settled round's answers, or null. */
  async settledRound(round: number): Promise<SettledSeat[] | null> {
    return this.store.outbox().find((item) => item.round === round)?.seats ?? null;
  }

  /** For the main app through a binding (PR 3): the main app has stored a round's results; forget its outbox row. */
  async confirmRound(round: number): Promise<void> {
    this.store.deleteOutbox(round);
  }
}
