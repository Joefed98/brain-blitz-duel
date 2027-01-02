/**
 * live-field-worker-check (live server stage 1, docs/live/server-plan.md): live games in the live Worker
 * (workers/live/), in Cloudflare's own runtime, workerd, under `wrangler dev` (`bunx wrangler@4.153.0`, so bun.lock is unchanged), with a real
 * Durable Object on local SQLite. Nothing is deployed and nothing is created on Cloudflare.
 *
 *  1. As configured the Worker is off: every match is refused.
 *  2. Switched on: the routes, and tickets that are missing, forged, expired or for another match.
 *  3. Two scripted players play Rally live in real time over real WebSockets; partway the server is stopped and started
 *     again on the same storage and one player's socket is replaced. Both are told one identical record; it is the row
 *     the object stored; and it replays to its result, unflagged.
 *  4. Someone else in the room watches it. Beside it, a match both players go quiet in, which its alarm ends.
 *  5. The main app (here a local stand-in) is told of each match once, signed, with the stored record; and told again half a
 *     minute later when it could not answer.
 *
 *   bun scripts/live-field-worker-check.ts
 */
import { Database } from "bun:sqlite";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { FieldRow } from "../src/lib/live/field/host";
import type { FieldClientMessage, FieldServerMessage } from "../src/lib/live/field/protocol";
import { replayFieldRecord } from "../src/lib/live/field/record";
import { LIVE_SETTLE_PATH, readSettleBody, type FieldSettleBody } from "../src/lib/live/field/settle";
import { bodySigned, LIVE_SIGNATURE_HEADER } from "../src/lib/live/match/sign";
import { FIELD_SETUP } from "../src/lib/live/field/game";
import { FieldPhone } from "../src/lib/live/field/phone";
import { rallyLiveGame } from "../src/lib/live/games/rally/game";
import { SIM_ROOM, SIM_SECRET, simTicket } from "./live-field-sim";
import { RallyBot } from "./live-rally-bot";

const WRANGLER = "wrangler@4.153.0";
const SEED = 77;
const failures: string[] = [];
let passes = 0;
const check = (ok: boolean, message: string) => {
  if (ok) passes++;
  else failures.push(message);
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const until = async (ok: () => boolean, ms: number): Promise<boolean> => {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(20)) if (ok()) return true;
  return ok();
};

/** The main app's address, standing in for it. It fails the first call for round 2. */
const told: { at: number; signed: boolean; body: FieldSettleBody | null; status: number }[] = [];
const app = Bun.serve({
  hostname: "127.0.0.1",
  port: 0,
  async fetch(req) {
    const raw = await req.text();
    const body = new URL(req.url).pathname === LIVE_SETTLE_PATH ? readSettleBody(raw) : null;
    const status = body?.round === 2 && !told.some((t) => t.body?.round === 2) ? 500 : 200;
    told.push({ at: Date.now(), signed: await bodySigned(raw, req.headers.get(LIVE_SIGNATURE_HEADER) ?? "", SIM_SECRET), body, status });
    return new Response(null, { status });
  },
});

const port = 19_600 + Math.floor(Math.random() * 300);
const base = `http://127.0.0.1:${port}/live/field`;
const persist = mkdtempSync(join(tmpdir(), "live-field-worker-check-"));
let worker: ChildProcess | null = null;
let log = "";

async function startWorker(vars: string[]): Promise<void> {
  const child = spawn("bunx", [WRANGLER, "dev", "--config", "wrangler.jsonc", "--ip", "127.0.0.1", "--port", String(port), "--persist-to", persist, "--log-level", "warn", ...vars.flatMap((v) => ["--var", v])], {
    cwd: join(import.meta.dir, "..", "workers", "live"), detached: true, stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, WRANGLER_SEND_METRICS: "false", CI: "1", NO_COLOR: "1" },
  });
  child.stdout?.on("data", (d) => (log += String(d)));
  child.stderr?.on("data", (d) => (log += String(d)));
  worker = child;
  for (const end = Date.now() + 90_000; Date.now() < end && child.exitCode === null; await sleep(150)) {
    if ((await fetch(`${base}/supported`).catch(() => null))?.ok) return;
  }
  throw new Error(`wrangler dev did not start:\n${log.slice(-3000)}`);
}

