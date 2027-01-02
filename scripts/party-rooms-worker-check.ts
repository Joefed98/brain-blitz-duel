/**
 * party-rooms-worker-check (docs/live/party-games.md): whole rooms of a party game in the live Worker (workers/live/), in
 * Cloudflare's own runtime under `wrangler dev`, with a TV, over real sockets and in real time. Nothing is deployed.
 *
 * For each game, rooms of 3, 8 and 16 at once: everybody and the TV see it through and are told one record, which replays; the main
 * app (a stand-in) is told once, signed, and grades it. In each one player's line drops and comes back; in the larger ones another
 * is away for long enough to lose the seat and has it again; the last phone is a very slow one. What the TV draws is compared
 * with the match as stored: nothing it drew may be otherwise, but for the moments it had to guess ahead: those are counted,
 * and how far ahead each was (19 in 20 within 150 ms, and most pictures with nothing guessed at all).
 *
 *   bun scripts/party-rooms-worker-check.ts [game…] [--part=k/n]
 */
import { replayCrowdRecord } from "../src/lib/live/crowd/game";
import { crowdAppGameFor } from "../src/lib/live/crowd/games.server";
import { CrowdPhone } from "../src/lib/live/crowd/phone";
import type { CrowdServerMessage } from "../src/lib/live/crowd/protocol";
import { dealtCrowd } from "../src/lib/live/crowd/round";
import { CROWD_SETTLE_PATH, readCrowdSettleBody, type CrowdSettleBody } from "../src/lib/live/crowd/settle";
import { fieldChecksum } from "../src/lib/live/field/game";
import { PARTY_TV_TICKS, type PartyState } from "../src/lib/live/games/party/kit";
import { bodySigned, LIVE_SIGNATURE_HEADER } from "../src/lib/live/match/sign";
import { PARTY_TYPES, type PartyType } from "../src/lib/party/catalogue";
import { partyPuzzle } from "../src/lib/party/rounds";
import { PartyBot } from "./party/bot";
import { GAMES } from "./party/games";
import { partOf } from "./party/parts";
import { SETUP } from "./party/play";
import { crowdTicket } from "./live-crowd-sim";
import { checker } from "./live-field-prove";
import { SIM_ROOM, SIM_SECRET } from "./live-field-sim";
import { Line, LocalWorker, sleep, until } from "./live-rooms-harness";

const check = checker("party-rooms-worker-check");
const args = process.argv.slice(2);
const named = args.filter((a) => !a.startsWith("--"));
if (named.some((t) => !(PARTY_TYPES as string[]).includes(t))) throw new Error(`no such party game: ${named.join(", ")}`);
const games = partOf(named.length ? PARTY_TYPES.filter((t) => named.includes(t)) : [...PARTY_TYPES], args);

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

/** One number for a state as a TV has it: the match's own sum, or, where it is only sent a picture, the picture's every figure. */
const drawn = (game: { sums(s: PartyState): readonly number[]; view?: unknown }, s: PartyState): number =>
  fieldChecksum(game.view ? [...JSON.stringify(s)].map((c) => c.charCodeAt(0)) : game.sums(s));

