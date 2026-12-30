/**
 * The page behind live-rally-screen-check and the compare sheets: the app's own room route (safe-area-harness.tsx), built with
 * the test address's switches on, in a room of two whose Rally round is live. The live server (field/host.ts) runs in the page
 * behind a stand-in WebSocket with a delay, against a scripted rival. `window.__rally` says what happens; nothing here is app code.
 */
import { ARCADE_INPUT_DRAG } from "../src/lib/arcade/engine";
import { FIELD_WATCHERS, FieldHost, fieldMatchName, type FieldOut } from "../src/lib/live/field/host";
import { FieldPhone } from "../src/lib/live/field/phone";
import type { FieldClientMessage } from "../src/lib/live/field/protocol";
import { liveScores } from "../src/lib/live/field/round";
import { FieldRows, MemoryRows } from "../src/lib/live/field/rows";
import type { AnyFieldGame, FieldSetup } from "../src/lib/live/field/game";
import { RALLY_LIVE_W, rallyLiveGame, type RallyLiveState } from "../src/lib/live/games/rally/game";
import { RallyLiveCamera } from "../src/lib/live/games/rally/view";
import { signLiveTicket } from "../src/lib/live/match/ticket";

export interface RallyScene {
  seed: number;
  decider?: boolean;
  /** Who wins each point; after the last, nobody misses. */
  wins: ("me" | "them")[];
  /** Returns before the one who is to lose a point misses. */
  returns?: number;
  /** ms there and back. */
  ms?: number;
  /** The rival comes after this long (absent: at once), or never. */
  rivalAfter?: number | null;
  /** From a tick of the match: a player's line drops for this long. */
  drops?: { who: "me" | "them"; tick: number; forMs: number }[];
  /** Which seat this phone has (0 by default). */
  seat?: 0 | 1;
  /** The room's phase to start from ("puzzle" by default). */
  from?: "intro" | "puzzle";
  /** What the live server says became of the result ("stored" by default). */
  keeps?: "stored" | "void";
}
interface Bench {
  scene: RallyScene;
  /** Read by the check: the match's own tick, its points as this phone sees them, and how it ended. */
  tick: number;
  points: [number, number];
  returns: [number, number];
  done: boolean;
  phases: string[];
}
const w = window as unknown as { __rally: Bench; __harness: { room: Room; call: (m: string, n: string) => unknown } };
interface Room {
  duel: Record<string, unknown> & { phase: string; current_round: number; status: string };
  players: { player_slot: number; intro_ready_round: number }[];
  results: object[];
}

const bench = w.__rally;
const { scene } = bench;
Object.assign(bench, { tick: 0, points: [0, 0], returns: [0, 0], done: false, phases: [] });
const mySeat = scene.seat ?? 0;
const SECRET = "live-rally-screen-check-secret-0123456789";
const ROOM = "3f0f4c1e-5a52-4f0e-9f55-0d7f6a1b2c3d";
const setup: FieldSetup = { level: "normal", decider: scene.decider ?? false };
const ticket = (seat: number) => signLiveTicket({ room: ROOM, gi: 0, round: 1, seat, role: "player", type: "rallylive", seed: scene.seed, rev: 1, level: "normal", t0: 0, dark: false, quiet: 1000, exp: 8e15, field: { decider: setup.decider, ranked: false, slots: [1, 2] } }, SECRET);
const store = new FieldRows(new MemoryRows());
const host = new FieldHost({ secret: SECRET, store, games: () => rallyLiveGame as unknown as AnyFieldGame, now: Date.now() });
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

