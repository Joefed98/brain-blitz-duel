/**
 * The TV's page behind live-cueball-screen-check and its compare sheets: the app's own TvScreen on a room of two whose Cue Ball is
 * live. The live server (field/host.ts) runs in the page, two bots play on it, and the TV watches through a stand-in WebSocket.
 * Nothing here is app code.
 */
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { TvScreen } from "../src/components/tv/TvScreen";
import type { AnyFieldGame } from "../src/lib/live/field/game";
import { FIELD_WATCHERS, FieldHost, fieldMatchName, type FieldOut } from "../src/lib/live/field/host";
import { FieldPhone } from "../src/lib/live/field/phone";
import { liveScores } from "../src/lib/live/field/round";
import { FieldRows, MemoryRows } from "../src/lib/live/field/rows";
import { cueBallLiveGame } from "../src/lib/live/games/cueball/game";
import { signLiveTicket } from "../src/lib/live/match/ticket";
import type { TvCards, TvView } from "../src/lib/tv/tv";
import { CUE_SKILLS, CueBallBot } from "./live-cueball-bots";
import "../src/styles.css";

export interface CueTvScene {
  seed: number;
  view: TvView;
  cards: TvCards;
  decider?: boolean;
  /** Ticks each player thinks for. */
  think?: number;
  /** Nobody shoots after this many turns. */
  turns?: number;
  /** The first seat's player goes for good at this tick. */
  gone?: number;
}
const bench = (window as unknown as { __cuetv: { scene: CueTvScene; tick: number; points: number[]; down: number[]; done: boolean; sent: string[] } }).__cuetv;
const { scene } = bench;
Object.assign(bench, { tick: 0, points: [0, 0], down: [0, 0], done: false, sent: [] });
const SECRET = "live-cueball-tv-check-secret-0123456789ab";
const ROOM = "3f0f4c1e-5a52-4f0e-9f55-0d7f6a1b2c3d";
const setup = { level: "normal" as const, decider: scene.decider ?? false };
const ticket = (seat: number, role: "player" | "watch") => signLiveTicket({ room: ROOM, gi: 0, round: scene.view.round, seat, role, type: "cueball", seed: scene.seed, rev: 1, level: "normal", t0: 0, dark: false, quiet: 1000, exp: 8e15, field: { decider: setup.decider, ranked: false, slots: [1, 2] } }, SECRET);
const NAME = fieldMatchName(ROOM, 0, scene.view.round);
const host = new FieldHost({ secret: SECRET, store: new FieldRows(new MemoryRows()), games: () => cueBallLiveGame as unknown as AnyFieldGame, now: Date.now() });
const hop = 30;
const down = new Map<number, (body: string) => void>();
const deliver = (out: readonly FieldOut[]): void => {
  for (const { seat, msg } of out) {
    const to = down.get(seat);
    if (to) setTimeout(() => to(JSON.stringify(msg)), hop);
  }
};
setInterval(() => {
  const wake = host.nextWake();
  if (wake !== null && wake <= Date.now()) deliver(host.wake(Date.now()));
}, 15);

class TvSocket {
  onopen: (() => void) | null = null;
  onmessage: ((e: { data: string }) => void) | null = null;
  onclose: ((e: { code: number }) => void) | null = null;
  constructor() {
    setTimeout(() => this.onopen?.(), hop);
  }
  send(body: string): void {
    const msg = JSON.parse(body) as { m: string; ticket: string; c: number };
    bench.sent.push(msg.m);
    if (msg.m !== "hello") return;
    setTimeout(() => void host.admit(msg.ticket, NAME, Date.now()).then((a) => {
      if (!a.ok || a.seat !== FIELD_WATCHERS) return this.onclose?.({ code: 4401 });
      down.set(FIELD_WATCHERS, (data) => this.onmessage?.({ data }));
      deliver([{ seat: FIELD_WATCHERS, msg: host.watch(msg.c, Date.now()) }]);
    }), hop);
  }
  close(): void {
    down.delete(FIELD_WATCHERS);
  }
}
window.WebSocket = new Proxy(window.WebSocket, { construct: (T, [url]: [string]) => (String(url).includes("/live/field/ws") ? new TvSocket() : new T(url)) });