/** A phone or the TV at a real socket, coming back by itself whenever its line has gone. */
class Screen {
  line!: Line<CrowdServerMessage>;
  sent = 0;
  got = 0;
  chars = 0;
  joins = 0;
  away = false;
  /** A TV: what it drew, by tick, and how many of its pictures were all settled. */
  readonly drew = new Map<number, number>();
  settledDraws = 0;
  /** For each picture, how many ticks past the settled match it was drawn: 0 when none of it was a guess. */
  readonly ahead: number[] = [];
  private timers: ReturnType<typeof setInterval>[] = [];
  constructor(readonly phone: CrowdPhone<PartyState>, private readonly ticket: string, private readonly round: number, private readonly skew: number, readonly bot?: PartyBot, slow = 0) {
    this.connect();
    this.timers = [
      setInterval(() => this.bot?.frame(this.now()), slow || 17),
      setInterval(() => {
        const msg = this.away ? null : this.phone.outgoing(this.now());
        if (msg) this.line.say(JSON.stringify(msg));
      }, slow || 25),
      setInterval(() => {
        if (!this.away && this.line.code !== null && this.phone.phase !== "done") this.connect();
      }, 300),
    ];
    if (!bot) this.timers.push(setInterval(() => this.draw(), 50));
  }
  now(): number {
    return performance.timeOrigin + performance.now() + this.skew;
  }
  private draw(): void {
    const { phone } = this;
    if (phone.phase !== "playing" || !phone.settled || phone.startsIn(this.now()) > 0) return;
    const s = phone.at(phone.time(this.now()) - PARTY_TV_TICKS, this.now());
    if (!s) return;
    this.ahead.push(Math.max(0, s.tick - phone.settled.tick));
    if (s.tick <= phone.settled.tick) {
      this.settledDraws++;
      this.drew.set(s.tick, drawn(phone.game, s));
    }
  }
  private connect(): void {
    this.joins++;
    this.count();
    this.line = new Line(url(this.round), JSON.stringify(this.phone.hello(this.ticket, this.now())), (raw) => {
      const answer = this.phone.receive(raw, this.now());
      if (answer) this.line.say(JSON.stringify(answer));
    });
  }
  private count(): void {
    if (!this.line) return;
    this.sent += this.line.sent;
    this.got += this.line.got.length;
    this.chars += this.line.chars;
  }
  async drop(ms: number): Promise<void> {
    this.away = true;
    this.line.ws.close();
    await sleep(ms);
    this.away = false;
  }
  stop(): void {
    this.timers.forEach(clearInterval);
    this.count();
    this.line.ws.close();
  }
}

