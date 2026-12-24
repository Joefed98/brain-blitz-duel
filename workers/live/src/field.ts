/**
 * One live match's Durable Object (docs/live/server-plan.md 2.1), beside Wave 0's room object (object.ts) in this Worker.
 * Cloudflare plumbing only: sockets on the WebSocket Hibernation API, two SQLite rows, one alarm, and the signed call that
 * tells the main app the match is over. Everything that decides anything is FieldHost (src/lib/live/field/host.ts), which
 * the checks run in Bun.
 *
 * It keeps Cloudflare's cost rules (pricing and lifecycle pages, read 24 Dec 2026): `ctx.acceptWebSocket`, never
 * `ws.accept()`, and no `setTimeout` or `setInterval`, so nothing is billed for duration between two messages.
 */
import { DurableObject } from "cloudflare:workers";
import { FIELD_WATCHERS, FieldHost, fieldMatchName, type FieldOut, type FieldRow, type FieldStore } from "@/lib/live/field/host";
import { decodeFieldMessage, type FieldServerMessage } from "@/lib/live/field/protocol";
import { settleBody } from "@/lib/live/field/settle";
import type { Env } from "./object";
import { LIVE_SIGNATURE_HEADER, signBody } from "./sign";

/** A socket's match name, and its seat once its ticket is taken (`FIELD_WATCHERS` for someone watching). */
interface Attachment {
  name: string;
  seat: number | null;
}

/** A finished match is kept this long for a phone that reconnects late, then erased. Tickets must expire sooner. */
const KEEP_MS = 60 * 60 * 1000;
/** How long before the main app is told again after a call that failed. */
const TELL_AGAIN_MS = 30_000;

/** A finished match's errand: tell the main app, then erase everything at `until`. */
interface Ending {
  until: number;
  told: boolean;
}

class SqlStore implements FieldStore {
  constructor(private readonly sql: SqlStorage) {
    sql.exec("CREATE TABLE IF NOT EXISTS field (id INTEGER PRIMARY KEY, body TEXT NOT NULL)");
  }
  private read<T>(id: number): T | null {
    const row = this.sql.exec("SELECT body FROM field WHERE id = ?", id).toArray()[0];
    return row ? (JSON.parse(String(row["body"])) as T) : null;
  }
  private write(id: number, body: unknown): void {
    this.sql.exec("INSERT OR REPLACE INTO field (id, body) VALUES (?, ?)", id, JSON.stringify(body));
  }
  load(): FieldRow | null {
    return this.read(1);
  }
  save(row: FieldRow): void {
    this.write(1, row);
  }
  ending(): Ending | null {
    return this.read(2);
  }
  saveEnding(ending: Ending): void {
    this.write(2, ending);
  }
}

const attached = (ws: WebSocket): Attachment => ws.deserializeAttachment() as Attachment;

