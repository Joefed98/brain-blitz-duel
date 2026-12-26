/**
 * live-show-worker-check (docs/live/server-plan.md section 13): the show channel in the live Worker (workers/live/), in
 * Cloudflare's own runtime under `wrangler dev`. Nothing is deployed. The main app is a stand-in that answers signed asks.
 *
 *  1. As configured it is off.
 *  2. Hundred Metres with sixteen scripted runners on one field (then three, then eight), every phone on the show channel too, and a TV on both: the TV
 *     is told the phase, how the race stands and each finish, live scores and reactions; its load and the Worker's, measured.
 *  3. A TV that drops and comes back; the server stopped and started; a TV that goes quiet; a closed code; a bad ticket.
 *
 *   bun scripts/live-show-worker-check.ts
 */
import { generateSprintLive } from "../src/lib/duel/sprint.server";
import type { CrowdSetup } from "../src/lib/live/crowd/game";
import { CrowdPhone } from "../src/lib/live/crowd/phone";
import type { CrowdServerMessage } from "../src/lib/live/crowd/protocol";
import { sprintDeal, sprintLiveGame, type RaceState } from "../src/lib/live/games/sprint/race";
import { bodySigned, LIVE_SIGNATURE_HEADER } from "../src/lib/live/match/sign";
import type { ShowServerMessage } from "../src/lib/live/show/protocol";
import { crowdTicket } from "./live-crowd-sim";
import { checker } from "./live-field-prove";
import { SIM_ROOM, SIM_SECRET } from "./live-field-sim";
import { Line, LocalWorker, sleep, until } from "./live-rooms-harness";
import { receiptToken, showToken, SimClock, SimRoom } from "./live-show-sim";
import { sprintField, type SprintBot } from "./live-sprint-bot";

const check = checker("live-show-worker-check");
const N = 16;
const SEED = 78;
const setup: CrowdSetup = { level: "normal", deal: sprintDeal(generateSprintLive(SEED)) };
const slots = Array.from({ length: N }, (_, i) => i + 1);

const clock = new SimClock();
Object.defineProperty(clock, "at", { get: () => Date.now() });
const room = new SimRoom(N, clock);
const asks: { signed: boolean; room: string; code: string; sound: boolean }[] = [];
const rooms = new Map([[SIM_ROOM, room]]);
const crowdFor = new Map<string, string>();
const app = Bun.serve({
  hostname: "127.0.0.1", port: 0,
  async fetch(req) {
    const raw = await req.text();
    if (new URL(req.url).pathname !== "/api/live/show") return new Response(null, { status: 200 });
    const body = JSON.parse(raw) as (typeof asks)[0];
    asks.push({ ...body, signed: await bodySigned(raw, req.headers.get(LIVE_SIGNATURE_HEADER) ?? "", SIM_SECRET) });
    const answer = rooms.get(body.room)!.answer();
    return Response.json({ ...answer, crowd: answer.crowd && crowdFor.get(body.room) });
  },
});
const worker = new LocalWorker();
const url = (id = SIM_ROOM) => `${worker.base}/show/ws?room=${id}`;
const lines: { ws: WebSocket }[] = [];
type Show = Line<ShowServerMessage>;
const last = <M extends ShowServerMessage["m"]>(line: Show, m: M) => line.got.filter((g) => g.m === m).at(-1) as Extract<ShowServerMessage, { m: M }> | undefined;
const all = <M extends ShowServerMessage["m"]>(line: Show, m: M) => line.got.filter((g) => g.m === m) as Extract<ShowServerMessage, { m: M }>[];
async function open(over: Parameters<typeof showToken>[0], sound = false, secret?: string, pinging = true): Promise<Show> {
  const line: Show = new Line(url(over.room), JSON.stringify({ v: 1, m: "hello", ticket: await showToken(over, secret), sound }));
  lines.push(line);
  // A TV pings, or it is taken for gone.
  if (over.role === "tv" && pinging) pings.push(setInterval(() => line.say("p"), 5_000));
  return line;
}
const pings: ReturnType<typeof setInterval>[] = [];
const tvTicket = { role: "tv" as const, slot: 0, code: "ABC234" };
const moved = (line: Show, slot: number) => line.say(JSON.stringify({ v: 1, m: "moved", at: `${room.status}:${room.phase}`, r: room.round, f: room.finished.has(slot) }));
const vars = [`LIVE_HMAC_KEY:${SIM_SECRET}`, "LIVE_CROWD:on", "LIVE_SHOW:on", `APP_SETTLE_URL:http://127.0.0.1:${app.port}/api/live/settle`];
const now = () => performance.timeOrigin + performance.now();

