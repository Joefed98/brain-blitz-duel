/**
 * live-host-check (Wave 0 PR 2, docs/wave-0/plan.md section 4.2): the live Worker's room host (workers/live/src/host.ts),
 * the part of each Durable Object that isn't Cloudflare plumbing, run in Bun on a memory store with a simulated clock.
 * Two simulated phones (scripts/live-phone-sim.ts) play Blockzone (`blockfallRev 4`, Normal) against it, driven as the
 * object drives it (flush after each message, settle on `done` and at the round's deadline).
 *
 *  1. Honest seats: both answers are exactly the phones' own and today's (the whole log at the end), graded unflagged;
 *     the round settles once, into the outbox.
 *  2. "Acknowledged means stored": no `ok` ever counts an event that isn't in a stored journal row, and a host rebuilt
 *     from the stored rows after every write holds exactly the live host's seats.
 *  3. Rows written a game: within the budget plan section 2 prices (one journal row each 5 s, a settle's rows).
 *  4. Crashes: the host thrown away (its unstored entries lost) at many points, the phones reconnecting after a gap;
 *     every answer is still the phone's own final answer, graded unflagged.
 *  5. A dead phone: the round settles at its deadline, the dead seat played out with no input, graded unflagged.
 *  6. A settled round refuses its tickets after a reload, even once the journal is cleared; confirm and idle.
 *  7. The rate window, the journal's size rule, and the settle call's signature.
 *
 *   bun scripts/live-host-check.ts
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { BLOCKFALL_DEAL_V2 } from "../src/lib/duel/blockfallDealV2.server";
import { replayBlockfallRun } from "../src/lib/duel/blockfall";
import {
  decodeClientMessage,
  decodeServerMessage,
  encodeMessage,
  liveGameFor,
  rebuildFromLog,
  signLiveTicket,
  type LiveConn,
  type LiveTicket,
  type ServerMessage,
} from "../src/lib/live/match";
import {
  LIVE_MSG_RATE,
  LIVE_PERSIST_CHARS,
  LIVE_PERSIST_MS,
  MemoryStore,
  RateWindow,
  RoomHost,
} from "../workers/live/src/host";
import { bodySigned, signBody } from "../workers/live/src/sign";
import { bot as blockfallBot } from "./arcade-skill-bands/bots/blockfall";
import { Human } from "./arcade-skill-bands/human";
import { SimPhone, type Spec } from "./live-phone-sim";

const failures: string[] = [];
let passes = 0;
const check = (ok: boolean, message: string) => {
  if (ok) passes++;
  else failures.push(message);
};
const quiet = <T,>(fn: () => T): T => {
  const error = console.error;
  const warn = console.warn;
  console.error = () => {};
  console.warn = () => {};
  try {
    return fn();
  } finally {
    console.error = error;
    console.warn = warn;
  }
};

const spec = liveGameFor("blockfall", 4, "normal") as Spec;
const RUN = spec.game.runTicks;
const SEEDS = BLOCKFALL_DEAL_V2.slice(0, 3);
const T0 = 1_765_600_000_000;
const SECRET = "live-host-check-secret-0123456789abcdef";
const ROOM = "11111111-2222-4333-8444-555555555555";

function prng(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function botScript(seed: number, skill: "weak" | "good" | "elite"): ArcadeInputEvent[] {
  return (blockfallBot({ game: spec.game as never, seed, rev: 4, human: new Human("blockfall", seed, skill), fixes: true } as never) as { events: ArcadeInputEvent[] }).events;
}

function offlineAnswer(seed: number, script: ArcadeInputEvent[]): string {
  const done = rebuildFromLog(spec, seed, script, RUN);
  return spec.encode({ seed, claimedScore: spec.game.score(done.state), events: script.filter((e) => e.t <= done.tick), endTick: done.tick, checkpoints: done.checkpoints });
}

const graded = (seed: number, answer: string) => quiet(() => replayBlockfallRun(seed, answer, 4, "normal"));

async function ticketFor(seed: number, seat: number, round = 1): Promise<string> {
  const t: LiveTicket = { room: ROOM, gi: 0, round, seat, role: "player", type: "blockfall", seed, rev: 4, level: "normal", t0: T0, dark: false, quiet: 1000, exp: T0 + 300_000 };
  return signLiveTicket(t, SECRET);
}

/** What a reopened host holds for a seat, to compare with the live one. */
function seatPrint(host: RoomHost, round: number, seat: number): string {
  const j = host.core.seatJudge(round, seat);
  return j ? JSON.stringify({ taken: j.taken, tick: j.tick, score: j.score, log: j.log(0) }) : "none";
}