export class LiveFieldMatch extends DurableObject<Env> {
  private readonly store: SqlStore;
  private readonly host: FieldHost;
  private alarmAt: number | null = null;
  private ending: Ending | null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    const present = ctx.getWebSockets().flatMap((ws) => attached(ws).seat ?? []).filter((seat) => seat !== FIELD_WATCHERS);
    this.store = new SqlStore(ctx.storage.sql);
    this.host = new FieldHost({ secret: env.LIVE_HMAC_KEY ?? "", store: this.store, present, now: Date.now() });
    this.ending = this.store.ending();
    void ctx.blockConcurrencyWhile(async () => {
      this.alarmAt = await ctx.storage.getAlarm();
    });
  }

  override async fetch(request: Request): Promise<Response> {
    const query = new URL(request.url).searchParams;
    const [client, server] = Object.values(new WebSocketPair()) as [WebSocket, WebSocket];
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ name: fieldMatchName(query.get("room") ?? "", query.get("gi") ?? "", query.get("round") ?? ""), seat: null } satisfies Attachment);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, data: string | ArrayBuffer): Promise<void> {
    const { name, seat } = attached(ws);
    if (seat === null) return this.hello(ws, name, data);
    // Someone watching has nothing to say.
    if (seat === FIELD_WATCHERS) return ws.close(4400, "watching only");
    const out = this.host.receive(seat, data, Date.now());
    if (out === "flood") return ws.close(4429, "too many messages");
    await this.deliver(out);
  }

  private async hello(ws: WebSocket, name: string, data: unknown): Promise<void> {
    const decoded = decodeFieldMessage(data);
    const admitted = decoded.ok && decoded.msg.m === "hello" ? await this.host.admit(decoded.msg.ticket, name, Date.now()) : { ok: false as const, why: "say hello first" };
    if (!admitted.ok) {
      this.send(ws, { v: 1, m: "err", why: admitted.why });
      return ws.close(4401, admitted.why);
    }
    const c = decoded.ok ? decoded.msg.c : 0;
    if (admitted.seat === FIELD_WATCHERS) {
      ws.serializeAttachment({ name, seat: FIELD_WATCHERS } satisfies Attachment);
      return this.send(ws, this.host.watch(c, Date.now()));
    }
    const old = this.socketsOf(admitted.seat)[0];
    if (old) {
      old.serializeAttachment({ name, seat: null } satisfies Attachment);
      old.close(4000, "replaced");
    }
    ws.serializeAttachment({ name, seat: admitted.seat } satisfies Attachment);
    await this.deliver(this.host.join(admitted.seat, c, Date.now()));
  }

  webSocketClose(ws: WebSocket): void {
    const { seat } = attached(ws);
    if (seat !== null) this.host.leave(seat);
  }

  webSocketError(ws: WebSocket): void {
    this.webSocketClose(ws);
  }

  override async alarm(): Promise<void> {
    this.alarmAt = null;
    const now = Date.now();
    if (!this.host.done || !this.ending) return this.deliver(this.host.wake(now));
    if (now >= this.ending.until) return this.ctx.storage.deleteAll();
    if (!this.ending.told && (await this.tell(now))) this.store.saveEnding((this.ending = { ...this.ending, told: true }));
    await this.setAlarm(this.ending.told ? this.ending.until : now + TELL_AGAIN_MS);
  }

  /** The signed call (settle.ts). True once the main app has given its final answer, or when nobody is to be told. */
  private async tell(now: number): Promise<boolean> {
    const url = this.env.APP_SETTLE_URL;
    const settlement = this.host.settlement();
    if (!url || !settlement) return true;
    const body = settleBody(settlement, now);
    try {
      const signature = await signBody(body, this.env.LIVE_HMAC_KEY ?? "");
      const response = await fetch(url, { method: "POST", headers: { "content-type": "application/json", [LIVE_SIGNATURE_HEADER]: signature }, body });
      if (!response.ok) console.error("[field] the main app did not take a match", { status: response.status, room: settlement.room, round: settlement.round });
      return response.ok;
    } catch {
      return false;
    }
  }

  private async setAlarm(at: number): Promise<void> {
    this.alarmAt = at;
    await this.ctx.storage.setAlarm(at);
  }

  private socketsOf(seat: number): WebSocket[] {
    return this.ctx.getWebSockets().filter((ws) => attached(ws).seat === seat);
  }

  private send(ws: WebSocket, msg: FieldServerMessage): void {
    try {
      ws.send(JSON.stringify(msg));
    } catch {
      // The socket closed meanwhile: the phone comes back and says hello.
    }
  }

  private async deliver(out: readonly FieldOut[]): Promise<void> {
    for (const { seat, msg } of out) for (const ws of this.socketsOf(seat)) this.send(ws, msg);
    if (this.host.done) {
      if (this.ending) return;
      // Just over. The alarm does the telling, so a restart now loses nothing.
      this.store.saveEnding((this.ending = { until: Date.now() + KEEP_MS, told: false }));
      return this.setAlarm(Date.now());
    }
    // Each setAlarm is a row written. While players speak the wake only moves later, so the one already set does: it looks
    // again when it comes (about every ten seconds).
    const wake = this.host.nextWake();
    if (wake !== null && (this.alarmAt === null || this.alarmAt > wake)) await this.setAlarm(wake);
  }
}
