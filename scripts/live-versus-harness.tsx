/**
 * The page behind live-versus-screen-check and its sheets: the app's own room route (safe-area-harness.tsx), built with the live
 * switches on, in a room of two whose round is one of the live games for two. The live server (field/host.ts) runs in the page
 * behind a stand-in WebSocket with a delay, against a scripted rival; this player is scripted too, and plays by gestures on the
 * real board. `window.__versus` says what happens; nothing here is app code. As live-rally-harness.tsx, for every such game.
 */
import type { AnyFieldGame, FieldSetup } from "../src/lib/live/field/game";
import { FIELD_WATCHERS, FieldHost, fieldMatchName, type FieldOut } from "../src/lib/live/field/host";
import { FieldPhone } from "../src/lib/live/field/phone";
import type { FieldClientMessage } from "../src/lib/live/field/protocol";
import { liveScores } from "../src/lib/live/field/round";
import { FieldRows, MemoryRows } from "../src/lib/live/field/rows";
import { signLiveTicket } from "../src/lib/live/match/ticket";
import { versusKit } from "./live-versus-bots";
import { VERSUS_SPECS } from "./live-versus-specs";

export interface VersusScene {
  key: string;
  seed: number;
  /** The puzzle's type, for the room. */
  type: string;
  decider?: boolean;
  /** Who is the better player; both alike when absent. */
  stronger?: "me" | "them";
  botSeed?: number;
  ms?: number;
  /** The rival comes after this long (absent: at once), or never. */
  rivalAfter?: number | null;
  drops?: { who: "me" | "them"; tick: number; forMs: number }[];
  seat?: 0 | 1;
  from?: "intro" | "puzzle";
  keeps?: "stored" | "void";
}
interface Bench {
  scene: VersusScene;
  tick: number;
  points: [number, number];
  done: boolean;
  phases: string[];
}
const w = window as unknown as { __versus: Bench; __harness: { room: Room; call: (m: string, n: string) => unknown } };
interface Room {
  duel: Record<string, unknown> & { phase: string; current_round: number; status: string };
  players: { player_slot: number; intro_ready_round: number }[];
  results: object[];
}
// A scripted finger has no pointer to capture.
Element.prototype.setPointerCapture = () => {};

const bench = w.__versus;
const { scene } = bench;
Object.assign(bench, { tick: 0, points: [0, 0], done: false, phases: [] });
const kit = versusKit(scene.key);
const spec = VERSUS_SPECS[scene.key]!;
const game: AnyFieldGame = kit.game;
const mySeat = scene.seat ?? 0;
const SECRET = "live-versus-screen-check-secret-0123456789";
const ROOM = "3f0f4c1e-5a52-4f0e-9f55-0d7f6a1b2c3d";
const setup: FieldSetup = { level: "normal", decider: scene.decider ?? false };
const ticket = (seat: number) => signLiveTicket({ room: ROOM, gi: 0, round: 1, seat, role: "player", type: game.id, seed: scene.seed, rev: game.rev, level: "normal", t0: 0, dark: false, quiet: 1000, exp: 8e15, field: { decider: setup.decider, ranked: false, slots: [1, 2] } }, SECRET);
const store = new FieldRows(new MemoryRows());
const host = new FieldHost({ secret: SECRET, store, games: () => game, now: Date.now() });
const hop = (scene.ms ?? 60) / 2;
const NAME = fieldMatchName(ROOM, 0, 1);

/** Each seat's line, in order, `hop` ms each way. */
const down: (((body: string) => void) | null)[] = [null, null];
const deliver = (out: readonly FieldOut[]): void => {
  for (const { seat, msg } of out) {
    const to = seat === FIELD_WATCHERS ? null : down[seat];
    if (to) setTimeout(() => down[seat] === to && to(JSON.stringify(msg)), hop);
  }
};
async function up(seat: number, body: string): Promise<void> {
  const msg = JSON.parse(body) as FieldClientMessage;
  if (msg.m === "hello") {
    const a = await host.admit(msg.ticket, NAME, Date.now());
    if (a.ok) deliver(host.join(seat, msg.c, Date.now()));
    return;
  }
  const out = host.receive(seat, body, Date.now());
  if (out !== "flood") deliver(out);
}
const leave = (seat: number): void => {
  if (!down[seat]) return;
  down[seat] = null;
  host.leave(seat);
};
setInterval(() => {
  const wake = host.nextWake();
  if (wake !== null && wake <= Date.now()) deliver(host.wake(Date.now()));
}, 15);

