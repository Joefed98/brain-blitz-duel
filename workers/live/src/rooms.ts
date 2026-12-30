/**
 * The Durable Objects for a whole room: its shared field (docs/live/server-plan.md section 12), one a match, beside the
 * two-seat one (field.ts); and its show channel (section 13, at the end), one a room. Cloudflare plumbing only: hibernating sockets, small SQLite rows (store.ts), one alarm, and
 * the signed call to the main app. Everything that decides anything is CrowdHost (src/lib/live/crowd/host.ts), which the checks run in Bun. It keeps
 * the same cost rules: `ctx.acceptWebSocket`, and no timers.
 */
import { DurableObject } from "cloudflare:workers";
import { crowdGameFor } from "@/lib/live/crowd/games";
import { CrowdHost, CrowdRows, type CrowdOut } from "@/lib/live/crowd/host";
import { CROWD_MAX_TVS, type CrowdServerMessage } from "@/lib/live/crowd/protocol";
import { CROWD_SETTLE_PATH, crowdSettleBody } from "@/lib/live/crowd/settle";
import { decodeFieldMessage } from "@/lib/live/field/protocol";
import { ENDED, PING, PONG, readShowClient, REFUSED, REPLACED, ShowHost, SILENT_MS, verifyShowTicket, type ShowOut, type ShowScreen } from "@/lib/live/show/host";
import type { ShowAnswer, ShowRace, ShowServerMessage } from "@/lib/live/show/protocol";
import { newErrand, settleUrl, tellApp, type Errand } from "@/lib/live/match/tell";
import type { Env } from "./object";
import { LIVE_SIGNATURE_HEADER, signBody } from "./sign";
import { FULL, HELLO_MS, Sockets } from "./sockets";
import { SqlRows } from "./store";

/** How often the show channel is told how a match stands; and while no TV is watching the room. */
const SHOW_EVERY_MS = 1_000;
const SHOW_UNWATCHED_MS = 10_000;