async function room(type: PartyType, seats: number, round: number): Promise<void> {
  const { game } = GAMES[type]!;
  const name = `${type}, ${seats} players`;
  const grader = crowdAppGameFor(game.id, game.rev)!;
  const puzzle = dealtCrowd(partyPuzzle(type, 7_000 + round) as never, game as never, 1);
  const { seed, deal } = grader.deal(puzzle)!;
  const setup = { ...SETUP, deal };
  const slots = Array.from({ length: seats }, (_, i) => i + 1);
  const tickets = await Promise.all([...slots.map((slot) => crowdTicket(game, seed, setup, { round, slot, slots })), crowdTicket(game, seed, setup, { round, slot: 0, role: "tv", slots })]);
  const from = performance.now();
  const bots = slots.map((_, i) => new PartyBot(type, i, round, 0.35 + ((i * 5) % 7) / 11, i === seats - 1 ? 400 : 0));
  const screens = tickets.map((ticket, i) => new Screen(bots[i]?.phone ?? new CrowdPhone<PartyState>(game), ticket, round, (i - 3) * 61_000, bots[i], i === seats - 1 ? 250 : 0));
  const tv = screens[seats]!;
  for (const bot of bots) bot.watches(tv.phone);
  const at = (tick: number) => until(() => (tv.phone.settled?.tick ?? 0) >= tick || tv.phone.phase === "done", 60_000);
  void (async () => {
    await at(700);
    const short = screens[1]!.drop(4_000);
    if (seats > 3) {
      await at(1_100);
      await screens[2]!.drop(13_000);
    }
    await short;
  })();
  check(await until(() => screens.every((s) => s.phone.phase === "done"), game.runTicks * 17 + 40_000), `${name}: everybody and the TV saw the end (${screens.map((s) => s.phone.phase).join()})`);
  screens.forEach((s) => s.stop());
  const seconds = (performance.now() - from) / 1000;
  const record = tv.phone.done?.record ?? "";
  check(record !== "" && screens.every((s) => s.phone.done?.record === record), `${name}: they were all told one record`);
  const truth = new Map<number, number>();
  const watched = { ...game, step: (s: PartyState, turn: Parameters<typeof game.step>[1]) => {
    const next = game.step(s, turn);
    truth.set(next.tick, drawn(game, game.view ? game.view(next, -1) : next));
    return next;
  } };
  const replay = replayCrowdRecord(watched, seed, setup, record);
  check(!replay.flagged && replay.result.seats.length === seats, `${name}: it replays, all ${seats} in it (${replay.reason ?? "ok"})`);
  check(screens.every((s) => s.phone.desyncs === 0), `${name}: no copy ever differed (${screens.map((s) => s.phone.desyncs).join()})`);
  const wrong = [...tv.drew].filter(([tick, sum]) => tick > 0 && truth.get(tick) !== sum).length;
  check(tv.drew.size > 400 && !wrong, `${name}: every settled picture the TV drew is the match as stored (${wrong} of ${tv.drew.size} not)`);
  const ahead = [...tv.ahead].sort((a, b) => a - b);
  const most = ahead[Math.floor(ahead.length * 0.95)]!;
  check(most <= 9 && tv.settledDraws * 2 > ahead.length, `${name}: the TV hardly has to guess (${Math.round((100 * tv.settledDraws) / ahead.length)}% of its pictures were all settled; 19 in 20 no more than ${Math.round((most * 1000) / 60)} ms past it)`);
  check(tv.sent === tv.joins, `${name}: the TV sent its ticket and nothing else (${tv.sent} of ${tv.joins})`);
  const state = replay.state as PartyState;
  check(screens[1]!.joins > 1 && state.seats[1]!.here === 1, `${name}: whoever dropped came back to the same figure`);
  if (seats > 3) check(screens[2]!.joins > 1 && state.seats[2]!.here === 1, `${name}: whoever lost the seat has it again`);
  check(bots[seats - 1]!.inputs > 20 && replay.record.logs[seats - 1]!.length > 20, `${name}: the slow phone played (${replay.record.logs[seats - 1]!.length} inputs counted)`);
  check(await until(() => told.some((t) => t.body?.round === round), 5_000), `${name}: the main app was told`);
  await sleep(400);
  const calls = told.filter((t) => t.body?.round === round);
  check(calls.length === 1 && calls[0]!.signed && calls[0]!.body?.record === record, `${name}: once, signed, with the same record (${calls.length})`);
  const scores = replay.result.seats.map((seat) => grader.grade(puzzle, replay as never, seat).score);
  check(scores.every((s) => s >= 0 && s <= 200), `${name}: it grades (${scores.join()})`);
  const [sent, got, chars] = (["sent", "got", "chars"] as const).map((k) => screens.reduce((n, s) => n + s[k], 0)) as [number, number, number];
  check.note(`${name} and a TV, ${seconds.toFixed(0)} s: ${(sent / seconds).toFixed(0)} messages a second in, ${(got / seconds).toFixed(0)} out, ${(chars / 1024 / (seats + 1) / seconds).toFixed(1)} KiB a second to each screen; scores ${scores.join(", ")}`);
}

try {
  await worker.start([`LIVE_HMAC_KEY:${SIM_SECRET}`, "LIVE_CROWD:on", `APP_SETTLE_URL:http://127.0.0.1:${app.port}/api/live/settle`]);
  const cpu = worker.cpuMs();
  const from = performance.now();
  // Every room of every game at once: each is an object of its own.
  await Promise.all(games.flatMap((type) => [3, 8, 16].map((seats) => room(type, seats, 1 + PARTY_TYPES.indexOf(type) * 3 + [3, 8, 16].indexOf(seats)))));
  const wall = performance.now() - from;
  check.note(`the runtime used ${(((worker.cpuMs() - cpu) / wall) * 100).toFixed(0)}% of one core for ${games.length * 3} rooms at once`);
  check(!/\[crowd\] the record/.test(worker.log), "the object logged no record that doesn't replay");
} catch (error) {
  check(false, String(error));
} finally {
  await worker.end();
  app.stop(true);
}
check.report();
process.exit(0);
