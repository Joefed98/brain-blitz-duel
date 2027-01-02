/**
 * The page behind the races' TV pictures and live-race-screen-check: the app's own TvScreen on a room whose race is live. The live
 * server (crowd/host.ts) runs in the page, everybody plays a recorded run on a phone of their own, and the TV watches through a
 * stand-in WebSocket. `window.__raceTv` says what happens. Nothing here is app code.
 */
// First, as the app's page has it: the layers take their order from it.
import "../src/styles.css";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { TvScreen } from "../src/components/tv/TvScreen";
import { decodeInputEvents, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import type { PuzzleData } from "../src/lib/duel/types";
import type { CrowdSetup } from "../src/lib/live/crowd/game";
import { crowdGameFor } from "../src/lib/live/crowd/games";
import { CrowdHost, CrowdRows, type CrowdOut } from "../src/lib/live/crowd/host";
import { CrowdPhone } from "../src/lib/live/crowd/phone";
import { fieldMatchName } from "../src/lib/live/field/host";
import type { FieldClientMessage } from "../src/lib/live/field/protocol";
import { signCrowdTicket } from "../src/lib/live/crowd/protocol";
import { MemoryRows } from "../src/lib/live/field/rows";
import type { RaceField } from "../src/lib/live/games/race/field";
import type { TvCards, TvView } from "../src/lib/tv/tv";

export interface RaceTvScene {
  game: string;
  rev: number;
  seed: number;
  setup: CrowdSetup;
  puzzle: PuzzleData;
  runs: (string | null)[];
  view: TvView;
  cards: TvCards;
  /** When each seat comes, ms. */
  arrive?: number[];
  ms?: number;
  /** A line that drops, from a tick and for so long: a seat's, or the TV's. */
  drops?: { who: number | "tv"; tick: number; forMs: number }[];
  refuse?: boolean;
  /** Straight to the result of this record. */
  record?: string;
}
export interface RaceTvBench {
  scene: RaceTvScene;
  tick: number;
  done: boolean;
  sent: string[];
  record: string | null;
}
const w = window as unknown as { __raceTv: RaceTvBench; __raceScores: (record: string) => Promise<number[]> };
const bench = w.__raceTv;
const { scene } = bench;
Object.assign(bench, { tick: 0, done: false, sent: [], record: null });
const SECRET = "live-race-screen-check-secret-0123456789";
const ROOM = "3f0f4c1e-5a52-4f0e-9f55-0d7f6a1b2c3d";
const game = crowdGameFor(scene.game, scene.rev)!;
const slots = scene.runs.map((_, seat) => seat + 1);
const NAME = fieldMatchName(ROOM, 0, scene.view.round);
const ticket = (slot: number) => signCrowdTicket({ kind: "crowd", room: ROOM, gi: 0, round: scene.view.round, game: scene.game, rev: scene.rev, seed: scene.seed, ...scene.setup, t0: 0, role: slot ? "player" : "tv", slot, slots, dark: false, exp: 8e15 }, SECRET);
const host = new CrowdHost({ secret: SECRET, store: new CrowdRows(new MemoryRows()), games: () => game, now: Date.now() });
const hop = (scene.ms ?? 60) / 2;

/** Each seat's line, and the TV's under -1. */
const down = new Map<number, (body: string) => void>();
const deliver = (out: readonly CrowdOut[]): void => {
  for (const { to, msg } of out) {
    const body = JSON.stringify(msg);
    for (const [seat, line] of down) if (to === "all" || to === seat || (to === "tv" && seat < 0)) setTimeout(() => down.get(seat) === line && line(body), hop);
  }
};
async function up(seat: number, body: string): Promise<void> {
  const msg = JSON.parse(body) as FieldClientMessage;
  if (msg.m === "hello") {
    const a = await host.admit(msg.ticket, NAME, Date.now());
    if (a.ok && a.seat !== seat) throw new Error(`seat ${a.seat}, not ${seat}`);
    if (a.ok) deliver(seat < 0 ? [{ to: "tv", msg: host.watch(Date.now()) }] : host.join(seat, Date.now()));
    return;
  }
  const out = host.receive(seat, body, Date.now());
  if (out !== "flood") deliver(out);
}
setInterval(() => {
  const wake = host.nextWake(Date.now());
  if (wake !== null && wake <= Date.now()) deliver(host.wake(Date.now()));
}, 10);

/* The TV's line: the app's own code over a stand-in socket. */
let blocked = false;
let mine: TvSocket | null = null;
class TvSocket {
  onopen: (() => void) | null = null;
  onmessage: ((e: { data: string }) => void) | null = null;
  onclose: ((e: { code: number }) => void) | null = null;
  constructor() {
    if (blocked) return void setTimeout(() => this.onclose?.({ code: 1006 }), 60);
    mine = this;
    setTimeout(() => {
      if (mine !== this) return;
      down.set(-1, (body) => this.onmessage?.({ data: body }));
      this.onopen?.();
    }, hop);
  }
  send(body: string): void {
    if (mine !== this) return;
    bench.sent.push((JSON.parse(body) as { m: string }).m);
    setTimeout(() => mine === this && void up(-1, body), hop);
  }
  close(): void {
    if (mine !== this) return;
    mine = null;
    down.delete(-1);
  }
  cut(): void {
    this.close();
    this.onclose?.({ code: 1006 });
  }
}
window.WebSocket = new Proxy(window.WebSocket, { construct: (T, [url]: [string]) => (String(url).includes("/live/crowd/ws") ? (new TvSocket() as object) : new T(url)) });

/* Everybody: a phone each, and a recorded run. */
const all = scene.runs.map((run) => ({ phone: new CrowdPhone<RaceField>(game as never), log: run ? decodeInputEvents(run) : ([] as ArcadeInputEvent[]), next: 0, out: true }));
async function come(seat: number): Promise<void> {
  const it = all[seat]!;
  it.out = false;
  down.set(seat, (body) => {
    const back = it.phone.receive(body, Date.now());
    if (back) setTimeout(() => void up(seat, JSON.stringify(back)), hop);
  });
  await up(seat, JSON.stringify(it.phone.hello(await ticket(seat + 1), Date.now())));
}
if (!scene.record) for (const [seat, run] of scene.runs.entries()) if (run) setTimeout(() => void come(seat), scene.arrive?.[seat] ?? 1_500 + seat * 120);
const drops = [...(scene.drops ?? [])];
setInterval(() => {
  const now = Date.now();
  bench.tick = host.standing()?.tick ?? 0;
  for (const [seat, it] of all.entries()) {
    const { phone, log } = it;
    if (it.out || phone.phase !== "playing" || !phone.playing) continue;
    const target = Math.ceil(phone.time(now));
    for (let e = log[it.next]; e && e.t <= target; e = log[++it.next])
      if (e.t > phone.settled!.tick) phone.input(e.k, [e.a, e.b, e.c, e.d], now + ((e.t - 0.5 - phone.time(now)) * 1000) / 60);
    const out = phone.outgoing(now);
    if (out) setTimeout(() => void up(seat, JSON.stringify(out)), hop);
  }
  const next = drops[0];
  if (next && bench.tick >= next.tick) {
    drops.shift();
    if (next.who === "tv") {
      blocked = true;
      mine?.cut();
      setTimeout(() => (blocked = false), next.forMs);
    } else {
      const seat = next.who;
      all[seat]!.out = true;
      down.delete(seat);
      deliver(host.leave(seat, Date.now()));
      setTimeout(() => void come(seat), next.forMs);
    }
  }
}, 16);

/* The room: its view while the race is on, then its results. */
function Page() {
  const [view, setView] = useState(scene.view);
  useEffect(() => {
    const over = async (record: string): Promise<void> => {
      bench.record = record;
      const scores = await w.__raceScores(record);
      const was = (slot: number) => scene.view.standings.find((s) => s.slot === slot)?.total ?? 0;
      const table = scene.view.players.map((p) => ({ slot: p.slot, name: p.name, total: was(p.slot) + (scores[p.slot - 1] ?? 0), position: 1 })).sort((a, b) => b.total - a.total).map((s, i) => ({ ...s, position: i + 1 }));
      setView({ ...scene.view, phase: "result", phaseStartedAtMs: Date.now(), previousStandings: scene.view.standings, standings: table, standingsThrough: scene.view.round, roundScores: table.map((s) => ({ slot: s.slot, name: s.name, score: scores[s.slot - 1] ?? 0, place: s.position, shared: false })) });
      bench.done = true;
    };
    if (scene.record) return void over(scene.record);
    const t = setInterval(() => {
      if (!host.done) return;
      clearInterval(t);
      deliver(host.told(host.done.record ? "stored" : "void"));
      const { record } = host.done;
      if (record) setTimeout(() => void over(record), 1_200);
      else bench.done = true;
    }, 50);
    return () => clearInterval(t);
  }, []);
  const watch = async () => (scene.refuse ? { ok: false as const, message: "Live games are off." } : { ok: true as const, ticket: await ticket(0) });
  const replay = async () => ({ round: scene.view.round, puzzle: scene.puzzle, runnerUp: 0, answered: slots.length, winner: { slot: 1, name: "", score: 200, isCorrect: true, answer: "", extra: null, reactionAvgMs: null, msRemaining: 0 }, match: bench.record }) as never;
  return <TvScreen view={view} nowMs={Date.now()} cards={scene.cards} watchMatch={watch} loadReplay={replay} />;
}
createRoot(document.getElementById("root")!).render(<Page />);
