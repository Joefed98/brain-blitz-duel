/**
 * What the checks of docs/live/audit-fixes-dec26.md share: a live match driven by hand, message by message, on a clock of
 * its own, through the real hosts. Not a check. It uses only what the hosts had before those fixes too, so each check can
 * also be run in a worktree of the code from before (commit 3bcca8279) to see it fail there.
 */
import type { CrowdGame, CrowdSetup } from "../src/lib/live/crowd/game";
import type { AnyCrowdGame } from "../src/lib/live/crowd/game";
import { CrowdHost, type CrowdOut } from "../src/lib/live/crowd/host";
import type { CrowdServerMessage, CrowdTicket } from "../src/lib/live/crowd/protocol";
import type { AnyFieldGame, FieldGame } from "../src/lib/live/field/game";
import { FieldHost, fieldMatchName, type FieldOut } from "../src/lib/live/field/host";
import type { FieldServerMessage } from "../src/lib/live/field/protocol";
import type { LiveTicket } from "../src/lib/live/match/ticket";
import { crowdTicket, MemoryCrowd } from "./live-crowd-sim";
import { MemoryRow, SIM_ROOM, SIM_SECRET, simTicket } from "./live-field-sim";

export const T0 = 1_800_000_000_000;
type Start<M> = Extract<M, { m: "start" }>;
type Mail<M> = { ms: number; seat: number; msg: M };

/** A pair's match by hand. Times are ms from T0; the clock starts 3 s after both are in. */
export class Pair {
  readonly store = new MemoryRow();
  host: FieldHost;
  /** Everything each seat was sent, in order. */
  readonly mail: Mail<FieldServerMessage>[] = [];
  private readonly e = [0, 0];
  readonly name = fieldMatchName(SIM_ROOM, 0, 1);
  constructor(readonly game: AnyFieldGame, private readonly ticket: Partial<LiveTicket> = {}) {
    this.host = this.open(0);
  }
  static of<S extends { tick: number }>(game: FieldGame<S>, ticket: Partial<LiveTicket> = {}): Pair {
    return new Pair(game as unknown as AnyFieldGame, ticket);
  }
  private open(ms: number, present: number[] = [], heard: number[] = []): FieldHost {
    return new FieldHost({ secret: SIM_SECRET, store: this.store, games: () => this.game, present, heard: heard.map((at) => T0 + at), now: T0 + ms } as ConstructorParameters<typeof FieldHost>[0]);
  }
  /** The object starts again: from its storage alone, or with these seats' sockets still open. */
  restart(ms: number, present: number[] = [], heard: number[] = []): void {
    this.host = this.open(ms, present, heard);
  }
  keep(ms: number, out: readonly FieldOut[] | "flood"): FieldServerMessage[] {
    if (out === "flood") throw new Error("flood");
    for (const { seat, msg } of out) {
      this.mail.push({ ms, seat, msg });
      if (msg.m === "start" && seat >= 0) this.e[seat] = msg.now;
    }
    return out.map((o) => o.msg);
  }
  async join(seat: number, ms: number): Promise<FieldServerMessage[]> {
    const token = await simTicket({ type: this.game.id, rev: this.game.rev, ...this.ticket, seat: seat + 1 });
    const a = await this.host.admit(token, this.name, T0 + ms);
    if (!a.ok) throw new Error(a.why);
    return this.keep(ms, this.host.join(seat, 1, T0 + ms));
  }
  /** The ms at which the tick falls. */
  at(tick: number): number {
    const { at, tick: from } = this.start.msg;
    return Math.ceil(at - T0 + ((tick - from) * 1000) / 60);
  }
  get start(): Mail<Start<FieldServerMessage>> {
    return this.mail.filter((m) => m.msg.m === "start").at(-1) as Mail<Start<FieldServerMessage>>;
  }
  say(seat: number, ms: number, ev: number[][] = [], more: object = {}): FieldServerMessage[] {
    const tk = this.start ? Math.max(0, Math.floor(((ms - this.at(0)) * 60) / 1000)) : 0;
    return this.keep(ms, this.host.receive(seat, JSON.stringify({ v: 1, m: "in", e: this.e[seat], tk, ev, c: 1, ...more }), T0 + ms));
  }
  raw(seat: number, ms: number, msg: object): FieldServerMessage[] {
    return this.keep(ms, this.host.receive(seat, JSON.stringify({ v: 1, c: 1, ...msg }), T0 + ms));
  }
  wake(ms: number): void {
    this.keep(ms, this.host.wake(T0 + ms));
  }
  /** Runs each alarm at its own time up to `ms`. */
  alarms(ms: number, most = 50): number {
    let n = 0;
    for (let at = this.host.nextWake(); at !== null && at <= T0 + ms && n < most; at = this.host.nextWake(), n++) this.wake(at - T0);
    return n;
  }
  /** Both say a word every `every` ms from `from` to `to`. */
  chat(from: number, to: number, seats: readonly number[] = [0, 1], every = 500): void {
    for (let ms = from; ms <= to && !this.host.done; ms += every) for (const seat of seats) this.say(seat, ms);
  }
  /** What a seat was sent, as text, from `from` on. */
  heardBy(seat: number, from = 0): string {
    return JSON.stringify(this.mail.filter((m) => m.seat === seat && m.ms >= from).map((m) => m.msg));
  }
}

