/**
 * One live room game (Wave 0 PR 1, docs/wave-0/plan.md sections 1.2–1.7): everything a live Durable Object holds, with
 * no Cloudflare in it, so the checks drive it with a clock and the live Worker (PR 2) only adds sockets, storage and the
 * alarm. One object per room game (`<room id>:<game index>`); each round that is a live game gets its own judges, one
 * per seat.
 *
 *  - `connect`: checks a ticket (ticket.ts) and that its round's setup is the one already held (or makes it).
 *  - `hello` / `handle`: a phone's messages for its seat, answered with the server's messages.
 *  - `rivals`: the race strip's view of the other seats (dark in a room's last round, hidden from `quiet` on).
 *  - `alarm`, `nextDeadline`: the floor for seats that went quiet, and when to wake next.
 *  - `settle`: the rounds whose seats have all ended (or whose deadline passed), each seat's answer in today's format.
 *
 * Pure, with the clock passed in.
 */
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { liveGameFor, type LiveGameSpec } from "./games";
import { LIVE_GRACE_TICKS, type ClientMessage, type HelloMessage, type RivalMessage, type ServerMessage } from "./protocol";
import { SeatJudge, type SeatStats } from "./seatJudge";
import { ticketSetupKey, verifyLiveTicket, type LiveTicket } from "./ticket";

/** A socket's place, from its ticket. */
export interface LiveConn {
  round: number;
  seat: number;
  role: LiveTicket["role"];
}

interface LiveRound {
  setupKey: string;
  ticket: LiveTicket;
  spec: LiveGameSpec;
  seats: Map<number, SeatJudge>;
  settled: boolean;
}

export interface SettledSeat {
  round: number;
  seat: number;
  /** Today's answer string, built from the canonical log. */
  answer: string;
  /** The live judged score. */
  score: number;
  /** The phone's own final score, if it sent one (comparison only). */
  phoneScore: number | null;
  stats: SeatStats;
}

export type ConnectResult = { ok: true; conn: LiveConn } | { ok: false; reason: string };

export class LiveRoom {
  private readonly rounds = new Map<number, LiveRound>();

  constructor(
    readonly roomId: string,
    readonly gameIndex: number,
  ) {}

  /** The round's settle deadline: one grace after its run's own end. */
  static deadline(ticket: LiveTicket, runTicks: number): number {
    return ticket.t0 + Math.ceil(((runTicks + LIVE_GRACE_TICKS) * 1000) / TICKS_PER_SECOND);
  }

  async connect(token: string, secret: string, nowMs: number): Promise<ConnectResult> {
    const check = await verifyLiveTicket(token, secret, nowMs);
    if (!check.ok) return check;
    const ticket = check.ticket;
    if (ticket.room !== this.roomId || ticket.gi !== this.gameIndex) return { ok: false, reason: "ticket for another room" };
    const spec = liveGameFor(ticket.type, ticket.rev, ticket.level);
    if (!spec) return { ok: false, reason: "game not judged live" };
    const key = ticketSetupKey(ticket);
    const held = this.rounds.get(ticket.round);
    if (held && held.setupKey !== key) return { ok: false, reason: "ticket setup differs from the round's" };
    if (!held) this.rounds.set(ticket.round, { setupKey: key, ticket, spec, seats: new Map(), settled: false });
    return { ok: true, conn: { round: ticket.round, seat: ticket.seat, role: ticket.role } };
  }

  private judgeFor(conn: LiveConn): SeatJudge | null {
    const round = this.rounds.get(conn.round);
    if (!round || round.settled) return null;
    let judge = round.seats.get(conn.seat);
    if (!judge) {
      judge = new SeatJudge(round.spec, round.ticket.seed, conn.seat, round.ticket.t0);
      round.seats.set(conn.seat, judge);
    }
    return judge;
  }

  /** A judge, for checks and the live Worker's storage. */
  seatJudge(round: number, seat: number): SeatJudge | null {
    return this.rounds.get(round)?.seats.get(seat) ?? null;
  }