export class LiveCrowdMatch extends DurableObject<Env> {
  private readonly rows: SqlRows;
  private readonly host: CrowdHost;
  private readonly sockets: Sockets;
  private alarmAt: number | null = null;
  private errand: Errand | null;
  /** When the room's show channel is next told how the match stands, and the marks it was last told. */
  private showAt = 0;
  private showMarks = "";

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.sockets = new Sockets(ctx);
    this.rows = new SqlRows(ctx.storage.sql, "rows");
    this.host = new CrowdHost({ secret: env.LIVE_HMAC_KEY ?? "", store: new CrowdRows(this.rows), games: crowdGameFor, ...this.sockets.seated(), now: Date.now() });
    this.errand = this.rows.errand();
    void ctx.blockConcurrencyWhile(async () => {
      this.alarmAt = await ctx.storage.getAlarm();
    });
  }

  override async fetch(request: Request): Promise<Response> {
    const query = new URL(request.url).searchParams;
    const client = this.sockets.open(["room", "gi", "round"].map((k) => query.get(k)).join(":"), Date.now());
    if (!client) return FULL();
    await this.alarmBy(Date.now() + HELLO_MS);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, data: string | ArrayBuffer): Promise<void> {
    const { name, seat } = this.sockets.at(ws);
    if (seat === null) return this.hello(ws, name, data);
    if (seat < 0) return ws.close(4400, "watching only");
    const out = this.host.receive(seat, data, Date.now());
    if (out === "flood") return ws.close(4429, "too many messages");
    this.sockets.heard(ws, this.host.heardAt(seat));
    await this.deliver(out);
  }

  private async hello(ws: WebSocket, name: string, data: unknown): Promise<void> {
    const decoded = decodeFieldMessage(data);
    const admitted = decoded.ok && decoded.msg.m === "hello" ? await this.host.admit(decoded.msg.ticket, name, Date.now()) : { ok: false as const, why: "say hello first" };
    const full = admitted.ok && admitted.seat < 0 && this.sockets.of(-1).length >= CROWD_MAX_TVS;
    if (!admitted.ok || full) {
      const why = admitted.ok ? "too many screens" : admitted.why;
      this.sockets.send(ws, JSON.stringify({ v: 1, m: "err", why } satisfies CrowdServerMessage));
      return ws.close(4401, why);
    }
    const { seat } = admitted;
    const now = Date.now();
    if (seat >= 0 && !this.sockets.mayJoin(seat, now)) return ws.close(4429, "too many tries");
    this.sockets.seat(ws, name, seat, now);
    if (seat >= 0) return this.deliver(this.host.join(seat, now));
    this.sockets.send(ws, JSON.stringify(this.host.watch(now)));
    await this.deliver([]);
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    const { seat } = this.sockets.at(ws);
    this.sockets.closed(ws);
    if (seat !== null && seat >= 0) await this.deliver(this.host.leave(seat, Date.now()));
  }

  webSocketError(ws: WebSocket): Promise<void> {
    return this.webSocketClose(ws);
  }

  override async alarm(): Promise<void> {
    this.alarmAt = null;
    const now = Date.now();
    this.sockets.sweep(now);
    if (!this.host.done || !this.errand) return this.deliver(this.host.wake(now));
    if (now >= this.errand.next) {
      if (this.errand.told) return this.ctx.storage.deleteAll();
      const row = this.host.finished()!;
      this.errand = await tellApp(this.errand, {
        url: settleUrl(this.env.APP_SETTLE_URL, CROWD_SETTLE_PATH), secret: this.env.LIVE_HMAC_KEY ?? "", match: `${row.room}:${row.gi}:${row.round}`, record: row.done!.record, body: crowdSettleBody(row, now), now: Date.now,
      });
      this.rows.saveErrand(this.errand);
      if (this.errand.told) this.sendAll(this.host.told(this.errand.told));
    }
    await this.alarmBy(this.errand.next);
  }

  private async alarmBy(at: number | null): Promise<void> {
    const due = Math.min(at ?? Infinity, this.sockets.nextSweep() ?? Infinity);
    if (due === Infinity || (this.alarmAt !== null && this.alarmAt <= due)) return;
    this.alarmAt = due;
    await this.ctx.storage.setAlarm(due);
  }

  private sendAll(out: readonly CrowdOut[]): void {
    for (const { to, msg } of out) {
      const text = JSON.stringify(msg);
      for (const ws of to === "all" ? this.sockets.everybody() : this.sockets.of(to === "tv" ? -1 : to)) this.sockets.send(ws, text);
    }
  }

  private async deliver(out: readonly CrowdOut[]): Promise<void> {
    this.sendAll(out);
    const now = Date.now();
    this.show(now);
    if (this.host.done && !this.errand) {
      // Just over. The alarm does the telling, so a restart now loses nothing.
      this.rows.saveErrand((this.errand = newErrand(now)));
      return this.alarmBy(now);
    }
    // Each setAlarm is a row written, and while anybody speaks the wake only moves later, so the one already set does.
    await this.alarmBy(this.errand ? this.errand.next : this.host.nextWake(now));
  }

  /** Tells the room's show channel how the match stands: once a second, at each finish and at the end. Rarely while no TV is there. */
  private show(now: number): void {
    if (this.env.LIVE_SHOW !== "on" || this.errand) return;
    const at = this.host.standing();
    const row = this.host.room;
    if (!at || !row) return;
    const marks = `${at.marks.join()}${this.host.done ? "!" : ""}`;
    if (now < this.showAt && marks === this.showMarks) return;
    this.showAt = now + SHOW_EVERY_MS;
    this.showMarks = marks;
    const { gi, tick, round, seats, points, places } = at;
    const stub = this.env.LIVE_SHOW_ROOM.get(this.env.LIVE_SHOW_ROOM.idFromName(row)) as unknown as { race(race: ShowRace): Promise<boolean> };
    this.ctx.waitUntil(
      stub.race({ gi, tick, round, seats, points, places, marks: at.marks, over: !!this.host.done }).then(
        (watched) => {
          if (!watched) this.showAt = Math.max(this.showAt, now + SHOW_UNWATCHED_MS);
        },
        () => undefined,
      ),
    );
  }
}

/** At most this many TVs and phones on one room's show. */
const SHOW_MAX_TVS = 4;
const SHOW_MAX_SCREENS = 24;
/** How long the main app has to answer an ask. */
const ASK_MS = 8_000;
const SHOW_ASK_PATH = "/api/live/show";