/** Everybody's ticket to a room's race, the TV's last. */
const ticketsFor = (id: string, n: number): Promise<string[]> => {
  const seats = slots.slice(0, n);
  return Promise.all([...seats.map((slot) => crowdTicket(sprintLiveGame, SEED, setup, { room: id, slot, slots: seats })), crowdTicket(sprintLiveGame, SEED, setup, { room: id, slot: 0, role: "tv", slots: seats })]);
};

/** `n` scripted runners and the TV race; `tv` is the TV's line to that room's show. */
async function race(id: string, n: number, tv: Show, tickets: string[], from = Date.now()): Promise<{ seconds: number; rate: number; show: number; race: number }> {
  const got = tv.got.length;
  const chars = tv.chars;
  const bots = sprintField(n, 5);
  const screens = tickets.map((t, i) => {
    const bot: SprintBot | undefined = bots[i];
    const phone: CrowdPhone<RaceState> = bot?.phone ?? new CrowdPhone(sprintLiveGame);
    const line: Line<CrowdServerMessage> = new Line(`${worker.base}/crowd/ws?room=${id}&gi=0&round=1`, JSON.stringify(phone.hello(t, now())), (raw) => {
      const answer = phone.receive(raw, now());
      if (answer) line.say(JSON.stringify(answer));
    });
    lines.push(line);
    const timers = [setInterval(() => bot?.frame(now()), 17), setInterval(() => {
      const msg = phone.outgoing(now());
      if (msg) line.say(JSON.stringify(msg));
    }, 25)];
    return { phone, line, stop: () => timers.forEach(clearInterval) };
  });
  const what = `${n} runners`;
  check(await until(() => screens.every((s) => s.phone.phase === "done"), 60_000), `${what}: the race is run, the TV looking on`);
  check(await until(() => last(tv, "race")?.over === true, 3_000), `${what}: the show channel is told it is over`);
  screens.forEach((s) => s.stop());
  const seconds = (Date.now() - from) / 1000;
  const races = all(tv, "race");
  const done = screens[n]!.phone.done!.result!;
  check(done.seats.length === n && JSON.stringify([races.at(-1)!.points, races.at(-1)!.places]) === JSON.stringify([done.points, done.places]), `${what}: with the match's own points and places`);
  check(races.length >= seconds / 2 && races.length <= seconds + n + 3, `${what}: how the race stood came about once a second and at each finish (${races.length} in ${seconds.toFixed(0)} s)`);
  check(races.every((r, i) => i === 0 || r.points.every((p, seat) => p >= races[i - 1]!.points[seat]!)), `${what}: never going back`);
  const [show, raced] = [(tv.chars - chars) / 1024 / seconds, screens[n]!.line.chars / 1024 / seconds];
  const rate = (tv.got.length - got + screens[n]!.line.got.length) / seconds;
  check(show + raced < 8 && rate < 16, `${what}: the TV's load: ${rate.toFixed(1)} messages and ${(show + raced).toFixed(1)} KiB a second`);
  return { seconds, rate, show, race: raced };
}

