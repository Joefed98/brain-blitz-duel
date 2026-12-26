/**
 * live-crowd-worker-check (docs/live/server-plan.md section 12): a whole room's match in the live Worker (workers/live/), in
 * Cloudflare's own runtime under `wrangler dev`, with a real Durable Object on local SQLite. Nothing is deployed.
 *
 *  1. As configured it is off.
 *  2. Sixteen scripted runners and a TV run Hundred Metres in real time over real sockets. Partway the server is stopped and
 *     started again on the same storage. Everybody is told one record; it replays; the main app (a stand-in) is told once, signed.
 *  3. The TV may say nothing after its ticket: the first word closes it. Bad tickets are refused.
 *  4. The load of the sixteen, measured: messages, bytes, and the runtime's own processor time.
 *
 *   bun scripts/live-crowd-worker-check.ts
 */
import { generateSprintLive } from "../src/lib/duel/sprint.server";
import { replayCrowdRecord, type CrowdSetup } from "../src/lib/live/crowd/game";
import { CrowdPhone } from "../src/lib/live/crowd/phone";
import type { CrowdServerMessage } from "../src/lib/live/crowd/protocol";
import { CROWD_SETTLE_PATH, readCrowdSettleBody, type CrowdSettleBody } from "../src/lib/live/crowd/settle";
import { bodySigned, LIVE_SIGNATURE_HEADER } from "../src/lib/live/match/sign";
import { sprintDeal, sprintLiveGame, type RaceState } from "../src/lib/live/games/sprint/race";
import { crowdTicket } from "./live-crowd-sim";
import { checker } from "./live-field-prove";
import { SIM_ROOM, SIM_SECRET } from "./live-field-sim";
import { Line, LocalWorker, sleep, until } from "./live-rooms-harness";
import { sprintField, type SprintBot } from "./live-sprint-bot";

const check = checker("live-crowd-worker-check");
const N = 16;
const SEED = 77;
const setup: CrowdSetup = { level: "normal", deal: sprintDeal(generateSprintLive(SEED)) };
const slots = Array.from({ length: N }, (_, i) => i + 1);
const told: { signed: boolean; body: CrowdSettleBody | null }[] = [];
const app = Bun.serve({
  hostname: "127.0.0.1", port: 0,
  async fetch(req) {
    const raw = await req.text();
    told.push({ signed: await bodySigned(raw, req.headers.get(LIVE_SIGNATURE_HEADER) ?? "", SIM_SECRET), body: new URL(req.url).pathname === CROWD_SETTLE_PATH ? readCrowdSettleBody(raw) : null });
    return new Response(null, { status: 200 });
  },
});
const worker = new LocalWorker();
const url = (round: number) => `${worker.base}/crowd/ws?room=${SIM_ROOM}&gi=0&round=${round}`;
const hello = (ticket: string) => JSON.stringify({ v: 1, m: "hello", ticket, c: 1 });
const lines: Line<CrowdServerMessage>[] = [];

/** A phone or the TV at a real socket, coming back whenever the line drops. */
class Screen {
  readonly phone: CrowdPhone<RaceState>;
  joins = 0;
  line!: Line<CrowdServerMessage>;
  sent = 0;
  got = 0;
  chars = 0;
  private timers: ReturnType<typeof setInterval>[] = [];
  constructor(private readonly ticket: string, private readonly round: number, private readonly skew: number, readonly bot?: SprintBot) {
    this.phone = bot?.phone ?? new CrowdPhone(sprintLiveGame);
    this.connect();
    this.timers = [
      setInterval(() => this.bot?.frame(this.now()), 17),
      setInterval(() => {
        const msg = this.phone.outgoing(this.now());
        if (msg) this.line.say(JSON.stringify(msg));
      }, 25),
      setInterval(() => {
        if (this.line.code !== null && this.phone.phase !== "done") this.connect();
      }, 300),
    ];
  }
  now(): number {
    return performance.timeOrigin + performance.now() + this.skew;
  }
  private connect(): void {
    this.joins++;
    this.count();
    this.line = new Line(url(this.round), JSON.stringify(this.phone.hello(this.ticket, this.now())), (raw) => {
      const answer = this.phone.receive(raw, this.now());
      if (answer) this.line.say(JSON.stringify(answer));
    });
    lines.push(this.line);
  }
  count(): void {
    if (!this.line) return;
    this.sent += this.line.sent;
    this.got += this.line.got.length;
    this.chars += this.line.chars;
  }
  stop(): void {
    this.timers.forEach(clearInterval);
    this.count();
    this.line.ws.close();
  }
}