interface Run {
  store: MemoryStore;
  host: RoomHost;
  phones: SimPhone[];
  settles: number;
  outbox: { round: number; seats: { seat: number; answer: string; score: number }[] }[];
  okOverStored: number;
  reopenMismatch: number;
  reopenChecks: number;
  maxRowChars: number;
}

interface Options {
  /** Server ms (from T0) at which the host is thrown away, and how long the phones then wait to reconnect. */
  crashes?: [number, number][];
  /** A phone (index) that stops for good at this ms from T0. */
  deadAt?: [number, number];
  /** Rebuild a host from the store after every journal write and compare. */
  reopenEachWrite?: boolean;
  latency?: number;
}

/** Plays two seats through a host as the Durable Object drives it. */
async function play(seed: number, scripts: ArcadeInputEvent[][], label: string, opt: Options = {}): Promise<Run> {
  const r = prng(seed ^ 0x40571);
  const store = new MemoryStore();
  let host = await RoomHost.open(ROOM, 0, SECRET, store);
  const phones = scripts.map((s) => new SimPhone(spec, seed, T0, s));
  const tickets = await Promise.all(phones.map((_, i) => ticketFor(seed, i + 1)));
  const conns: (LiveConn | null)[] = phones.map(() => null);
  const offlineUntil: number[] = phones.map(() => T0 - 2000);
  const latency = opt.latency ?? 40;
  type Flight = { at: number; phone: number; to: "server" | "phone"; raw: string; gen: number; seq?: number };
  let flights: Flight[] = [];
  const gen = phones.map(() => 0);
  // A WebSocket is ordered: each direction of each socket delivers first in, first out.
  const lastAt = new Map<string, number>();
  const fifo = (phone: number, to: string, at: number) => {
    const key = `${phone}:${to}`;
    const t = Math.max(at, lastAt.get(key) ?? 0);
    lastAt.set(key, t);
    return t;
  };
  const run: Run = { store, host, phones, settles: 0, outbox: [], okOverStored: 0, reopenMismatch: 0, reopenChecks: 0, maxRowChars: 0 };
  let alarmAt: number | null = null;
  let rowsSeen = 0;
  const crashes = [...(opt.crashes ?? [])].map(([at, gap]) => [T0 + at, gap] as [number, number]);

  const wantAlarm = (at: number | null) => {
    if (at !== null && (alarmAt === null || at < alarmAt)) alarmAt = at;
  };
  const afterWrite = async () => {
    const rows = store.journal();
    for (const row of rows.slice(rowsSeen)) run.maxRowChars = Math.max(run.maxRowChars, JSON.stringify(row).length);
    if (rows.length !== rowsSeen && opt.reopenEachWrite && host.pendingEntries === 0) {
      const again = await RoomHost.open(ROOM, 0, SECRET, store);
      run.reopenChecks++;
      // A settled round's seats are not rebuilt (its answers are in the outbox, and its tickets are refused).
      const settled = store.settledRounds().includes(1);
      for (let s = 1; s <= phones.length; s++) if (seatPrint(again, 1, s) !== (settled ? "none" : seatPrint(host, 1, s))) run.reopenMismatch++;
    }
    rowsSeen = rows.length;
  };
  const serverGot = async (i: number, raw: string, now: number) => {
    const d = decodeClientMessage(raw);
    if (!d.ok) throw new Error(`${label}: the codec refused the phone's message (${d.reason})`);
    let replies: ServerMessage[];
    if (d.msg.m === "hello") {
      const c = await host.connect(d.msg.ticket, now);
      if (!c.ok) {
        if (c.reason !== "round settled") throw new Error(`${label}: connect refused (${c.reason})`);
        // As the object does: err, then the socket closes.
        flights.push({ at: fifo(i, "phone", now + latency), phone: i, to: "phone", raw: encodeMessage({ v: 1, m: "err", why: c.reason }), gen: gen[i]! });
        return;
      }
      conns[i] = c.conn;
      replies = host.handle(c.conn, d.msg, now);
      wantAlarm(host.nextSettleAt());
    } else {
      const conn = conns[i];
      if (!conn) return;
      replies = host.handle(conn, d.msg, now);
    }
    host.flush(now);
    await afterWrite();
    for (const reply of replies) {
      if (reply.m === "ok" && reply.n > host.storedFor(conns[i]!.round, conns[i]!.seat)) run.okOverStored++;
      flights.push({ at: fifo(i, "phone", now + latency + Math.floor(r() * 20)), phone: i, to: "phone", raw: encodeMessage(reply), gen: gen[i]! });
    }
    if (RoomHost.endedIn(replies)) {
      const out = host.settle(now);
      if (out.length) {
        run.settles += out.length;
        await afterWrite();
      }
    }
  };

  for (let i = 0; i < phones.length; i++) flights.push({ at: T0 - 1500, phone: i, to: "server", raw: encodeMessage(phones[i]!.hello(tickets[i]!)), gen: 0 });

  const endMs = T0 + (RUN * 1000) / 60 + 12_000;
  for (let now = T0 - 1500; now <= endMs; now += 8) {
    // A crash: the host's memory goes, every socket closes, messages in flight are lost.
    while (crashes.length && now >= crashes[0]![0]) {
      const [, gap] = crashes.shift()!;
      host = await RoomHost.open(ROOM, 0, SECRET, store);
      run.host = host;
      alarmAt = host.nextSettleAt();
      flights = [];
      for (let i = 0; i < phones.length; i++) {
        conns[i] = null;
        gen[i]!++;
        offlineUntil[i] = now + gap;
      }
    }
    flights.sort((a, b) => a.at - b.at);
    while (flights.length && flights[0]!.at <= now) {
      const f = flights.shift()!;
      if (f.gen !== gen[f.phone]) continue;
      if (f.to === "server") await serverGot(f.phone, f.raw, now);
      else {
        const d = decodeServerMessage(f.raw);
        if (!d.ok) throw new Error(`${label}: the codec refused the server's message (${d.reason})`);
        phones[f.phone]!.receive(d.msg);
      }
    }
    for (let i = 0; i < phones.length; i++) {
      const phone = phones[i]!;
      if (opt.deadAt && opt.deadAt[0] === i && now >= T0 + opt.deadAt[1]) continue;
      phone.frame(now);
      if (now < offlineUntil[i]! || phone.done) continue;
      if (!conns[i] && !flights.some((f) => f.phone === i && f.to === "server" && f.gen === gen[i])) {
        // Reconnect: a fresh socket, everything unstored sent again.
        phone.reconnected();
        flights.push({ at: fifo(i, "server", now + latency), phone: i, to: "server", raw: encodeMessage(phone.hello(tickets[i]!)), gen: gen[i]! });
        continue;
      }
      if (!conns[i]) continue;
      for (const msg of phone.outgoing(now)) flights.push({ at: fifo(i, "server", now + latency + Math.floor(r() * 20)), phone: i, to: "server", raw: encodeMessage(msg), gen: gen[i]! });
    }
    if (alarmAt !== null && now >= alarmAt) {
      alarmAt = null;
      const out = host.settle(now);
      run.settles += out.length;
      host.flush(now, true);
      await afterWrite();
    }
  }
  run.outbox = store.outbox().map((o) => ({ round: o.round, seats: o.seats.map((s) => ({ seat: s.seat, answer: s.answer, score: s.score })) }));
  return run;
}

