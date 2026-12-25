/**
 * live-judge-check (Wave 0 PR 1, docs/wave-0/plan.md section 4.2): the live match server's judge, on Blockzone
 * (`blockfallRev 4`, Normal), with no network and a simulated clock (src/lib/live/match/).
 *
 * The invariant every scenario proves: when a run ends, **the judge's answer string is exactly the answer the phone
 * would send** (today's format, built from the phone's own final log), and **today's grader (`replayBlockfallRun`) scores
 * it exactly as the judge does, unflagged**. So a live run stores and grades as any other.
 *
 *  1. Honest phones: weak, good and elite bot runs plus an idle run and a seeded random-input run on four dealt seeds,
 *     streamed in 100 ms batches with latency and jitter. No forced tick, no sync, the same answer as the phone's whole
 *     log sent at the end (what ArcadeCanvasStage sends today).
 *  2. A rough network: lost and duplicated messages, reordered deliveries. Idempotent: still identical, no sync.
 *  3. Hidden app inside the grace (3 s): nothing forced, no sync. Hidden past it (8 s, 20 s) with the phone applying
 *     the same floor: the empty ticks are the same on both sides, so still no sync. A phone that doesn't apply the floor
 *     (today's catch-up) is rebuilt by a `sync` and the two still agree.
 *  4. A network outage of 8 s with the phone playing on: the server steps the seat on; the phone's inputs in the forced
 *     span are refused, it rebuilds, and the two agree at the end.
 *  5. A dead phone (gone at a random tick): the round's deadline plays it out with no input; the answer is the log
 *     prefix's own replay.
 *  6. A fast phone (clock 2 s ahead, and a phone claiming the run's end at once): never judged more than half a second
 *     past wall time.
 *  7. Attacks on the judge: a conflicting resend, a gap, an unknown kind, an out-of-range payload, an event on a tick
 *     already stepped, a wrong checkpoint, a forged end score. Each is refused or ignored as the plan says, and the log
 *     and score never change because of it.
 *  8. The snapshot ring: rebuilding from a kept snapshot plus the log's tail gives the same state as from the seed.
 *  9. The room: tickets (other room, other setup, unsupported stamp), two seats, `hello` resync, rivals dark in a last
 *     round and quiet from the share, settling once, the alarm's next deadline.
 *
 *   bun scripts/live-judge-check.ts
 */