/** A pair in a match that opened at tick 0 = 3,000 ms. */
export async function pair<S extends { tick: number }>(game: FieldGame<S>, ticket: Partial<LiveTicket> = {}): Promise<Pair> {
  const p = Pair.of(game, ticket);
  await p.join(0, 0);
  await p.join(1, 0);
  return p;
}

/** A room's match by hand. */
export class Room {
  readonly store = new MemoryCrowd();
  host: CrowdHost;
  readonly mail: { ms: number; to: CrowdOut["to"]; msg: CrowdServerMessage }[] = [];
  private readonly e: number[] = [];
  constructor(readonly game: AnyCrowdGame, readonly setup: CrowdSetup, readonly slots: number[], private readonly ticket: Partial<CrowdTicket> = {}) {
    this.host = this.open(0);
  }
  static of<S extends { tick: number }>(game: CrowdGame<S>, setup: CrowdSetup, slots: number[], ticket: Partial<CrowdTicket> = {}): Room {
    return new Room(game as unknown as AnyCrowdGame, setup, slots, ticket);
  }
  private open(ms: number, present: number[] = [], heard: number[] = []): CrowdHost {
    return new CrowdHost({ secret: SIM_SECRET, store: this.store, games: () => this.game, present, heard: heard.map((at) => T0 + at), now: T0 + ms } as ConstructorParameters<typeof CrowdHost>[0]);
  }
  restart(ms: number, present: number[] = [], heard: number[] = []): void {
    this.host = this.open(ms, present, heard);
  }
  keep(ms: number, out: readonly CrowdOut[] | "flood"): CrowdServerMessage[] {
    if (out === "flood") throw new Error("flood");
    for (const { to, msg } of out) {
      this.mail.push({ ms, to, msg });
      if (msg.m === "start" && msg.seat >= 0) this.e[msg.seat] = msg.e;
    }
    return out.map((o) => o.msg);
  }
  async join(seat: number, ms: number): Promise<CrowdServerMessage[]> {
    const a = await this.host.admit(await crowdTicket(this.game, 5, this.setup, { slots: this.slots, ...this.ticket, slot: seat + 1 }), `${SIM_ROOM}:0:1`, T0 + ms);
    if (!a.ok) throw new Error(a.why);
    return this.keep(ms, this.host.join(seat, T0 + ms));
  }
  say(seat: number, ms: number, ev: number[][] = [], more: object = {}): CrowdServerMessage[] {
    return this.keep(ms, this.host.receive(seat, JSON.stringify({ v: 1, m: "in", e: this.e[seat] ?? 0, tk: 0, ev, c: 1, ...more }), T0 + ms));
  }
  wake(ms: number): void {
    this.keep(ms, this.host.wake(T0 + ms));
  }
  alarms(from: number, to: number, most = 50): number {
    let n = 0;
    for (let at = this.host.nextWake(T0 + from); at !== null && at <= T0 + to && n < most; at = this.host.nextWake(at), n++) this.wake(at - T0);
    return n;
  }
  chat(from: number, to: number, seats: readonly number[], every = 500): void {
    for (let ms = from; ms <= to && !this.host.done; ms += every) for (const seat of seats) this.say(seat, ms);
  }
}
