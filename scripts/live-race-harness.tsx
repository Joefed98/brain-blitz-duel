/**
 * The page behind live-race-screen-check and the races' sheets (docs/live/races.md): the app's own room route, built with the
 * races' switches on, in a room of up to sixteen whose round is a live race. The live server (crowd/host.ts) runs in the page
 * behind a stand-in WebSocket with a delay; everybody else plays a recorded run on a phone of their own, and this player's
 * thumbs are a recorded run too, given to the stage as the audit gives one. Nothing here is app code.
 */
import { decodeInputEvents, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { crowdGameFor } from "../src/lib/live/crowd/games";
import { CrowdHost, CrowdRows, type CrowdOut } from "../src/lib/live/crowd/host";
import { CrowdPhone } from "../src/lib/live/crowd/phone";
import { signCrowdTicket } from "../src/lib/live/crowd/protocol";
import { fieldMatchName } from "../src/lib/live/field/host";
import type { CrowdSetup } from "../src/lib/live/crowd/game";
import { MemoryRows } from "../src/lib/live/field/rows";
import type { FieldClientMessage } from "../src/lib/live/field/protocol";
import type { RaceField } from "../src/lib/live/games/race/field";

export interface RaceScene {
  game: string;
  rev: number;
  seed: number;
  setup: CrowdSetup;
  /** Each seat's run, as a solo log; a null never comes. */
  runs: (string | null)[];
  /** This phone's seat, and what its player does (false: nothing, for a check that puts its own fingers on). */
  me: number;
  thumbs?: boolean;
  /** When each seat comes, ms after this phone asks. */
  arrive?: number[];
  /** ms there and back, by seat or for all. */
  ms?: number | number[];
  /** A seat's line drops from a tick of the race, for this long. */
  drops?: { seat: number; tick: number; forMs: number }[];
  from?: "intro" | "puzzle";
  /** Keep the room in the race once it is over. */
  hold?: boolean;
  /** Straight to the result of this record, on a phone that has just been opened again. */
  record?: string;
  /** The app has no record of the race. */
  noRecord?: boolean;
}
interface Bench {
  scene: RaceScene;
  tick: number;
  done: boolean;
  desyncs: number;
  /** How often the app was asked for the race's record. */
  asked: number;
}
interface Room {
  duel: Record<string, unknown> & { phase: string };
  players: { player_slot: number; intro_ready_round: number }[];
  results: object[];
}
const w = window as unknown as { __race: Bench; __settleRace: (record: string) => Promise<object[]>; __harness: { room: Room; call: (m: string, n: string) => unknown }; __DUELZ_AUDIT_INPUT__?: { events: ArcadeInputEvent[] } };
const bench = w.__race;
const { scene } = bench;
Object.assign(bench, { tick: 0, done: false, desyncs: 0, asked: 0 });
const SECRET = "live-race-screen-check-secret-0123456789";
const ROOM = "3f0f4c1e-5a52-4f0e-9f55-0d7f6a1b2c3d";
const game = crowdGameFor(scene.game, scene.rev)!;
const slots = scene.runs.map((_, seat) => seat + 1);
const ticket = (slot: number, role: "player" | "tv" = "player") => signCrowdTicket({ kind: "crowd", room: ROOM, gi: 0, round: 1, game: scene.game, rev: scene.rev, seed: scene.seed, ...scene.setup, t0: 0, role, slot, slots, dark: false, exp: 8e15 }, SECRET);
const NAME = fieldMatchName(ROOM, 0, 1);
const host = new CrowdHost({ secret: SECRET, store: new CrowdRows(new MemoryRows()), games: () => game, now: Date.now() });
const hop = (seat: number): number => (Array.isArray(scene.ms) ? (scene.ms[seat] ?? 60) : (scene.ms ?? 60)) / 2;

const down: (((body: string) => void) | null)[] = scene.runs.map(() => null);
const deliver = (out: readonly CrowdOut[]): void => {
  for (const { to, msg } of out) {
    const body = JSON.stringify(msg);
    for (const [seat, line] of down.entries()) if (line && (to === "all" || to === seat)) setTimeout(() => down[seat] === line && line(body), hop(seat));
  }
};
async function up(seat: number, body: string): Promise<void> {
  const msg = JSON.parse(body) as FieldClientMessage;
  if (msg.m === "hello") {
    const a = await host.admit(msg.ticket, NAME, Date.now());
    if (a.ok) deliver(host.join(seat, Date.now()));
    return;
  }
  const out = host.receive(seat, body, Date.now());
  if (out !== "flood") deliver(out);
}
const leave = (seat: number): void => {
  if (!down[seat]) return;
  down[seat] = null;
  deliver(host.leave(seat, Date.now()));
};
setInterval(() => {
  const wake = host.nextWake(Date.now());
  if (wake !== null && wake <= Date.now()) deliver(host.wake(Date.now()));
}, 10);

/* This phone's line: the app's own code over a stand-in socket. */
let blocked = false;
let mine: BenchSocket | null = null;
class BenchSocket {
  onopen: (() => void) | null = null;
  onmessage: ((e: { data: string }) => void) | null = null;
  onclose: ((e: { code: number }) => void) | null = null;
  constructor() {
    if (blocked) return void setTimeout(() => this.onclose?.({ code: 1006 }), 60);
    mine = this;
    setTimeout(() => {
      if (mine !== this) return;
      down[scene.me] = (body) => this.onmessage?.({ data: body });
      this.onopen?.();
    }, hop(scene.me));
  }
  send(body: string): void {
    if (mine !== this) return;
    others();
    setTimeout(() => mine === this && void up(scene.me, body), hop(scene.me));
  }
  close(): void {
    if (mine !== this) return;
    mine = null;
    leave(scene.me);
  }
  cut(): void {
    this.close();
    this.onclose?.({ code: 1006 });
  }
}
const RealSocket = window.WebSocket;
window.WebSocket = new Proxy(RealSocket, { construct: (_t, [url]: [string]) => (String(url).includes("/live/crowd/ws") ? (new BenchSocket() as object) : new RealSocket(url)) });

/* Everybody else: a phone each, and a recorded run. */
interface Other {
  phone: CrowdPhone<RaceField>;
  log: ArcadeInputEvent[];
  next: number;
  out: boolean;
}
const rest = new Map<number, Other>();
async function come(seat: number): Promise<void> {
  const it = rest.get(seat)!;
  it.out = false;
  const hello = it.phone.hello(await ticket(seat + 1), Date.now());
  down[seat] = (body) => {
    const back = it.phone.receive(body, Date.now());
    if (back) setTimeout(() => void up(seat, JSON.stringify(back)), hop(seat));
  };
  await up(seat, JSON.stringify(hello));
}
let asked = false;
function others(): void {
  if (asked) return;
  asked = true;
  for (const [seat, run] of scene.runs.entries()) {
    if (seat === scene.me || run === null) continue;
    rest.set(seat, { phone: new CrowdPhone(game as never), log: decodeInputEvents(run), next: 0, out: true });
    setTimeout(() => void come(seat), scene.arrive?.[seat] ?? 40 + seat * 25);
  }
}
const drops = [...(scene.drops ?? [])];
setInterval(() => {
  const now = Date.now();
  bench.tick = host.standing()?.tick ?? 0;
  for (const [seat, it] of rest) {
    const { phone, log } = it;
    bench.desyncs = Math.max(bench.desyncs, phone.desyncs);
    if (it.out || phone.phase !== "playing" || !phone.playing) continue;
    const target = Math.ceil(phone.time(now));
    for (let e = log[it.next]; e && e.t <= target; e = log[++it.next])
      if (e.t > phone.settled!.tick) phone.input(e.k, [e.a, e.b, e.c, e.d], now + ((e.t - 0.5 - phone.time(now)) * 1000) / 60);
    const out = phone.outgoing(now);
    if (out) setTimeout(() => void up(seat, JSON.stringify(out)), hop(seat));
  }
  const next = drops[0];
  if (next && bench.tick >= next.tick) {
    drops.shift();
    if (next.seat === scene.me) {
      blocked = true;
      mine?.cut();
      setTimeout(() => (blocked = false), next.forMs);
    } else {
      rest.get(next.seat)!.out = true;
      leave(next.seat);
      setTimeout(() => void come(next.seat), next.forMs);
    }
  }
}, 16);
if (scene.thumbs !== false && scene.runs[scene.me]) w.__DUELZ_AUDIT_INPUT__ = { events: decodeInputEvents(scene.runs[scene.me]!) };

/* The room: the race stored as the settle route does (the check grades it, with the app's own code), and the phases after it. */
const room = w.__harness.room;
const go = (phase: string, over: object = {}): void => {
  room.duel = { ...room.duel, phase, phase_started_at: new Date().toISOString(), round_started_at: new Date().toISOString(), ...over };
};
let settled = false;
let theirs: { player_slot: number; score: number }[] = [];
const store = async (record: string): Promise<void> => {
  // The others' rows are not readable before the round has closed: the reveal says their points (reveal.server.ts).
  const rows = (await w.__settleRace(record)) as { player_slot: number; score: number }[];
  theirs = rows.filter((r) => r.player_slot !== scene.me + 1);
  room.results = [...room.results, ...rows.filter((r) => r.player_slot === scene.me + 1)];
};
setInterval(() => {
  const { done } = host;
  if (settled || !done) return;
  settled = true;
  void (async () => {
    if (done.record) await store(done.record);
    deliver(host.told(done.record ? "stored" : "void"));
    bench.done = true;
    if (!scene.hold) setTimeout(() => go("reveal"), 1_200);
  })();
}, 40);

await import("./safe-area-harness");
const was = w.__harness.call;
w.__harness.call = (module, name) => {
  if (name === "crowdTicketFn") return async () => ({ ok: true, ticket: await ticket(scene.me + 1) });
  if (name === "markIntroReady" || name === "introReadyFn") return async () => (room.players = room.players.map((p) => ({ ...p, intro_ready_round: 1 })));
  // A phone that lost the record asks the app for it.
  if (name === "crowdRecordFn") return async () => (bench.asked++, { record: scene.noRecord ? null : (scene.record ?? host.done?.record ?? null) });
  if (name !== "fetchRevealPuzzle") return was(module, name);
  const own = was(module, name) as (...a: unknown[]) => Promise<object | null>;
  return async (...a: unknown[]) => {
    const said = await own(...a);
    return said && { ...said, partial: true, progress: theirs.map((r) => ({ playerSlot: r.player_slot, score: r.score })) };
  };
};
if (scene.record) {
  await store(scene.record);
  go("reveal");
} else go(scene.from ?? "puzzle");
(window as unknown as { __raceGo: typeof go }).__raceGo = go;