async function stopWorker(): Promise<void> {
  const pid = worker?.pid;
  worker = null;
  if (!pid) return;
  for (const signal of ["SIGTERM", "SIGKILL"] as const) {
    try {
      process.kill(-pid, signal);
    } catch {
      return;
    }
    for (const end = Date.now() + 5_000; Date.now() < end; await sleep(100)) if (!(await fetch(`${base}/supported`).catch(() => null))) return;
  }
}

/** A socket that keeps what it was sent. */
class Line {
  readonly got: FieldServerMessage[] = [];
  code: number | null = null;
  readonly ws: WebSocket;
  constructor(query: string, private readonly onMessage?: (raw: string) => void) {
    this.ws = new WebSocket(`${base.replace("http", "ws")}/ws?${query}`);
    this.ws.onmessage = (e) => {
      this.got.push(JSON.parse(String(e.data)) as FieldServerMessage);
      this.onMessage?.(String(e.data));
    };
    this.ws.onclose = (e) => (this.code = e.code);
  }
  get open(): boolean {
    return this.ws.readyState === WebSocket.OPEN;
  }
  send(msg: FieldClientMessage | null): void {
    if (msg && this.open) this.ws.send(JSON.stringify(msg));
  }
}
const match = (round: number): string => `room=${SIM_ROOM}&gi=0&round=${round}`;

/** A scripted player at a real socket, coming back whenever the line drops. */
class LivePlayer {
  readonly player: RallyBot;
  joins = 0;
  line!: Line;
  private ticket = "";
  private timers: ReturnType<typeof setInterval>[] = [];
  constructor(readonly seat: number, seed: number, speed: number, private readonly skew: number) {
    this.player = new RallyBot(seed, { speed, error: 45 });
  }
  now(): number {
    return performance.timeOrigin + performance.now() + this.skew;
  }
  async start(): Promise<void> {
    this.ticket = await simTicket({ seat: this.seat + 1, seed: SEED });
    this.connect();
    this.timers = [
      setInterval(() => this.player.frame(this.now(), 1000 / 60), 1000 / 60),
      setInterval(() => this.line.send(this.player.phone.outgoing(this.now())), 25),
      setInterval(() => {
        if (this.line.code !== null && this.player.phone.phase !== "done") this.connect();
      }, 250),
    ];
  }
  connect(): void {
    const line: Line = new Line(match(1), (raw) => line === this.line && line.send(this.player.phone.receive(raw, this.now())));
    this.line = line;
    line.ws.onopen = () => {
      this.joins++;
      line.send(this.player.phone.hello(this.ticket, this.now()));
    };
  }
  stop(): void {
    this.timers.forEach(clearInterval);
    this.line.ws.close();
  }
}

/** Someone else in the room watches the match, and may not speak in it. */
class Watcher {
  readonly phone = new FieldPhone(rallyLiveGame);
  line!: Line;
  async start(): Promise<void> {
    const ticket = await simTicket({ seat: 3, seed: SEED, role: "watch" });
    this.line = new Line(match(1), (raw) => void this.phone.receive(raw, Date.now()));
    this.line.ws.onopen = () => this.line.send(this.phone.hello(ticket, Date.now()));
  }
}

