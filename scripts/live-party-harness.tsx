/**
 * The page behind live-party-screen-check and its sheets (docs/live/versus/room.md): the app's own room route, or its TV, in a room of 3
 * to 16 whose round is live. The live server (crowd/host.ts) runs in the page behind a stand-in WebSocket with a delay; everybody else
 * is a scripted player on the app's own phone code, and this phone's plays by touching the table. Nothing here is app code.
 */
import { createRoot } from "react-dom/client";
import "../src/styles.css";
import type { CrowdGame, CrowdSetup } from "../src/lib/live/crowd/game";
import type { AnyCrowdGame } from "../src/lib/live/crowd/game";
import { CrowdHost, CrowdRows, type CrowdOut } from "../src/lib/live/crowd/host";
import { CrowdPhone } from "../src/lib/live/crowd/phone";
import { signCrowdTicket } from "../src/lib/live/crowd/protocol";
import type { FieldClientMessage } from "../src/lib/live/field/protocol";
import { MemoryRows } from "../src/lib/live/field/rows";
import { cgCardOf } from "../src/lib/live/games/common/game";
import type { CommonRoomDeal } from "../src/lib/live/games/common/room";
import { cardLook, groundLook } from "../src/lib/live/games/common/table";
import { commonLayout, placesOf } from "../src/lib/live/games/common/table.renderer";
import { partyScore, type PartyState } from "../src/lib/live/games/party/party";
import { trioBox, trioLayout } from "../src/lib/live/games/trio/table.renderer";
import type { TvView } from "../src/lib/tv/tv";
import { COMMON_HAND, COMMON_PACE, PartyMind, partySkills, TRIO_HAND, TRIO_PACE, type PartyHand } from "./live-party-bot";