try {
  await worker.start([`LIVE_HMAC_KEY:${SIM_SECRET}`]);
  check((await fetch(url(), { headers: { upgrade: "websocket" } })).status === 503, "as configured it is off");
  await worker.stop();
  await worker.start(vars);

  /* 2. The race */
  let phones = await Promise.all(slots.map((slot) => open({ slot })));
  check(await until(() => phones.every((p) => last(p, "tv")?.on === false), 5_000), "sixteen phones are told there is no TV");
  check(asks.length === 0, "and the app is asked nothing");
  room.go("intro", 20_000, 1);
  let tv = await open(tvTicket);
  check(await until(() => last(tv, "view")?.view.phase === "intro", 5_000), "a TV is told the room as it is");
  check(asks.every((a) => a.signed && a.room === SIM_ROOM && a.code === "ABC234" && a.sound === false), "from a signed ask with its code");
  check(await until(() => phones.every((p) => last(p, "tv")?.on === true), 3_000), "and every phone is told a TV is here");
  tv.say(JSON.stringify({ v: 1, m: "sound", on: true }));
  check(await until(() => phones.every((p) => last(p, "tv")?.sound === true), 3_000), "with its sound on, once it is");

  const tickets = await ticketsFor(SIM_ROOM, N);
  crowdFor.set(SIM_ROOM, tickets.at(-1)!);
  room.crowd = true;
  room.go("puzzle", 60_000, 1);
  const began = Date.now();
  phones.forEach((p, i) => moved(p, i + 1));
  check(await until(() => last(tv, "view")?.view.phase === "puzzle", 3_000), "the round begins on the TV");
  check.note(`the phase reached the TV ${Date.now() - began} ms after the phones saw it`);
  check(last(tv, "view")!.crowd === tickets.at(-1), "with its ticket to the match");
  const cpu = worker.cpuMs();
  const before = asks.length;
  const big = await race(SIM_ROOM, N, tv, tickets, began);
  const used = worker.cpuMs() - cpu;
  check(asks.length - before <= 4, `and the app was hardly asked (${asks.length - before})`);
  check.note(`16 runners, 16 phones on the show and a TV on both, ${big.seconds.toFixed(1)} s: the TV got ${big.rate.toFixed(1)} messages a second, ${big.show.toFixed(2)} KiB of show and ${big.race.toFixed(2)} KiB of race; the runtime used ${used} ms of processor time (${((used / big.seconds / 1000) * 100).toFixed(1)}% of one core)`);

  /* The same at 3 and 8, side by side in rooms of their own. */
  await Promise.all([3, 8].map(async (n) => {
    const id = SIM_ROOM.slice(0, -2) + String(n).padStart(2, "0");
    const theirs = new SimRoom(n, clock);
    rooms.set(id, theirs);
    const line = await open({ ...tvTicket, room: id });
    theirs.crowd = true;
    theirs.go("puzzle", 60_000, 1);
    const theirTickets = await ticketsFor(id, n);
    crowdFor.set(id, theirTickets.at(-1)!);
    await until(() => last(line, "view")?.view.phase === "puzzle", 8_000);
    await race(id, n, line, theirTickets);
  }));

  room.crowd = false;
  room.go("puzzle", 60_000, 2);
  room.live = true;
  phones.forEach((p, i) => moved(p, i + 1));
  await until(() => last(tv, "view")?.view.round === 2, 3_000);
  phones.forEach((p, i) => p.say(JSON.stringify({ v: 1, m: "live", sc: 10 + i, ...(i === 0 ? { mo: "m3" } : {}) })));
  await sleep(700);
  phones.forEach((p, i) => p.say(JSON.stringify({ v: 1, m: "live", sc: 20 + i })));
  check(await until(() => new Set(all(tv, "live").flatMap((l) => l.s.map(([slot]) => slot))).size === N, 2_000), "in an arcade round every player's live score arrives");
  check(last(tv, "moment")?.slot === 1, "and a combo");
  phones[4]!.say(JSON.stringify({ v: 1, m: "react", ok: await receiptToken({ slot: 5, at: Date.now() }) }));
  check(await until(() => last(tv, "react")?.slot === 5 && last(tv, "react")?.code === "🔥", 2_000), "and a reaction");
  phones[4]!.say(JSON.stringify({ v: 1, m: "react", ok: await receiptToken({ slot: 5, at: Date.now() + 2_000 }, "another-secret-another-secret-another") }));
  await sleep(500);
  check(all(tv, "react").length === 1, "but not a forged one");

  /* 3. Drops */
  tv.ws.close();
  check(await until(() => phones.every((p) => last(p, "tv")?.on === false), 3_000), "a TV that drops: the phones are told");
  room.go("reveal", 10_000);
  tv = await open(tvTicket);
  check(await until(() => last(tv, "view")?.view.phase === "reveal", 5_000), "a TV that comes back has the room as it now is");

  const silent = tv;
  await worker.stop();
  await worker.start(vars);
  check(await until(() => silent.code !== null && phones.every((p) => p.code !== null), 5_000), "a restart drops everybody, who know it");
  room.go("result", 50_000);
  [tv, ...phones] = await Promise.all([open(tvTicket, true), ...slots.map((slot) => open({ slot }))]) as [Show, ...Show[]];
  check(await until(() => last(tv, "view")?.view.phase === "result" && phones.every((p) => last(p, "tv")?.on === true && last(p, "tv")?.sound === true), 6_000), "and coming back they have the room, and the TV's sound");

  const replaced = phones[2]!;
  phones[2] = await open({ slot: 3 });
  check(await until(() => replaced.code === 4000, 3_000), "a phone's second line replaces its first");
  const [forged, seatless] = [await open(tvTicket, false, "another-secret-another-secret-another"), await open({ slot: 0 })];
  check(await until(() => forged.code === 4401 && seatless.code === 4401, 3_000), `bad tickets are refused (${forged.code}, ${seatless.code})`);

  const quiet = await open({ ...tvTicket, code: "QQQ222" }, false, SIM_SECRET, false);
  check(await until(() => quiet.code === 4408, 32_000), `a TV that goes quiet is let go after 25 s (${quiet.code})`);
  check(tv.code === null, "one that pings is not");
  room.gone = "ended";
  moved(phones[0]!, 1);
  phones[0]!.say(JSON.stringify({ v: 1, m: "moved", at: "finished:finished", r: 2, f: false }));
  check(await until(() => tv.code === 4410, 5_000) && last(tv, "end")?.reason === "ended", "a closed room tells the TV and closes it");
  check(asks.every((a) => a.signed), "every ask was signed");
} catch (error) {
  check(false, String(error));
} finally {
  pings.forEach(clearInterval);
  lines.forEach((l) => l.ws.close());
  await worker.end();
  app.stop(true);
}
check.report();
process.exit(0);
