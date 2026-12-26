/**
 * A room's show channel on a simulated network and clock (docs/live/server-plan.md section 13): the server (ShowHost), the TV's
 * line and store and the phones' lines are the code players will run; the object's plumbing (workers/live/src/rooms.ts) and
 * the room are stand-ins. A tool, not a check: live-show-check.ts plays on it.
 */
import { signToken } from "../src/lib/live/crowd/protocol";
import { openShowLine, type ShowLineDeps, type ShowSocket } from "../src/lib/live/show/client";
import { PING, PONG, ShowHost, SILENT_MS, verifyShowTicket, readShowClient, type ShowOut, type ShowReceipt, type ShowScreen, type ShowTicket } from "../src/lib/live/show/host";
import { startPhoneShow, type PhoneShow } from "../src/lib/live/show/phoneLine";
import { SHOW_ENDED, SHOW_REFUSED, type ShowAnswer, type ShowServerMessage } from "../src/lib/live/show/protocol";
import type { TvView } from "../src/lib/tv/tv";
import { SIM_ROOM, SIM_SECRET, simRandom } from "./live-field-sim";

export const T0 = 1_800_000_000_000;

/** A clock that only moves when it is told to; what is due runs in order, each thing finished before the next. */
export class SimClock {
  at = T0;
  private queue: { at: number; n: number; fn: () => unknown }[] = [];
  private n = 0;
  now = (): number => this.at;
  setTimeout = (fn: () => unknown, ms: number): number => {
    const e = { at: this.at + Math.max(0, ms), n: ++this.n, fn };
    let i = this.queue.length;
    while (i > 0 && this.queue[i - 1]!.at > e.at) i--;
    this.queue.splice(i, 0, e);
    return e.n;
  };
  clearTimeout = (n: unknown): void => {
    this.queue = this.queue.filter((e) => e.n !== n);
  };
  async run(ms: number): Promise<void> {
    const end = this.at + ms;
    await settle();
    while (this.queue[0] && this.queue[0].at <= end) {
      const e = this.queue.shift()!;
      this.at = e.at;
      await e.fn();
      await settle();
    }
    this.at = end;
  }
}
const settle = (): Promise<void> => new Promise((r) => setImmediate(r));

/** The room as the main app would show it. */
export class SimRoom {
  status: TvView["status"] = "waiting";
  phase = "waiting";
  round = 0;
  start = T0;
  due: number | null = null;
  finished = new Set<number>();
  live = false;
  lit = true;
  crowd = false;
  gone: null | "code" | "ended" = null;
  down = false;
  signed = 0;
  constructor(readonly n: number, private readonly clock: SimClock, readonly rounds = 12) {}
  names = (): number[] => Array.from({ length: this.n }, (_, i) => i + 1);
  go(phase: string, lasts: number | null, round = this.round): void {
    Object.assign(this, { status: "in_progress", phase, round, start: this.clock.at, due: lasts === null ? null : this.clock.at + lasts, live: false });
    if (phase === "round_title") this.finished.clear();
  }
  view(): TvView {
    const place = (slot: number) => ({ slot, name: `Player number ${slot}` });
    const after = ["reveal", "result", "standings"].includes(this.phase);
    return {
      ok: true, roomCode: "ZK4P", status: this.status, phase: this.phase, round: this.round, roundCount: this.rounds, game: this.round ? { type: "breaker", name: "Breaker" } : null, category: this.round ? "arcade" : null,
      phaseStartedAtMs: this.start, phaseDueAtMs: this.due, timeLimitMs: 90_000, serverNowMs: this.clock.at,
      players: this.names().map((slot) => ({ ...place(slot), colour: slot - 1, icon: "bolt", finished: this.finished.has(slot), away: false })),
      standings: this.names().map((slot) => ({ ...place(slot), total: this.round * 100 + slot, position: slot })), standingsThrough: this.round - 1,
      roundScores: after ? this.names().map((slot) => ({ ...place(slot), score: 100 + slot, place: slot, shared: false })) : null, finalHeld: false,
      live: this.live && this.lit ? { topic: `room-live-${SIM_ROOM}:${this.round}`, scoreMax: 200, startMs: this.start, endMs: this.due ?? this.start } : null,
      previousStandings: this.names().map((slot) => ({ slot, total: this.round * 90 + slot, position: slot })), picks: "Mixed", ending: null,
    };
  }
  answer(): ShowAnswer {
    if (this.gone) return { answer: { ok: false, reason: this.gone }, lit: false, crowd: null };
    const playing = this.phase === "puzzle";
    return { answer: this.view(), lit: playing && this.lit, crowd: playing && this.crowd && this.lit ? `ticket ${++this.signed}` : null };
  }
}

interface Pipe {
  screen: ShowScreen | null;
  up: boolean;
  at: number;
  /** Nothing gets through any more, and nobody has been told. */
  dead: boolean;
  /** When the last thing sent each way lands: a socket keeps its order. */
  up_at: number;
  down_at: number;
  tell: { message(text: string): void; close(code: number): void };
}