export interface PartyScene {
  type: "commonground" | "trio";
  seed: number;
  players: number;
  /** How good this phone's player is: 0 the quickest in the room, 1 the next (the default). */
  rank?: number;
  /** ms there and back. */
  ms?: number;
  /** When each seat comes, ms after this phone; null: never. */
  arrive?: (number | null)[];
  /** From a tick of the match a seat's line drops for this long. */
  drops?: { seat: number; tick: number; forMs: number }[];
  from?: "intro" | "puzzle";
  /** This player does nothing; or only taps at random, and is soon out of a deal. */
  idle?: boolean;
  wild?: boolean;
  /** The room's TV instead of a phone. */
  tv?: { view: TvView; cards: object };
}
export interface PartyBenchState {
  scene: PartyScene;
  tick: number;
  n: number;
  points: number[];
  took: number[];
  done: boolean;
  tvSent: string[];
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type S = PartyState<Any>;
const bench = (window as unknown as { __party: PartyBenchState }).__party;
const { scene } = bench;
Object.assign(bench, { tick: 0, n: 0, points: [], took: [], done: false, tvSent: [] });
Element.prototype.setPointerCapture = () => {};
const hand = (scene.type === "trio" ? TRIO_HAND : COMMON_HAND) as PartyHand<Any>;
const game = hand.game as CrowdGame<S> & typeof hand.game;
const n = scene.players;
/** The page's own player is always the room's first slot. */
const me = scene.tv ? -1 : 0;
const SECRET = "live-party-screen-check-secret-0123456789";
const ROOM = "3f0f4c1e-5a52-4f0e-9f55-0d7f6a1b2c3e";
const setup: CrowdSetup = { level: "normal", deal: [], rules: 1 };
const slots = Array.from({ length: n }, (_, i) => i + 1);
const ticket = (slot: number) => signCrowdTicket({ kind: "crowd", room: ROOM, gi: 0, round: 1, game: game.id, rev: game.rev, seed: scene.seed, ...setup, t0: 0, role: slot ? "player" : "tv", slot, slots, dark: false, exp: 8e15 }, SECRET);
const store = new CrowdRows(new MemoryRows());
const host = new CrowdHost({ secret: SECRET, store, games: () => game as unknown as AnyCrowdGame, now: Date.now() });
const hop = (scene.ms ?? 60) / 2;
const TV = -1;

const down = new Map<number, (body: string) => void>();
const deliver = (out: readonly CrowdOut[] | "flood"): void => {
  if (out === "flood") return;
  for (const { to, msg } of out) {
    const body = JSON.stringify(msg);
    for (const who of to === "all" ? [...down.keys()] : [to === "tv" ? TV : to]) {
      const line = down.get(who);
      if (line) setTimeout(() => down.get(who) === line && line(body), hop);
    }
  }
};
async function up(seat: number, body: string): Promise<void> {
  const msg = JSON.parse(body) as FieldClientMessage;
  if (msg.m !== "hello") return deliver(host.receive(seat, body, Date.now()));
  const a = await host.admit(msg.ticket, `${ROOM}:0:1`, Date.now());
  if (!a.ok) throw new Error(a.why);
  deliver(a.seat < 0 ? [{ to: "tv", msg: host.watch(Date.now()) }] : host.join(a.seat, Date.now()));
}
const leave = (seat: number): void => {
  if (down.delete(seat) && seat >= 0) deliver(host.leave(seat, Date.now()));
};
setInterval(() => {
  const wake = host.nextWake(Date.now());
  if (wake !== null && wake <= Date.now()) deliver(host.wake(Date.now()));
}, 15);

/* The page's own line, a phone's or the TV's: the app's code over a stand-in socket. */
let blocked = false;
let mine: BenchSocket | null = null;
let came = (): void => {};
class BenchSocket {
  onopen: (() => void) | null = null;
  onmessage: ((e: { data: string }) => void) | null = null;
  onclose: ((e: { code: number }) => void) | null = null;
  constructor() {
    if (blocked) return void setTimeout(() => this.onclose?.({ code: 1006 }), 60);
    mine = this;
    setTimeout(() => {
      if (mine !== this) return;
      down.set(me, (body) => this.onmessage?.({ data: body }));
      this.onopen?.();
    }, hop);
  }
  send(body: string): void {
    if (mine !== this) return;
    if (me === TV) bench.tvSent.push((JSON.parse(body) as { m: string }).m);
    came();
    setTimeout(() => mine === this && void up(me, body), hop);
  }
  close(): void {
    if (mine !== this) return;
    mine = null;
    leave(me);
  }
  cut(): void {
    this.close();
    this.onclose?.({ code: 1006 });
  }
}
window.WebSocket = new Proxy(window.WebSocket, { construct: (T, [url]: [string]) => (String(url).includes("/live/crowd/ws") ? new BenchSocket() : new T(url)) });

/** The app's own phone, caught as it says hello. */
let app: CrowdPhone<S> | null = null;
const others = new Map<number, CrowdPhone<S>>();
const hello = CrowdPhone.prototype.hello;
CrowdPhone.prototype.hello = function (this: CrowdPhone<S>, ...args) {
  if (![...others.values()].includes(this)) app = this;
  return hello.apply(this, args);
} as typeof hello;

const skills = partySkills(n, scene.type === "trio" ? TRIO_PACE : COMMON_PACE);
const minds = slots.map((slot) => new PartyMind(scene.seed + slot * 77, hand, skills[(slot - 1 + Math.min(n - 1, scene.rank ?? 1)) % n]!));
const out = new Set<number>();
async function join(seat: number): Promise<void> {
  const phone = others.get(seat) ?? new CrowdPhone<S>(game);
  others.set(seat, phone);
  down.set(seat, (body) => {
    const back = phone.receive(body, Date.now());
    if (back) setTimeout(() => void up(seat, JSON.stringify(back)), hop);
  });
  await up(seat, JSON.stringify(phone.hello(await ticket(seat + 1), Date.now())));
}
let asked = false;
came = () => {
  if (asked) return;
  asked = true;
  for (const slot of slots) {
    const at = scene.arrive ? (scene.arrive[slot - 1] ?? null) : slot * 120;
    if (slot - 1 !== me && at !== null) setTimeout(() => void join(slot - 1), at);
  }
};

/** A finger on the real table. */
function touch(x: number, y: number): void {
  const table = document.querySelector<HTMLElement>("[data-party-live] .pty-table");
  if (!table) return;
  const box = table.getBoundingClientRect();
  const target = document.elementFromPoint(box.left + x, box.top + y);
  if (target && table.contains(target)) target.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, clientX: box.left + x, clientY: box.top + y, pointerId: 1 }));
}
function play([, payload]: readonly [number, readonly number[]], s: S): void {
  const table = document.querySelector<HTMLElement>("[data-party-live] .pty-table");
  if (!table) return;
  const size = { width: table.clientWidth, height: table.clientHeight };
  if (scene.type === "trio") {
    const L = trioLayout(size);
    payload.slice(0, 3).forEach((tile, k) => {
      const at = trioBox(L, (s.c.table as number[]).indexOf(tile));
      setTimeout(() => touch(at.x + L.w / 2, at.y + L.h / 2), k * 90);
    });
    return;
  }
  const { ground, places } = s.c as CommonRoomDeal;
  const L = commonLayout(size);
  const card = cgCardOf(ground, payload[0]!);
  const on = places.findIndex((p) => p.card === card);
  // On the small card every other time, where there is one.
  const small = card >= 0 && on >= 0 && s.n % 2 === 1;
  const disc = small ? L.places[on]! : L.ground;
  const at = (small ? placesOf(ground.cards[card]!.pics, cardLook(ground, card)) : placesOf(ground.pics, groundLook(ground))).find((p) => p.s === payload[0]);
  if (at) touch(disc.x + at.x * disc.r, disc.y + at.y * disc.r);
}

