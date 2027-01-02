/**
 * live-gate-check: finding 11 of the live server's audit, and what is left of 14, 15 and 17 (docs/live/audit-fixes-dec26.md).
 *
 *  1. The player's one line to a match (src/lib/live/match/line.ts), against the real hosts on a simulated network and clock:
 *     lost and dead lines, sleep, two screens, tickets, the end.
 *  2. What may be dealt live (gate.ts), and the way back.
 *  3. A live game's rules can't move under it: fixed matches played by fixed inputs come out as they were recorded
 *     (scripts/fixtures/live-golden.json; `--record` adds the ones that aren't there and never changes one that is).
 *  4. The budgets: the whole match sent again, and the gathering's own clock.
 *
 *   bun scripts/live-gate-check.ts [--record]
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { CrowdPhone } from "../src/lib/live/crowd/phone";
import { fieldChecksum, type AnyFieldGame } from "../src/lib/live/field/game";
import { FIELD_SUPPORTED, fieldGameFor } from "../src/lib/live/field/games";
import { FieldHost, type FieldOut } from "../src/lib/live/field/host";
import { FieldPhone } from "../src/lib/live/field/phone";
import { dealtLive } from "../src/lib/live/field/round";
import { puckRushLiveGame } from "../src/lib/live/games/puckrush/game";
import { rallyLiveGame } from "../src/lib/live/games/rally/game";
import { sprintLiveGame } from "../src/lib/live/games/sprint/race";
import { CROWD_SUPPORTED, crowdGameFor } from "../src/lib/live/crowd/games";
import { levelOfPuzzle, LEVELS } from "../src/lib/levels/levels";
import type { PuzzleData } from "../src/lib/duel/types";
import type { MatchLine, MatchLineState } from "../src/lib/live/match/line";
import { SecretDraw } from "../src/lib/live/match/draw";
import { RACES } from "../src/lib/live/games/race/races";
import { raceFixture, raceName } from "./live-race-kit";
import { checker, same } from "./live-field-prove";
import { MemoryRow, SIM_ROOM, SIM_SECRET, simTicket } from "./live-field-sim";
import { pair, Room } from "./live-fix-kit";
import { SimClock, T0 } from "./live-show-sim";

const check = checker("live-gate-check");
const ROOT = join(import.meta.dir, "..");
const has = async <M>(load: () => Promise<M>): Promise<M | null> => load().catch(() => null);
const lineOf = await has(() => import("../src/lib/live/match/line"));
const gate = await has(() => import("../src/lib/live/match/gate"));

/* ------------------------------ 1. The line ------------------------------ */

/** The match's object, as the Worker keeps it: a seat's newest socket has it. */
class Net {
  readonly clock = new SimClock();
  readonly host = new FieldHost({ secret: SIM_SECRET, store: new MemoryRow(), games: () => puckRushLiveGame as unknown as AnyFieldGame, now: T0 });
  private readonly seats = new Map<number, { hear(text: string): void; close(code: number): void }>();
  /** The match was sent whole this often; sockets opened, and open now. */
  opened = 0;
  up = true;
  /** Signing and checking a ticket take real time: the simulated clock waits for them. */
  private busy = 0;
  async real<T>(work: Promise<T>): Promise<T> {
    this.busy++;
    return work.finally(() => this.busy--);
  }
  async run(ms: number): Promise<void> {
    for (const end = this.clock.at + ms; this.clock.at < end; ) {
      await this.clock.run(Math.min(10, end - this.clock.at));
      while (this.busy) await new Promise((r) => setImmediate(r));
    }
  }
  constructor() {
    const tick = (): void => {
      this.deliver(this.host.wake(this.clock.at));
      this.clock.setTimeout(tick, 30);
    };
    this.clock.setTimeout(tick, 30);
  }
  deliver(out: readonly FieldOut[] | "flood"): void {
    if (out !== "flood") for (const { seat, msg } of out) this.seats.get(seat)?.hear(JSON.stringify(msg));
  }
  get open(): number {
    return this.seats.size;
  }
  socket(on: { open(): void; message(text: string): void; close(code: number): void }, dead: () => boolean, ms = 20) {
    this.opened++;
    let shut = false;
    let seat: number | null = null;
    const me = {
      hear: (text: string) => void this.clock.setTimeout(() => dead() || on.message(text), ms),
      close: (code: number) => {
        if (shut) return;
        shut = true;
        if (seat !== null && this.seats.get(seat) === me) {
          this.seats.delete(seat);
          this.host.leave(seat);
        }
        this.clock.setTimeout(() => on.close(code), ms);
      },
    };
    this.clock.setTimeout(() => (this.up ? shut || dead() || on.open() : me.close(1006)), ms);
    const hear = async (text: string): Promise<void> => {
      if (shut || dead()) return;
      if (seat !== null) return this.deliver(this.host.receive(seat, text, this.clock.at));
      const hello = JSON.parse(text) as { ticket: string; c: number };
      const a = await this.real(this.host.admit(hello.ticket, `${SIM_ROOM}:0:1`, this.clock.at));
      if (!a.ok) {
        me.hear(JSON.stringify({ v: 1, m: "err", why: a.why }));
        return me.close(4401);
      }
      this.seats.get(a.seat)?.close(4000);
      seat = a.seat;
      this.seats.set(seat, me);
      this.deliver(this.host.join(seat, hello.c, this.clock.at));
    };
    return { send: (text: string) => void this.clock.setTimeout(() => hear(text), ms), close: () => me.close(1000) };
  }
}