export interface ShowCounts {
  in: number;
  pings: number;
  asks: number;
  /** To TVs. */
  out: number;
  chars: number;
  views: number;
  worst: number;
  /** The most messages, and the most characters, a TV was sent in one second. */
  busiest: number;
  busiestChars: number;
  hostMs: number;
}

/** The object's plumbing: what LiveShow does with sockets, the alarm and the ask. */
export class SimShow {
  readonly pipes: Pipe[] = [];
  host = this.fresh();
  private asking = false;
  private alarm: unknown = null;
  private seconds = new Map<number, [number, number]>();
  readonly counts: ShowCounts = { in: 0, pings: 0, asks: 0, out: 0, chars: 0, views: 0, worst: 0, busiest: 0, busiestChars: 0, hostMs: 0 };
  readonly sent: { at: number; to: ShowOut["to"]; msg: ShowServerMessage }[] = [];
  /** How long the app takes to answer. */
  appMs = 60;
  up = true;
  constructor(readonly clock: SimClock, readonly room: SimRoom, private readonly delay: () => number) {}

  private fresh(present: ShowScreen[] = []): ShowHost {
    return new ShowHost({ room: SIM_ROOM, secret: SIM_SECRET, present });
  }
  private open(): Pipe[] {
    return this.pipes.filter((p) => p.up);
  }
  /** Cloudflare put the object to sleep and a message woke it: the sockets are still there, the memory isn't. */
  sleep(): void {
    this.host = this.fresh(this.open().flatMap((p) => p.screen ?? []));
  }
  /** The object is gone for `ms`, and every socket with it. */
  restart(ms: number): void {
    this.up = false;
    for (const p of this.open()) this.close(p, 1006);
    this.host = this.fresh();
    this.clock.setTimeout(() => (this.up = true), ms);
  }

  connect(on: { open(): void; message(text: string): void; close(code: number): void }): ShowSocket & { pipe: Pipe } {
    const pipe: Pipe = { screen: null, up: this.up, at: this.clock.at, dead: false, up_at: 0, down_at: 0, tell: on };
    this.pipes.push(pipe);
    this.clock.setTimeout(() => (this.up && pipe.up ? on.open() : on.close(1006)), this.delay());
    return {
      pipe,
      send: (text) => void this.clock.setTimeout(() => (pipe.up && !pipe.dead ? this.message(pipe, text) : undefined), this.lands(pipe, "up_at")),
      close: () => void this.clock.setTimeout(() => (pipe.dead ? undefined : this.gone(pipe)), this.lands(pipe, "up_at")),
    };
  }

  private lands(p: Pipe, way: "up_at" | "down_at"): number {
    p[way] = Math.max(p[way], this.clock.at + this.delay());
    return p[way] - this.clock.at;
  }

  private async message(p: Pipe, text: string): Promise<void> {
    if (text === PING) {
      this.counts.pings++;
      p.at = this.clock.at;
      return void this.to(p, PONG);
    }
    this.counts.in++;
    if (p.screen) {
      const from = performance.now();
      const out = await this.host.receive(p.screen.id, text, this.clock.at);
      this.counts.hostMs += performance.now() - from;
      if (out === "flood") return this.close(p, 4429);
      p.screen.sound = this.host.soundOf(p.screen.id) ?? false;
      return this.deliver(out);
    }
    const msg = readShowClient(text);
    const ticket = msg?.m === "hello" ? await verifyShowTicket(msg.ticket, SIM_ROOM, SIM_SECRET, this.clock.at) : null;
    if (!ticket || msg?.m !== "hello") return this.close(p, SHOW_REFUSED);
    p.screen = { id: `s${this.pipes.indexOf(p)}`, role: ticket.role, slot: ticket.slot, code: ticket.code, sound: ticket.role === "tv" && msg.sound === true };
    this.deliver(this.host.join(p.screen));
  }
  private to(p: Pipe, text: string): void {
    this.clock.setTimeout(() => !p.dead && p.tell.message(text), this.lands(p, "down_at"));
  }
  private close(p: Pipe, code: number): void {
    if (!p.dead) this.clock.setTimeout(() => p.tell.close(code), this.lands(p, "down_at"));
    this.gone(p);
  }
  private gone(p: Pipe): void {
    if (!p.up) return;
    p.up = false;
    if (p.screen) this.deliver(this.host.leave(p.screen.id));
  }
  deliver(out: readonly ShowOut[]): void {
    for (const { to, msg } of out) {
      const text = JSON.stringify(msg);
      this.sent.push({ at: this.clock.at, to, msg });
      for (const p of this.open()) {
        if (!p.screen || !(to === "tvs" ? p.screen.role === "tv" : to === "phones" ? p.screen.role === "phone" : p.screen.id === to)) continue;
        this.to(p, text);
        if (p.screen.role !== "tv") continue;
        this.counts.out++;
        this.counts.chars += text.length;
        this.counts.worst = Math.max(this.counts.worst, text.length);
        if (msg.m === "view") this.counts.views++;
        const second = Math.floor(this.clock.at / 1000);
        const [n, chars] = this.seconds.get(second) ?? [0, 0];
        this.seconds.set(second, [n + 1, chars + text.length]);
        this.counts.busiest = Math.max(this.counts.busiest, n + 1);
        this.counts.busiestChars = Math.max(this.counts.busiestChars, chars + text.length);
      }
      if (msg.m === "end") for (const p of this.open()) if (p.screen?.role === "tv" && (to === "tvs" || p.screen.id === to)) this.close(p, SHOW_ENDED);
    }
    if (this.host.wants(this.clock.at)) this.ask();
    this.wake();
  }
  private ask(): void {
    if (this.asking || !this.host.asking()) return;
    this.asking = true;
    this.counts.asks++;
    const host = this.host;
    host.asked(this.clock.at);
    // The app reads the room as the ask arrives.
    this.clock.setTimeout(() => {
      const answer = this.room.down ? null : this.room.answer();
      this.clock.setTimeout(() => {
        this.asking = false;
        const out = host.answered(answer, this.clock.at);
        if (host !== this.host) return this.deliver([]);
        if (host.stuck) for (const p of this.open()) if (p.screen?.role === "tv") this.close(p, 1013);
        this.deliver(out);
      }, this.appMs / 2);
    }, this.appMs / 2);
  }
  private wake(): void {
    const next = this.host.nextWake();
    if (this.asking || next === null) return;
    if (this.alarm !== null) this.clock.clearTimeout(this.alarm);
    const quiet = Math.min(...this.open().flatMap((p) => (p.screen?.role === "tv" ? [p.at + SILENT_MS] : [])));
    this.alarm = this.clock.setTimeout(() => {
      this.alarm = null;
      for (const p of this.open()) if (p.screen?.role === "tv" && this.clock.at - p.at >= SILENT_MS) this.close(p, 4408);
      this.deliver(this.host.held(this.clock.at));
    }, Math.max(10, Math.min(next, quiet) - this.clock.at));
  }
}

