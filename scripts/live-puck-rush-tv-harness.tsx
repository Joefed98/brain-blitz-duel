/** live-tv-harness.tsx for a live Puck Rush: the app's own TvScreen watching two scripted players (live-puck-rush-hand.ts). `window.__tv` says what happens. */
import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import { TvScreen } from "../src/components/tv/TvScreen";
import { PR_U } from "../src/lib/arcade/puckrush";
import { FIELD_WATCHERS, FieldHost, fieldMatchName, type FieldOut } from "../src/lib/live/field/host";
import type { AnyFieldGame, FieldSetup } from "../src/lib/live/field/game";
import { FieldPhone } from "../src/lib/live/field/phone";
import type { FieldClientMessage } from "../src/lib/live/field/protocol";
import { liveScores } from "../src/lib/live/field/round";
import { FieldRows, MemoryRows } from "../src/lib/live/field/rows";
import { PUCK_RUSH_LIVE_INPUT, puckRushLiveGame } from "../src/lib/live/games/puckrush/game";
import { PuckRushLiveCamera } from "../src/lib/live/games/puckrush/view";
import { signLiveTicket } from "../src/lib/live/match/ticket";
import "../src/styles.css";
import { Hand, nextScorer } from "./live-puck-rush-hand";
import type { TvBench } from "./live-tv-harness";

const bench = (window as unknown as { __tv: TvBench }).__tv;
const { scene } = bench;
Object.assign(bench, { tick: 0, points: [0, 0], done: false, sent: [], tickets: 0 });
const SECRET = "live-puck-rush-tv-secret-0123456789abc";
const ROOM = "3f0f4c1e-5a52-4f0e-9f55-0d7f6a1b2c3d";
const setup: FieldSetup = { level: "normal", decider: scene.decider ?? false };
const ticket = (seat: number, role: "player" | "watch") => signLiveTicket({ room: ROOM, gi: 0, round: scene.view.round, seat, role, type: "puckrushlive", seed: scene.seed, rev: 1, level: "normal", t0: 0, dark: false, quiet: 1000, exp: 8e15, field: { decider: setup.decider, ranked: false, slots: [1, 2] } }, SECRET);
const NAME = fieldMatchName(ROOM, 0, scene.view.round);
const host = new FieldHost({ secret: SECRET, store: new FieldRows(new MemoryRows()), games: () => puckRushLiveGame as unknown as AnyFieldGame, now: Date.now() });
const hop = (scene.ms ?? 60) / 2;
const now = Date.now.bind(Date);

const down = new Map<number, (body: string) => void>();
const deliver = (out: readonly FieldOut[]): void => {
  for (const { seat, msg } of out) {
    const to = down.get(seat);
    if (to) setTimeout(() => down.get(seat) === to && to(JSON.stringify(msg)), hop);
  }
};
async function up(seat: number, body: string): Promise<void> {
  const msg = JSON.parse(body) as FieldClientMessage;
  if (msg.m === "hello") {
    const a = await host.admit(msg.ticket, NAME, now());
    if (a.ok) deliver(host.join(seat, msg.c, now()));
    return;
  }
  const out = host.receive(seat, body, now());
  if (out !== "flood") deliver(out);
}
setInterval(() => {
  const wake = host.nextWake();
  if (wake !== null && wake <= now()) deliver(host.wake(now()));
}, 15);

/* The TV's line. */
let tv: TvSocket | null = null;
class TvSocket {
  onopen: (() => void) | null = null;
  onmessage: ((e: { data: string }) => void) | null = null;
  onclose: ((e: { code: number }) => void) | null = null;
  constructor() {
    tv = this;
    setTimeout(() => tv === this && this.onopen?.(), hop);
  }
  send(body: string): void {
    const msg = JSON.parse(body) as { m: string; ticket: string; c: number };
    bench.sent.push(msg.m);
    setTimeout(() => void (async () => {
      if (tv !== this || msg.m !== "hello") return;
      const a = await host.admit(msg.ticket, NAME, now());
      if (!a.ok || a.seat !== FIELD_WATCHERS) {
        this.onmessage?.({ data: JSON.stringify({ v: 1, m: "err", why: a.ok ? "a seat" : a.reason }) });
        return this.onclose?.({ code: 4401 });
      }
      down.set(FIELD_WATCHERS, (data) => tv === this && this.onmessage?.({ data }));
      deliver([{ seat: FIELD_WATCHERS, msg: host.watch(msg.c, now()) }]);
    })(), hop);
  }
  close(): void {
    if (tv !== this) return;
    tv = null;
    down.delete(FIELD_WATCHERS);
  }
}
window.WebSocket = new Proxy(window.WebSocket, { construct: (T, [url]: [string]) => (String(url).includes("/live/field/ws") ? new TvSocket() : new T(url)) });