if (!lineOf) check(false, "a player's line to the match exists");
else {
  const screen = (net: Net, seat: number, over: { exp?: () => number; ticket?: () => Promise<{ ok: false; message: string; over?: boolean } | null> } = {}) => {
    const phone = new FieldPhone(puckRushLiveGame);
    const s = { phone, states: [] as MatchLineState[], why: "", tickets: 0, dead: false, line: null as unknown as MatchLine };
    s.line = lineOf.openMatchLine({
      phone, clock: net.clock, onState: (state, why) => void (s.states.push(state), (s.why = why)),
      ticket: async () => {
        s.tickets++;
        const no = await over.ticket?.();
        return no ?? { ok: true, ticket: await net.real(simTicket({ type: puckRushLiveGame.id, rev: puckRushLiveGame.rev, seat: seat + 1, ...(over.exp ? { exp: over.exp() } : {}) })) };
      },
      open: (_ticket, on) => net.socket(on, () => s.dead),
    });
    return s;
  };

  const net = new Net();
  const [a, b] = [screen(net, 0), screen(net, 1)];
  await net.run(6_000);
  check(a.phone.phase === "playing" && b.phone.phase === "playing" && a.line.state === "live" && a.tickets === 1, `both are in and it plays (${a.line.state}, ${b.line.state})`);

  // The line drops with no word: noticed, and back well inside the ten seconds.
  a.dead = true;
  await net.run(3_000);
  check(a.states.at(-1) === "lost", `a dead line is noticed (${a.states.join()})`);
  a.dead = false;
  await net.run(3_500);
  check(a.line.state === "live" && !net.host.done && net.open === 2, `and the match goes on (${a.line.state})`);
  check(a.tickets === 1, "on the ticket it has: the app isn't asked again for each lost line");

  // The server is away for four seconds: no hammering.
  const before = net.opened;
  net.up = false;
  a.dead = true;
  await net.run(6_000);
  const tries = net.opened - before;
  net.up = true;
  a.dead = false;
  check(tries >= 2 && tries <= 6, `a server that is away is asked again at growing gaps (${tries} tries in 6 s)`);
  await net.run(2_500);
  check(a.line.state === "live" && !net.host.done, "and found again");

  // Another screen of the same player.
  const a2 = screen(net, 0);
  await net.run(8_000);
  check(a2.line.state === "live" && a.line.state === "elsewhere" && net.open === 2 && !net.host.done, `two screens of one player: the newer has the seat and the older says so (${a.line.state}, ${a2.line.state})`);
  const quiet = net.opened;
  a.line.hide();
  a.line.show();
  await net.run(2_000);
  check(net.opened === quiet, "and neither sleep nor waking makes it take the seat back");
  a.line.again();
  await net.run(2_000);
  check(a.line.state === "live" && a2.line.state === "elsewhere", "only the player's own ask does");

  // Asleep: nothing said, no socket; awake: at once.
  a.line.hide();
  await net.run(3_000);
  check(a.line.state === "hidden" && net.open === 1, `out of sight it is silent and holds no line (${a.line.state}, ${net.open})`);
  a.line.show();
  await net.run(300);
  check(a.line.state === "live" && !net.host.done, "in sight it is back at once");
  check([a.phone, b.phone, a2.phone].every((p) => p.desyncs === 0), "and no copy of the match differed");

  // The end, and the app's word.
  b.line.hide();
  await net.run(14_000);
  check(net.host.done && a.line.state === "pending", `over, and not said to be won yet (${a.line.state})`);
  a.dead = true;
  await net.run(9_000);
  a.dead = false;
  net.deliver(net.host.told("stored"));
  await net.run(3_000);
  check(a.line.state === "settled" && a.phone.done?.kept === "stored", `the app's word ends it, though the line was lost meanwhile (${a.line.state})`);
  const last = net.opened;
  b.line.show();
  await net.run(1_000);
  check(b.line.state === "settled" && b.phone.done?.result?.winner === 0, "the one who slept hears how it ended");
  await net.run(30_000);
  check(net.opened === last + 1 && net.open <= 1, "and nobody connects again after it");

  // Tickets: a stale one is changed once, a refused player isn't let try for ever, and `over` is the end.
  const old = new Net();
  let n = 0;
  const c = screen(old, 0, { exp: () => (n++ === 0 ? T0 - 1 : T0 + 600_000) });
  await old.run(2_000);
  check(c.phone.phase === "waiting" && c.tickets === 2, `a ticket that has run out is asked for again (${c.phone.phase}, ${c.tickets})`);
  const d = screen(old, 1, { exp: () => T0 - 1 });
  await old.run(30_000);
  check(d.line.state === "refused" && d.tickets === 2 && d.why === "ticket expired", `one the match won't have stops, and says why (${d.line.state}, ${d.tickets}, ${d.why})`);
  let shut = false;
  const e = screen(old, 1, { ticket: async () => ({ ok: false, message: shut ? "That round is over." : "", over: shut }) });
  await old.run(5_000);
  check(e.line.state === "connecting" && e.tickets > 2, "no ticket for now: it asks again");
  shut = true;
  await old.run(5_000);
  const asks = e.tickets;
  await old.run(20_000);
  check(e.line.state === "refused" && e.tickets === asks, "none to be had: it stops");
}