export const showToken = (over: Partial<ShowTicket>, secret = SIM_SECRET): Promise<string> =>
  signToken({ kind: "show", room: SIM_ROOM, role: "phone", slot: 1, code: "", exp: 8e15, ...over } satisfies ShowTicket, secret);
export const receiptToken = (over: Partial<ShowReceipt>, secret = SIM_SECRET): Promise<string> => signToken({ kind: "react", room: SIM_ROOM, slot: 1, code: "🔥", at: T0, ...over } satisfies ShowReceipt, secret);

/** A room, its show, its phones, and a TV when one is brought. */
export async function simShow(n: number, seed = 1) {
  const clock = new SimClock();
  const room = new SimRoom(n, clock);
  const below = simRandom(seed);
  const show = new SimShow(clock, room, () => 15 + below(30));
  const tokens = await Promise.all(room.names().map((slot) => showToken({ slot })));
  type Wire = ReturnType<SimShow["connect"]>;
  const opener = (keep: (w: Wire) => void) => (_room: string, on: Parameters<SimShow["connect"]>[0]): ShowSocket => {
    const w = show.connect(on);
    keep(w);
    return w;
  };
  const phones = room.names().map((slot) => {
    const phone = { slot, told: [] as ({ on: boolean; sound: boolean } | null)[], wire: null as Wire | null, show: null as unknown as PhoneShow };
    phone.show = startPhoneShow((deps) => openShowLine({ ...deps, clock, open: opener((w) => (phone.wire = w)) }), async () => ({ room: SIM_ROOM, ticket: tokens[slot - 1]! }), (tv) => phone.told.push(tv), clock.now);
    return phone;
  });
  /** Every phone sees the room as it is now, each a little after it changed. */
  const seen = (): void => {
    for (const { slot, show: line } of phones) {
      clock.setTimeout(() => line.moved({ at: `${room.status}:${room.phase}`, r: room.round, f: room.finished.has(slot), who: `${n}` }), 80 + below(400));
    }
  };
  const bringTv = async (over: Partial<ShowTicket> = {}, deps: Partial<ShowLineDeps> = {}) => {
    const ticket = await showToken({ role: "tv", slot: 0, code: "ABC234", ...over });
    const tv = { got: [] as { at: number; msg: ShowServerMessage }[], health: [] as boolean[], wires: [] as Wire[], tickets: 0, line: null as unknown as ReturnType<typeof openShowLine> };
    tv.line = openShowLine({
      clock, open: opener((w) => void tv.wires.push(w)),
      ticket: async () => (tv.tickets++, { room: SIM_ROOM, ticket }),
      sound: () => false,
      onMessage: (msg) => tv.got.push({ at: clock.at, msg }),
      onHealth: (h) => tv.health.push(h),
      ...deps,
    });
    return tv;
  };
  return { clock, room, show, phones, seen, bringTv, below };
}