/** Each seat's stored answer is the phone's own final answer, and today's grader scores it as stored, unflagged. */
function agrees(seed: number, run: Run, label: string, alsoOffline?: ArcadeInputEvent[][], deadSeat?: number): void {
  check(run.settles === 1 && run.outbox.length === 1 && run.outbox[0]!.seats.length === run.phones.length, `${label}: the round settled once, both seats in the outbox (${run.settles}, ${run.outbox.length})`);
  for (const seat of run.outbox[0]?.seats ?? []) {
    const phone = run.phones[seat.seat - 1]!;
    if (seat.seat === deadSeat) continue;
    check(seat.answer === phone.answer(), `${label} seat ${seat.seat}: the stored answer is exactly the phone's`);
    const g = graded(seed, seat.answer);
    check(g.score === seat.score && !g.flagged, `${label} seat ${seat.seat}: today's grader scores it ${g.score}${g.flagged ? " flagged" : ""}, the host ${seat.score}`);
    if (alsoOffline) check(seat.answer === offlineAnswer(seed, alsoOffline[seat.seat - 1]!), `${label} seat ${seat.seat}: the answer the phone sends today at the end`);
  }
  check(run.okOverStored === 0, `${label}: no ok counted an event that wasn't stored (${run.okOverStored})`);
}