const players = [0, 1].map((seat) => ({ seat, phone: new FieldPhone(cueBallLiveGame), bot: new CueBallBot(scene.seed, seat, { ...CUE_SKILLS.expert, think: scene.think ?? 120 }), out: false }));
for (const p of players)
  void (async () => {
    down.set(p.seat, (body) => {
      const back = p.phone.receive(body, Date.now());
      if (back) setTimeout(() => host.receive(p.seat, JSON.stringify(back), Date.now()), hop);
    });
    const a = await host.admit(await ticket(p.seat + 1, "player"), NAME, Date.now());
    p.phone.hello("x", Date.now());
    if (a.ok) deliver(host.join(p.seat, Date.now(), Date.now()));
  })();
setInterval(() => {
  const now = Date.now();
  const s = players[1]!.phone.settled;
  if (s) Object.assign(bench, { tick: s.tick, points: cueBallLiveGame.standing(s).points, down: [0, 1].map((seat) => s.play.table.balls.filter((b) => b.down && (seat ? b.id > 8 : b.id > 0 && b.id < 8)).length) });
  if (scene.gone && bench.tick >= scene.gone && !players[0]!.out) {
    players[0]!.out = true;
    down.delete(0);
    host.leave(0);
  }
  for (const p of players) {
    if (p.out || p.phone.phase !== "playing" || p.phone.startsIn(now) > 0) continue;
    const at = p.phone.at(Infinity, now);
    const press = at && !(scene.turns !== undefined && at.play.turns >= scene.turns) ? p.bot.press(at) : null;
    if (press) p.phone.input(press.k, press.p, now);
  }
}, 15);
setInterval(() => {
  for (const p of players) {
    const out = p.out ? null : p.phone.outgoing(Date.now());
    if (out)
      setTimeout(() => {
        const back = host.receive(p.seat, JSON.stringify(out), Date.now());
        if (back !== "flood") deliver(back);
      }, hop);
  }
}, 25);

function Page() {
  const [view, setView] = useState(scene.view);
  useEffect(() => {
    const t = setInterval(() => {
      if (!host.done || bench.done) return;
      bench.done = true;
      deliver(host.told("stored"));
      setTimeout(() => {
        const scores = liveScores(cueBallLiveGame, host.done!.result!);
        const table = scene.view.standings.map((s) => ({ ...s, total: s.total + scores[s.slot - 1]! })).sort((a, b) => b.total - a.total).map((s, i) => ({ ...s, position: i + 1 }));
        setView({ ...scene.view, phase: "result", phaseStartedAtMs: Date.now(), previousStandings: scene.view.standings, standings: table, standingsThrough: scene.view.round, roundScores: table.map((s) => ({ slot: s.slot, name: s.name, score: scores[s.slot - 1]!, place: s.position, shared: false })) });
      }, 1_200);
    }, 50);
    return () => clearInterval(t);
  }, []);
  const replay = async () => {
    const { record, result } = host.done!;
    const seat = result?.winner ?? 0;
    return { round: scene.view.round, puzzle: { type: "pool", seed: scene.seed }, runnerUp: 0, answered: 2, winner: result && { slot: seat + 1, name: "", score: 200, isCorrect: true, answer: record, extra: { live: { id: "cueball", rev: 1, ...result, setup, seat, slots: [1, 2] } }, reactionAvgMs: null, msRemaining: 0 } } as never;
  };
  return <TvScreen view={view} nowMs={Date.now()} cards={scene.cards} watchMatch={async () => ({ ok: true, ticket: await ticket(1, "watch") })} loadReplay={replay} />;
}
createRoot(document.getElementById("root")!).render(<Page />);
