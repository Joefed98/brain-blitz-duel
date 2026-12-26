/**
 * The Durable Objects for a whole room: its shared field (docs/live/server-plan.md section 12), one a match, beside the
 * two-seat one (field.ts); and its show channel (section 13, at the end), one a room. Cloudflare plumbing only: hibernating sockets, two SQLite rows, one alarm, and the signed call to the main
 * app. Everything that decides anything is CrowdHost (src/lib/live/crowd/host.ts), which the checks run in Bun. It keeps
 * the same cost rules: `ctx.acceptWebSocket`, and no timers.
 */
import { DurableObject } from "cloudflare:workers";
import { crowdGameFor } from "@/lib/live/crowd/games";
import { CrowdHost, type CrowdOut, type CrowdRow, type CrowdStore } from "@/lib/live/crowd/host";
import { CROWD_MAX_TVS, type CrowdServerMessage } from "@/lib/live/crowd/protocol";
import { CROWD_SETTLE_PATH, crowdSettleBody } from "@/lib/live/crowd/settle";
import { decodeFieldMessage } from "@/lib/live/field/protocol";
import { ENDED, PING, PONG, readShowClient, REFUSED, ShowHost, SILENT_MS, verifyShowTicket, type ShowOut, type ShowScreen } from "@/lib/live/show/host";
import type { ShowAnswer, ShowRace, ShowServerMessage } from "@/lib/live/show/protocol";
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
/** How often the show channel is told how a match stands; and while no TV is watching the room. */
const SHOW_EVERY_MS = 1_000;
const SHOW_UNWATCHED_MS = 10_000;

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
  /** When the room's show channel is next told how the match stands, and the marks it was last told. */
  private showAt = 0;
  private showMarks = "";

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
    this.show(now);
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

  /** Tells the room's show channel how the match stands: once a second, at each finish and at the end. Rarely while no TV is there. */
  private show(now: number): void {
    if (this.env.LIVE_SHOW !== "on" || this.ending) return;
    const at = this.host.standing();
    const row = this.host.room;
    if (!at || !row) return;
    const marks = `${at.marks.join()}${this.host.done ? "!" : ""}`;
    if (now < this.showAt && marks === this.showMarks) return;
    this.showAt = now + SHOW_EVERY_MS;
    this.showMarks = marks;
    const { round, seats, points, places } = at;
    const stub = this.env.LIVE_SHOW_ROOM.get(this.env.LIVE_SHOW_ROOM.idFromName(row)) as unknown as { race(race: ShowRace): Promise<boolean> };
    this.ctx.waitUntil(
      stub.race({ round, seats, points, places, marks: at.marks, over: !!this.host.done }).then(
        (watched) => {
          if (!watched) this.showAt = Math.max(this.showAt, now + SHOW_UNWATCHED_MS);
        },
        () => undefined,
      ),
    );
  }

  private async setAlarm(at: number): Promise<void> {
    this.alarmAt = at;
    await this.ctx.storage.setAlarm(at);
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
    const { role, slot, code } = ticket;
    if (role === "tv" && this.sockets((s) => s.role === "tv").length >= SHOW_MAX_TVS) return ws.close(REFUSED, "too many screens");
    // A phone that came back before its old line was known to be dead.
    if (role === "phone") for (const old of this.sockets((s) => s.role === "phone" && s.slot === slot)) await this.gone(old, 4000, "replaced");
    const screen: ShowScreen = { id: crypto.randomUUID(), role, slot, code, sound: role === "tv" && msg.sound === true };
    ws.serializeAttachment({ ...showing(ws), screen } satisfies ShowAttachment);
    await this.deliver(this.host!.join(screen));
  }

  /** From the room's match object: how it stands. Says whether a TV is watching. */
  async race(race: ShowRace): Promise<boolean> {
    if (!this.host?.asking()) return false;
    await this.deliver(this.host.race(race));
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
      if (msg.m === "end") for (const ws of this.sockets((s) => s.role === "tv")) await this.gone(ws, ENDED, "the code opens no room");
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
    if (next === null) return;
    const at = Math.max(now + 10, Math.min(next, ...this.sockets((s) => s.role === "tv").map((ws) => this.heardAt(ws) + SILENT_MS)));
    if (this.alarmAt !== null && this.alarmAt <= at && this.alarmAt > now) return;
    this.alarmAt = at;
    await this.ctx.storage.setAlarm(at);
  }
}
