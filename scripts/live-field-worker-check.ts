/**
 * live-field-worker-check (live server stage 1, docs/live/server-plan.md): the shared-field Worker (workers/live-field/) in
 * Cloudflare's own runtime, workerd, under `wrangler dev` (`bunx wrangler@4.153.0`, so bun.lock is unchanged), with a real
 * Durable Object on local SQLite. Nothing is deployed and nothing is created on Cloudflare.
 *
 *  1. As configured the Worker is off: every match is refused.
 *  2. Switched on: the routes, and tickets that are missing, forged, expired or for another match.
 *  3. Two scripted players play Rally live in real time over real WebSockets; partway the server is stopped and started
 *     again on the same storage and one player's socket is replaced. Both are told one identical record; it is the row
 *     the object stored; and it replays to its result, unflagged.
 *  4. Beside it, a match whose two phones fall silent until Cloudflare puts the object to sleep, and which then goes on.
 *
 *   bun scripts/live-field-worker-check.ts
 */
import { Database } from "bun:sqlite";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { FieldRow } from "../src/lib/live/field/host";
import { FIELD_SEND_MS, type FieldClientMessage, type FieldServerMessage } from "../src/lib/live/field/protocol";
import { replayFieldRecord } from "../src/lib/live/field/record";
import { rallyFieldGame, ScriptedPlayer, SIM_ROOM, SIM_SECRET, simTicket } from "./live-field-sim";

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

const port = 19_600 + Math.floor(Math.random() * 300);
const base = `http://127.0.0.1:${port}/live/field`;
const persist = mkdtempSync(join(tmpdir(), "live-field-worker-check-"));
let worker: ChildProcess | null = null;
let log = "";

async function startWorker(vars: string[]): Promise<void> {
  const child = spawn("bunx", [WRANGLER, "dev", "--config", "wrangler.jsonc", "--ip", "127.0.0.1", "--port", String(port), "--persist-to", persist, "--log-level", "warn", ...vars.flatMap((v) => ["--var", v])], {
    cwd: join(import.meta.dir, "..", "workers", "live-field"), detached: true, stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, WRANGLER_SEND_METRICS: "false", CI: "1", NO_COLOR: "1" },
  });
  child.stdout?.on("data", (d) => (log += String(d)));
  child.stderr?.on("data", (d) => (log += String(d)));
  worker = child;
  for (const end = Date.now() + 90_000; Date.now() < end && child.exitCode === null; await sleep(150)) {
    if ((await fetch(`${base}/health`).catch(() => null))?.ok) return;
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
    for (const end = Date.now() + 5_000; Date.now() < end; await sleep(100)) if (!(await fetch(`${base}/health`).catch(() => null))) return;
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
  readonly player: ScriptedPlayer;
  joins = 0;
  line!: Line;
  private ticket = "";
  private timers: ReturnType<typeof setInterval>[] = [];
  constructor(readonly seat: number, seed: number, speed: number, private readonly skew: number) {
    this.player = new ScriptedPlayer(seed, { speed, error: 45 });
  }
  now(): number {
    return performance.timeOrigin + performance.now() + this.skew;
  }
  async start(): Promise<void> {
    this.ticket = await simTicket({ seat: this.seat + 1, seed: SEED });
    this.connect();
    this.timers = [
      setInterval(() => this.player.frame(this.now()), 1000 / 60),
      setInterval(() => this.line.send(this.player.phone.outgoing(this.now())), FIELD_SEND_MS),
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

/** Two silent phones: the object sleeps after ten seconds without a message, then one speaks. */
async function sleeper(): Promise<void> {
  const lines = [new Line(match(2)), new Line(match(2))];
  await until(() => lines.every((l) => l.open), 5_000);
  for (const [i, l] of lines.entries()) l.send({ v: 1, m: "hello", ticket: await simTicket({ seat: i + 1, round: 2 }), c: 1 });
  await until(() => lines.every((l) => l.got.some((m) => m.m === "start")), 5_000);
  const first = lines[0]!.got.find((m) => m.m === "start");
  const seen = lines[0]!.got.length;
  await sleep(14_000);
  const send = (tk: number): void => {
    const start = lines[0]!.got.findLast((m) => m.m === "start") as { now: number };
    lines[0]!.send({ v: 1, m: "in", e: start.now, tk, ev: [[tk, 7, 100, 0, 0, 0]], c: Date.now() });
  };
  send(700);
  await until(() => lines[0]!.got.length > seen, 5_000);
  const second = lines[0]!.got[seen];
  check(first?.m === "start" && second?.m === "start" && second.at === first.at, `sleep: the object slept, woke at a phone's message and kept the match's clock (${second?.m})`);
  await sleep(100);
  send(710);
  check(await until(() => lines[0]!.got.at(-1)?.m === "f", 5_000), "sleep: and the match goes on");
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
const ON = ["LIVE_FIELD:on", `LIVE_HMAC_KEY:${SIM_SECRET}`];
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
  const slept = sleeper();
  check(await until(() => players.every((p) => p.player.phone.phase === "playing"), 10_000), "match: both players are in");
  await until(() => players[0].player.phone.settled!.tick > 420, 20_000);
  const old = players[0].line;
  players[0].connect();
  check(await until(() => old.code === 4000, 5_000), "match: a second socket for a seat replaces the first");
  await slept;
  const points = players[0].player.phone.settled!;
  await stopWorker();
  await startWorker(ON);
  const ended = await until(() => players.every((p) => p.player.phone.phase === "done"), 70_000);
  check(ended, "match: it ended for both");
  const [a, b] = players.map((p) => p.player.phone.done);
  await sleep(300);
  await stopWorker();
  const row = stored();
  check(!!a?.record && a.record === b?.record && JSON.stringify(a.result) === JSON.stringify(b?.result), "match: both players were told the same record and result");
  check(row?.done?.record === a?.record, "match: it is the record the object stored");
  if (a?.record) {
    const replay = replayFieldRecord(rallyFieldGame, SEED, a.record);
    check(!replay.flagged && JSON.stringify(replay.result) === JSON.stringify(a.result), `match: and it replays to the same result (${replay.reason ?? "ok"})`);
    console.log(`  Rally live in workerd: ${a.result!.points.join("-")}, ended on tick ${a.result!.endTick}, restarted after ${points.points.join("-")} at tick ${points.tick}; record ${a.record.length} characters`);
  }
  check(players.every((p) => p.player.phone.desyncs === 0 && p.player.undone === 0), "match: no phone ever differed from the server, and no point was undone");
  check(players[0].joins >= 3 && players[1].joins >= 2, `match: both came back after the restart (${players.map((p) => p.joins).join(", ")})`);
  check(!/\[field\]/.test(log), "match: the object logged no record that doesn't replay");
} catch (error) {
  failures.push(String(error));
} finally {
  players.forEach((p) => p.line && p.stop());
  await stopWorker();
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