/* 1–3. Honest seats */
for (const seed of SEEDS) {
  const scripts = [botScript(seed, "elite"), botScript(seed, "good")];
  const run = await play(seed, scripts, `honest seed ${seed}`, { reopenEachWrite: true });
  agrees(seed, run, `honest seed ${seed}`, scripts);
  check(run.phones.every((p) => p.syncs === 0), `honest seed ${seed}: no phone was synced`);
  check(run.reopenChecks >= 15 && run.reopenMismatch === 0, `honest seed ${seed}: a host rebuilt after each of ${run.reopenChecks} writes holds the live seats exactly (${run.reopenMismatch} differ)`);
  // Rows: ~one journal row each 5 s for the 90 s run, plus the settle's.
  check(run.store.rowsWritten <= 30, `honest seed ${seed}: ${run.store.rowsWritten} rows written for the game (budget 30)`);
  check(run.store.rowsWritten >= 18, `honest seed ${seed}: the journal really is written through the game (${run.store.rowsWritten} rows)`);
  check(run.maxRowChars < 200_000, `honest seed ${seed}: the largest journal row is ${run.maxRowChars} chars`);
  // Acks really lag: some ok counted fewer events than the phone had sent at the time.
  const lagged = run.phones.some((p) => p.oks.some((n, i) => i > 0 && n < p.log.length));
  check(lagged, `honest seed ${seed}: acks wait for the journal`);
  check(run.phones.every((p) => p.done), `honest seed ${seed}: every phone was told its run is stored`);
}

/* 4. Crashes */
const crashSeed = SEEDS[0]!;
const crashScripts = [botScript(crashSeed, "elite"), botScript(crashSeed, "weak")];
const crashPlans: { name: string; crashes: [number, number][] }[] = [
  { name: "early, quick return", crashes: [[3_200, 150]] },
  { name: "mid-run, 1 s away", crashes: [[41_700, 1_000]] },
  { name: "just after a write", crashes: [[25_050, 300]] },
  { name: "three times", crashes: [[12_345, 200], [47_000, 600], [80_400, 400]] },
  { name: "away past the grace", crashes: [[60_000, 7_000]] },
  { name: "at the very end", crashes: [[89_990, 500]] },
];
for (const plan of crashPlans) {
  const run = await play(crashSeed, crashScripts, `crash ${plan.name}`, { crashes: plan.crashes });
  agrees(crashSeed, run, `crash ${plan.name}`);
}
// A quick crash loses nothing: the phones resend everything unstored and the answers are still today's.
{
  const run = await play(crashSeed, crashScripts, "crash quick", { crashes: [[30_000, 100]] });
  agrees(crashSeed, run, "crash quick", crashScripts);
}