/* ------------------------------ 2. What may be dealt ------------------------------ */

if (!gate) check(false, "there is a gate before a live round is dealt");
else {
  const { mayDealLive, liveSupport, LIVE_STAGES } = gate;
  const game = "rallylive@1";
  const all = { game, switches: [true, true], support: { on: true, games: FIELD_SUPPORTED }, phones: [[game], [game]], seats: [2, 2] as const, stages: [game] };
  const why = (over: object) => {
    const a = mayDealLive({ ...all, ...over });
    return a.ok ? "yes" : a.why;
  };
  check(why({}) === "yes", "with everything there a round may be dealt live");
  const doubts: [string, object][] = [
    ["switched off", { switches: [true, false] }], ["switched off", { switches: [] }], ["no screen for it", { stages: [] }], ["the live server isn't there", { support: null }],
    ["the live server is off", { support: { on: false, games: FIELD_SUPPORTED } }], ["the live server hasn't this game", { support: { on: true, games: ["rallylive@2"] } }],
    ["players", { phones: [[game]] }], ["players", { phones: [[game], [game], [game]] }], ["a phone can't play it", { phones: [[game], null] }], ["a phone can't play it", { phones: [[game], ["rallylive@2"]] }],
  ];
  for (const [want, over] of doubts) check(why(over) === want, `any one thing missing is a no: ${want} (${why(over)})`);
  check(LIVE_STAGES.length === 0 && [...FIELD_SUPPORTED, ...CROWD_SUPPORTED].every((g) => mayDealLive({ ...all, game: g, stages: undefined, phones: [[g], [g]], support: { on: true, games: [g] } }).ok === false), "no live game has a player's screen yet, so none can be dealt whatever is switched on");

  const says = (body: unknown, status = 200) => liveSupport("field", "https://x.test", (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch);
  check(same(await says({ v: 1, on: true, games: [game] }), { on: true, games: [game] }), "the live server's word is read");
  const odd = await Promise.all([says({ v: 2, on: true, games: [game] }), says({ v: 1, on: "yes", games: [game] }), says({ v: 1, on: true }), says({}, 503), liveSupport("field", "https://x.test", (() => Promise.reject(new Error("down"))) as unknown as typeof fetch)]);
  check(odd.every((o) => o === null), "another protocol, half an answer, an error or silence is no word at all");
  const hangs = ((_: string, init: RequestInit) => new Promise((_r, no) => init.signal!.addEventListener("abort", () => no(new Error("aborted"))))) as unknown as typeof fetch;
  const t = performance.now();
  check((await liveSupport("field", "https://x.test", hangs, 100)) === null && performance.now() - t < 2_000, "and a live server that never answers doesn't hold the deal up");
}
const worker = readFileSync(join(ROOT, "workers/live/src/index.ts"), "utf8");
check(/on === "on" \|\| on === "drain"/.test(worker) && /on: env\.LIVE_FIELD === "on" &&/.test(worker) && /on: env\.LIVE_CROWD === "on" &&/.test(worker), 'the way back: "drain" plays what was dealt and tells the app to deal no more (live-field-worker-check opens a match on it)');

/* ------------------------------ 3. The rules stay as they were ------------------------------ */

/** The same inputs on every machine: every seat, every few ticks, anything its ranges take. */
function golden(game: { id: string; runTicks: number; inputRanges: readonly { k: number; [p: string]: unknown }[] }, seats: number, run: { state: unknown; step(inputs: (ArcadeInputEvent | null)[]): void; over(): boolean; sums(): number[] }): string {
  let x = 0x2545f491;
  const next = (n: number): number => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return (x >>> 0) % n;
  };
  const marks: number[] = [];
  let t = 0;
  while (t < game.runTicks && !run.over()) {
    t++;
    run.step(Array.from({ length: seats }, () => {
      if (next(7) !== 0) return null;
      const r = game.inputRanges[next(game.inputRanges.length)]!;
      const [a, b, c, d] = ["a", "b", "c", "d"].map((p) => {
        const [low, high] = (r[p] as [number, number] | undefined) ?? [0, 0];
        return low + next(high - low + 1);
      }) as [number, number, number, number];
      return { t, k: r.k, a, b, c, d };
    }));
    if (t % 300 === 0) marks.push(fieldChecksum(run.sums()));
  }
  return `${t}:${[...marks, fieldChecksum(run.sums())].map((n) => n.toString(36)).join(".")}`;
}
const now: Record<string, string> = {};
for (const name of FIELD_SUPPORTED) {
  const [id, rev] = name.split("@") as [string, string];
  const game = fieldGameFor(id, Number(rev))!;
  const plays = (level: (typeof LEVELS)[number], decider: boolean, seed = 77): string => {
    let state = game.init(seed, { level, decider });
    return golden(game as never, 2, { state, step: (i) => void (state = game.step(state, i)), over: () => game.isOver(state), sums: () => [...game.sums(state), ...game.standing(state).points, game.standing(state).winner ?? -1] });
  };
  const byLevel = LEVELS.map((l) => plays(l, false));
  for (const [i, l] of LEVELS.entries()) now[`${name} ${l}`] = byLevel[i]!;
  now[`${name} decider`] = plays("normal", true);
  const one = new Set(byLevel).size === 1;
  const claims = !!(game as { oneLevel?: true }).oneLevel;
  // Curl Champ's rules are one, and its level is how much of the aim is drawn (view.ts), so its rounds keep theirs.
  check(name === "curlchamp@1" ? one && !claims : one === claims, `${name}: ${claims ? "plays the same at every level and says so" : "has levels, and keeps them"}`);
  const dealt = dealtLive({ type: "rally", seed: 1, level: "hard" } as unknown as PuzzleData, game);
  check(levelOfPuzzle(dealt) === (claims ? null : "hard"), `${name}: a round dealt at Hard is ${claims ? "Normal, the level it plays" : "Hard"}`);
}
{
  const setup = { level: "normal" as const, deal: [3_000, 60, 30, 12, 13_720, 22_860, 32_000] };
  let state = sprintLiveGame.init(77, setup);
  const step = (inputs: (ArcadeInputEvent | null)[]): void => void (state = sprintLiveGame.step(state, { inputs, enter: state.tick === 0 ? [0, 1, 2] : [], leave: [] }));
  now[CROWD_SUPPORTED[0]!] = golden(sprintLiveGame as never, 3, { state, step, over: () => sprintLiveGame.isOver(state), sums: () => sprintLiveGame.sums(state) });
}
for (const name of CROWD_SUPPORTED.slice(1)) {
  const [id, rev] = name.split("@") as [string, string];
  const game = crowdGameFor(id, Number(rev))!;
  const here = [0, 1, 2, 3, 4, 5, 6, 7];
  // A race is run on a round that was dealt: its course is in the deal.
  const race = RACES.find((solo) => solo.id === id && solo.rev === Number(rev));
  const on = race ? raceFixture(raceName(race)) : { seed: 77, setup: { level: "normal" as const, deal: [] } };
  let state = game.init(on.seed, { ...on.setup, rules: 1 });
  // Its secrets, if it has any, from the tests' own key: without them it would wait on its first tick for good.
  const secrets = game.secrets && new SecretDraw(SIM_SECRET, { room: SIM_ROOM, gi: 0, round: 1, game: id, rev: Number(rev), seed: on.seed });
  const step = (inputs: (ArcadeInputEvent | null)[]): void => {
    const asks = (secrets && game.secrets!.opens(state)) || [];
    state = game.step(state, { inputs, enter: state.tick === 0 ? here : [], leave: [], ...(asks.length ? { opened: secrets!.open(asks) } : {}) });
  };
  now[name] = golden(game as never, here.length, { state, step, over: () => game.isOver(state), sums: () => [...game.sums(state), ...game.standing(state).points] });
}
const FIXTURE = join(ROOT, "scripts/fixtures/live-golden.json");
const kept = existsSync(FIXTURE) ? (JSON.parse(readFileSync(FIXTURE, "utf8")) as Record<string, string>) : {};
if (process.argv.includes("--record")) {
  const added = Object.keys(now).filter((k) => !(k in kept));
  writeFileSync(FIXTURE, `${JSON.stringify({ ...kept, ...Object.fromEntries(added.map((k) => [k, now[k]])) }, null, 2)}\n`);
  console.log(`  recorded ${added.length} new`);
} else for (const [k, v] of Object.entries(now)) check(kept[k] === v, `${k}: plays as it was recorded`);
const source = (f: string): string => readFileSync(join(ROOT, "src/lib/live/games", f), "utf8");
check(!/\bCURLING_REV\b/.test(source("curlchamp/sheet.ts")) && !/\bPOOL_REV\b/.test(source("cueball/game.ts") + source("cueball/view.ts")) && !/BLOCKFALL6_LEVELS/.test(source("blockzone/game.ts")), "no live game follows a solo game's latest version");

