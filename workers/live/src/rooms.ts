/**
 * The Durable Object for a room's shared field (docs/live/server-plan.md section 12), one a match, beside the two-seat one
 * (field.ts). Cloudflare plumbing only: hibernating sockets, two SQLite rows, one alarm, and the signed call to the main
 * app. Everything that decides anything is CrowdHost (src/lib/live/crowd/host.ts), which the checks run in Bun. It keeps
 * the same cost rules: `ctx.acceptWebSocket`, and no timers.
 */
import { DurableObject } from "cloudflare:workers";
import { crowdGameFor } from "@/lib/live/crowd/games";
import { CrowdHost, type CrowdOut, type CrowdRow, type CrowdStore } from "@/lib/live/crowd/host";
import { CROWD_MAX_TVS, type CrowdServerMessage } from "@/lib/live/crowd/protocol";
import { CROWD_SETTLE_PATH, crowdSettleBody } from "@/lib/live/crowd/settle";
import { decodeFieldMessage } from "@/lib/live/field/protocol";
import type { Env } from "./object";
import { LIVE_SIGNATURE_HEADER, signBody } from "./sign";

/** A socket's match name, and its seat once its ticket is taken (-1 for a TV). */
interface Attachment {
  name: string;
  seat: number | null;
}

/** A finished match is kept this long for a phone or TV that comes back late, then erased. Tickets must expire sooner. */
const KEEP_MS = 60 * 60 * 1000;
/** How long before the main app is told again after a call that failed. */
const TELL_AGAIN_MS = 30_000;

/** A finished match's errand: tell the main app, then erase everything at `until`. */
interface Ending {
  until: number;
  told: boolean;
}

/** One JSON value a row. */
export class Rows {
  constructor(private readonly sql: SqlStorage) {
    sql.exec("CREATE TABLE IF NOT EXISTS rows (id INTEGER PRIMARY KEY, body TEXT NOT NULL)");
  }
  read<T>(id: number): T | null {
    const row = this.sql.exec("SELECT body FROM rows WHERE id = ?", id).toArray()[0];
    return row ? (JSON.parse(String(row["body"])) as T) : null;
  }
  write(id: number, body: unknown): void {
    this.sql.exec("INSERT OR REPLACE INTO rows (id, body) VALUES (?, ?)", id, JSON.stringify(body));
  }
}

const attached = (ws: WebSocket): Attachment => ws.deserializeAttachment() as Attachment;

