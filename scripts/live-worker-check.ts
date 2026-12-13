/**
 * live-worker-check (Wave 0 PR 2, docs/wave-0/plan.md section 4.2): the live Worker, joulz-live (workers/live/), run in
 * workerd under `wrangler dev` (fetched with `bunx wrangler@4.153.0`, so bun.lock is unchanged), with a Durable Object
 * per room game on local SQLite storage. Nothing is deployed and nothing is created on Cloudflare.
 *
 *  1. The routes: health, supported games, 404, 405, 426 without an upgrade, 400 for a bad room.
 *  2. Tickets: a message before `hello`, a forged, an expired and another room's ticket are each refused (err, close 4401).
 *  3. Two simulated phones (scripts/live-phone-sim.ts) play the end of a Blockzone round in real time over real
 *     WebSockets. Partway, one phone opens a second socket (the first is closed 4000, "replaced"), then wrangler dev is
 *     stopped and started again on the same storage (the object rebuilt from its journal) and both phones reconnect.
 *  4. The settle: once both phones have ended, the object's alarm calls the main app's settle URL (here a local Bun
 *     server) with a correctly signed body; each seat's answer is exactly its phone's, and today's grader scores it as
 *     sent, unflagged.
 *  5. The rate limit: a socket far over 20 messages a second is closed 4429.
 *
 *   bun scripts/live-worker-check.ts
 */
import { spawn, type ChildProcess } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { BLOCKFALL_DEAL_V2 } from "../src/lib/duel/blockfallDealV2.server";
import { replayBlockfallRun } from "../src/lib/duel/blockfall";
import { decodeServerMessage, encodeMessage, liveGameFor, signLiveTicket, type ClientMessage, type LiveTicket, type ServerMessage } from "../src/lib/live/match";
import { bodySigned, LIVE_SIGNATURE_HEADER } from "../workers/live/src/sign";
import { SimPhone, type Spec } from "./live-phone-sim";

const WRANGLER = "wrangler@4.153.0";
const failures: string[] = [];
let passes = 0;
const check = (ok: boolean, message: string) => {
  if (ok) passes++;
  else failures.push(message);
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const spec = liveGameFor("blockfall", 4, "normal") as Spec;
const RUN_MS = (spec.game.runTicks * 1000) / 60;
const SECRET = `live-worker-check-${Math.random().toString(36).slice(2)}-0123456789abcdef`;
const ROOM = crypto.randomUUID();
const SEED = BLOCKFALL_DEAL_V2[5]!;

/* The main app's settle URL, standing in for PR 3's route. */
interface Settle {
  body: string;
  signed: boolean;
}
const settles: Settle[] = [];
const app = Bun.serve({
  hostname: "127.0.0.1",
  port: 0,
  async fetch(req) {
    const body = await req.text();
    settles.push({ body, signed: await bodySigned(body, req.headers.get(LIVE_SIGNATURE_HEADER) ?? "", SECRET) });
    return new Response("stored");
  },
});

const port = 18_700 + Math.floor(Math.random() * 800);
const base = `http://127.0.0.1:${port}`;
const persist = mkdtempSync(join(tmpdir(), "live-worker-check-"));
let worker: ChildProcess | null = null;
let workerLog = "";

async function startWorker(): Promise<void> {
  const child = spawn(
    "bunx",
    [WRANGLER, "dev", "--config", "wrangler.jsonc", "--ip", "127.0.0.1", "--port", String(port), "--persist-to", persist, "--var", `LIVE_HMAC_KEY:${SECRET}`, "--var", `APP_SETTLE_URL:http://127.0.0.1:${app.port}/settle`, "--log-level", "warn"],
    { cwd: join(import.meta.dir, "..", "workers", "live"), detached: true, stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, WRANGLER_SEND_METRICS: "false", CI: "1", NO_COLOR: "1" } },
  );
  child.stdout?.on("data", (d) => (workerLog += String(d)));
  child.stderr?.on("data", (d) => (workerLog += String(d)));
  worker = child;
  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    try {
      const r = await fetch(`${base}/live/health`);
      if (r.ok) return;
    } catch {
      // Not up yet.
    }
    if (child.exitCode !== null) break;
    await sleep(250);
  }
  throw new Error(`wrangler dev did not start:\n${workerLog.slice(-3000)}`);
}