/** Two phones that say hello and then nothing: the object is put to sleep, and its alarm ends the match without anybody. */
async function silent(): Promise<void> {
  const lines = [new Line(match(2)), new Line(match(2))];
  await until(() => lines.every((l) => l.open), 5_000);
  for (const [i, l] of lines.entries()) l.send({ v: 1, m: "hello", ticket: await simTicket({ seat: i + 1, round: 2 }), c: 1 });
  await until(() => lines.every((l) => l.got.some((m) => m.m === "start")), 5_000);
  const started = Date.now();
  await until(() => lines.every((l) => l.got.at(-1)?.m === "done"), 35_000);
  const end = lines[0]!.got.at(-1);
  check(end?.m === "done" && JSON.stringify(end.result?.left) === "[0,1]" && JSON.stringify(end) === JSON.stringify(lines[1]!.got.at(-1)), `silence: the alarm ends a match both players have gone quiet in (${Date.now() - started} ms)`);
  for (const l of lines) l.ws.close();
}

/** The row an object stored for the match on this seed, read from wrangler's local files. */
function stored(): FieldRow | undefined {
  return readdirSync(persist, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".sqlite")).flatMap((f) => {
    const db = new Database(join(persist, f), { readonly: true });
    try {
      return db.query("SELECT body FROM field").all().map((r) => JSON.parse((r as { body: string }).body) as FieldRow);
    } catch {
      return [];
    } finally {
      db.close();
    }
  }).find((r) => r.seed === SEED);
}