/* 5. A dead phone */
{
  const seed = SEEDS[1]!;
  const scripts = [botScript(seed, "good"), botScript(seed, "good")];
  const run = await play(seed, scripts, "dead phone", { deadAt: [1, 30_000] });
  agrees(seed, run, "dead phone", undefined, 2);
  const dead = run.outbox[0]?.seats.find((s) => s.seat === 2);
  check(!!dead && graded(seed, dead.answer).score === dead.score, "dead phone: its seat was played out at the deadline and grades as stored");
}

/* 6. A settled round, after a reload */
{
  const seed = SEEDS[2]!;
  const run = await play(seed, [botScript(seed, "weak"), []], "settled");
  const again = await RoomHost.open(ROOM, 0, SECRET, run.store);
  const refused = await again.connect(await ticketFor(seed, 1), T0 + 100_000);
  check(!refused.ok && refused.reason === "round settled", `a settled round refuses its ticket after a reload (${JSON.stringify(refused)})`);
  check(again.nextSettleAt() === null, "nothing left to settle after a reload");
  run.store.clearJournal();
  const cleared = await RoomHost.open(ROOM, 0, SECRET, run.store);
  const refusedAgain = await cleared.connect(await ticketFor(seed, 2), T0 + 100_000);
  check(!refusedAgain.ok, "still refused once the journal is cleared");
  check(!cleared.idle(), "a room whose answers aren't confirmed isn't idle");
  run.store.deleteOutbox(1);
  check(cleared.idle(), "confirmed: idle");
  const other = await cleared.connect(await ticketFor(seed, 1, 2), T0 + 100_000);
  check(other.ok, "a later round of the same game still connects");
}

/* 7. Rate window, journal size rule, signatures */
{
  const w = new RateWindow();
  const verdicts = Array.from({ length: LIVE_MSG_RATE * 3 + 1 }, () => w.take(1000));
  check(verdicts.slice(0, LIVE_MSG_RATE).every((v) => v === "ok"), "the first 20 messages in a second pass");
  check(verdicts.slice(LIVE_MSG_RATE, LIVE_MSG_RATE * 3).every((v) => v === "drop"), "then they are dropped");
  check(verdicts.at(-1) === "close", "far past it the socket is closed");
  check(w.take(2000) === "ok", "a new second starts afresh");

  // A flooding phone: the journal is written early once it holds LIVE_PERSIST_CHARS, so a row stays far under 8 MB.
  const store = new MemoryStore();
  const host = await RoomHost.open(ROOM, 0, SECRET, store);
  const c = await host.connect(await ticketFor(SEEDS[0]!, 1), T0);
  if (!c.ok) throw new Error("flood connect");
  // Full-size `in` messages (64 events each): the judge refuses them, but each is journaled as received.
  const ev = Array.from({ length: 64 }, (_, k) => [5000 + k, 1, 1, 0, 0, 0] as [number, number, number, number, number, number]);
  let wroteEarly = false;
  for (let i = 0; i < 1500; i++) {
    host.handle(c.conn, { v: 1, m: "in", n: 0, ev, tk: 0 }, T0 + i);
    if (host.flush(T0 + i)) wroteEarly = true;
  }
  check(wroteEarly && LIVE_PERSIST_MS > 200, "a large backlog is written before 5 s have passed");
  check(store.journal().every((row) => JSON.stringify(row).length <= LIVE_PERSIST_CHARS + 5_000), "no journal row passes the size rule by more than one message");

  const body = JSON.stringify({ v: 1, room: ROOM, gi: 0, round: 1, at: T0, seats: [] });
  const sig = await signBody(body, SECRET);
  check(await bodySigned(body, sig, SECRET), "the settle call's signature checks");
  check(!(await bodySigned(body.replace('"gi":0', '"gi":1'), sig, SECRET)), "a changed body fails its signature");
  check(!(await bodySigned(body, sig, `${SECRET}x`)), "another key fails");
  check(!(await bodySigned(body, sig.slice(1), SECRET)), "a cut signature fails");
}

if (failures.length) {
  console.log(`live-host-check: FAIL (${failures.length} of ${failures.length + passes})`);
  for (const f of failures.slice(0, 40)) console.log(`  FAIL ${f}`);
  process.exit(1);
}
console.log(`live-host-check: OK (${passes} checks)`);
