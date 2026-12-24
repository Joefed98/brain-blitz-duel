/**
 * Try the shared-field prototype by hand (live server stage 1, docs/live/server-plan.md section 5). A tool on your own
 * machine, not part of the app and not a check: it runs the same server code (FieldHost) in Bun and serves one plain page.
 *
 *   bun scripts/live-rally-play.ts            then open the address it prints on two phones on the same Wi-Fi
 *   …/?bot=1                                  against a scripted player
 *   …/?lag=80                                 adds that round trip, ms, to this phone's line (…/?bot=1&lag=80 against the scripted player)
 */
import { networkInterfaces } from "node:os";
import { join } from "node:path";
import type { ServerWebSocket } from "bun";
import { FieldHost, fieldMatchName, type FieldOut } from "../src/lib/live/field/host";
import { FIELD_SEND_MS, type FieldClientMessage } from "../src/lib/live/field/protocol";
import { MemoryRow, ScriptedPlayer, SIM_ROOM, SIM_SECRET, simTicket } from "./live-field-sim";

type Socket = ServerWebSocket<{ id: string; bot: boolean }>;

/** One match: who sits where, by the page's own id, so a page that reconnects gets its seat back. */
class Table {
  readonly host = new FieldHost(SIM_SECRET, new MemoryRow());
  readonly ids: string[] = [];
  private readonly sockets: (Socket | null)[] = [null, null];
  private bot: ScriptedPlayer | null = null;
  private readonly seed = Math.floor(Math.random() * 2 ** 31);
  private readonly timers: ReturnType<typeof setInterval>[];

  constructor(readonly forBot: boolean) {
    this.timers = [setInterval(() => this.deliver(this.host.wake(Date.now())), 200)];
  }

  async sit(ws: Socket): Promise<void> {
    const { id, bot } = ws.data;
    if (!this.ids.includes(id)) this.ids.push(id);
    const seat = this.ids.indexOf(id);
    this.sockets[seat] = ws;
    await this.join(seat);
    if (bot && !this.bot) {
      const player = (this.bot = new ScriptedPlayer(this.seed, { speed: 9, error: 58 }));
      this.ids.push("bot");
      this.timers.push(setInterval(() => player.frame(Date.now()), 1000 / 60), setInterval(() => this.hear(1, player.phone.outgoing(Date.now())), FIELD_SEND_MS));
      await this.join(1);
    }
  }

  private async join(seat: number): Promise<void> {
    const admitted = await this.host.admit(await simTicket({ seat: seat + 1, seed: this.seed }), fieldMatchName(SIM_ROOM, 0, 1), Date.now());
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

const tables: Table[] = [];
const at = new WeakMap<Socket, Table>();
const build = await Bun.build({ entrypoints: [join(import.meta.dir, "live-rally-play.client.ts")], target: "browser" });
if (!build.success) throw new AggregateError(build.logs, "the page did not build");
const client = await build.outputs[0]!.text();
const page = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no"><title>Rally live prototype</title>
<style>html,body{margin:0;height:100%;background:#0d1020;color:#fff;font:600 16px system-ui;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none}canvas{display:block;margin:0 auto}</style><canvas></canvas><script type="module" src="/client.js"></script></html>`;

const server = Bun.serve<{ id: string; bot: boolean }, never>({
  port: Number(process.env["PORT"] ?? 4180),
  hostname: "0.0.0.0",
  fetch(req, srv) {
    const url = new URL(req.url);
    if (url.pathname === "/ws") return srv.upgrade(req, { data: { id: url.searchParams.get("id") ?? "", bot: url.searchParams.has("bot") } }) ? undefined : new Response("expected a WebSocket", { status: 426 });
    if (url.pathname === "/client.js") return new Response(client, { headers: { "content-type": "text/javascript" } });
    return new Response(page, { headers: { "content-type": "text/html" } });
  },
  websocket: {
    open(ws) {
      let table = tables.find((t) => t.ids.includes(ws.data.id));
      if (!table) table = ws.data.bot ? undefined : tables.find((t) => !t.forBot && !t.host.done && t.ids.length < 2);
      if (!table) tables.push((table = new Table(ws.data.bot)));
      at.set(ws, table);
      void table.sit(ws);
    },
    message(ws, data) {
      const table = at.get(ws);
      if (table) table.hear(table.ids.indexOf(ws.data.id), String(data));
    },
    close: (ws) => at.get(ws)?.leave(ws),
  },
});
const lan = Object.values(networkInterfaces()).flat().filter((n) => n?.family === "IPv4" && !n.internal).map((n) => `http://${n!.address}:${server.port}/`);
console.log(["Rally live prototype. On this machine:", `  http://localhost:${server.port}/?bot=1`, "On two phones on the same Wi-Fi:", ...lan.map((l) => `  ${l}`)].join("\n"));