export class LiveCrowdMatch extends DurableObject<Env> {
  private readonly rows: Rows;
  private readonly host: CrowdHost;
  private alarmAt: number | null = null;
  private ending: Ending | null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.rows = new Rows(ctx.storage.sql);
    const store: CrowdStore = { load: () => this.rows.read<CrowdRow>(1), save: (row) => this.rows.write(1, row) };
    const present = ctx.getWebSockets().flatMap((ws) => attached(ws).seat ?? []).filter((seat) => seat >= 0);
    this.host = new CrowdHost({ secret: env.LIVE_HMAC_KEY ?? "", store, games: crowdGameFor, present, now: Date.now() });
    this.ending = this.rows.read<Ending>(2);
    void ctx.blockConcurrencyWhile(async () => {
      this.alarmAt = await ctx.storage.getAlarm();
    });
  }

  override async fetch(request: Request): Promise<Response> {
    const [client, server] = Object.values(new WebSocketPair()) as [WebSocket, WebSocket];
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ name: ["room", "gi", "round"].map((k) => new URL(request.url).searchParams.get(k)).join(":"), seat: null } satisfies Attachment);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, data: string | ArrayBuffer): Promise<void> {
    const { name, seat } = attached(ws);
    if (seat === null) return this.hello(ws, name, data);
    if (seat < 0) return ws.close(4400, "watching only");
    const out = this.host.receive(seat, data, Date.now());
    if (out === "flood") return ws.close(4429, "too many messages");
    await this.deliver(out);
  }

  private async hello(ws: WebSocket, name: string, data: unknown): Promise<void> {
    const decoded = decodeFieldMessage(data);
    const admitted = decoded.ok && decoded.msg.m === "hello" ? await this.host.admit(decoded.msg.ticket, name, Date.now()) : { ok: false as const, why: "say hello first" };
    const full = admitted.ok && admitted.seat < 0 && this.sockets((seat) => seat === -1).length >= CROWD_MAX_TVS;
    if (!admitted.ok || full) {
      const why = admitted.ok ? "too many screens" : admitted.why;
      this.send(ws, JSON.stringify({ v: 1, m: "err", why } satisfies CrowdServerMessage));
      return ws.close(4401, why);
    }
    const { seat } = admitted;
    if (seat >= 0)
      for (const old of this.sockets((s) => s === seat)) {
        old.serializeAttachment({ name, seat: null } satisfies Attachment);
        old.close(4000, "replaced");
      }
    ws.serializeAttachment({ name, seat } satisfies Attachment);
    const now = Date.now();
    if (seat >= 0) return this.deliver(this.host.join(seat, now));
    this.send(ws, JSON.stringify(this.host.watch(now)));
    await this.deliver([]);
  }

  webSocketClose(ws: WebSocket): void {
    const { seat } = attached(ws);
    if (seat !== null && seat >= 0) this.host.leave(seat);
  }

  webSocketError(ws: WebSocket): void {
    this.webSocketClose(ws);
  }

  override async alarm(): Promise<void> {
    this.alarmAt = null;
    const now = Date.now();
    if (!this.host.done || !this.ending) return this.deliver(this.host.wake(now));
    if (now >= this.ending.until) return this.ctx.storage.deleteAll();
    if (!this.ending.told && (await this.tell(now))) this.rows.write(2, (this.ending = { ...this.ending, told: true }));
    await this.setAlarm(this.ending.told ? this.ending.until : now + TELL_AGAIN_MS);
  }

  /** The signed call (settle.ts). True once the main app has given its final answer, or when nobody is to be told. */
  private async tell(now: number): Promise<boolean> {
    const row = this.host.finished();
    if (!this.env.APP_SETTLE_URL || !row) return true;
    const body = crowdSettleBody(row, now);
    try {
      const signature = await signBody(body, this.env.LIVE_HMAC_KEY ?? "");
      const response = await fetch(new URL(CROWD_SETTLE_PATH, this.env.APP_SETTLE_URL), { method: "POST", headers: { "content-type": "application/json", [LIVE_SIGNATURE_HEADER]: signature }, body });
      if (!response.ok) console.error("[crowd] the main app did not take a match", { status: response.status, room: row.room, round: row.round });
      return response.ok;
    } catch {
      return false;
    }
  }

  private sockets(which: (seat: number) => boolean): WebSocket[] {
    return this.ctx.getWebSockets().filter((ws) => {
      const { seat } = attached(ws);
      return seat !== null && which(seat);
    });
  }

  private send(ws: WebSocket, text: string): void {
    try {
      ws.send(text);
    } catch {
      // The socket closed meanwhile: the screen comes back and says hello.
    }
  }

  private async deliver(out: readonly CrowdOut[]): Promise<void> {
    for (const { to, msg } of out) {
      const text = JSON.stringify(msg);
      for (const ws of this.sockets((seat) => (to === "all" ? true : to === "tv" ? seat < 0 : seat === to))) this.send(ws, text);
    }
    const now = Date.now();
    if (this.host.done) {
      if (this.ending) return;
      // Just over. The alarm does the telling, so a restart now loses nothing.
      this.rows.write(2, (this.ending = { until: now + KEEP_MS, told: false }));
      return this.setAlarm(now);
    }
    // Each setAlarm is a row written, and while anybody speaks the wake only moves later, so the one already set does.
    const wake = this.host.nextWake(now);
    if (wake !== null && (this.alarmAt === null || this.alarmAt > wake)) await this.setAlarm(wake);
  }

  private async setAlarm(at: number): Promise<void> {
    this.alarmAt = at;
    await this.ctx.storage.setAlarm(at);
  }
}