const players = [new LivePlayer(0, 5, 14, 9_000), new LivePlayer(1, 6, 1.5, -400_000)] as const;
const ON = ["LIVE_FIELD:on", `LIVE_HMAC_KEY:${SIM_SECRET}`, `APP_SETTLE_URL:http://127.0.0.1:${app.port}${LIVE_SETTLE_PATH}`];
try {
  await startWorker([`LIVE_HMAC_KEY:${SIM_SECRET}`]);
  check((await fetch(`${base}/ws?${match(1)}`)).status === 503, "off: as configured, a match is refused");
  check(((await (await fetch(`${base}/supported`)).json()) as { on: boolean }).on === false, "off: and the Worker says so");
  await stopWorker();

  await startWorker(ON);
  const status = async (path: string, init?: RequestInit): Promise<number> => (await fetch(`${base}${path}`, init)).status;
  check(((await (await fetch(`${base}/supported`)).json()) as { games: string[] }).games.includes("rallylive@1"), "routes: Rally live is supported");
  check((await status("/nope")) === 404 && (await status("/health", { method: "POST" })) === 405 && (await status(`/ws?${match(1)}`)) === 426, "routes: 404, 405 and 426");
  check((await status("/ws?room=x&gi=0&round=1", { headers: { upgrade: "websocket" } })) === 400, "routes: 400 for a bad match");
  const refused = async (first: FieldClientMessage, why: string): Promise<void> => {
    const l = new Line(match(1));
    await until(() => l.open, 5_000);
    l.send(first);
    await until(() => l.code !== null, 5_000);
    const m = l.got[0];
    check(l.code === 4401 && m?.m === "err" && m.why === why, `tickets: "${why}" is refused (${l.code}, ${JSON.stringify(m)})`);
  };
  const hello = (ticket: string): FieldClientMessage => ({ v: 1, m: "hello", ticket, c: 1 });
  await Promise.all([
    refused({ v: 1, m: "again", c: 1 }, "say hello first"),
    simTicket({}, "another-secret-0123456789abcdef-xyz").then((t) => refused(hello(t), "bad signature")),
    simTicket({ exp: 1 }).then((t) => refused(hello(t), "ticket expired")),
    simTicket({ round: 3 }).then((t) => refused(hello(t), "another match")),
  ]);

  await Promise.all(players.map((p) => p.start()));
  const quiet = silent();
  check(await until(() => players.every((p) => p.player.phone.phase === "playing"), 10_000), "match: both players are in");
  await until(() => players[0].player.phone.settled!.tick > 420, 20_000);
  const old = players[0].line;
  players[0].connect();
  check(await until(() => old.code === 4000, 5_000), "match: a second socket for a seat replaces the first");
  const watcher = new Watcher();
  await watcher.start();
  check(await until(() => (watcher.phone.settled?.tick ?? 0) > 450, 10_000) && watcher.phone.desyncs === 0 && watcher.phone.seat === -1, `watching: someone else sees the match (${watcher.phone.refusal})`);
  watcher.line.send({ v: 1, m: "in", e: 1, tk: 1, ev: [[1, 7, 1, 0, 0, 0]], c: 1 });
  check(await until(() => watcher.line.code === 4400, 5_000), "watching: and may not play in it");
  await quiet;
  // The call about that match is on its way now. A restart in the middle of it is answered by calling again at once, so let
  // it fail first: what is tested below is the half minute after a call that failed.
  await until(() => log.includes("the main app has not taken a match"), 10_000);
  await sleep(500);
  const points = players[0].player.phone.settled!;
  await stopWorker();
  // It comes back draining: what was dealt is still played, and the app is told to deal no more.
  await startWorker(["LIVE_FIELD:drain", ...ON.slice(1)]);
  check(((await (await fetch(`${base}/supported`)).json()) as { on: boolean }).on === false, "drain: the Worker says no more are to be dealt");
  const ended = await until(() => players.every((p) => p.player.phone.phase === "done"), 70_000);
  check(ended, "match: it ended for both");
  const [a, b] = players.map((p) => p.player.phone.done);
  await sleep(300);
  const cameAgain = await until(() => told.filter((t) => t.body?.round === 2).length === 2, 35_000);
  await stopWorker();
  const row = stored();
  check(!!a?.record && a.record === b?.record && JSON.stringify(a.result) === JSON.stringify(b?.result), "match: both players were told the same record and result");
  check(row?.done?.record === a?.record, "match: it is the record the object stored");
  if (a?.record) {
    const replay = replayFieldRecord(rallyLiveGame, SEED, FIELD_SETUP, a.record);
    check(!replay.flagged && JSON.stringify(replay.result) === JSON.stringify(a.result), `match: and it replays to the same result (${replay.reason ?? "ok"})`);
    console.log(`  Rally live in workerd: ${a.result!.points.join("-")}, ended on tick ${a.result!.endTick}, restarted after ${points.points.join("-")} at tick ${points.tick}; record ${a.record.length} characters`);
  }
  check(players.every((p) => p.player.phone.desyncs === 0), "match: no phone ever differed from the server");
  check(players[0].joins >= 3 && players[1].joins >= 2, `match: both came back after the restart (${players.map((p) => p.joins).join(", ")})`);
  check(cameAgain, "telling: a call the main app could not answer comes again");
  const [first, ...more] = told.filter((t) => t.body?.round === 1);
  check(!!first?.signed && more.length === 0 && first.body?.record === a?.record && JSON.stringify(first.body?.result) === JSON.stringify(a?.result), `telling: the main app is told of the match once, signed, with the stored record (${told.map((t) => `${t.body?.round}:${t.status}`).join(" ")})`);
  const [failed, again] = told.filter((t) => t.body?.round === 2);
  check(!!failed && !!again && again.signed && again.at - failed.at > 25_000 && again.body?.record === failed.body?.record, "telling: the second call is the same match, half a minute on");
  check(!/\[field\] the record/.test(log), "match: the object logged no record that doesn't replay");
} catch (error) {
  failures.push(String(error));
} finally {
  players.forEach((p) => p.line && p.stop());
  await stopWorker();
  app.stop(true);
  rmSync(persist, { recursive: true, force: true });
}

if (failures.length) {
  for (const f of failures) console.error(`  FAIL ${f}`);
  if (log) console.error(log.slice(-2000));
  console.error(`live-field-worker-check: FAIL (${failures.length} of ${passes + failures.length})`);
  process.exit(1);
}
console.log(`live-field-worker-check: PASS (${passes} assertions)`);
process.exit(0);