const bots = ([0, 1] as const).map((seat) => kit.bot(seat, (scene.botSeed ?? 5) + seat * 500, scene.stronger ? (scene.stronger === "me") === (seat === mySeat) : undefined));
const [me, them] = [bots[mySeat]!, bots[1 - mySeat]!];
const rival = them.phone;
/** The app's own phone, caught as it says hello. This player's script sees what it sees, and plays with a finger on the real board. */
let app: typeof rival | null = null;
const hello = FieldPhone.prototype.hello;
FieldPhone.prototype.hello = function (this: FieldPhone<{ tick: number }>, ...args) {
  if (this !== rival && app !== this) {
    app = this;
    const phone = this;
    const play = (k: number, payload: readonly number[]): void => {
      const board = document.querySelector<HTMLElement>("[data-versus-live] .rll-court");
      if (board) kit.gesture(board, k, phone.seat === 1 && spec.turnInput ? spec.turnInput(k, payload) : payload);
    };
    Object.assign(me, {
      phone: new Proxy(phone, {
        get(target, name) {
          if (name === "input") return play;
          const v = Reflect.get(target, name, target) as unknown;
          return typeof v === "function" ? v.bind(target) : v;
        },
      }),
    });
  }
  return hello.apply(this, args);
} as typeof hello;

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
      down[mySeat] = (body) => this.onmessage?.({ data: body });
      this.onopen?.();
    }, hop);
  }
  send(body: string): void {
    if (mine !== this) return;
    askRival();
    setTimeout(() => mine === this && void up(mySeat, body), hop);
  }
  close(): void {
    if (mine !== this) return;
    mine = null;
    leave(mySeat);
  }
  cut(): void {
    this.close();
    this.onclose?.({ code: 1006 });
  }
}
const RealSocket = window.WebSocket;
window.WebSocket = new Proxy(RealSocket, { construct: (_t, [url]: [string]) => (String(url).includes("/live/field/ws") ? (new BenchSocket() as object) : new RealSocket(url)) });

let rivalOut = false;
async function joinRival(): Promise<void> {
  const seat = 1 - mySeat;
  const hello = rival.hello(await ticket(seat + 1), Date.now());
  down[seat] = (body) => {
    const back = rival.receive(body, Date.now());
    if (back) setTimeout(() => void up(seat, JSON.stringify(back)), hop);
  };
  await up(seat, JSON.stringify(hello));
}
let asked = false;
const askRival = (): void => {
  if (!asked && scene.rivalAfter !== null) setTimeout(() => void joinRival(), scene.rivalAfter ?? 0);
  asked = true;
};
const drops = [...(scene.drops ?? [])];
let last = Date.now();
setInterval(() => {
  const now = Date.now();
  const dt = now - last;
  last = now;
  const next = drops[0];
  if (next && bench.tick >= next.tick) {
    drops.shift();
    if (next.who === "me") {
      blocked = true;
      mine?.cut();
      setTimeout(() => (blocked = false), next.forMs);
    } else {
      rivalOut = true;
      leave(1 - mySeat);
      setTimeout(() => {
        rivalOut = false;
        void joinRival();
      }, next.forMs);
    }
  }
  const s = app?.settled;
  if (s) {
    const { points } = game.standing(s as never);
    bench.tick = s.tick;
    bench.points = [points[mySeat]!, points[1 - mySeat]!];
  }
  if (!blocked && app?.phase === "playing") me.frame(now, dt);
  if (!rivalOut && rival.phase === "playing") them.frame(now, dt);
}, 16);
setInterval(() => {
  const out = rivalOut ? null : rival.outgoing(Date.now());
  if (out) setTimeout(() => void up(1 - mySeat, JSON.stringify(out)), hop);
}, 25);

/* The room: the match's result stored as the settle route does, and the phases after it. */
const room = w.__harness.room;
const go = (phase: string, over: object = {}): void => {
  room.duel = { ...room.duel, phase, phase_started_at: new Date().toISOString(), round_started_at: new Date().toISOString(), ...over };
  bench.phases.push(phase);
};
let settled = false;
let revealAt = 0;
/** The app stores the match and moves the room on in one go. */
let stored = (): void => {};
setInterval(() => {
  const { done } = host;
  if (!settled && done) {
    settled = true;
    const keeps = scene.keeps ?? (done.result ? "stored" : "void");
    if (done.result && keeps === "stored") {
      const scores = liveScores(game, done.result);
      stored = () => void (room.results = [...room.results.filter((r) => (r as { round_number: number }).round_number !== 1), ...[1, 2].map((slot) => {
        const seat = slot === 1 ? mySeat : 1 - mySeat;
        return { id: `live-${slot}`, duel_id: "duel-theme", player_slot: slot, round_number: 1, answer: done.record, is_correct: done.result!.winner === seat, ms_remaining: 0, reaction_avg_ms: null, correct_count: null, errors: null, score: scores[seat], submitted_at: new Date().toISOString(), extra: { live: { id: game.id, rev: game.rev, rules: 1, ...done.result, setup, seat, slots: [1, 2] } } };
      })]);
    }
    deliver(host.told(keeps));
    bench.done = true;
    revealAt = Date.now() + 900;
  }
  if (revealAt && Date.now() >= revealAt) {
    revealAt = 0;
    stored();
    go("reveal");
  }
}, 40);
const all = w.__harness;

await import("./safe-area-harness");
const was = all.call;
all.call = (module, name) => {
  if (name === "liveTicketFn") return async () => ({ ok: true, ticket: await ticket(mySeat + 1) });
  if (name === "markIntroReady" || name === "introReadyFn") return async () => (room.players = room.players.map((p) => ({ ...p, intro_ready_round: 1 })));
  return was(module, name);
};
go(scene.from ?? "puzzle");
(window as unknown as { __versusGo: typeof go }).__versusGo = go;