async function stopWorker(): Promise<void> {
  const child = worker;
  worker = null;
  if (!child?.pid) return;
  try {
    process.kill(-child.pid, "SIGTERM");
  } catch {
    // Gone already.
  }
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    try {
      await fetch(`${base}/live/health`);
    } catch {
      return;
    }
    await sleep(200);
  }
  try {
    process.kill(-child.pid, "SIGKILL");
  } catch {
    // Gone already.
  }
}

async function ticket(over: Partial<LiveTicket>, secret = SECRET): Promise<string> {
  const now = Date.now();
  const t: LiveTicket = { room: ROOM, gi: 0, round: 1, seat: 1, role: "player", type: "blockfall", seed: SEED, rev: 4, level: "normal", t0: now, dark: false, quiet: 1000, exp: now + 300_000, ...over };
  return signLiveTicket(t, secret);
}

/** A socket with its received messages and close code. */
class Socket {
  readonly got: ServerMessage[] = [];
  closeCode: number | null = null;
  closeReason = "";
  readonly opened: Promise<boolean>;
  private readonly ws: WebSocket;
  constructor(room = ROOM, gi = 0, onMessage?: (m: ServerMessage) => void) {
    this.ws = new WebSocket(`ws://127.0.0.1:${port}/live/ws?room=${room}&gi=${gi}`);
    this.opened = new Promise((resolve) => {
      this.ws.onopen = () => resolve(true);
      this.ws.onerror = () => resolve(false);
    });
    this.ws.onmessage = (e) => {
      const d = decodeServerMessage(String(e.data));
      if (d.ok) {
        this.got.push(d.msg);
        onMessage?.(d.msg);
      }
    };
    this.ws.onclose = (e) => {
      this.closeCode = e.code;
      this.closeReason = e.reason;
    };
  }
  get open(): boolean {
    return this.ws.readyState === WebSocket.OPEN;
  }
  send(msg: ClientMessage | string): void {
    if (this.open) this.ws.send(typeof msg === "string" ? msg : encodeMessage(msg));
  }
  close(): void {
    this.ws.close();
  }
  async closed(ms = 5000): Promise<number | null> {
    const deadline = Date.now() + ms;
    while (this.closeCode === null && Date.now() < deadline) await sleep(20);
    return this.closeCode;
  }
}

function randomScript(seed: number, fromTick: number): ArcadeInputEvent[] {
  let s = seed | 0;
  const r = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const ranges = spec.game.inputRanges ?? [];
  const out: ArcadeInputEvent[] = [];
  // Moves and turns only: a stack left to fall tops out after about 72 s, and spreading it out keeps it alive longer.
  const steer = ranges.filter((x) => x.k === 1 || x.k === 2);
  for (let t = fromTick; t <= spec.game.runTicks; t += 3 + Math.floor(r() * 12)) {
    const range = steer[Math.floor(r() * steer.length)]!;
    out.push({ t, k: range.k, a: range.a[0] + Math.floor(r() * (range.a[1] - range.a[0] + 1)), b: 0, c: 0, d: 0 });
  }
  return out;
}

