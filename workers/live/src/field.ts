/**
 * One live match's Durable Object (docs/live/server-plan.md 2.1), beside Wave 0's room object (object.ts) in this Worker.
 * Cloudflare plumbing only: sockets on the WebSocket Hibernation API, small SQLite rows (store.ts), one alarm, and the
 * signed call that tells the main app the match is over. Everything that decides anything is FieldHost (src/lib/live/field/host.ts), which
 * the checks run in Bun.
 *
 * It keeps Cloudflare's cost rules (pricing and lifecycle pages, read 24 Dec 2026): `ctx.acceptWebSocket`, never
 * `ws.accept()`, and no `setTimeout` or `setInterval`, so nothing is billed for duration between two messages.
 */
import { DurableObject } from "cloudflare:workers";
import { FIELD_WATCHERS, FieldHost, fieldMatchName, type FieldOut } from "@/lib/live/field/host";
import { decodeFieldMessage, type FieldServerMessage } from "@/lib/live/field/protocol";
import { FieldRows } from "@/lib/live/field/rows";
import { settleBody } from "@/lib/live/field/settle";
import { newErrand, settleUrl, tellApp, type Errand } from "@/lib/live/match/tell";
import type { Env } from "./object";
import { FULL, HELLO_MS, Sockets } from "./sockets";
import { SqlRows } from "./store";

/** Two players and whoever may watch them, at most. */
const MOST_WATCHERS = 16;

export class LiveFieldMatch extends DurableObject<Env> {
  private readonly rows: SqlRows;
  private readonly host: FieldHost;
  private readonly sockets: Sockets;
  private alarmAt: number | null = null;
  private errand: Errand | null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.sockets = new Sockets(ctx);
    this.rows = new SqlRows(ctx.storage.sql, "field");
    this.host = new FieldHost({ secret: env.LIVE_HMAC_KEY ?? "", store: new FieldRows(this.rows), ...this.sockets.seated(), now: Date.now() });
    this.errand = this.rows.errand();
    void ctx.blockConcurrencyWhile(async () => {
      this.alarmAt = await ctx.storage.getAlarm();
    });
  }

  override async fetch(request: Request): Promise<Response> {
    const query = new URL(request.url).searchParams;
    const client = this.sockets.open(fieldMatchName(query.get("room") ?? "", query.get("gi") ?? "", query.get("round") ?? ""), Date.now());
    if (!client) return FULL();
    await this.alarmBy(Date.now() + HELLO_MS);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, data: string | ArrayBuffer): Promise<void> {
    const { name, seat } = this.sockets.at(ws);
    if (seat === null) return this.hello(ws, name, data);
    // Someone watching has nothing to say.
    if (seat === FIELD_WATCHERS) return ws.close(4400, "watching only");
    const now = Date.now();
    const out = this.host.receive(seat, data, now);
    if (out === "flood") return ws.close(4429, "too many messages");
    this.sockets.heard(ws, this.host.heardAt(seat));
    await this.deliver(out);
  }

  private async hello(ws: WebSocket, name: string, data: unknown): Promise<void> {
    const decoded = decodeFieldMessage(data);
    const admitted = decoded.ok && decoded.msg.m === "hello" ? await this.host.admit(decoded.msg.ticket, name, Date.now()) : { ok: false as const, why: "say hello first" };
    const full = admitted.ok && admitted.seat === FIELD_WATCHERS && this.sockets.of(FIELD_WATCHERS).length >= MOST_WATCHERS;
    if (!admitted.ok || full) {
      const why = admitted.ok ? "too many screens" : admitted.why;
      this.send(ws, { v: 1, m: "err", why });
      return ws.close(4401, why);
    }
    const c = decoded.ok ? decoded.msg.c : 0;
    const { seat } = admitted;
    const now = Date.now();
    if (seat !== FIELD_WATCHERS && !this.sockets.mayJoin(seat, now)) return ws.close(4429, "too many tries");
    this.sockets.seat(ws, name, seat, now);
    if (seat === FIELD_WATCHERS) return this.send(ws, this.host.watch(c, now));
    await this.deliver(this.host.join(seat, c, now));
  }

  webSocketClose(ws: WebSocket): void {
    const { seat } = this.sockets.at(ws);
    this.sockets.closed(ws);
    if (seat !== null) this.host.leave(seat);
  }

  webSocketError(ws: WebSocket): void {
    this.webSocketClose(ws);
  }

  override async alarm(): Promise<void> {
    this.alarmAt = null;
    const now = Date.now();
    this.sockets.sweep(now);
    if (!this.host.done || !this.errand) return this.deliver(this.host.wake(now));
    if (now >= this.errand.next) {
      if (this.errand.told) return this.ctx.storage.deleteAll();
      const settlement = this.host.settlement()!;
      const { room, gi, round, record } = settlement;
      this.errand = await tellApp(this.errand, {
        url: settleUrl(this.env.APP_SETTLE_URL), secret: this.env.LIVE_HMAC_KEY ?? "", match: fieldMatchName(room, gi, round), record, body: settleBody(settlement, now), now: Date.now,
      });
      this.rows.saveErrand(this.errand);
      if (this.errand.told) this.sendAll(this.host.told(this.errand.told));
    }
    await this.alarmBy(this.errand.next);
  }

  /** Something is due then: the alarm is brought forward if it stands later. */
  private async alarmBy(at: number | null): Promise<void> {
    const due = Math.min(at ?? Infinity, this.sockets.nextSweep() ?? Infinity);
    if (due === Infinity || (this.alarmAt !== null && this.alarmAt <= due)) return;
    this.alarmAt = due;
    await this.ctx.storage.setAlarm(due);
  }

  private send(ws: WebSocket, msg: FieldServerMessage): void {
    this.sockets.send(ws, JSON.stringify(msg));
  }

  private sendAll(out: readonly FieldOut[]): void {
    for (const { seat, msg } of out) for (const ws of this.sockets.of(seat)) this.send(ws, msg);
  }

  private async deliver(out: readonly FieldOut[]): Promise<void> {
    this.sendAll(out);
    if (this.host.done && !this.errand) {
      // Just over. The alarm does the telling, so a restart now loses nothing.
      this.rows.saveErrand((this.errand = newErrand(Date.now())));
      return this.alarmBy(this.errand.next);
    }
    // Each setAlarm is a row written. While players speak the wake only moves later, so the one already set does: it looks
    // again when it comes (about every ten seconds).
    await this.alarmBy(this.errand ? this.errand.next : this.host.nextWake());
  }
}