/* ------------------------------ 4. Budgets, and the gathering ------------------------------ */
{
  const p = await pair(rallyLiveGame);
  p.wake(3_100);
  const from = p.mail.length;
  for (let i = 0; i < 100; i++) p.raw(0, 4_000 + i * 5, { m: "again" });
  const sent = p.mail.slice(from).filter((m) => m.msg.m === "start").length;
  check(sent >= 2 && sent <= 3, `asked a hundred times in half a second, the pair's match is sent whole ${sent} times`);
}
{
  const deal = [3_000, 60, 30, 12];
  const phone = new CrowdPhone(sprintLiveGame);
  const r = Room.of(sprintLiveGame, { level: "normal", deal }, [1, 2, 3]);
  const tell = (): void => {
    const { msg } = r.mail.filter((m) => m.msg.m === "wait").at(-1)!;
    phone.receive(JSON.stringify(msg), T0);
  };
  await r.join(0, 0);
  tell();
  check(!phone.enough && phone.by === T0 + 15_000, `a runner alone is told when the race is called off, not when it starts (${phone.by - T0} ms, ${phone.enough})`);
  await r.join(1, 2_000);
  tell();
  const starts = phone.by - T0;
  check(phone.enough && starts < 15_000, `with two there it is the start, ${starts} ms`);
  const leave = r.host.leave as unknown as (seat: number, now: number) => ReturnType<typeof r.host.leave>;
  r.keep(3_000, leave.call(r.host, 1, T0 + 3_000) ?? []);
  tell();
  check(!phone.enough && phone.by === T0 + 15_000, "and when one leaves it is said again");
}
{
  const kit = await has(() => import("../workers/live/src/sockets"));
  const Sockets = kit?.Sockets as unknown as (new (ctx: unknown) => { mayJoin?(seat: number, now: number): boolean }) | undefined;
  const s = Sockets && new Sockets({ getWebSockets: () => [] });
  const joins = (seat: number, from: number) => Array.from({ length: 40 }, (_, i) => s?.mayJoin?.(seat, from + i * 100)).filter(Boolean).length;
  check(joins(0, 0) === 12 && joins(1, 0) === 12 && joins(0, 20_000) === 12, "a seat may come back twelve times in ten seconds, whoever else does");
}
const read = (f: string): string => readFileSync(join(ROOT, f), "utf8");
const switches = ["src/config/liveFieldConfig.ts", "src/config/livePuckRushConfig.ts", "src/config/liveRoomConfig.ts", "src/config/partyRoomsConfig.ts", "src/lib/live/games/blockzone/switch.ts"].flatMap((f) => [...read(f).matchAll(/export const ([A-Z_]+)(?:: boolean)? = (\w+)/g)].map((m) => `${m[1]}=${m[2]}`));
check(switches.length === 6 && switches.every((x) => x.endsWith("=false")), `everything is switched off in the app (${switches.join(", ")})`);
check(/"vars": \{ "APP_SETTLE_URL": "", "LIVE_FIELD": "off", "LIVE_CROWD": "off", "LIVE_SHOW": "off" \}/.test(read("workers/live/wrangler.jsonc")), "and in the live server");
check(/"head_sampling_rate": 0\.1\b/.test(readFileSync(join(ROOT, "workers/live/wrangler.jsonc"), "utf8")), "one visit in ten is logged");
check.report();
process.exit(0);