import { TICK_MS, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { BLOCKFALL_DEAL_V2 } from "../src/lib/duel/blockfallDealV2.server";
import { replayBlockfallRun } from "../src/lib/duel/blockfall";
import {
  decodeClientMessage,
  decodeServerMessage,
  encodeMessage,
  fromWire,
  LIVE_AHEAD_TICKS,
  LIVE_BATCH_MS,
  LIVE_MAX_EVENTS_PER_MESSAGE,
  liveFloorTick,
  liveGameFor,
  LIVE_SUPPORTED,
  LiveRoom,
  rebuildFromLog,
  SeatJudge,
  signLiveTicket,
  SnapshotRing,
  toWire,
  type ClientMessage,
  type LiveCheckpoint,
  type LiveConn,
  type LiveGameSpec,
  type LiveTicket,
  type ServerMessage,
  type WireCheckpoint,
} from "../src/lib/live/match";
import { bot as blockfallBot } from "./arcade-skill-bands/bots/blockfall";
import { Human } from "./arcade-skill-bands/human";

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

const spec = liveGameFor("blockfall", 4, "normal") as LiveGameSpec<{ tick: number }, LiveCheckpoint>;
check(spec !== null && spec.game.runTicks === 5400, "Blockzone blockfallRev 4 Normal is judged live, a 90 s run");
check(LIVE_SUPPORTED.length === 1 && LIVE_SUPPORTED[0] === "blockfall@4", `only blockfall@4 is supported in wave 0 (${LIVE_SUPPORTED.join(", ")})`);
check(liveGameFor("blockfall", 3, "normal") === null && liveGameFor("blockfall", 4, "hard") === null && liveGameFor("snake", 17, "normal") === null, "other stamps, levels and games are not judged live");
const RUN = spec.game.runTicks;
const SEEDS = BLOCKFALL_DEAL_V2.slice(0, 4);

/* ------------------------------ Seeded randomness ------------------------------ */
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

/* ---------------------------------- Scripts ---------------------------------- */
/** A player's intended inputs: the ticks they would press on, played on whatever game the phone holds. */
type Script = ArcadeInputEvent[];

function botScript(seed: number, skill: "weak" | "good" | "elite"): Script {
  const out = blockfallBot({ game: spec.game as never, seed, rev: 4, human: new Human("blockfall", seed, skill), fixes: true } as never) as { events: ArcadeInputEvent[] };
  return out.events;
}

function randomScript(seed: number): Script {
  const r = prng(seed ^ 0x51f15e);
  const ranges = spec.game.inputRanges ?? [];
  const out: Script = [];
  for (let t = 3; t <= RUN; t += 2 + Math.floor(r() * 25)) {
    const range = ranges[Math.floor(r() * ranges.length)]!;
    const [lo, hi] = range.a;
    out.push({ t, k: range.k, a: lo + Math.floor(r() * (hi - lo + 1)), b: 0, c: 0, d: 0 });
  }
  return out;
}

/** What today's phone sends at the end, for a script played offline: the run with every input on its own tick. */
function offlineAnswer(seed: number, script: Script): { answer: string; score: number } {
  const done = rebuildFromLog(spec, seed, script, RUN);
  const events = script.filter((e) => e.t <= done.tick);
  return {
    answer: spec.encode({ seed, claimedScore: spec.game.score(done.state), events, endTick: done.tick, checkpoints: done.checkpoints }),
    score: spec.game.score(done.state),
  };
}

/* ------------------------------ The phone, simulated ------------------------------ */
interface Scenario {
  /** One-way latency, ms, and its jitter. */
  latency: number;
  jitter: number;
  /** Chance a phone → server message is lost, or delivered twice. */
  drop?: number;
  dup?: number;
  /** Deliver out of order: each message's own random delay (no ordering). */
  reorder?: boolean;
  /** Wall-ms windows the app is hidden (no frames, no sends). */
  hidden?: [number, number][];
  /** Wall-ms windows with no network (sends and replies lost; the phone keeps playing). */
  offline?: [number, number][];
  /** The phone stops for good at this wall ms. */
  deadAt?: number;
  /** The phone's clock runs this many ms ahead of the server's. */
  skewMs?: number;
  /** The phone applies the live floor on its own clock (the live stage's rule). Default true. */
  phoneFloor?: boolean;
}

interface Outcome {
  judge: SeatJudge<{ tick: number }, LiveCheckpoint>;
  judgeAnswer: string;
  phoneAnswer: string;
  phoneScore: number;
  maxAheadOfWall: number;
  syncsSeen: number;
}

const T0 = 1_765_600_000_000;
const SECRET = "live-judge-check-secret-0123456789abcdef";
const ROOM = "11111111-2222-4333-8444-555555555555";

function inWindow(ms: number, windows: [number, number][] | undefined): boolean {
  return (windows ?? []).some(([a, b]) => ms >= a && ms < b);
}

/** Plays one seat through a scenario against a real LiveRoom, every message through the real codec. */
async function playLive(seed: number, script: Script, sc: Scenario, label: string): Promise<Outcome> {
  const r = prng(seed ^ 0x1abe1);
  const room = new LiveRoom(ROOM, 0);
  const ticket: LiveTicket = { room: ROOM, gi: 0, round: 1, seat: 1, role: "player", type: "blockfall", seed, rev: 4, level: "normal", t0: T0, dark: false, quiet: 1000, exp: T0 + 200_000 };
  const conn = await room.connect(await signLiveTicket(ticket, SECRET), SECRET, T0 - 2000);
  if (!conn.ok) throw new Error(`${label}: connect refused (${conn.reason})`);
  const c: LiveConn = conn.conn;

  // The phone's game.
  let state = spec.game.init(seed);
  let tick = 0;
  let log: ArcadeInputEvent[] = [];
  let cps: LiveCheckpoint[] = [];
  let cursor = 0; // next script event
  let acked = 0;
  let cpSent = 0;
  let endSent = false;
  let syncsSeen = 0;
  let maxAhead = -Infinity;
  const phoneFloor = sc.phoneFloor !== false;
  const skew = sc.skewMs ?? 0;

  const stepPhone = (target: number, withInputs: boolean) => {
    while (tick < target && !spec.game.isOver(state)) {
      const t = tick + 1;
      while (cursor < script.length && script[cursor]!.t < t) cursor++;
      let ev: ArcadeInputEvent | null = null;
      if (withInputs && cursor < script.length && script[cursor]!.t === t) {
        ev = { ...script[cursor]! };
        log.push(ev);
      }
      state = spec.game.step(state, ev);
      tick = t;
      if (t % spec.interval === 0) cps.push(spec.checkpoint(state));
    }
  };

  type Flight = { at: number; to: "server" | "phone"; raw: string; seq: number };
  const flights: Flight[] = [];
  let seq = 0;
  const send = (now: number, to: "server" | "phone", msg: ClientMessage | ServerMessage) => {
    if (inWindow(now, sc.offline)) return;
    if (to === "server" && sc.drop && r() < sc.drop) return;
    const delay = () => sc.latency + Math.floor(r() * (sc.jitter + 1));
    const raw = encodeMessage(msg);
    flights.push({ at: now + delay(), to, raw, seq: seq++ });
    if (to === "server" && sc.dup && r() < sc.dup) flights.push({ at: now + delay(), to, raw, seq: seq++ });
  };

  const onServer = (raw: string, now: number) => {
    const d = decodeClientMessage(raw);
    if (!d.ok) throw new Error(`${label}: the codec refused the phone's own message (${d.reason})`);
    for (const out of room.handle(c, d.msg, now)) send(now, "phone", out);
    const j = room.seatJudge(1, 1);
    if (j) maxAhead = Math.max(maxAhead, j.tick - j.wall(now));
  };
  const onPhone = (raw: string, now: number) => {
    if (inWindow(now, sc.offline) || (sc.deadAt !== undefined && now >= sc.deadAt)) return;
    const d = decodeServerMessage(raw);
    if (!d.ok) throw new Error(`${label}: the codec refused the server's message (${d.reason})`);
    const msg = d.msg;
    if (msg.m === "ok") acked = Math.max(acked, msg.n);
    if (msg.m === "sync") {
      // The phone rebuilds from the canonical log and plays on from where it runs to.
      syncsSeen++;
      log = msg.log.ev.map(fromWire);
      const rebuilt = rebuildFromLog(spec, seed, log, msg.log.through);
      state = rebuilt.state;
      tick = rebuilt.tick;
      cps = rebuilt.checkpoints;
      cpSent = cps.length;
      acked = log.length;
      cursor = 0;
      endSent = false;
    }
  };

  // hello at the start.
  send(T0 - 1000, "server", { v: 1, m: "hello", ticket: "unused-after-connect", have: 0, tk: 0 });

  const endMs = T0 + (RUN * 1000) / 60 + 12_000;
  let nextBatch = T0;
  for (let now = T0 - 1000; now <= endMs; now += TICK_MS / 2) {
    const ms = Math.floor(now);
    // Deliveries due.
    flights.sort((a, b) => (sc.reorder ? a.at - b.at : a.at - b.at || a.seq - b.seq));
    while (flights.length && flights[0]!.at <= ms) {
      const f = flights.shift()!;
      if (f.to === "server") onServer(f.raw, ms);
      else onPhone(f.raw, ms);
    }
    const dead = sc.deadAt !== undefined && ms >= sc.deadAt;
    const hidden = inWindow(ms, sc.hidden);
    if (!dead && !hidden) {
      const phoneNow = ms + skew;
      const wall = Math.max(0, Math.min(RUN, Math.floor(((phoneNow - T0) * 60) / 1000)));
      if (phoneFloor) stepPhone(liveFloorTick(T0, phoneNow, RUN), false);
      stepPhone(wall, true);
      if (ms >= nextBatch) {
        nextBatch += LIVE_BATCH_MS;
        const ev = log.slice(acked, acked + LIVE_MAX_EVENTS_PER_MESSAGE).map(toWire);
        const lastTick = ev.length ? ev[ev.length - 1]![0] : 0;
        const cp: WireCheckpoint[] = cps.slice(cpSent, cpSent + 8).map((x) => [x.tick, x.checksum >>> 0]);
        cpSent += cp.length;
        send(ms, "server", { v: 1, m: "in", n: acked, ev, tk: Math.max(tick, lastTick), ...(cp.length ? { cp } : {}) });
        const over = spec.game.isOver(state) || tick >= RUN;
        if (over && !endSent && acked >= log.length) {
          endSent = true;
          send(ms, "server", { v: 1, m: "end", tk: tick, score: spec.game.score(state) });
        }
      }
    }
    // The object's alarm, once a second.
    if (ms % 1000 < TICK_MS / 2) room.alarm(ms);
    room.settle(ms);
  }
  const settledJudge = room.seatJudge(1, 1);
  if (!settledJudge || !settledJudge.ended) throw new Error(`${label}: the round never settled`);
  const judgeAnswer = settledJudge.answer();
  const phoneAnswer = spec.encode({ seed, claimedScore: spec.game.score(state), events: log.filter((e) => e.t <= tick), endTick: tick, checkpoints: cps });
  return { judge: settledJudge, judgeAnswer, phoneAnswer, phoneScore: spec.game.score(state), maxAheadOfWall: maxAhead, syncsSeen };
}

function graded(seed: number, answer: string) {
  return quiet(() => replayBlockfallRun(seed, answer, 4, "normal"));
}

/** The plan's invariant, for one outcome. */
function agrees(seed: number, o: Outcome, label: string): void {
  const g = graded(seed, o.judgeAnswer);
  check(o.judgeAnswer === o.phoneAnswer, `${label}: the judge's answer is exactly the phone's (${o.judgeAnswer.length} / ${o.phoneAnswer.length} chars)`);
  check(g.score === o.judge.score && !g.flagged, `${label}: today's grader scores the judge's answer ${g.score}${g.flagged ? " flagged" : ""}, the judge ${o.judge.score}`);
  check(o.maxAheadOfWall <= LIVE_AHEAD_TICKS, `${label}: never judged more than ${LIVE_AHEAD_TICKS} ticks past wall (${o.maxAheadOfWall})`);
}

/* 1. Honest phones */
const scripts: { name: string; seed: number; script: Script }[] = [];
for (const seed of SEEDS) {
  for (const skill of ["weak", "good", "elite"] as const) scripts.push({ name: `${skill} seed ${seed}`, seed, script: botScript(seed, skill) });
}
scripts.push({ name: `idle seed ${SEEDS[0]}`, seed: SEEDS[0]!, script: [] });
scripts.push({ name: `random seed ${SEEDS[1]}`, seed: SEEDS[1]!, script: randomScript(SEEDS[1]!) });
check(scripts.every((s) => s.name.startsWith("idle") || s.script.length > 20), "every bot and random run has inputs");

for (const s of scripts) {
  const o = await playLive(s.seed, s.script, { latency: 40, jitter: 30 }, `honest ${s.name}`);
  agrees(s.seed, o, `honest ${s.name}`);
  const offline = offlineAnswer(s.seed, s.script);
  check(o.judgeAnswer === offline.answer, `honest ${s.name}: the same answer the phone sends today at the end`);
  check(o.judge.stats.forcedTicks === 0 && o.judge.stats.syncs === 0 && o.syncsSeen === 0 && o.judge.stats.refused === 0, `honest ${s.name}: nothing forced, refused or synced (${JSON.stringify(o.judge.stats)})`);
  check(o.judge.stats.desyncs === 0, `honest ${s.name}: every checkpoint matched`);
}
const strong = scripts.find((s) => s.name.startsWith("elite"))!;
check(graded(strong.seed, offlineAnswer(strong.seed, strong.script).answer).score > graded(scripts[0]!.seed, offlineAnswer(scripts[0]!.seed, scripts[0]!.script).answer).score, "an elite run scores above a weak one (the runs are real play)");

/* 2. A rough network */
for (const s of scripts.slice(0, 6)) {
  const o = await playLive(s.seed, s.script, { latency: 80, jitter: 250, drop: 0.15, dup: 0.15, reorder: true }, `rough ${s.name}`);
  agrees(s.seed, o, `rough ${s.name}`);
  check(o.judgeAnswer === offlineAnswer(s.seed, s.script).answer, `rough ${s.name}: still today's answer, nothing lost`);
  check(o.judge.stats.forcedTicks === 0 && o.syncsSeen === 0, `rough ${s.name}: no forced tick or sync (${JSON.stringify(o.judge.stats)})`);
  check(o.judge.stats.duplicates > 0, `rough ${s.name}: duplicates were received and skipped (${o.judge.stats.duplicates})`);
}

/* 3. Hidden app */
const mid = (s: number) => T0 + s * 1000;
for (const s of scripts.slice(1, 3)) {
  const inside = await playLive(s.seed, s.script, { latency: 40, jitter: 30, hidden: [[mid(30), mid(33)]] }, `hidden 3 s ${s.name}`);
  agrees(s.seed, inside, `hidden 3 s ${s.name}`);
  check(inside.judge.stats.forcedTicks === 0 && inside.syncsSeen === 0, `hidden 3 s ${s.name}: inside the grace, nothing forced or synced (${JSON.stringify(inside.judge.stats)})`);
  for (const secs of [8, 20]) {
    const o = await playLive(s.seed, s.script, { latency: 40, jitter: 30, hidden: [[mid(30), mid(30 + secs)]] }, `hidden ${secs} s ${s.name}`);
    agrees(s.seed, o, `hidden ${secs} s ${s.name}`);
    check(o.judge.stats.forcedTicks > 0, `hidden ${secs} s ${s.name}: the server stepped the seat on (${o.judge.stats.forcedTicks} ticks)`);
    check(o.syncsSeen === 0 && o.judge.stats.refused === 0, `hidden ${secs} s ${s.name}: the phone's own floor matched the server's, no sync (${JSON.stringify(o.judge.stats)})`);
  }
  const legacy = await playLive(s.seed, s.script, { latency: 40, jitter: 30, hidden: [[mid(30), mid(40)]], phoneFloor: false }, `hidden 10 s, no phone floor, ${s.name}`);
  agrees(s.seed, legacy, `hidden 10 s, no phone floor, ${s.name}`);
  check(legacy.syncsSeen > 0 && legacy.judge.stats.refusedForced > 0, `hidden 10 s, no phone floor, ${s.name}: the phone's catch-up inputs were refused and it rebuilt (${JSON.stringify(legacy.judge.stats)})`);
}

/* 4. Network outage */
for (const s of scripts.slice(0, 3)) {
  const o = await playLive(s.seed, s.script, { latency: 40, jitter: 30, offline: [[mid(20), mid(28)]] }, `offline 8 s ${s.name}`);
  agrees(s.seed, o, `offline 8 s ${s.name}`);
  check(o.judge.stats.forcedTicks > 0, `offline 8 s ${s.name}: the server stepped the seat on (${o.judge.stats.forcedTicks})`);
  const hadInputs = s.script.some((e) => e.t > 20 * 60 && e.t < 23 * 60);
  if (hadInputs) check(o.syncsSeen > 0, `offline 8 s ${s.name}: the phone's inputs in the forced span were refused and it rebuilt (${JSON.stringify(o.judge.stats)})`);
  const short = await playLive(s.seed, s.script, { latency: 40, jitter: 30, offline: [[mid(20), mid(23)]] }, `offline 3 s ${s.name}`);
  agrees(s.seed, short, `offline 3 s ${s.name}`);
  check(short.judge.stats.forcedTicks === 0 && short.syncsSeen === 0 && short.judgeAnswer === offlineAnswer(s.seed, s.script).answer, `offline 3 s ${s.name}: a blip inside the grace changes nothing`);
}

/* 5. Dead phones */
{
  const r = prng(0xdead);
  for (const s of scripts.slice(0, 6)) {
    const deadSec = 5 + Math.floor(r() * 70);
    const o = await playLive(s.seed, s.script, { latency: 40, jitter: 30, deadAt: mid(deadSec) }, `dead at ${deadSec} s ${s.name}`);
    const g = graded(s.seed, o.judgeAnswer);
    check(g.score === o.judge.score && !g.flagged, `dead at ${deadSec} s ${s.name}: the grader scores the judge's answer ${g.score}, the judge ${o.judge.score}`);
    const prefix = o.judge.canonicalEvents();
    const own = rebuildFromLog(spec, s.seed, prefix, RUN);
    check(spec.game.score(own.state) === o.judge.score && o.judge.ended, `dead at ${deadSec} s ${s.name}: played out with no input, the log prefix's own replay (${prefix.length} events)`);
    check(prefix.every((e) => e.t <= deadSec * 60 + 30), `dead at ${deadSec} s ${s.name}: nothing after the phone died`);
  }
}

/* 6. Fast phones */
for (const s of scripts.slice(1, 2)) {
  const o = await playLive(s.seed, s.script, { latency: 40, jitter: 30, skewMs: 2000 }, `clock 2 s ahead ${s.name}`);
  agrees(s.seed, o, `clock 2 s ahead ${s.name}`);
  check(o.judge.stats.ahead > 0, `clock 2 s ahead ${s.name}: the reports past the ceiling were counted (${o.judge.stats.ahead})`);
}
{
  const j = new SeatJudge(spec, SEEDS[0]!, 1, T0);
  j.receive({ v: 1, m: "in", n: 0, ev: [], tk: RUN }, T0 + 1000);
  check(j.tick === 60 + LIVE_AHEAD_TICKS && j.stats.ahead === 1, `a phone claiming the run's end a second in is judged to ${60 + LIVE_AHEAD_TICKS} (${j.tick})`);
}

/* 7. Attacks on the judge */
{
  const seed = SEEDS[2]!;
  const script = scripts.find((s) => s.seed === seed && s.name.startsWith("good"))!.script;
  const first = script.slice(0, 5);
  const j = new SeatJudge(spec, seed, 1, T0);
  const at = (tick: number) => T0 + Math.ceil((tick * 1000) / 60);
  const t5 = first[4]!.t;
  let res = j.receive({ v: 1, m: "in", n: 0, ev: first.map(toWire), tk: t5 }, at(t5));
  check(res.sync === null && j.taken === 5 && j.tick === t5, "five events taken to their tick");
  const before = JSON.stringify(j.log());
  const changed = toWire({ ...first[2]!, a: first[2]!.a === 0 ? 1 : 0 });
  res = j.receive({ v: 1, m: "in", n: 2, ev: [changed], tk: t5 }, at(t5));
  check(res.sync === "conflict" && j.stats.conflicts === 1 && JSON.stringify(j.log()) === before, "a resend with a different event is a conflict; the log is unchanged");
  res = j.receive({ v: 1, m: "in", n: 9, ev: [[t5 + 5, 1, 1, 0, 0, 0]], tk: t5 + 5 }, at(t5));
  check(res.sync === null && res.ok.n === 5 && j.stats.gaps === 1 && j.taken === 5 && j.tick === t5, "a batch past the log's end takes nothing and asks for n = 5");
  res = j.receive({ v: 1, m: "in", n: 5, ev: [[t5 + 2, 9, 0, 0, 0, 0]], tk: t5 + 2 }, at(t5));
  check(res.sync === "refused" && j.taken === 5, "an unknown input kind is refused");
  res = j.receive({ v: 1, m: "in", n: 5, ev: [[t5 + 2, 1, 99, 0, 0, 0]], tk: t5 + 2 }, at(t5));
  check(res.sync === "refused" && j.taken === 5, "a payload outside the game's range is refused");
  res = j.receive({ v: 1, m: "in", n: 5, ev: [[t5, 3, 0, 0, 0, 0]], tk: t5 }, at(t5));
  check(res.sync === "refused" && j.taken === 5, "an event on a tick already stepped is refused");
  res = j.receive({ v: 1, m: "in", n: 5, ev: [], tk: 299 }, at(299));
  res = j.receive({ v: 1, m: "in", n: 5, ev: [], tk: 300, cp: [[300, 12345]] }, at(300));
  check(res.sync === "desync" && j.stats.desyncs === 1, "a wrong checkpoint is a desync and asks for a rebuild");
  const scoreBefore = j.score;
  j.end({ v: 1, m: "end", tk: 300, score: 200 }, at(300));
  check(j.score === scoreBefore && j.phoneReport?.score === 200, "a forged end score is kept for comparison and changes nothing");
  // The floor.
  const k = new SeatJudge(spec, seed, 1, T0);
  k.tickAlarm(T0 + 10_000);
  check(k.tick === 300 && k.stats.forcedTicks === 300, `the alarm steps a silent seat to the floor, 5 s behind wall (${k.tick})`);
  res = k.receive({ v: 1, m: "in", n: 0, ev: [[200, 3, 0, 0, 0, 0]], tk: 600 }, T0 + 10_000);
  check(res.sync === "forced" && k.stats.refusedForced === 1 && k.taken === 0, "an input for a forced tick is refused as forced");
  check(k.nextDeadline() !== null && k.nextDeadline()! > T0 + 10_000, "the judge names its next deadline after the floor");
  let threwEarly = false;
  try {
    k.answer();
  } catch {
    threwEarly = true;
  }
  check(threwEarly, "no answer before the seat's run has ended");
  k.finish();
  check(k.ended && k.tick <= RUN && k.nextDeadline() === null, "finish plays the seat to its end; no deadline after");
}

/* 8. The snapshot ring */
{
  const s = scripts.find((x) => x.name.startsWith("elite"))!;
  const ring = new SnapshotRing<{ tick: number }>(30, 400);
  const full = rebuildFromLog(spec, s.seed, s.script, 4000, ring);
  check(ring.size > 100, `the ring kept states every 30 ticks (${ring.size})`);
  let same = 0;
  for (const target of [31, 1000, 2222, 3999]) {
    const snap = ring.atOrBefore(target)!;
    const tail = rebuildFromLog(spec, s.seed, s.script, 4000, undefined, snap);
    const fromSeed = rebuildFromLog(spec, s.seed, s.script, 4000);
    if (JSON.stringify(tail.state) === JSON.stringify(fromSeed.state) && tail.tick === full.tick) same++;
  }
  check(same === 4, `rebuilding from a kept snapshot plus the log's tail matches the seed's rebuild (${same}/4)`);
  const small = new SnapshotRing<number>(30, 3);
  for (let t = 0; t <= 300; t++) small.note(t, t);
  check(small.size === 3 && small.atOrBefore(300)?.tick === 300 && small.atOrBefore(200) === null, "the ring keeps only its newest states");
  small.dropFrom(270);
  check(small.atOrBefore(300)?.tick === 240, "dropFrom forgets rewritten states");
}

/* 9. The room */
{
  const seed = SEEDS[3]!;
  const base: LiveTicket = { room: ROOM, gi: 1, round: 2, seat: 1, role: "player", type: "blockfall", seed, rev: 4, level: "normal", t0: T0, dark: false, quiet: 800, exp: T0 + 200_000 };
  const room = new LiveRoom(ROOM, 1);
  const a = await room.connect(await signLiveTicket(base, SECRET), SECRET, T0);
  const b = await room.connect(await signLiveTicket({ ...base, seat: 2 }, SECRET), SECRET, T0);
  check(a.ok && b.ok, "two seats of one round connect");
  const other = await room.connect(await signLiveTicket({ ...base, gi: 2 }, SECRET), SECRET, T0);
  check(!other.ok && /another room/.test(other.reason), "a ticket for another room game is refused");
  const differs = await room.connect(await signLiveTicket({ ...base, seat: 2, seed: seed + 1 }, SECRET), SECRET, T0);
  check(!differs.ok && /setup/.test(differs.reason), "a ticket whose setup differs from the round's is refused");
  const unsupported = await room.connect(await signLiveTicket({ ...base, round: 3, rev: 3 }, SECRET), SECRET, T0);
  check(!unsupported.ok && /not judged live/.test(unsupported.reason), "a stamp the server can't judge is refused");
  if (a.ok && b.ok) {
    const helloA = room.hello(a.conn, { v: 1, m: "hello", ticket: "x", have: 0, tk: 0 }, T0);
    check(helloA[0]?.m === "start" && (helloA[0] as { t0: number }).t0 === T0 && helloA.some((m) => m.m === "ok") && !helloA.some((m) => m.m === "sync"), "hello answers start (the seat's t0) and ok, no sync for a fresh phone");
    room.handle(b.conn, { v: 1, m: "in", n: 0, ev: [], tk: 60 }, T0 + 1000);
    const rivals = room.rivals(a.conn, T0 + 1000);
    check(rivals.length === 1 && rivals[0]!.seat === 2 && rivals[0]!.tk === 60, "a rival shows its tick and score");
    room.alarm(T0 + ((RUN * 800) / 1000 / 60) * 1000 + 6_000);
    check(room.rivals(a.conn, T0).length === 0, "no rival is shown past the quiet share (rated games' final 20 %)");
    const helloAgain = room.hello(a.conn, { v: 1, m: "hello", ticket: "x", have: 0, tk: 0 }, T0 + 80_000);
    check(helloAgain.some((m) => m.m === "sync" && m.why === "reconnect"), "a phone reconnecting behind the server is sent the log (sync reconnect)");
    const pong = room.handle(a.conn, { v: 1, m: "ping", c: 5 }, T0 + 80_001);
    check(pong.length === 1 && pong[0]!.m === "pong" && (pong[0] as { now: number }).now === T0 + 80_001, "ping answers pong with server time");
    check(room.nextDeadline() !== null, "a running round names a deadline");
    check(room.settle(T0 + 80_000).length === 0, "nothing settles before every seat has ended or the deadline");
    const due = LiveRoom.deadline(base, RUN);
    const settled = room.settle(due);
    check(settled.length === 2 && settled.every((x) => graded(seed, x.answer).score === x.score), "at the deadline both seats settle, each answer grading to its judged score");
    check(room.settle(due + 1000).length === 0, "a round settles once");
    const after = room.handle(a.conn, { v: 1, m: "in", n: 0, ev: [], tk: 10 }, due + 1000);
    check(after[0]?.m === "err", "a settled round answers err");
    check(room.nextDeadline() === null, "nothing waits after settling");
  }
  const dark = new LiveRoom(ROOM, 5);
  const d1 = await dark.connect(await signLiveTicket({ ...base, gi: 5, dark: true }, SECRET), SECRET, T0);
  const d2 = await dark.connect(await signLiveTicket({ ...base, gi: 5, dark: true, seat: 2 }, SECRET), SECRET, T0);
  if (d1.ok && d2.ok) {
    dark.handle(d2.conn, { v: 1, m: "in", n: 0, ev: [], tk: 60 }, T0 + 1000);
    check(dark.rivals(d1.conn, T0 + 1000).length === 0, "a room's last round is dark: no rivals");
  } else check(false, "dark round seats connect");
}

if (failures.length) {
  console.log(failures.map((f) => `FAIL ${f}`).join("\n"));
  console.log(`\nlive-judge-check: FAIL (${failures.length} failed, ${passes} passed)`);
  process.exit(1);
}
console.log(`live-judge-check: ${passes} passed`);
