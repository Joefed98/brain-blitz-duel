/**
 * Try a live game by hand on your own machine: the same server code (FieldHost) in Bun and one plain page. A tool for the
 * game sessions' own play scripts (scripts/live-rally-play.ts is the example), not part of the app and not a check.
 *
 *   serveFieldPlay({ title, game, client: "scripts/live-<game>-play.client.ts", bot: (seed) => new MyBot(seed), page });
 *
 * The page's script calls `connectFieldPlay` (live-play-client.ts). Two phones on the same Wi-Fi open the printed address;
 * `?bot=1` plays the bot; `?lag=80` adds that round trip, ms, to that phone's line.
 *
 * With `LIVE_AT=https://test.joulz.uk` (or `https://joulz.uk`) the match is played on that copy's live server instead. The test copy
 * has these same pages at test.joulz.uk/test-live, which need no machine of yours (docs/live/go-live.md, the two-phone test). Here
 * this machine only hands each phone the page and a ticket for a made-up room, and the phones talk to that server themselves.
 */
import { networkInterfaces } from "node:os";
import { resolve } from "node:path";
import type { ServerWebSocket } from "bun";
import { FIELD_SETUP, type AnyFieldGame, type FieldGame } from "../src/lib/live/field/game";
import { FieldHost, fieldMatchName, type FieldOut } from "../src/lib/live/field/host";
import type { FieldClientMessage } from "../src/lib/live/field/protocol";
import { askServer, copyAt, liveSecret, RealScreen, stop } from "./live-real";
import { signLiveTicket } from "../src/lib/live/match/ticket";
import { LIVE_RULES } from "../src/lib/live/match/rules";
import { MemoryRow, SIM_ROOM, SIM_SECRET, simTicket, type SimBot } from "./live-field-sim";

export interface FieldPlay<S extends { tick: number }> {
  title: string;
  game: FieldGame<S>;
  /** The page's script. */
  client: string;
  bot?: (seed: number) => SimBot<S>;
  /** Handed to the page as `fieldPlayData()` (a tuning, say). */
  data?: unknown;
  /** Play every match as a decider. */
  decider?: boolean;
  /** Play every match as a ranked or knockout one (FieldSetup's mustWin). */
  mustWin?: boolean;
}

/** `--name=12` options as numbers; an unknown name, or one that isn't a number, stops the script with the list. */
export function playOptions<K extends string>(allowed: Record<K, string>): Partial<Record<K, number>> {
  const out: Partial<Record<K, number>> = {};
  for (const arg of process.argv.slice(2)) {
    const [, name, value] = /^--([a-z-]+)(?:=(-?\d+(?:\.\d+)?))?$/.exec(arg) ?? [];
    if (!name || !(name in allowed)) {
      console.error([`Unknown option ${arg}. The options:`, ...Object.entries<string>(allowed).map(([k, help]) => `  --${k}=…  ${help}`)].join("\n"));
      process.exit(1);
    }
    out[name as K] = value === undefined ? 1 : Number(value);
  }
  return out;
}

type Socket = ServerWebSocket<{ id: string; bot: boolean }>;

/** One match: who sits where, by the page's own id, so a page that reconnects gets its seat back. */
class Table<S extends { tick: number }> {
  readonly host: FieldHost;
  readonly ids: string[] = [];
  private readonly sockets: (Socket | null)[] = [null, null];
  private bot: SimBot<S> | null = null;
  private readonly seed = Math.floor(Math.random() * 2 ** 31);
  private readonly timers: ReturnType<typeof setInterval>[];

  constructor(private readonly play: FieldPlay<S>, readonly forBot: boolean) {
    this.host = new FieldHost({ secret: SIM_SECRET, store: new MemoryRow(), games: () => play.game as unknown as AnyFieldGame });
    this.timers = [setInterval(() => (this.host.nextWake() ?? Infinity) <= Date.now() && this.deliver(this.host.wake(Date.now())), 200)];
  }

  async sit(ws: Socket): Promise<void> {
    const { id, bot } = ws.data;
    if (!this.ids.includes(id)) this.ids.push(id);
    const seat = this.ids.indexOf(id);
    this.sockets[seat] = ws;
    await this.join(seat);
    if (bot && !this.bot && this.play.bot) {
      const player = (this.bot = this.play.bot(this.seed));
      this.ids.push("bot");
      this.timers.push(setInterval(() => this.hear(1, player.frame(Date.now(), 1000 / 60) ?? null), 1000 / 60), setInterval(() => this.hear(1, player.phone.outgoing(Date.now())), 25));
      await this.join(1);
    }
  }

  private async join(seat: number): Promise<void> {
    const { game, decider = false, mustWin = false } = this.play;
    const ticket = await simTicket({ seat: seat + 1, seed: this.seed, type: game.id, rev: game.rev, level: FIELD_SETUP.level, field: { decider, ranked: false, slots: [1, 2], ...(mustWin ? { mustWin } : {}) } });
    const admitted = await this.host.admit(ticket, fieldMatchName(SIM_ROOM, 0, 1), Date.now());
    if (admitted.ok) this.deliver(this.host.join(seat, 0, Date.now()));
  }

  hear(seat: number, msg: FieldClientMessage | string | null): void {
    if (!msg) return;
    const out = this.host.receive(seat, typeof msg === "string" ? msg : JSON.stringify(msg), Date.now());
    if (out !== "flood") this.deliver(out);
  }

  leave(ws: Socket): void {
    const seat = this.sockets.indexOf(ws);
    if (seat < 0) return;
    this.sockets[seat] = null;
    this.host.leave(seat);
  }

