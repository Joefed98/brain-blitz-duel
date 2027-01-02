/**
 * Scripted players for a room's shared field (docs/live/server-plan.md section 12): the server (CrowdHost) and phone
 * (CrowdPhone) code players will run, 3 to 16 of them and a TV, on a simulated network and a clock of its own. A tool,
 * not a check: live-crowd-check.ts and live-sprint-check.ts play on it.
 */
import type { CrowdGame, CrowdSetup } from "../src/lib/live/crowd/game";
import { replayCrowdRecord, type AnyCrowdGame } from "../src/lib/live/crowd/game";
import { CrowdHost, CrowdRows, type CrowdOut, type CrowdRow } from "../src/lib/live/crowd/host";
import { CrowdPhone } from "../src/lib/live/crowd/phone";
import { signCrowdTicket, type CrowdTicket } from "../src/lib/live/crowd/protocol";
import type { FieldClientMessage } from "../src/lib/live/field/protocol";
import { RecordOpenings } from "../src/lib/live/match/secrets";
import { MemoryRows } from "../src/lib/live/field/rows";
import type { Checker } from "./live-field-prove";
import { SIM_ROOM, SIM_SECRET, simRandom, type Link } from "./live-field-sim";

/** A scripted player: a phone, and a thumb called on every drawn frame, which calls `phone.input`. */
export interface CrowdBot<S extends { tick: number }> {
  readonly phone: CrowdPhone<S>;
  frame(now: number): void;
  /** Given the TV of the room, when there is one: for a game whose phones are not sent the field. */
  watches?(tv: CrowdPhone<S>): void;
}

export function crowdTicket<S extends { tick: number }>(game: CrowdGame<S>, seed: number, setup: CrowdSetup, over: Partial<CrowdTicket>, secret = SIM_SECRET): Promise<string> {
  return signCrowdTicket({ kind: "crowd", room: SIM_ROOM, gi: 0, round: 1, game: game.id, rev: game.rev, seed, ...setup, t0: 0, role: "player", slot: 1, slots: [1], dark: false, exp: 8e15, ...over }, secret);
}

/** A match in memory, in the same rows the Durable Object keeps in SQLite. */
export class MemoryCrowd extends CrowdRows {
  readonly kept: MemoryRows;
  constructor() {
    const kept = new MemoryRows();
    super(kept);
    this.kept = kept;
  }
  get saves(): number {
    return this.kept.writes;
  }
  get chars(): number {
    return this.kept.widest;
  }
}

export interface SimCrowd<S extends { tick: number }> {
  game: CrowdGame<S>;
  setup: CrowdSetup;
  seed: number;
  /** One bot a seat; its place in the list is the seat. */
  bots: readonly CrowdBot<S>[];
  links: readonly Link[];
  /** When each seat's phone first says hello, ms (default: a few ms apart); Infinity for one who never comes. */
  arrive?: readonly number[];
  /** Seats that joined the room only after the round began: nobody's ticket but their own names them. */
  newcomers?: readonly number[];
  /** At `at`: seat `seat` drops for `forMs`, or the TV (`tv`), or the server restarts (neither). In order. */
  events?: { at: number; seat?: number; tv?: boolean; forMs: number }[];
  /** When a TV comes, ms. */
  tvAt?: number;
  tvLink?: Link;
  tamper?: (seat: number, msg: FieldClientMessage) => FieldClientMessage;
  /** Hears every message as it is sent, and to whom (the seat, or -1 for the TV), ms from the start. */
  tap?: (to: number, body: string, ms: number) => void;
  /** The secret the server holds (default: the one the tickets are signed with, which it must be for them to be good). */
  secret?: string;
}

export interface CrowdSimResult<S extends { tick: number }> {
  /** The match as stored, and the state its record replays to. */
  row: CrowdRow & { state: S };
  store: MemoryCrowd;
  phones: readonly CrowdPhone<S>[];
  tv: CrowdPhone<S> | null;
  /** By screen (seats, then the TV): how often something it showed as settled was not so in the stored match. */
  undone: number[];
  /** The tick the first `start` said the match was at when each seat's phone last joined; and what messages cost. */
  counts: { in: number; out: number; outChars: number; written: number; alarms: number; joins: number; ms: number; hostMs: number; worstFrame: number; worstStart: number; worstTick: number };
  /** The largest gap between two messages the TV was sent while the match ran, ms. */
  tvGap: number;
}