/** A show socket: nobody until its ticket is taken. */
interface ShowAttachment {
  room: string;
  /** When it connected. */
  at: number;
  screen: ShowScreen | null;
}

const showing = (ws: WebSocket): ShowAttachment => ws.deserializeAttachment() as ShowAttachment;

/**
 * A room's show channel. ShowHost (src/lib/live/show/host.ts) decides; this holds the sockets and the alarm and makes the
 * signed ask. It stores nothing but the alarm: an object that wakes with sockets open asks the app again.
 */
export class LiveShow extends DurableObject<Env> {
  private host: ShowHost | null = null;
  private asking = false;
  private alarmAt: number | null = null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    // Cloudflare answers these itself: a screen that only listens costs nothing to keep.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(PING, PONG));
    const open = ctx.getWebSockets().map(showing);
    if (open[0]) this.host = this.open(open[0].room, open.flatMap(({ screen }) => screen ?? []));
    void ctx.blockConcurrencyWhile(async () => {
      this.alarmAt = await ctx.storage.getAlarm();
    });
  }

  private open(room: string, present: ShowScreen[] = []): ShowHost {
    return new ShowHost({ room, secret: this.env.LIVE_HMAC_KEY ?? "", present });
  }

  override async fetch(request: Request): Promise<Response> {
    const room = new URL(request.url).searchParams.get("room") ?? "";
    // Full: a socket that never said who it is makes way.
    const open = this.ctx.getWebSockets();
    if (open.length >= SHOW_MAX_SCREENS) for (const ws of open) if (!showing(ws).screen) ws.close(REFUSED, "no ticket");
    if (open.filter((ws) => showing(ws).screen).length >= SHOW_MAX_SCREENS) return new Response("too many screens", { status: 503 });
    this.host ??= this.open(room);
    const [client, server] = Object.values(new WebSocketPair()) as [WebSocket, WebSocket];
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ room, at: Date.now(), screen: null } satisfies ShowAttachment);
    await this.wake(Date.now());
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, data: string | ArrayBuffer): Promise<void> {
    const { room, at, screen } = showing(ws);
    if (!this.host) return ws.close(REFUSED, "no room");
    if (!screen) return this.hello(ws, room, data);
    const out = await this.host.receive(screen.id, data, Date.now());
    if (out === "flood") return ws.close(4429, "too many messages");
    const sound = this.host.soundOf(screen.id);
    if (sound !== null && sound !== screen.sound) ws.serializeAttachment({ room, at, screen: { ...screen, sound } } satisfies ShowAttachment);
    await this.deliver(out);
  }

  private async hello(ws: WebSocket, room: string, data: unknown): Promise<void> {
    const msg = readShowClient(data);
    const ticket = msg?.m === "hello" ? await verifyShowTicket(msg.ticket, room, this.env.LIVE_HMAC_KEY ?? "", Date.now()) : null;
    if (!ticket || msg?.m !== "hello") return ws.close(REFUSED, "no ticket");
    const { role, slot, code, who } = ticket;
    // Somebody else holds that seat now.
    if (!this.host!.seated(ticket)) return ws.close(REFUSED, "not your seat");
    if (role === "tv" && this.sockets((s) => s.role === "tv").length >= SHOW_MAX_TVS) return ws.close(REFUSED, "too many screens");
    // A phone that came back before its old line was known to be dead.
    if (role === "phone") for (const old of this.sockets((s) => s.role === "phone" && s.slot === slot)) await this.gone(old, REPLACED, "replaced");
    const screen: ShowScreen = { id: crypto.randomUUID(), role, slot, code, ...(who === undefined ? {} : { who }), sound: role === "tv" && msg.sound === true };
    ws.serializeAttachment({ ...showing(ws), screen } satisfies ShowAttachment);
    await this.deliver(this.host!.join(screen));
  }

  /** From the room's match object: how it stands. Says whether a TV is watching. */
  async race(race: ShowRace): Promise<boolean> {
    if (!this.host?.asking()) return false;
    await this.deliver(this.host.race(race, Date.now()));
    return true;
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    await this.gone(ws);
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    await this.gone(ws);
  }

  private async gone(ws: WebSocket, code = 1000, why = ""): Promise<void> {
    const before = showing(ws);
    const { screen } = before;
    ws.serializeAttachment({ ...before, screen: null } satisfies ShowAttachment);
    try {
      ws.close(code, why);
    } catch {
      // Closed already.
    }
    if (screen && this.host) await this.deliver(this.host.leave(screen.id));
  }

  override async alarm(): Promise<void> {
    this.alarmAt = null;
    const now = Date.now();
    // A TV pings every ten seconds. One that has gone quiet is gone, whatever its socket says.
    for (const ws of this.sockets((s) => s.role === "tv")) if (now - this.heardAt(ws) >= SILENT_MS) await this.gone(ws, 4408, "gone quiet");
    // And one that never showed a ticket has had its time.
    for (const ws of this.ctx.getWebSockets()) if (!showing(ws).screen && now - showing(ws).at >= HELLO_MS) ws.close(REFUSED, "no ticket");
    await this.deliver(this.host?.held(now) ?? []);
  }

  /** The last ping Cloudflare answered, or when it connected. */
  private heardAt(ws: WebSocket): number {
    return this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() ?? showing(ws).at;
  }

  private sockets(which: (screen: ShowScreen) => boolean): WebSocket[] {
    return this.ctx.getWebSockets().filter((ws) => {
      const { screen } = showing(ws);
      return screen !== null && which(screen);
    });
  }

  private async deliver(out: readonly ShowOut[]): Promise<void> {
    for (const { to, msg } of out) {
      const text = JSON.stringify(msg satisfies ShowServerMessage);
      for (const ws of this.sockets((s) => (to === "tvs" ? s.role === "tv" : to === "phones" ? s.role === "phone" : s.id === to))) {
        try {
          ws.send(text);
        } catch {
          // It closed meanwhile: the screen comes back.
        }
      }
      if (msg.m === "end") for (const ws of this.sockets((s) => s.id === to)) await this.gone(ws, ENDED, "the code opens no room");
    }
    const now = Date.now();
    if (this.host?.wants(now)) this.ctx.waitUntil(this.ask(now));
    await this.wake(now);
  }

  /** One ask at a time; whatever moves meanwhile is asked about by the alarm that follows. */
  private async ask(now: number): Promise<void> {
    const host = this.host;
    const asking = host?.asking();
    const room = this.ctx.getWebSockets().map(showing)[0]?.room;
    if (this.asking || !host || !asking || !room) return;
    this.asking = true;
    host.asked(now);
    let answer: ShowAnswer | null = null;
    try {
      const body = JSON.stringify({ v: 1, kind: "show", at: now, room, ...asking });
      const signature = await signBody(body, this.env.LIVE_HMAC_KEY ?? "");
      const response = await fetch(new URL(SHOW_ASK_PATH, this.env.APP_SETTLE_URL), { method: "POST", headers: { "content-type": "application/json", [LIVE_SIGNATURE_HEADER]: signature }, body, signal: AbortSignal.timeout(ASK_MS) });
      if (response.ok) answer = (await response.json()) as ShowAnswer;
      else console.error("[show] the main app gave no answer", { status: response.status });
    } catch {
      // Asked again soon.
    } finally {
      this.asking = false;
    }
    const out = host.answered(answer, Date.now());
    // The TVs ask for themselves while the app won't answer here, and come back to see.
    if (host.stuck) for (const ws of this.sockets((s) => s.role === "tv")) await this.gone(ws, 1013, "no answer from the app");
    await this.deliver(out);
  }

  /** The next ask, or the next look at whether the TVs are still there. */
  private async wake(now: number): Promise<void> {
    if (this.asking) return;
    const next = this.host?.nextWake() ?? null;
    const quiet = this.ctx.getWebSockets().flatMap((ws) => {
      const { screen, at } = showing(ws);
      return screen ? (screen.role === "tv" ? [this.heardAt(ws) + SILENT_MS] : []) : at + HELLO_MS > now ? [at + HELLO_MS] : [];
    });
    if (next === null && !quiet.length) return;
    const at = Math.max(now + 10, Math.min(next ?? Infinity, ...quiet));
    if (this.alarmAt !== null && this.alarmAt <= at && this.alarmAt > now) return;
    this.alarmAt = at;
    await this.ctx.storage.setAlarm(at);
  }
}