  private deliver(out: readonly FieldOut[]): void {
    for (const { seat, msg } of out) {
      const raw = JSON.stringify(msg);
      if (seat === 1 && this.bot) this.hear(1, this.bot.phone.receive(raw, Date.now()));
      else this.sockets[seat]?.send(raw);
    }
    if (this.host.done) this.timers.forEach(clearInterval);
  }
}

/** Matches on a real live server: the pages by twos, each with its ticket. */
function realTables<S extends { tick: number }>(play: FieldPlay<S>, at: string, secret: string): (id: string, bot: boolean) => Promise<{ url: string; ticket: string }> {
  const tables: { ids: string[]; room: string; seed: number }[] = [];
  return async (id, bot) => {
    let table = tables.find((t) => t.ids.includes(id)) ?? (bot ? undefined : tables.find((t) => t.ids.length < 2));
    if (!table) tables.push((table = { ids: [], room: crypto.randomUUID(), seed: Math.floor(Math.random() * 2 ** 31) }));
    const { ids, room, seed } = table;
    const now = Date.now();
    const url = `${at.replace(/^http/, "ws")}/live/field/ws?room=${room}&gi=0&round=1`;
    const ticket = (seat: number): Promise<string> =>
      signLiveTicket({ room, gi: 0, round: 1, seat: seat + 1, role: "player", type: play.game.id, seed, rev: play.game.rev, level: FIELD_SETUP.level, t0: 0, dark: false, quiet: 1000, exp: now + 15 * 60_000, field: { decider: false, ranked: false, slots: [1, 2], rules: LIVE_RULES } }, secret);
    if (!ids.includes(id)) {
      ids.push(id);
      if (bot && play.bot) {
        ids.push("bot");
        const player = play.bot(seed);
        const screen = new RealScreen(url, await ticket(1), player.phone as never, (t, dt) => player.frame(t, dt));
        setTimeout(() => screen.stop(), 15 * 60_000);
      }
    }
    return { url, ticket: await ticket(ids.indexOf(id)) };
  };
}

export async function serveFieldPlay<S extends { tick: number }>(play: FieldPlay<S>): Promise<void> {
  const copy = process.env["LIVE_AT"] ? copyAt(process.env["LIVE_AT"]) : null;
  const real = copy?.at;
  if (copy) console.log(`POINTED AT: ${copy.what}, ${copy.at}`);
  if (real && process.argv.length > 2) stop("The live server plays by its own numbers: leave the options out with LIVE_AT.");
  const why = real ? await askServer(real, "field") : null;
  if (why) stop(why);
  const seatAt = real ? realTables(play, real, liveSecret(real)) : null;
  const tables: Table<S>[] = [];
  const at = new WeakMap<Socket, Table<S>>();
  const build = await Bun.build({ entrypoints: [resolve(play.client)], target: "browser" });
  if (!build.success) throw new AggregateError(build.logs, "the page did not build");
  const client = await build.outputs[0]!.text();
  const data = JSON.stringify(play.data ?? null).replaceAll("<", "\\u003c");
  const page = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no"><title>${play.title}</title>
<style>html,body{margin:0;height:100%;background:#0d1020;color:#fff;font:600 16px system-ui;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none}canvas{display:block;margin:0 auto}</style><canvas${real ? " data-real" : ""}></canvas><script type="application/json" id="data">${data}</script><script type="module" src="/client.js"></script></html>`;
  const server = Bun.serve<{ id: string; bot: boolean }, never>({
    port: Number(process.env["PORT"] ?? 4180),
    hostname: "0.0.0.0",
    async fetch(req, srv) {
      const url = new URL(req.url);
      if (seatAt && url.pathname === "/seat") return Response.json(await seatAt(url.searchParams.get("id") ?? "", url.searchParams.has("bot")), { headers: { "cache-control": "no-store" } });
      if (url.pathname === "/ws") return srv.upgrade(req, { data: { id: url.searchParams.get("id") ?? "", bot: url.searchParams.has("bot") } }) ? undefined : new Response("expected a WebSocket", { status: 426 });
      if (url.pathname === "/client.js") return new Response(client, { headers: { "content-type": "text/javascript", "cache-control": "no-store" } });
      return new Response(page, { headers: { "content-type": "text/html", "cache-control": "no-store" } });
    },
    websocket: {
      open(ws) {
        let table = tables.find((t) => t.ids.includes(ws.data.id));
        if (!table) table = ws.data.bot ? undefined : tables.find((t) => !t.forBot && !t.host.done && t.ids.length < 2);
        if (!table) tables.push((table = new Table(play, ws.data.bot)));
        at.set(ws, table);
        void table.sit(ws);
      },
      message(ws, raw) {
        const table = at.get(ws);
        if (table) table.hear(table.ids.indexOf(ws.data.id), String(raw));
      },
      close: (ws) => at.get(ws)?.leave(ws),
    },
  });
  const lan = Object.values(networkInterfaces()).flat().filter((n) => n?.family === "IPv4" && !n.internal).map((n) => `  http://${n!.address}:${server.port}/`);
  if (real) return console.log(`${play.title}, on the live server at ${real}. This machine only hands out the page, at http://localhost:${server.port}/\nThe next step in docs/live/go-live.md gives the phones an address for it.`);
  console.log([`${play.title}. On two phones on the same Wi-Fi:`, ...lan, ...(play.bot ? ["On this machine, against a scripted player:", `  http://localhost:${server.port}/?bot=1`] : [])].join("\n"));
}