export async function playCrowd<S extends { tick: number }>(m: SimCrowd<S>): Promise<CrowdSimResult<S>> {
  const T0 = 1_800_000_000_000;
  const n = m.bots.length;
  const TV = n;
  const store = new MemoryCrowd();
  const games = () => m.game as unknown as AnyCrowdGame;
  const open = (now: number) => new CrowdHost({ secret: m.secret ?? SIM_SECRET, store, games, now });
  let host = open(T0);
  const below = simRandom(m.seed ^ 0x5bd1e995);
  const skew = Array.from({ length: n + 1 }, () => below(8_000_000) - 4_000_000);
  const links = [...m.links, m.tvLink ?? { ms: 30, jitter: 5 }];
  const known = m.bots.map((_, seat) => seat + 1).filter((slot) => !m.newcomers?.includes(slot - 1));
  const tickets = await Promise.all([
    ...m.bots.map((_, seat) => crowdTicket(m.game, m.seed, m.setup, { slot: seat + 1, slots: m.newcomers?.includes(seat) ? [...known, seat + 1] : known }, m.secret)),
    crowdTicket(m.game, m.seed, m.setup, { slot: 0, role: "tv", slots: known }, m.secret),
  ]);
  const tv = m.tvAt === undefined ? null : new CrowdPhone(m.game);
  if (tv) for (const b of m.bots) b.watches?.(tv);
  const screens = [...m.bots.map((b) => b.phone), ...(tv ? [tv] : [])];
  const counts = { in: 0, out: 0, outChars: 0, written: 0, alarms: 0, joins: 0, ms: 0, hostMs: 0, worstFrame: 0, worstStart: 0, worstTick: 0 };
  const conn = screens.map(() => false);
  const openAt = [...m.bots.map((_, seat) => m.arrive?.[seat] ?? seat * 37), ...(tv ? [m.tvAt!] : [])];
  const seen = screens.map(() => new Map<number, string>());
  type Mail = { at: number; body: string };
  const up: Mail[][] = screens.map(() => []);
  const down: Mail[][] = screens.map(() => []);
  let tvGap = 0;
  let tvLast = 0;
  const post = (box: Mail[], who: number, body: string, now: number): void => {
    const link = links[who]!;
    const stall = link.stallEvery && below(link.stallEvery) === 0 ? (link.stallMs ?? 300) : 0;
    box.push({ at: Math.max(now + link.ms + below(link.jitter ?? 1) + stall, box[box.length - 1]?.at ?? 0), body });
  };
  const timed = <T>(run: () => T): T => {
    const from = performance.now();
    const out = run();
    const took = performance.now() - from;
    counts.hostMs += took;
    counts.worstTick = Math.max(counts.worstTick, took);
    return out;
  };
  const deliver = (out: readonly CrowdOut[], now: number): void => {
    for (const { to, msg } of out) {
      const body = JSON.stringify(msg);
      counts.written++;
      if (msg.m === "f") counts.worstFrame = Math.max(counts.worstFrame, body.length);
      if (msg.m === "start") counts.worstStart = Math.max(counts.worstStart, body.length);
      const who = to === "all" ? screens.map((_, i) => i) : to === "tv" ? [TV] : [to];
      for (const i of who) {
        if (!conn[i]) continue;
        counts.out++;
        m.tap?.(i === TV ? -1 : i, body, now - T0);
        counts.outChars += body.length;
        post(down[i]!, i, body, now);
        if (i === TV && msg.m !== "done") {
          if (tvLast) tvGap = Math.max(tvGap, now - tvLast);
          tvLast = msg.m === "wait" ? 0 : now;
        }
      }
    }
  };
  const say = (who: number, msg: FieldClientMessage | null, now: number): void => {
    if (msg && conn[who]) post(up[who]!, who, JSON.stringify(m.tamper && msg.m === "in" ? m.tamper(who, msg) : msg), now);
  };
  const drop = (who: number): void => {
    conn[who] = false;
    up[who]!.length = down[who]!.length = 0;
    if (who === TV) tvLast = 0;
  };

  const events = [...(m.events ?? [])];
  let downUntil = 0;
  let ms = 0;
  const limit = 90_000 + (m.game.runTicks * 1000) / 60;
  for (; ms < limit; ms++) {
    const now = T0 + ms;
    while (events[0] && events[0].at <= ms) {
      const e = events.shift()!;
      const restart = e.seat === undefined && !e.tv;
      for (const who of restart ? screens.map((_, i) => i) : [e.tv ? TV : e.seat!]) {
        const gone = !restart && who !== TV && conn[who];
        drop(who);
        if (gone) deliver(host.leave(who, now), now);
        openAt[who] = Math.max(ms + e.forMs + (restart ? who * 90 : 0), restart && openAt[who]! > ms ? openAt[who]! : 0);
      }
      if (restart) {
        downUntil = ms + e.forMs;
        host = open(now);
      }
    }
    for (const [who, phone] of screens.entries()) {
      const local = now + skew[who]!;
      if (phone.lost) {
        drop(who);
        openAt[who] = ms + 300;
        phone.lost = false;
      }
      if (!conn[who] && ms >= openAt[who]! && phone.phase !== "done") {
        conn[who] = true;
        counts.joins++;
        say(who, phone.hello(tickets[who]!, local), now);
      }
      for (let mail = up[who]![0]; mail && mail.at <= now; mail = up[who]![0]) {
        up[who]!.shift();
        const msg = JSON.parse(mail.body) as FieldClientMessage;
        counts.in++;
        if (msg.m === "hello") {
          const a = await host.admit(msg.ticket, `${SIM_ROOM}:0:1`, now);
          if (!a.ok) throw new Error(a.why);
          if (a.seat < 0) deliver([{ to: "tv", msg: host.watch(now) }], now);
          else deliver(timed(() => host.join(a.seat, now)), now);
        } else {
          if (who === TV) throw new Error("the TV spoke");
          const out = timed(() => host.receive(who, mail!.body, now));
          if (out === "flood") throw new Error("flood");
          deliver(out, now);
        }
      }
      for (let mail = down[who]![0]; mail && mail.at <= now; mail = down[who]![0]) {
        down[who]!.shift();
        say(who, phone.receive(mail.body, local), now);
        // The latest word on each tick is what the screen has shown as settled.
        if (phone.settled) seen[who]!.set(phone.settled.tick, m.game.marks(phone.settled).join());
      }
      if (who !== TV) {
        if ((ms + who * 7) % 50 % 17 === 0) m.bots[who]!.frame(local);
        if (conn[who] && (ms + who * 3) % 17 === 0) say(who, phone.outgoing(local), now);
      } else if (phone.outgoing(local)) throw new Error("the TV would speak");
    }
    const wake = host.nextWake(now);
    if (ms >= downUntil && wake !== null && wake <= now) {
      counts.alarms++;
      deliver(timed(() => host.wake(now)), now);
    }
    if (host.done && down.every((box) => !box.length) && up.every((box) => !box.length) && !events.length && openAt.every((t, who) => conn[who] || t > ms + 60_000)) break;
  }
  counts.ms = ms;
  const row = store.load()!;
  const undone = screens.map(() => 0);
  let state = m.game.init(m.seed, m.setup);
  if (row.done?.record) {
    const replay = replayCrowdRecord(m.game, m.seed, m.setup, row.done.record);
    const { record } = replay;
    state = replay.state as S;
    const truth = new Map<number, string>();
    const logs = record.logs.map((log) => new Map(log.map((e) => [e.t, e])));
    let s = m.game.init(m.seed, m.setup);
    const openings = new RecordOpenings(m.game.secrets, record.opened);
    const { crowdTick } = await import("../src/lib/live/crowd/game");
    for (truth.set(0, m.game.marks(s).join()); s.tick < record.endTick; truth.set(s.tick, m.game.marks(s).join())) s = crowdTick(m.game, s, (seat, t) => logs[seat]!.get(t) ?? null, record.moves, openings.after(s));
    for (const [who, shown] of seen.entries()) for (const [tick, marks] of shown) if (truth.get(tick) !== marks) undone[who]!++;
  }
  return { row: { ...row, state }, store, phones: m.bots.map((b) => b.phone), tv, undone, counts, tvGap };
}