/* The two players. */
const players = ([0, 1] as const).map((seat) => {
  const phone = new FieldPhone(puckRushLiveGame);
  return { seat, phone, eyes: new PuckRushLiveCamera(phone), hand: new Hand() };
});
async function join(p: (typeof players)[number]): Promise<void> {
  down.set(p.seat, (body) => {
    const back = p.phone.receive(body, now());
    if (back) setTimeout(() => void up(p.seat, JSON.stringify(back)), hop);
  });
  await up(p.seat, JSON.stringify(p.phone.hello(await ticket(p.seat + 1, "player"), now())));
}
void Promise.all(players.map(join));
let last = now();
setInterval(() => {
  const t = now();
  const dt = t - last;
  last = t;
  const s = players[0]!.phone.settled;
  if (s) [bench.tick, bench.points] = [s.tick, [s.goals[0], s.goals[1]]];
  const winner = nextScorer(scene.wins, (seat) => bench.points[seat]);
  for (const p of players) {
    const v = p.phone.phase === "playing" ? p.eyes.view(t) : null;
    if (!v) continue;
    const { x, y } = p.hand.move(v, winner === undefined ? null : winner === p.seat, dt);
    p.phone.input(PUCK_RUSH_LIVE_INPUT, [Math.round(x * PR_U), Math.round(y * PR_U), 1], t);
  }
}, 12);
setInterval(() => {
  for (const p of players) {
    const out = p.phone.outgoing(now());
    if (out) setTimeout(() => void up(p.seat, JSON.stringify(out)), hop);
  }
}, 25);

/* The room: its view while the match is on, then its results. */
const totals = (slot: number) => scene.view.standings.find((s) => s.slot === slot)?.total ?? 0;
function Page() {
  const [view, setView] = useState(scene.view);
  useEffect(() => {
    const t = setInterval(() => {
      if (!host.done || bench.done) return;
      bench.done = true;
      deliver(host.told("stored"));
      setTimeout(() => {
        const scores = host.done!.result ? liveScores(puckRushLiveGame, host.done!.result) : [0, 0];
        const table = [1, 2].map((slot) => ({ slot, name: scene.view.players[slot - 1]!.name, total: totals(slot) + scores[slot - 1]!, position: 1 })).sort((a, b) => b.total - a.total).map((s, i) => ({ ...s, position: i + 1 }));
        setView({ ...scene.view, phase: "result", phaseStartedAtMs: now(), previousStandings: scene.view.standings, standings: table, standingsThrough: scene.view.round, roundScores: table.map((s) => ({ slot: s.slot, name: s.name, score: scores[s.slot - 1]!, place: s.position, shared: false })) });
      }, 1_200);
    }, 50);
    return () => clearInterval(t);
  }, []);
  const watch = async () => {
    bench.tickets++;
    return scene.refuse ? { ok: false as const, message: "Live games are off." } : { ok: true as const, ticket: await ticket(1, "watch") };
  };
  const replay = async () => {
    const { record, result } = host.done!;
    const seat = result?.winner ?? 0;
    return { round: scene.view.round, puzzle: { type: "puckrush", seed: scene.seed }, runnerUp: 0, answered: 2, winner: result && { slot: seat + 1, name: "", score: 200, isCorrect: true, answer: record, extra: { live: { id: "puckrushlive", rev: 1, ...result, setup, seat, slots: [1, 2] } }, reactionAvgMs: null, msRemaining: 0 } } as never;
  };
  return <TvScreen view={view} nowMs={Date.now()} cards={scene.cards} watchMatch={watch} loadReplay={replay} />;
}
setTimeout(() => createRoot(document.getElementById("root")!).render(<Page />), scene.tvAfter ?? 0);