  /** On connect: the seat's tick 0 and server time, where the server stands, and a rebuild if the phone's view differs. */
  hello(conn: LiveConn, msg: HelloMessage, nowMs: number): ServerMessage[] {
    const judge = this.judgeFor(conn);
    if (!judge) return [{ v: 1, m: "err", why: "round settled" }];
    judge.tickAlarm(nowMs);
    const out: ServerMessage[] = [{ v: 1, m: "start", t0: judge.t0, now: nowMs }];
    out.push({ v: 1, m: "ok", n: judge.taken, tk: judge.tick, wall: judge.wall(nowMs) });
    // A phone that holds fewer events than the judge, or is behind it, rebuilds; one that holds more resends from `ok.n`.
    if (msg.have < judge.taken || msg.tk < judge.tick) {
      judge.stats.syncs++;
      out.push({ v: 1, m: "sync", log: judge.log(), why: "reconnect" });
    }
    return out;
  }

  /** A phone's message after `hello`. */
  handle(conn: LiveConn, msg: ClientMessage, nowMs: number): ServerMessage[] {
    if (msg.m === "ping") return [{ v: 1, m: "pong", c: msg.c, now: nowMs }];
    if (msg.m === "hello") return this.hello(conn, msg, nowMs);
    const judge = this.judgeFor(conn);
    if (!judge) return [{ v: 1, m: "err", why: "round settled" }];
    const result = msg.m === "end" ? judge.end(msg, nowMs) : judge.receive(msg, nowMs);
    const out: ServerMessage[] = [result.ok];
    if (result.sync) out.push({ v: 1, m: "sync", log: judge.log(), why: result.sync });
    if (judge.ended) out.push({ v: 1, m: "done", score: judge.score, stored: null });
    return out;
  }

  /** The other seats as the race strip may show them: nothing in a room's last round, nothing past `quiet`. */
  rivals(conn: LiveConn, _nowMs: number): RivalMessage[] {
    const round = this.rounds.get(conn.round);
    if (!round || round.ticket.dark) return [];
    const quietFrom = Math.floor((round.spec.game.runTicks * round.ticket.quiet) / 1000);
    const out: RivalMessage[] = [];
    for (const [seat, judge] of round.seats) {
      if (seat === conn.seat || judge.tick >= quietFrom) continue;
      out.push({ v: 1, m: "rival", seat, tk: judge.tick, score: judge.score });
    }
    return out;
  }

  /** The alarm: the floor for every seat. */
  alarm(nowMs: number): void {
    for (const round of this.rounds.values()) if (!round.settled) for (const judge of round.seats.values()) judge.tickAlarm(nowMs);
  }

  /** When the object should wake next (server ms), or null when nothing is waiting. */
  nextDeadline(): number | null {
    let next: number | null = null;
    const earlier = (ms: number | null) => {
      if (ms !== null && (next === null || ms < next)) next = ms;
    };
    for (const round of this.rounds.values()) {
      if (round.settled) continue;
      earlier(LiveRoom.deadline(round.ticket, round.spec.game.runTicks));
      for (const judge of round.seats.values()) earlier(judge.nextDeadline());
    }
    return next;
  }

  /**
   * The rounds ready to store: every seat ended, or the round's deadline passed (then every seat is played out with no
   * further input). Each round settles once.
   */
  settle(nowMs: number): SettledSeat[] {
    const out: SettledSeat[] = [];
    for (const [roundNumber, round] of this.rounds) {
      if (round.settled || round.seats.size === 0) continue;
      for (const judge of round.seats.values()) judge.tickAlarm(nowMs);
      const due = nowMs >= LiveRoom.deadline(round.ticket, round.spec.game.runTicks);
      const allEnded = [...round.seats.values()].every((j) => j.ended);
      if (!due && !allEnded) continue;
      round.settled = true;
      for (const [seat, judge] of round.seats) {
        if (!judge.ended) judge.finish();
        out.push({ round: roundNumber, seat, answer: judge.answer(), score: judge.score, phoneScore: judge.phoneReport?.score ?? null, stats: { ...judge.stats } });
      }
    }
    return out;
  }
}