try {
  await startWorker();

  /* 1. Routes */
  const health = await fetch(`${base}/live/health`);
  check(health.status === 200 && (await health.text()) === "ok", "GET /live/health is ok");
  const supported = await fetch(`${base}/live/supported`);
  const sup = (await supported.json()) as { v: number; games: string[] };
  check(supported.status === 200 && sup.v === 1 && sup.games.join() === "blockfall@4", `GET /live/supported lists blockfall@4 (${JSON.stringify(sup)})`);
  check((await fetch(`${base}/live/nope`)).status === 404, "an unknown path is 404");
  check((await fetch(`${base}/`)).status === 404, "the root is 404 (the app's pages are never served here)");
  check((await fetch(`${base}/live/health`, { method: "POST" })).status === 405, "POST is 405");
  check((await fetch(`${base}/live/ws?room=${ROOM}&gi=0`)).status === 426, "the socket path without an upgrade is 426");
  const badRoom = new Socket("not-a-room", 0);
  check(!(await badRoom.opened), "a bad room id is refused before a socket opens");

  /* 2. Tickets */
  {
    const s = new Socket();
    await s.opened;
    s.send({ v: 1, m: "in", n: 0, ev: [], tk: 0 });
    await sleep(300);
    check(s.got.some((m) => m.m === "err" && m.why === "hello first"), "a message before hello is refused");
    s.send({ v: 1, m: "hello", ticket: await ticket({}, `${SECRET}-forged`), have: 0, tk: 0 });
    check((await s.closed()) === 4401, "a forged ticket closes the socket 4401");
    const e = new Socket();
    await e.opened;
    e.send({ v: 1, m: "hello", ticket: await ticket({ exp: Date.now() - 1000 }), have: 0, tk: 0 });
    check((await e.closed()) === 4401, "an expired ticket closes the socket 4401");
    const o = new Socket();
    await o.opened;
    o.send({ v: 1, m: "hello", ticket: await ticket({ room: crypto.randomUUID() }), have: 0, tk: 0 });
    check((await o.closed()) === 4401, "another room's ticket closes the socket 4401");
    const junk = new Socket();
    await junk.opened;
    junk.send("{not json");
    await sleep(300);
    check(junk.got.some((m) => m.m === "err") && junk.open, "a malformed message is answered with err and the socket stays open");
    junk.close();
  }

  /* 3–4. Two phones, the end of a round, a replaced socket and a restart */
  // The round started 55 s ago: the phones join late (their first 50 s are played out with no input, the live floor),
  // then play live until their stacks top out (Blockzone left alone tops out after about 72 s) or the run ends.
  const t0 = Date.now() - 55_000;
  const fromTick = Math.floor(((Date.now() - t0) * 60) / 1000) - 60;
  const phones = [new SimPhone(spec, SEED, t0, randomScript(SEED, fromTick)), new SimPhone(spec, SEED, t0, randomScript(SEED ^ 7, fromTick))];
  const tickets = await Promise.all(phones.map((_, i) => ticket({ seat: i + 1, t0, round: 1 })));
  const sockets: (Socket | null)[] = [null, null];
  const replaced: number[] = [];
  let restarting = false;
  const connect = (i: number) => {
    const phone = phones[i]!;
    const s = new Socket(ROOM, 0, (m) => phone.receive(m));
    sockets[i] = s;
    phone.reconnected();
    void s.opened.then((ok) => {
      if (ok) s.send(phone.hello(tickets[i]!));
    });
  };
  connect(0);
  connect(1);
  let replacedDone = false;
  let restartedDone = false;
  const loopEnd = t0 + RUN_MS + 20_000;
  while (Date.now() < loopEnd && !phones.every((p) => p.done)) {
    const now = Date.now();
    for (let i = 0; i < phones.length; i++) {
      const phone = phones[i]!;
      phone.frame(now);
      const s = sockets[i];
      if (phone.done) continue;
      if (!restarting && (!s || (s.closeCode !== null && !s.open))) {
        connect(i);
        continue;
      }
      if (s?.open && s.got.some((m) => m.m === "start")) for (const msg of phone.outgoing(now)) s.send(msg);
    }
    // Partway: phone 1 opens a second socket, which replaces the first.
    if (!replacedDone && now > t0 + 58_000) {
      replacedDone = true;
      const old = sockets[0]!;
      connect(0);
      void old.closed(5000).then((code) => replaced.push(code ?? -1));
      if (process.env.DBG) void old.closed(5000).then(() => console.log("old closed", old.closeCode, old.closeReason));
    }
    // Then wrangler dev is stopped and started again on the same storage.
    if (!restartedDone && now > t0 + 61_000) {
      restartedDone = true;
      restarting = true;
      await stopWorker();
      await startWorker();
      restarting = false;
      for (let i = 0; i < phones.length; i++) connect(i);
    }
    await sleep(16);
  }
  check(replacedDone && replaced[0] === 4000, `a second socket for a seat closes the first 4000 (${replaced.join()})`);
  check(restartedDone, "wrangler dev was restarted mid-round");
  check(phones.every((p) => p.done), `both phones were told their runs are stored (${phones.map((p) => p.done).join()})`);
  check(phones.every((p) => p.log.length > 20), `both phones played inputs live (${phones.map((p) => p.log.length).join(", ")})`);

  const settleDeadline = Date.now() + 20_000;
  while (!settles.length && Date.now() < settleDeadline) await sleep(100);
  check(settles.length >= 1, "the object called the main app's settle URL");
  const call = settles[0];
  if (call) {
    check(call.signed, "the settle call is signed with the live key");
    const body = JSON.parse(call.body) as { v: number; room: string; gi: number; round: number; at: number; seats: { seat: number; answer: string; score: number; phoneScore: number | null }[] };
    check(body.v === 1 && body.room === ROOM && body.gi === 0 && body.round === 1 && Math.abs(body.at - Date.now()) < 60_000, "the body names the room, game, round and its time");
    check(body.seats.length === 2, `both seats are in it (${body.seats.length})`);
    for (const seat of body.seats) {
      const phone = phones[seat.seat - 1]!;
      check(seat.answer === phone.answer(), `seat ${seat.seat}: the answer is exactly the phone's`);
      // The phone's own report is for comparison only, and the round may settle before its `end` arrives.
      check(seat.phoneScore === null || seat.phoneScore === phone.score, `seat ${seat.seat}: the phone's reported score, when it arrived, is its own (${seat.phoneScore} / ${phone.score} / ${seat.score})`);
      const g = replayBlockfallRun(SEED, seat.answer, 4, "normal");
      check(g.score === seat.score && !g.flagged, `seat ${seat.seat}: today's grader scores it ${g.score}${g.flagged ? " flagged" : ""}, the Worker ${seat.score}`);
    }
  }
  await sleep(1500);
  check(settles.length === 1, `the round is settled and sent once (${settles.length} calls)`);
  // Its tickets are refused now.
  {
    const s = new Socket();
    await s.opened;
    s.send({ v: 1, m: "hello", ticket: tickets[0]!, have: 0, tk: 0 });
    check((await s.closed()) === 4401 && s.got.some((m) => m.m === "err" && m.why === "round settled"), "a settled round's ticket is refused");
  }

  /* 5. The rate limit */
  {
    const room = crypto.randomUUID();
    const s = new Socket(room, 3);
    await s.opened;
    s.send({ v: 1, m: "hello", ticket: await ticket({ room, gi: 3 }), have: 0, tk: 0 });
    await sleep(300);
    for (let i = 0; i < 80; i++) s.send({ v: 1, m: "ping", c: i });
    check((await s.closed()) === 4429, `a flooding socket is closed 4429 (${s.closeCode})`);
    const pongs = s.got.filter((m) => m.m === "pong").length;
    check(pongs > 0 && pongs <= 20, `only the first 20 a second are answered (${pongs})`);
  }
} catch (error) {
  failures.push(`threw: ${error instanceof Error ? error.stack ?? error.message : String(error)}`);
} finally {
  await stopWorker();
  app.stop(true);
  rmSync(persist, { recursive: true, force: true });
}

if (failures.length) {
  console.log(`live-worker-check: FAIL (${failures.length} of ${failures.length + passes})`);
  for (const f of failures.slice(0, 40)) console.log(`  FAIL ${f}`);
  if (process.env.DBG) console.log(workerLog.slice(-4000));
  process.exit(1);
}
console.log(`live-worker-check: OK (${passes} checks)`);
process.exit(0);
