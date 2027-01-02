/**
 * Two scripted players for any live game (docs/live/server-plan.md, "How to add a game"): the same server (FieldHost) and
 * phone (FieldPhone) code players will run, on a simulated network and a clock of its own. A tool, not a check:
 * live-field-prove.ts plays the standard matches on it.
 */
import { rngBelow } from "../src/lib/arcade/engine";
import { FIELD_SETUP, type AnyFieldGame, type FieldGame, type FieldSetup } from "../src/lib/live/field/game";
import { FIELD_WATCHERS, FieldHost, fieldMatchName, type FieldOut, type FieldRow } from "../src/lib/live/field/host";
import { FieldPhone } from "../src/lib/live/field/phone";
import type { FieldClientMessage, FieldServerMessage } from "../src/lib/live/field/protocol";
import { FieldRows, MemoryRows } from "../src/lib/live/field/rows";
import { signLiveTicket, type LiveTicket } from "../src/lib/live/match/ticket";

export const SIM_SECRET = "live-field-check-secret-0123456789abcdef";
export const SIM_ROOM = "3f0f4c1e-5a52-4f0e-9f55-0d7f6a1b2c3d";

export function simTicket(over: Partial<LiveTicket> = {}, secret = SIM_SECRET): Promise<string> {
  return signLiveTicket({ room: SIM_ROOM, gi: 0, round: 1, seat: 1, role: "player", type: "rallylive", seed: 1, rev: 1, level: "normal", t0: 0, dark: false, quiet: 1000, exp: 8e15, ...over }, secret);
}

/** A scripted player: a phone, and a thumb that is called on every drawn frame and calls `phone.input` (or `show`). */
export interface SimBot<S extends { tick: number }> {
  readonly phone: FieldPhone<S>;
  /** One drawn frame, `dt` ms after the last. A message it returns (from `phone.show`) is sent. */
  frame(now: number, dt: number): FieldClientMessage | null | void;
}

/** A small seeded random stream for a bot. */
export function simRandom(seed: number): (n: number) => number {
  let rng = seed | 0;
  return (n) => {
    const r = rngBelow(rng, Math.max(1, Math.floor(n)));
    rng = r.state;
    return r.value;
  };
}

/** A match in memory, in the same rows the Durable Object keeps in SQLite. */
export class MemoryRow extends FieldRows {
  readonly kept: MemoryRows;
  constructor() {
    const kept = new MemoryRows();
    super(kept);
    this.kept = kept;
  }
  get body(): string {
    return JSON.stringify([...this.kept.map]);
  }
  get saves(): number {
    return this.kept.writes;
  }
}

/** One player's line: ms each way, extra at random, and now and then a stall that holds everything behind it up. */
export interface Link {
  ms: number;
  jitter?: number;
  /** One message in this many is held `stallMs`. */
  stallEvery?: number;
  stallMs?: number;
}

export interface SimMatch<S extends { tick: number }> {
  game: FieldGame<S>;
  bots: readonly [SimBot<S>, SimBot<S>];
  seed: number;
  links: readonly [Link, Link];
  setup?: FieldSetup;
  ranked?: boolean;
  /** At server ms `at` (from the first hello): seat `seat` drops for `forMs`, or the server restarts (no seat). In order. */
  events?: { at: number; seat?: number; forMs: number }[];
  /** This seat never arrives. */
  absent?: number;
  /** Somebody else in the room comes to watch, this long after the first hello. */
  watchAt?: number;
  /** What a phone's message becomes on the way up (a tampering client). */
  tamper?: (seat: number, msg: FieldClientMessage) => FieldClientMessage;
  /** Hears every message as it is sent, and to whom (the seat, or -1 for whoever watches), ms from the start. */
  tap?: (to: number, body: string, ms: number) => void;
}