/** What every finished match must be, whatever happened to it. `told`: the seats still there at the end. */
export function proveCrowd<S extends { tick: number }>(check: Checker, name: string, m: SimCrowd<S>, r: CrowdSimResult<S>, told = m.bots.map((_, seat) => seat)): void {
  const { done } = r.row;
  if (!done?.record || !done.result) return check(false, `${name}: the match was stored`);
  const replay = replayCrowdRecord(m.game, m.seed, m.setup, done.record);
  check(!replay.flagged, `${name}: the record replays as stored (${replay.reason ?? "ok"})`);
  check(JSON.stringify(replay.result) === JSON.stringify(done.result), `${name}: the stored result is the replay's`);
  const screens = [...told.map((seat) => [`seat ${seat}`, r.phones[seat]!, r.undone[seat]!] as const), ...(r.tv ? [["the TV", r.tv, r.undone[m.bots.length]!] as const] : [])];
  const wrong = (bad: (p: CrowdPhone<S>, undone: number) => boolean) => screens.filter(([, p, u]) => bad(p, u)).map(([who]) => who).join(", ");
  const lied = wrong((p) => p.done?.record !== done.record);
  check(!lied, `${name}: everybody was told the stored record (not ${lied})`);
  const differed = wrong((p) => p.desyncs > 0);
  check(!differed, `${name}: no copy ever differed from the server's (${differed})`);
  const undone = wrong((_, u) => u > 0);
  check(!undone, `${name}: nothing shown as settled was undone (${undone})`);
}
