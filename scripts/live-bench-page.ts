/**
 * The page behind a live game's screen check and its compare sheets: the app's own room route (safe-area-harness.tsx), built with
 * live games on, in a room of two whose round is live. The live server (field/host.ts) runs in the page behind a stand-in
 * WebSocket with a delay, against a scripted rival. Each game's own page (live-rally-harness.tsx, …) says who plays and how;
 * `window[hook]` says what happens. Nothing here is app code.
 */
import { FIELD_WATCHERS, FieldHost, fieldMatchName, type FieldOut } from "../src/lib/live/field/host";
import { FieldPhone } from "../src/lib/live/field/phone";
import type { FieldClientMessage } from "../src/lib/live/field/protocol";
import { liveScores } from "../src/lib/live/field/round";
import { FieldRows, MemoryRows } from "../src/lib/live/field/rows";
import type { AnyFieldGame, FieldGame, FieldSetup } from "../src/lib/live/field/game";
import { signLiveTicket } from "../src/lib/live/match/ticket";

export interface LiveScene {
  seed: number;
  decider?: boolean;
  /** The app takes this long to store the result, ms. */
  storeMs?: number;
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
  keeps?: "stored" | "void" | "held";
  /** A ranked match: a rival who never comes loses it. */
  ranked?: boolean;
  /** No live server answers this phone. */
  dead?: boolean;
}
export interface LiveBench<Scene extends LiveScene = LiveScene> {
  scene: Scene;
  /** Read by the check: the match's own tick, its points as this phone sees them, and how it ended. */
  tick: number;
  points: [number, number];
  done: boolean;
  phases: string[];
}
export interface LiveBenchGame<S extends { tick: number }, Scene extends LiveScene> {
  game: FieldGame<S>;
  /** The window's name for what the check reads. */
  hook: string;
  /**
   * This phone's player. `seen` is a copy of what the phone knows, for the script to look at; it plays through the page itself
   * (pointer events on the game), as a person does. Called about every 12 ms once there is a match.
   */
  me(seen: FieldPhone<S>, bench: LiveBench<Scene>, seat: 0 | 1): (now: number, ms: number) => void;
  /** The rival: the same phone code, and a script that gives it inputs; what it gives back (its aim, shown) is sent as well. */
  rival(phone: FieldPhone<S>, bench: LiveBench<Scene>, seat: 0 | 1): (now: number, ms: number) => FieldClientMessage | null | void;
  /** What the rival shows of its hand while it is its turn (absent: nothing), asked about every 100 ms. */
  shows?(phone: FieldPhone<S>, bench: LiveBench<Scene>, seat: 0 | 1): FieldClientMessage | null;
  /** More to keep up to date for the check, from the match as it stands. */
  note?(state: S, bench: LiveBench<Scene>, seat: 0 | 1): void;
}
interface Room {
  duel: Record<string, unknown> & { phase: string; current_round: number; status: string };
  players: { player_slot: number; intro_ready_round: number }[];
  results: object[];
}

export async function liveBenchPage<S extends { tick: number }, Scene extends LiveScene>(spec: LiveBenchGame<S, Scene>): Promise<void> {
  const { game } = spec;
  const w = window as unknown as Record<string, LiveBench<Scene>> & { __harness: { room: Room; call: (m: string, n: string) => unknown } };
  const bench = w[spec.hook] as LiveBench<Scene>;
  const { scene } = bench;
  Object.assign(bench, { tick: 0, points: [0, 0], done: false, phases: [] });
  const mySeat: 0 | 1 = scene.seat ?? 0;
  const SECRET = "live-game-screen-check-secret-0123456789";
  const ROOM = "3f0f4c1e-5a52-4f0e-9f55-0d7f6a1b2c3d";
  const setup: FieldSetup = { level: "normal", decider: scene.decider ?? false };
  const ticket = (seat: number) => signLiveTicket({ room: ROOM, gi: 0, round: 1, seat, role: "player", type: game.id, seed: scene.seed, rev: game.rev, level: "normal", t0: 0, dark: false, quiet: 1000, exp: 8e15, field: { decider: setup.decider, ranked: scene.ranked ?? false, ...(scene.ranked ? { rules: 1 } : {}), slots: [1, 2] } }, SECRET);
  const store = new FieldRows(new MemoryRows());
  const host = new FieldHost({ secret: SECRET, store, games: () => game as unknown as AnyFieldGame, now: Date.now() });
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
  let blocked = scene.dead ?? false;
  let mine: BenchSocket | null = null;
  const shadow = new FieldPhone(game);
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

  /* The rival: the same phone code, driven by a script. */
  const rival = new FieldPhone(game);
  const theirHand = spec.rival(rival, bench, mySeat ? 0 : 1);
  const myHand = spec.me(shadow, bench, mySeat);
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
    const s = shadow.settled;
    if (s) {
      bench.tick = s.tick;
      const { points } = game.standing(s);
      bench.points = [points[mySeat]!, points[1 - mySeat]!];
      spec.note?.(s, bench, mySeat);
    }
    if (shadow.phase === "playing") myHand(now, dt);
    const shown = !rivalOut && rival.phase === "playing" ? theirHand(now, dt) : null;
    if (shown) setTimeout(() => void up(1 - mySeat, JSON.stringify(shown)), hop);
  }, 12);
  setInterval(() => {
    const out = rivalOut ? null : rival.outgoing(Date.now());
    if (out) setTimeout(() => void up(1 - mySeat, JSON.stringify(out)), hop);
  }, 25);
  if (spec.shows)
    setInterval(() => {
      const show = rivalOut || rival.phase !== "playing" ? null : spec.shows!(rival, bench, mySeat ? 0 : 1);
      if (show) setTimeout(() => void up(1 - mySeat, JSON.stringify(show)), hop);
    }, 100);

  /* The room: the match's result stored as the settle route does, and the phases after it. */
  const room = w.__harness.room;
  const go = (phase: string, over: object = {}): void => {
    room.duel = { ...room.duel, phase, phase_started_at: new Date().toISOString(), round_started_at: new Date().toISOString(), ...over };
    bench.phases.push(phase);
  };
  let settled = false;
  let endedAt: number | null = null;
  let revealAt = 0;
  setInterval(() => {
    const { done } = host;
    if (done) endedAt ??= Date.now();
    if (!settled && done && Date.now() - endedAt! >= (scene.storeMs ?? 0)) {
      settled = true;
      const keeps = scene.keeps ?? (done.result ? "stored" : "void");
      if (done.result && keeps === "stored") {
        const scores = liveScores(game, done.result);
        room.results = [
          ...room.results.filter((r) => (r as { round_number: number }).round_number !== 1),
          ...[1, 2].map((slot) => {
            const seat = slot === 1 ? mySeat : 1 - mySeat;
            return {
              id: `live-${slot}`,
              duel_id: "duel-theme",
              player_slot: slot,
              round_number: 1,
              answer: done.record,
              is_correct: done.result!.winner === seat,
              ms_remaining: 0,
              reaction_avg_ms: null,
              correct_count: null,
              errors: null,
              score: scores[seat],
              submitted_at: new Date().toISOString(),
              extra: { live: { id: game.id, rev: game.rev, rules: 1, ...done.result, setup, seat, slots: [1, 2] } },
            };
          }),
        ];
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
  (window as unknown as Record<string, typeof go>)[`${spec.hook}Go`] = go;
}