/* This phone's line: the app's own code over a stand-in socket. */
let blocked = false;
let mine: BenchSocket | null = null;
const shadow = new FieldPhone(rallyLiveGame);
class BenchSocket {
  onopen: (() => void) | null = null;
  onmessage: ((e: { data: string }) => void) | null = null;
  onclose: ((e: { code: number }) => void) | null = null;
  private readonly live = !blocked;
  constructor() {
    if (!this.live) return void setTimeout(() => this.onclose?.({ code: 1006 }), 60);
    mine = this;
    setTimeout(() => {
      if (mine !== this) return;
      down[mySeat] = (body) => {
        shadow.receive(body, Date.now());
        this.onmessage?.({ data: body });
      };
      this.onopen?.();
    }, hop);
  }
  send(body: string): void {
    if (mine !== this) return;
    if ((JSON.parse(body) as { m: string }).m === "hello") shadow.hello("x", Date.now());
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

/** Where a player's paddle wants to be: under the ball, or well away from it when this point is to be lost. */
function steer(at: number, v: { x: number; leaving: boolean; ball: number; returns: readonly [number, number] }, mineToWin: boolean | null, dt: number, wander: number): number {
  const lose = mineToWin === false && v.returns[0] + v.returns[1] >= bench.returns[0];
  const target = v.leaving ? RALLY_LIVE_W / 2 : lose ? (v.x > RALLY_LIVE_W / 2 ? 45 : RALLY_LIVE_W - 45) : v.x + 26 * Math.sin(wander);
  const reach = (11 * dt * 60) / 1000;
  return Math.round(at + Math.max(-reach, Math.min(reach, target - at)));
}

/* The rival: the same phone code, driven by a script. */
const rival = new FieldPhone(rallyLiveGame);
const theirEyes = new RallyLiveCamera(rival);
const myEyes = new RallyLiveCamera(shadow);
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
let [last, theirAt, myAt] = [Date.now(), RALLY_LIVE_W / 2, RALLY_LIVE_W / 2];
let [ball, startReturns] = [-1, 0];
setInterval(() => {
  const now = Date.now();
  const dt = now - last;
  last = now;
  const next = drops[0];
  if (next && bench.tick >= next.tick) {
    drops.shift();
    const seat = next.who === "me" ? mySeat : 1 - mySeat;
    if (next.who === "me") {
      blocked = true;
      mine?.cut();
      setTimeout(() => (blocked = false), next.forMs);
    } else {
      rivalOut = true;
      leave(seat);
      setTimeout(() => {
        rivalOut = false;
        void joinRival();
      }, next.forMs);
    }
  }
  const s = shadow.settled as RallyLiveState | null;
  if (s) {
    bench.tick = s.tick;
    bench.points = [s.points[mySeat]!, s.points[1 - mySeat]!];
  }
  const winner = scene.wins[bench.points[0] + bench.points[1]];
  const v = shadow.phase === "playing" ? myEyes.view(now) : null;
  if (v) {
    if (v.ball !== ball) [ball, startReturns] = [v.ball, v.returns[0] + v.returns[1]];
    bench.returns = [startReturns + (scene.returns ?? 1), 0];
    const at = steer(myAt, v, winner ? winner === "me" : null, dt, now / 700);
    const node = document.querySelector<HTMLCanvasElement>("[data-rally-live] canvas");
    const box = node?.getBoundingClientRect();
    if (node && box && at !== myAt) {
      myAt = at;
      node.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX: box.left + (at / RALLY_LIVE_W) * box.width, clientY: box.bottom - 40, pointerId: 1, pointerType: "touch" }));
    }
  }
  const t = rivalOut ? null : rival.phase === "playing" ? theirEyes.view(now) : null;
  if (t) {
    const at = steer(theirAt, t, winner ? winner === "them" : null, dt, now / 900);
    if (at !== theirAt) rival.input(ARCADE_INPUT_DRAG, [rival.seat === 1 ? RALLY_LIVE_W - at : at], now);
    theirAt = at;
  }
}, 12);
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
setInterval(() => {
  const { done } = host;
  if (!settled && done) {
    settled = true;
    const keeps = scene.keeps ?? (done.result ? "stored" : "void");
    if (done.result && keeps === "stored") {
      const scores = liveScores(rallyLiveGame, done.result);
      room.results = [...room.results.filter((r) => (r as { round_number: number }).round_number !== 1), ...[1, 2].map((slot) => {
        const seat = slot === 1 ? mySeat : 1 - mySeat;
        return { id: `live-${slot}`, duel_id: "duel-theme", player_slot: slot, round_number: 1, answer: done.record, is_correct: done.result!.winner === seat, ms_remaining: 0, reaction_avg_ms: null, correct_count: null, errors: null, score: scores[seat], submitted_at: new Date().toISOString(), extra: { live: { id: "rallylive", rev: 1, rules: 1, ...done.result, setup, seat, slots: [1, 2] } } };
      })];
    }
    deliver(host.told(keeps));
    bench.done = true;
    revealAt = Date.now() + 900;
  }
  if (revealAt && Date.now() >= revealAt) {
    revealAt = 0;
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
(window as unknown as { __rallyGo: typeof go }).__rallyGo = go;
