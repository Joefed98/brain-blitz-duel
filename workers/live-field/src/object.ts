/**
 * One shared-field match's Durable Object (live server stage 1; docs/live/server-plan.md 2.1). Cloudflare plumbing only:
 * sockets on the WebSocket Hibernation API, one SQLite row, one alarm. Everything that decides anything is FieldHost
 * (src/lib/live/field/host.ts), which the checks run in Bun.
 *
 * It keeps Cloudflare's cost rules (pricing and lifecycle pages, read 24 Dec 2026): `ctx.acceptWebSocket`, never
 * `ws.accept()`, and no `setTimeout` or `setInterval`, so nothing is billed for duration between two messages.
 */
import { DurableObject } from "cloudflare:workers";
import { FieldHost, fieldMatchName, type FieldOut, type FieldRow, type FieldStore } from "@/lib/live/field/host";
import { decodeFieldMessage, type FieldServerMessage } from "@/lib/live/field/protocol";

export interface Env {
  LIVE_FIELD_MATCH: DurableObjectNamespace;
  LIVE_FIELD?: string;
  LIVE_HMAC_KEY?: string;
}

/** A socket's match name, and its seat once its ticket is taken. */
interface Attachment {
  name: string;
  seat: number | null;
}

/** A finished match is kept this long for a phone that reconnects late, then erased. Tickets must expire sooner. */
const KEEP_MS = 60 * 60 * 1000;

class SqlStore implements FieldStore {
  constructor(private readonly sql: SqlStorage) {
    sql.exec("CREATE TABLE IF NOT EXISTS field (id INTEGER PRIMARY KEY, body TEXT NOT NULL)");
  }
  load(): FieldRow | null {
    const row = this.sql.exec("SELECT body FROM field WHERE id = 1").toArray()[0];
    return row ? (JSON.parse(String(row["body"])) as FieldRow) : null;
  }
  save(row: FieldRow): void {
    this.sql.exec("INSERT OR REPLACE INTO field (id, body) VALUES (1, ?)", JSON.stringify(row));
  }
}

const attached = (ws: WebSocket): Attachment => ws.deserializeAttachment() as Attachment;

export class LiveFieldMatch extends DurableObject<Env> {
  private readonly host: FieldHost;
  private alarmAt: number | null = null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    const present = ctx.getWebSockets().flatMap((ws) => attached(ws).seat ?? []);
    this.host = new FieldHost(env.LIVE_HMAC_KEY ?? "", new SqlStore(ctx.storage.sql), present);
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
    const old = this.socketOf(admitted.seat);
    if (old) {
      old.serializeAttachment({ name, seat: null } satisfies Attachment);
      old.close(4000, "replaced");
    }
    ws.serializeAttachment({ name, seat: admitted.seat } satisfies Attachment);
    await this.deliver(this.host.join(admitted.seat, decoded.ok ? decoded.msg.c : 0, Date.now()));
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
    if (this.host.done) return this.ctx.storage.deleteAll();
    await this.deliver(this.host.wake(Date.now()));
  }

  private socketOf(seat: number): WebSocket | undefined {
    return this.ctx.getWebSockets().find((ws) => attached(ws).seat === seat);
  }

  private send(ws: WebSocket | undefined, msg: FieldServerMessage): void {
    try {
      ws?.send(JSON.stringify(msg));
    } catch {
      // The socket closed meanwhile: the phone comes back and says hello.
    }
  }

  private async deliver(out: readonly FieldOut[]): Promise<void> {
    for (const { seat, msg } of out) this.send(this.socketOf(seat), msg);
    // Each setAlarm is a row written, so only when the wake it needs has changed.
    const wake = this.host.done ? (this.alarmAt !== null && this.alarmAt > Date.now() + KEEP_MS / 2 ? this.alarmAt : Date.now() + KEEP_MS) : this.host.nextWake();
    if (wake === null || wake === this.alarmAt) return;
    this.alarmAt = wake;
    await this.ctx.storage.setAlarm(wake);
  }
}