const drops = [...(scene.drops ?? [])];
let acted = 0;
setInterval(() => {
  const now = Date.now();
  const s = (app?.settled ?? [...others.values()].find((p) => p.settled)?.settled) as S | undefined;
  if (s) Object.assign(bench, { tick: s.tick, n: s.n, points: s.players.slice(0, n).map((p) => p?.points ?? 0), took: s.players.slice(0, n).map((p) => p?.took ?? 0) });
  const next = drops[0];
  if (next && bench.tick >= next.tick) {
    drops.shift();
    if (next.seat === me) {
      blocked = true;
      mine?.cut();
      setTimeout(() => (blocked = false), next.forMs);
    } else {
      out.add(next.seat);
      leave(next.seat);
      setTimeout(() => {
        out.delete(next.seat);
        void join(next.seat);
      }, next.forMs);
    }
  }
  for (const [seat, phone] of others) {
    if (out.has(seat) || phone.phase !== "playing" || !phone.playing || phone.startsIn(now) > 0) continue;
    const seen = phone.frames(now).at(-1);
    const did = seen && minds[seat]!.think(seen, seat);
    if (did) phone.input(did[0], did[1], now);
  }
  if (!app || me < 0 || scene.idle || app.phase !== "playing" || !app.playing || app.startsIn(now) > 0) return;
  const seen = app.frames(now).at(-1);
  if (!seen || now - acted < 400) return;
  const did = scene.wild ? (seen.turn || seen.players[me]!.locked >= seen.tick || seen.tick < seen.from + 30 ? null : hand.wrong(seen, (k) => (acted + seen.tick) % k)) : minds[me]!.think(seen, me);
  if (!did) return;
  acted = now;
  play(did, seen);
}, 16);
setInterval(() => {
  for (const [seat, phone] of others) {
    const msg = out.has(seat) ? null : phone.outgoing(Date.now());
    if (msg) setTimeout(() => void up(seat, JSON.stringify(msg)), hop);
  }
}, 25);

const stored = () => {
  const { record, result } = host.done!;
  if (!record || !result) return null;
  return result.seats.map((seat) => ({ seat, score: partyScore(result.points, result.seats, seat, hand.game.tuning.par), place: result.places[seat]!, record }));
};
if (scene.tv) {
  const { TvScreen } = await import("../src/components/tv/TvScreen");
  const watch = async () => (came(), { ok: true as const, ticket: await ticket(0) });
  setInterval(() => {
    if (!host.done || bench.done) return;
    bench.done = true;
    deliver(host.told("stored"));
  }, 50);
  createRoot(document.getElementById("root")!).render(<TvScreen view={scene.tv.view} nowMs={Date.now()} cards={scene.tv.cards as never} watchMatch={watch} />);
} else {
  /* The room: the match's result stored as the settle route does, and the phases after it. */
  const w = window as unknown as { __harness: { room: { duel: { phase: string }; players: { intro_ready_round: number }[]; results: object[] }; call: (m: string, n: string) => unknown }; __partyGo: unknown };
  const { room } = w.__harness;
  const go = (phase: string): void => void (room.duel = { ...room.duel, phase, phase_started_at: new Date().toISOString(), round_started_at: new Date().toISOString() } as never);
  let revealAt = 0;
  setInterval(() => {
    const { done } = host;
    if (!bench.done && done) {
      bench.done = true;
      const rows = stored();
      if (rows)
        room.results = [
          ...room.results.filter((r) => (r as { round_number: number }).round_number !== 1),
          ...rows.map(({ seat, score, place, record }) => ({
            id: `live-${seat + 1}`, duel_id: "duel-theme", player_slot: seat + 1, round_number: 1, answer: record, is_correct: place === 1, ms_remaining: 0, reaction_avg_ms: null, correct_count: null, errors: null, score, submitted_at: new Date().toISOString(),
            extra: { crowd: { id: game.id, rev: game.rev, place, own: score, points: done.result!.points[seat], seats: rows.length, endTick: done.result!.endTick } },
          })),
        ];
      deliver(host.told(rows ? "stored" : "void"));
      revealAt = Date.now() + 900;
    }
    if (revealAt && Date.now() >= revealAt) {
      revealAt = 0;
      go("reveal");
    }
  }, 40);
  await import("./safe-area-harness");
  const was = w.__harness.call;
  w.__harness.call = (module, name) => {
    if (name === "crowdTicketFn") return async () => ({ ok: true, ticket: await ticket(me + 1) });
    if (name === "markIntroReady" || name === "introReadyFn") return async () => (room.players = room.players.map((p) => ({ ...p, intro_ready_round: 1 })));
    return was(module, name);
  };
  go(scene.from ?? "puzzle");
  w.__partyGo = go;
}