const vars = [`LIVE_HMAC_KEY:${SIM_SECRET}`, "LIVE_CROWD:on", `APP_SETTLE_URL:http://127.0.0.1:${app.port}/api/live/settle`];
let screens: Screen[] = [];
async function room(round: number, restartAfter: number | null): Promise<void> {
  const tickets = await Promise.all([...slots.map((slot) => crowdTicket(sprintLiveGame, SEED, setup, { round, slot, slots })), crowdTicket(sprintLiveGame, SEED, setup, { round, slot: 0, role: "tv", slots })]);
  const bots = sprintField(N, round);
  screens = tickets.map((ticket, i) => new Screen(ticket, round, (i - 8) * 90_000, bots[i]));
  if (restartAfter !== null) {
    await until(() => (screens[0]!.phone.settled?.tick ?? 0) > restartAfter, 20_000);
    await worker.stop();
    await worker.start(vars);
  }
  const name = restartAfter === null ? "a clear run" : "with a restart";
  check(await until(() => screens.every((s) => s.phone.phase === "done"), 60_000), `${name}: everybody saw the end (${screens.map((s) => s.phone.phase).join()})`);
  screens.forEach((s) => s.stop());
  const record = screens[N]!.phone.done?.record ?? "";
  check(record !== "" && screens.every((s) => s.phone.done?.record === record), `${name}: sixteen phones and the TV were told one record`);
  const replay = replayCrowdRecord(sprintLiveGame, SEED, setup, record);
  check(!replay.flagged && replay.result.seats.length === N, `${name}: it replays, all sixteen in it (${replay.reason ?? "ok"})`);
  check(screens.every((s) => s.phone.desyncs === 0), `${name}: no copy ever differed (${screens.map((s) => s.phone.desyncs).join()})`);
  check(replay.state.lanes.every((r) => r!.time > 0), `${name}: all sixteen finished`);
  check(await until(() => told.some((t) => t.body?.round === round), 5_000), `${name}: the main app was told`);
  await sleep(500);
  const calls = told.filter((t) => t.body?.round === round);
  check(calls.length === 1 && calls[0]!.signed && calls[0]!.body?.record === record, `${name}: once, signed, with the same record (${calls.length})`);
}

try {
  await worker.start([`LIVE_HMAC_KEY:${SIM_SECRET}`]);
  check((await fetch(url(1), { headers: { upgrade: "websocket" } })).status === 503, "as configured it is off: every match is refused");
  check(((await (await fetch(`${worker.base}/crowd/supported`)).json()) as { on: boolean }).on === false, "and it says so");
  await worker.stop();
  await worker.start(vars);

  const refuse = async (ticket: string, code: number, what: string, round = 9): Promise<void> => {
    const line = new Line<CrowdServerMessage>(url(round), hello(ticket));
    lines.push(line);
    check(await until(() => line.code === code, 4_000), `${what}: refused (${line.code})`);
  };
  await Promise.all([
    refuse("nonsense", 4401, "a broken ticket"),
    refuse(await crowdTicket(sprintLiveGame, SEED, setup, { round: 9 }, "another-secret-another-secret-another"), 4401, "a forged ticket"),
    refuse(await crowdTicket(sprintLiveGame, SEED, setup, { round: 8 }), 4401, "another round's ticket"),
    refuse(await crowdTicket(sprintLiveGame, SEED, setup, { round: 7, slot: 0, role: "tv", dark: true }), 4401, "a TV in a dark last round", 7),
  ]);
  const tv = new Line<CrowdServerMessage>(url(6), hello(await crowdTicket(sprintLiveGame, SEED, setup, { round: 6, slot: 0, role: "tv" })));
  lines.push(tv);
  check(await until(() => tv.got[0]?.m === "wait", 4_000), "a TV that comes first is told who is here");
  tv.say(JSON.stringify({ v: 1, m: "in", e: 0, tk: 0, ev: [], c: 1 }));
  check(await until(() => tv.code === 4400, 4_000), `a TV that says anything more is closed (${tv.code})`);

  const cpu = worker.cpuMs();
  await room(1, null);
  const used = worker.cpuMs() - cpu;
  const seconds = (screens[0]!.phone.done!.result!.endTick + sprintLiveGame.delayTicks) / 60 + 3;
  const sent = screens.reduce((n, s) => n + s.sent, 0);
  const got = screens.reduce((n, s) => n + s.got, 0);
  const chars = screens.reduce((n, s) => n + s.chars, 0);
  check(screens[N]!.sent === 1, `the TV sent its ticket and nothing else (${screens[N]!.sent})`);
  check(sent / seconds < 200 && got / seconds < 250, `the load is what the plan says: ${(sent / seconds).toFixed(0)} messages a second in, ${(got / seconds).toFixed(0)} out`);
  check.note(`16 runners and a TV, ${seconds.toFixed(1)} s: ${sent} messages in (${(sent / seconds).toFixed(0)} a second, ${Math.ceil(sent / 20)} billed requests), ${got} out (${(got / seconds).toFixed(0)} a second), ${(chars / 1024 / 17 / seconds).toFixed(2)} KiB a second to each screen; the runtime used ${used} ms of processor time (${((used / seconds / 1000) * 100).toFixed(1)}% of one core), sockets included`);
  await room(2, 400);
  check(!/\[crowd\] the record/.test(worker.log), "the object logged no record that doesn't replay");
} catch (error) {
  check(false, String(error));
} finally {
  screens.forEach((s) => s.stop());
  lines.forEach((l) => l.ws.close());
  await worker.end();
  app.stop(true);
}
check.report();
process.exit(0);