export interface SimResult<S extends { tick: number }> {
  row: FieldRow;
  store: MemoryRow;
  phones: readonly [FieldPhone<S>, FieldPhone<S>];
  /**
   * How often a score a phone showed was undone: the match went back (a restart) to other points, or the stored match has
   * other points on that tick. Points a game takes away itself, as a foul does, are not undone.
   */
  undone: [number, number];
  watcher: FieldPhone<S> | null;
  /** Messages in and out, alarms run, connections made, and ms from the first hello to the end. */
  counts: { in: number; out: number; outChars: number; alarms: number; joins: number; ms: number };
}

/** Plays one match, 1 ms a step. */
export async function playSim<S extends { tick: number }>(m: SimMatch<S>): Promise<SimResult<S>> {
  const T0 = 1_800_000_000_000;
  const skew = [4_321_987, -98_765] as const;
  const store = new MemoryRow();
  const games = () => m.game as unknown as AnyFieldGame;
  const open = (now: number) => new FieldHost({ secret: SIM_SECRET, store, games, now });
  let host = open(T0);
  const below = simRandom(m.seed ^ 0x5bd1e995);
  const { bots } = m;
  const setup = m.setup ?? FIELD_SETUP;
  const mine: Partial<LiveTicket> = { type: m.game.id, rev: m.game.rev, seed: m.seed, level: setup.level, field: { decider: setup.decider, ranked: m.ranked ?? false, slots: [1, 2], ...(setup.mustWin ? { mustWin: true } : {}) } };
  const tickets = await Promise.all([1, 2].map((seat) => simTicket({ ...mine, seat })));
  const watchTicket = await simTicket({ ...mine, seat: 3, role: "watch" });
  const watcher = m.watchAt === undefined ? null : new FieldPhone(m.game);
  const counts = { in: 0, out: 0, outChars: 0, alarms: 0, joins: 0, ms: 0 };
  const undone: [number, number] = [0, 0];
  /** The settled points each phone has shown, by tick, and the last tick. */
  const shown = [new Map<number, string>(), new Map<number, string>()];
  const showing = [0, 0];
  /** Each seat's connection number (0: none), and when it may next connect. */
  const conn = [0, 0];
  const openAt = [0, 400];
  if (m.absent !== undefined) openAt[m.absent] = Infinity;
  type Mail = { at: number; body: string };
  const up: Mail[][] = [[], []];
  const down: Mail[][] = [[], []];
  const post = (box: Mail[], seat: number, body: string, now: number): void => {
    const link = m.links[seat]!;
    const stall = link.stallEvery && below(link.stallEvery) === 0 ? (link.stallMs ?? 300) : 0;
    // One ordered line, as TCP is: a held message holds the ones behind it.
    box.push({ at: Math.max(now + link.ms + below(link.jitter ?? 1) + stall, box[box.length - 1]?.at ?? 0), body });
  };
  const deliver = (out: readonly FieldOut[], now: number): void => {
    for (const { seat, msg } of out) {
      if (seat === FIELD_WATCHERS) {
        if (watcher && watcher.phase !== "joining") {
          m.tap?.(-1, JSON.stringify(msg), now - T0);
          watcher.receive(JSON.stringify(msg), now);
        }
        continue;
      }
      if (!conn[seat]) continue;
      const body = JSON.stringify(msg);
      counts.out++;
      m.tap?.(seat, body, now - T0);
      counts.outChars += body.length;
      post(down[seat]!, seat, body, now);
    }
  };
  const drop = (seat: number): void => {
    conn[seat] = 0;
    up[seat]!.length = down[seat]!.length = 0;
  };
  const sayUp = (seat: number, msg: FieldClientMessage | null | void, now: number): void => {
    if (msg && conn[seat]) post(up[seat]!, seat, JSON.stringify(m.tamper && msg.m === "in" ? m.tamper(seat, msg) : msg), now);
  };
  const admit = async (ticket: string, now: number): Promise<number> => {
    const a = await host.admit(ticket, fieldMatchName(SIM_ROOM, 0, 1), now);
    if (!a.ok) throw new Error(a.why);
    return a.seat;
  };

  let ms = 0;
  const events = [...(m.events ?? [])];
  let downUntil = 0;
  const limit = 60_000 + (m.game.runTicks * 1000) / 60;
  for (; ms < limit; ms++) {
    const now = T0 + ms;
    while (events[0] && events[0].at <= ms) {
      const e = events.shift()!;
      for (const seat of e.seat === undefined ? [0, 1] : [e.seat]) {
        if (conn[seat] && e.seat !== undefined) host.leave(seat);
        drop(seat);
        openAt[seat] = ms + e.forMs + seat * 150;
      }
      if (e.seat === undefined) {
        downUntil = ms + e.forMs;
        host = open(now);
      }
    }
    if (watcher && m.watchAt === ms) {
      await admit(watchTicket, now);
      const hello = watcher.hello(watchTicket, now);
      watcher.receive(JSON.stringify(host.watch(hello.c, now) satisfies FieldServerMessage), now);
    }
    for (const seat of [0, 1] as const) {
      const local = now + skew[seat];
      const { phone } = bots[seat];
      if (!conn[seat] && ms >= openAt[seat]! && phone.phase !== "done") {
        conn[seat] = ++counts.joins;
        sayUp(seat, phone.hello(tickets[seat]!, local), now);
      }
      for (let mail = up[seat]![0]; mail && mail.at <= now; mail = up[seat]![0]) {
        up[seat]!.shift();
        counts.in++;
        const msg = JSON.parse(mail.body) as FieldClientMessage;
        if (msg.m === "hello") deliver(host.join(await admit(msg.ticket, now), msg.c, now), now);
        else {
          const out = host.receive(seat, mail.body, now);
          if (out === "flood") throw new Error("flood");
          deliver(out, now);
        }
      }
      for (let mail = down[seat]![0]; mail && mail.at <= now; mail = down[seat]![0]) {
        down[seat]!.shift();
        sayUp(seat, phone.receive(mail.body, local), now);
        if (phone.settled) {
          const { tick } = phone.settled;
          const points = m.game.standing(phone.settled).points.join();
          const seen = shown[seat]!;
          if (tick <= showing[seat]! && seen.size) {
            if (seen.get(showing[seat]!) !== points) undone[seat]++;
            for (const t of seen.keys()) if (t > tick) seen.delete(t);
          }
          seen.set(tick, points);
          showing[seat] = tick;
        }
      }
      // Drawing is 60 frames a second, and the two phones' frames and sends don't line up.
      if ((ms + seat * 7) % 50 % 17 === 0) sayUp(seat, bots[seat].frame(local, 50 / 3), now);
      if (conn[seat] && (ms + seat * 13) % 25 === 0) sayUp(seat, phone.outgoing(local), now);
    }
    const wake = host.nextWake();
    if (ms >= downUntil && wake !== null && wake <= now) {
      counts.alarms++;
      deliver(host.wake(now), now);
    }
    if (host.done && down.every((box) => !box.length) && events.length === 0 && openAt.every((t, seat) => conn[seat] || t > ms + 60_000)) break;
  }
  counts.ms = ms;
  const row = store.load()!;
  // The stored match, played once more: what it says on each tick is what the phones must have shown.
  const inputs = row.logs.map((log) => new Map(log.map((e) => [e.t, e])));
  let truth = m.game.init(row.seed, row.setup);
  const opened = new Map(row.opened ?? []);
  for (const seat of [0, 1] as const) if (shown[seat]!.has(0) && shown[seat]!.get(0) !== m.game.standing(truth).points.join()) undone[seat]++;
  while (truth.tick < row.through) {
    const t = truth.tick + 1;
    truth = m.game.step(truth, inputs.map((log) => log.get(t) ?? null), opened.get(t) ?? null);
    const points = m.game.standing(truth).points.join();
    for (const seat of [0, 1] as const) if ((shown[seat]!.get(t) ?? points) !== points) undone[seat]++;
  }
  return { row, store, phones: [bots[0].phone, bots[1].phone], undone, watcher, counts };
}
