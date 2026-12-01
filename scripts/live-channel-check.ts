/**
 * live-channel-check (stage 3 PR 1, 30 Nov 2026; docs/live/README.md): the live channels' foundation.
 *
 *   1. Topics (src/lib/live/topics.ts): their shapes, none in the final round (told by the caller from Lane B's
 *      isFinalRound), and no final-round rule of their own.
 *   2. The packet (packet.ts): what a sender puts on the wire, and what a receiver keeps: its own seat, unknown seats,
 *      packets outside the round's clock, out-of-range numbers and out-of-order packets are dropped; a genuine score is
 *      never dropped (each game's own maximum, jumps not judged); moments travel as codes and are limited.
 *   2b. Each game's real maximum: no active arcade game's scoring parts exceed its live maximum; Overcharge's rule.
 *   3. The budget (budget.ts): Joe's agreed rates (1 a second up to 4 players, then 4 ÷ players), the worst-case
 *      deliveries, Follow inside the same budget, the governor's halving and recovery, the rejoin waits.
 *   4. The channel (liveChannel.ts) with a stand-in Supabase and clock: always private; sends coalesced at the rate (the
 *      latest values win, a moment and a Follow note kept); nothing while hidden; an "error" answer halves the rate; a
 *      dropped channel is rejoined with backoff and reported "paused" after 3 s; stop closes it.
 *   5. On a local PostgreSQL with every migration (public.room_topic_allowed as Realtime reads it): who may read and send
 *      on each live topic, round by round; the final round closed; the existing room topics unchanged.
 */
import { readFileSync } from "node:fs";

import { postgresBin, startLocalDb, type LocalDb } from "./server-fn-harness";

let passes = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passes++;
  else {
    failures.push(label);
    console.log(`  FAIL ${label}`);
  }
}

const ROOM = "11111111-2222-4333-8444-555555555555";

/* ------------------------------------------------------------------ 1. topics */
{
  const { liveTopic, watchTopic, followTopic } = await import("../src/lib/live/topics");
  check(liveTopic(ROOM, 1, false) === `room-live-${ROOM}:1`, "the live topic's shape");
  check(watchTopic(ROOM, 5, false) === `room-watch-${ROOM}:5`, "the watch topic's shape");
  check(followTopic(ROOM, 2, false, 7) === `room-follow-${ROOM}:2:7`, "the Follow topic's shape");
  check(liveTopic(ROOM, 6, true) === null && watchTopic(ROOM, 6, true) === null && followTopic(ROOM, 6, true, 2) === null, "no live, watch or Follow topic in the final round");
  check(liveTopic("not-a-room", 1, false) === null && liveTopic("AAAAAAAA-2222-4333-8444-555555555555", 1, false) === null, "a bad room id gives no topic");
  check(liveTopic(ROOM, 0, false) === null && liveTopic(ROOM, 1.5, false) === null, "round 0 or a fraction gives no topic");
  check(followTopic(ROOM, 1, false, 0) === null && followTopic(ROOM, 1, false, 17) === null && followTopic(ROOM, 1, false, 2.5) === null, "a seat outside 1–16 gives no Follow topic");
  const src = readFileSync("src/lib/live/topics.ts", "utf8");
  check(!/export function isFinalRound|round >= roundCount|roundCount/.test(src), "the live code keeps no final-round rule of its own (Lane B's isFinalRound is the one rule)");
}

/* ------------------------------------------------------------------ 2. the packet */
{
  const p = await import("../src/lib/live/packet");
  const enc = p.encodePacket({ k: "3", t: 1000.6, sc: 260.4, pr: -5, gx: 10.2, gy: 3.7, m: "m3", f: 2 }, 200);
  check(enc.t === 1001 && enc.sc === 200 && enc.pr === 0 && enc.gx === 10 && enc.gy === 4 && enc.m === "m3" && enc.f === 2, "encode: rounded and clamped (the score to the game's maximum)");
  check(p.encodePacket({ k: "1", t: 1, sc: 180 }, 150).sc === 150 && p.encodePacket({ k: "1", t: 1, sc: 240 }, 250).sc === 240, "encode: the clamp is the game's own maximum, never a flat 200");
  check(!("sc" in p.encodePacket({ k: "1", t: 1 }, 200)) && !("gx" in p.encodePacket({ k: "1", t: 1, gx: 5 }, 200)), "encode: empty fields and half a ghost position left out");
  check(!("m" in p.encodePacket({ k: "1", t: 1, m: "overload" as never }, 200)) && !("f" in p.encodePacket({ k: "1", t: 1, f: 2.5 }, 200)), "encode: a moment travels as a code, never a word; a fractional seat is left out");
  check(JSON.stringify(p.MOMENT_CODES) === JSON.stringify(["m3", "m4"]), "moments are codes for Lane C's third and fourth milestones (the names are under review)");

  const ctx = { seats: new Set(["1", "2", "3"]), mySeat: "1", roundStartMs: 100_000, roundEndMs: 190_000, scoreMax: 200 };
  const ok = { k: "2", t: 120_000, sc: 40, pr: 100 };
  check(p.decodePacket(ok, ctx)?.sc === 40, "decode: a good packet is kept");
  check(p.decodePacket({ ...ok, sc: 200 }, ctx)?.sc === 200 && p.decodePacket({ ...ok, sc: 0 }, ctx)?.sc === 0, "decode: 0 and the game's maximum are kept");
  check(p.decodePacket({ ...ok, sc: 240 }, { ...ctx, scoreMax: 250 })?.sc === 240, "decode: a game whose maximum is above 200 keeps its genuine scores");
  check(p.decodePacket({ ...ok, k: "1" }, ctx) === null, "decode: this phone's own packet is dropped");
  check(p.decodePacket({ ...ok, k: "4" }, ctx) === null && p.decodePacket({ ...ok, k: "17" }, ctx) === null && p.decodePacket({ ...ok, k: "x" }, ctx) === null, "decode: a seat not in the room is dropped");
  check(p.decodePacket({ ...ok, t: 90_000 }, ctx) === null && p.decodePacket({ ...ok, t: 200_000 }, ctx) === null, "decode: a packet outside the round's clock is dropped");
  check(p.decodePacket({ ...ok, t: 96_000 }, ctx) !== null, "decode: a packet just before the round (clock slack) is kept");
  check(p.decodePacket({ ...ok, sc: 201 }, ctx) === null && p.decodePacket({ ...ok, sc: -1 }, ctx) === null && p.decodePacket({ ...ok, sc: 4.5 }, ctx) === null, "decode: a score above the game's maximum, below 0 or not whole is dropped (an honest sender can't send one)");
  check(p.decodePacket({ ...ok, pr: 1001 }, ctx) === null && p.decodePacket({ ...ok, gx: 3 }, ctx) === null, "decode: progress out of range, or half a ghost position, is dropped");
  check(p.decodePacket({ ...ok, m: "overload" }, ctx) === null && p.decodePacket({ ...ok, m: "m4" }, ctx)?.m === "m4", "decode: only moment codes");
  check(p.decodePacket(null, ctx) === null && p.decodePacket([ok], ctx) === null && p.decodePacket("x", ctx) === null && p.decodePacket({ ...ok, t: "1" }, ctx) === null, "decode: anything else is dropped");
  check(!("extra" in (p.decodePacket({ ...ok, extra: 1 }, ctx) ?? {})), "decode: unknown fields are not carried");

  const a = { k: "2", t: 100_000, sc: 50, pr: 200 };
  check(p.newerThan(undefined, a), "order: a first packet");
  check(p.newerThan(a, { ...a, t: 100_200, sc: 200 }), "order: a big jump (a card game's clear adding its par and speed parts) is kept: jumps aren't judged");
  check(p.newerThan(a, { ...a, t: 100_500, sc: 0 }) && p.newerThan(a, { ...a, t: 101_000, pr: 0 }), "order: a fall (penalties, a respawn) is kept");
  check(!p.newerThan(a, { ...a, t: 100_000 }) && !p.newerThan(a, { ...a, t: 99_000 }), "order: an older or repeated time is dropped");

  const gate = new p.MomentGate();
  check(gate.accept("2", 0) && gate.accept("3", 1_000), "moments: one from each sender");
  check(gate.accept("2", 10_000), "moments: another after the 10 s gap");
  check(!gate.accept("2", 15_000) && !gate.accept("2", 60_000), "moments: one too soon silences that sender for the rest of the round");
  check(gate.accept("3", 12_000), "moments: other senders are unaffected");
}

/* ------------------------------------------------------------------ 2b. each game's real maximum */
{
  const { liveScoreMax, LIVE_SCORE_MAX } = await import("../src/lib/live/packet");
  const { roundMaxFor, ROUND_MAX } = await import("../src/lib/duel/roundMax");
  const { LIVE_BANDS } = await import("../src/lib/arcade/liveBands");
  const { stdSpecMax } = await import("../src/lib/arcade/arcadeStandard");
  const { ACTIVE_ARCADE_GAMES } = await import("../src/lib/arcade/arcadeFxGames.renderer");
  const types = Object.keys(ROUND_MAX);
  check(types.every((t) => liveScoreMax(t) >= roundMaxFor(t as never)), "no game's live maximum is below its round maximum (every stored score fits)");
  check(Object.entries(LIVE_SCORE_MAX).every(([t, m]) => types.includes(t) && typeof m === "number" && m > roundMaxFor(t as never)), "every listed exception is a real game above its round maximum");
  // Each active arcade game's scoring parts, from its live spec (LIVE_BANDS) and its arcade-standard-check entry
  // (scripts/arcade-standard/<type>.ts): both must fit, and every active game must have at least one.
  const bands = LIVE_BANDS as Record<string, { std?: { parts: readonly { max: number }[] } } | undefined>;
  const { readdirSync } = await import("node:fs");
  const entryParts = new Map<string, number>();
  for (const f of readdirSync("scripts/arcade-standard").filter((n) => n.endsWith(".ts") && n !== "entry.ts")) {
    const e = ((await import(`./arcade-standard/${f}`)) as { entry?: { type: string; parts: readonly { max: number }[] } }).entry;
    if (e) entryParts.set(e.type, Math.max(entryParts.get(e.type) ?? 0, stdSpecMax(e.parts)));
  }
  const over: string[] = [];
  const none: string[] = [];
  for (const g of ACTIVE_ARCADE_GAMES) {
    const sums = [bands[g]?.std ? stdSpecMax(bands[g]!.std!) : null, entryParts.get(g) ?? null].filter((x): x is number => x !== null);
    if (!sums.length) none.push(g);
    for (const sum of sums) if (sum > liveScoreMax(g)) over.push(`${g} ${sum} > ${liveScoreMax(g)}`);
  }
  check(none.length === 0, `every active arcade game's scoring parts are known (${none.join(", ") || `${ACTIVE_ARCADE_GAMES.length} games`})`);
  check(over.length === 0, `every active arcade game's parts fit its live maximum${over.length ? ` (over: ${over.join(", ")})` : ""}`);
  const oc = readFileSync("src/lib/arcade/overcharge.ts", "utf8");
  check(/capped as before by its part's maximum and the 200 total/.test(oc), "Overcharge's doubled units stay inside their part's maximum and the 200 total (its own rule; recheck here if it changes)");
}

/* ------------------------------------------------------------------ 3. the budget */
{
  const b = await import("../src/lib/live/budget");
  const table = [2, 4, 5, 6, 8, 12, 16].map((n) => [n, Math.round(b.liveHz(n) * 1000) / 1000, Math.round(b.liveHz(n) * n * (n - 1))]);
  check(JSON.stringify(table) === JSON.stringify([[2, 1, 2], [4, 1, 12], [5, 0.8, 16], [6, 0.667, 20], [8, 0.5, 28], [12, 0.333, 44], [16, 0.25, 60]]), `Joe's agreed rates: 1 a second up to 4 players, then 4 ÷ players (${JSON.stringify(table)})`);
  check([2, 3, 4, 5, 8, 16].every((n) => Math.abs(b.liveHz(n) * n - (n <= 4 ? n : 4)) < 1e-9), "each player accounts for at most 4 live messages a second, in any room");
  check(Math.floor(500 / b.PER_PLAYER_MESSAGES) === 125, "about 125 people at once inside Pro's ~500 messages a second");
  check(b.FOLLOW_HZ === 1 && b.roomDeliveriesPerSecond(16, 15) === 75 && b.roomDeliveriesPerSecond(16, 0) === 60, "Follow adds at most 1 a second per finished player (16 players: 60 + 15)");
  check(b.roomDeliveriesPerSecond(4, 9) === 12 + 3, "Follow is capped at one stream per other player");
  let worst = 0;
  for (let n = 2; n <= 16; n++) worst = Math.max(worst, b.roomDeliveriesPerSecond(n, n - 1));
  check(Math.round(worst) <= 75, `no room size puts more than 75 deliveries a second through Realtime (${Math.round(worst)})`);

  const g = new b.RateGovernor(1);
  check(g.rate === 1 && g.intervalMs === 1000, "governor: starts at the room's rate");
  g.limited(0);
  check(g.rate === 0.5, "governor: halves on a rate limit");
  for (let i = 0; i < 10; i++) g.limited(i);
  check(g.rate === b.MIN_HZ && b.MIN_HZ < b.liveHz(16), "governor: never below the minimum, which is below a 16-player room's rate");
  g.tick(10_000);
  check(g.rate === b.MIN_HZ, "governor: no recovery within 30 s");
  let t = 10;
  for (let i = 0; i < 20; i++) {
    t += b.RECOVER_AFTER_MS;
    g.tick(t);
  }
  check(g.rate === 1, "governor: climbs back to the room's rate, never past it");
  g.setBase(0.5);
  check(g.rate === 0.5, "governor: a bigger room lowers the rate");
  check(b.resubscribeDelay(0) === 1000 && b.resubscribeDelay(3) === 8000 && b.resubscribeDelay(40) === 8000, "rejoin waits 1, 2, 4, 8 s, then 8 s");
}

/* ------------------------------------------------------------------ 4. the channel, with stand-ins */
{
  const { createLiveChannel } = await import("../src/lib/live/liveChannel");
  type Timer = { at: number; fn: () => void; id: number };
  let now = 0;
  let nextId = 1;
  let timers: Timer[] = [];
  const clock = {
    now: () => now,
    setTimeout: (fn: () => void, ms: number) => {
      const id = nextId++;
      timers.push({ at: now + ms, fn, id });
      return id;
    },
    clearTimeout: (h: unknown) => {
      timers = timers.filter((x) => x.id !== h);
    },
  };
  const advance = async (ms: number) => {
    const end = now + ms;
    for (;;) {
      timers.sort((x, y) => x.at - y.at || x.id - y.id);
      const next = timers[0];
      if (!next || next.at > end) break;
      timers.shift();
      now = next.at;
      next.fn();
      await Promise.resolve();
    }
    now = end;
    await Promise.resolve();
  };

  const opened: { topic: string; options: unknown; status?: (s: string) => void; sent: unknown[]; closed: boolean; deliver?: (m: { payload?: unknown }) => void }[] = [];
  let answer: unknown = "ok";
  const opener = {
    open(topic: string, options: unknown) {
      const rec = { topic, options, sent: [] as unknown[], closed: false } as (typeof opened)[number];
      opened.push(rec);
      const ch = {
        on: (_t: "broadcast", _f: { event: string }, cb: (m: { payload?: unknown }) => void) => {
          rec.deliver = cb;
          return ch;
        },
        subscribe: (cb?: (s: string) => void) => {
          rec.status = cb;
          return ch;
        },
        send: async (m: { payload: unknown }) => {
          rec.sent.push(m.payload);
          return answer;
        },
      };
      return ch;
    },
    close(ch: unknown) {
      void ch;
      const rec = opened[opened.length - 1];
      if (rec) rec.closed = true;
    },
  };
  let hidden = false;
  const statuses: string[] = [];
  const received: unknown[] = [];
  const live = createLiveChannel({ topic: `room-live-${ROOM}:1`, event: "live", hz: 2, scoreMax: 200, opener, clock, onMessage: (pl) => received.push(pl), onStatus: (s) => statuses.push(s), hidden: () => hidden });
  check(opened.length === 1 && JSON.stringify(opened[0]!.options) === JSON.stringify({ private: true, self: false }), "the channel is opened private, never echoing its own packets");
  live.send({ k: "1", t: 1, sc: 5 });
  await advance(1000);
  check(opened[0]!.sent.length === 0, "nothing is sent before the channel is joined");
  opened[0]!.status!("SUBSCRIBED");
  await advance(0);
  check(live.status === "live" && opened[0]!.sent.length === 1, "joined: the waiting packet goes out");
  // A stage calling send every frame (60 a second) for 10 s.
  for (let i = 0; i < 600; i++) {
    live.send({ k: "1", t: 1000 + i, sc: i % 200, ...(i === 300 ? { m: "m3" as const } : {}) });
    await advance(1000 / 60);
  }
  const sent = opened[0]!.sent as { t: number; sc: number; m?: string }[];
  check(sent.length >= 20 && sent.length <= 22, `60 sends a second become 2 messages a second (${sent.length} in ~10 s)`);
  check(sent.filter((s) => s.m === "m3").length === 1, "a moment rides on the next message, exactly once");
  const lastT = sent[sent.length - 1]!.t;
  check(lastT >= 1000 + 600 - 31, "the latest values win");
  hidden = true;
  const before = sent.length;
  for (let i = 0; i < 120; i++) {
    live.send({ k: "1", t: 5000 + i });
    await advance(1000 / 60);
  }
  check(sent.length === before, "nothing is sent while the page is hidden");
  hidden = false;
  await advance(600);
  check(sent.length === before + 1, "back in view: the latest packet goes out");
  answer = "error";
  live.send({ k: "1", t: 9000 });
  await advance(600);
  check(live.rateHz === 1, "an error answer (Supabase's rate limit) halves the rate");
  answer = "ok";
  opened[0]!.deliver!({ payload: { k: "2", t: 3 } });
  check(received.length === 1, "received payloads are handed on");
  opened[0]!.status!("CHANNEL_ERROR");
  check(live.status === "connecting", "a dropped channel is reconnecting");
  await advance(999);
  check(opened.length === 1, "the first rejoin waits 1 s");
  await advance(1);
  check(opened.length === 2 && opened[0]!.closed, "after 1 s the old channel is closed and a new one opened");
  opened[1]!.status!("TIMED_OUT");
  await advance(2000);
  check(opened.length === 3 && live.status === "paused" && statuses.includes("paused"), "down for 3 s: paused, and the second rejoin waited 2 s");
  opened[2]!.status!("SUBSCRIBED");
  check(live.status === "live", "rejoined: live again");
  opened[2]!.status!("CLOSED");
  await advance(1000);
  check(opened.length === 4, "after a good join the waits start again at 1 s");
  live.stop();
  const count = opened.length;
  live.send({ k: "1", t: 99_999 });
  await advance(20_000);
  check(live.status === "stopped" && opened.length === count && timers.length === 0, "stop: no sends, no rejoins, no timers left");

  const src = readFileSync("src/lib/live/liveChannel.ts", "utf8");
  check(/supabase\.channel\(topic, \{ config: \{ broadcast: \{ self: false \}, private: true \} \}\)/.test(src), "the app's opener asks Supabase for a private channel");
  const { readdirSync, statSync } = await import("node:fs");
  const { join } = await import("node:path");
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (/\.(ts|tsx)$/.test(name)) files.push(path);
    }
  };
  walk("src");
  // Every `.channel(` call in the phone's code, with the rest of its line (each one's options sit on that line).
  const calls = files.flatMap((f) => [...readFileSync(f, "utf8").matchAll(/\.channel\([^\n]*/g)].map((m) => ({ f, call: m[0] })));
  const open = calls.filter((c) => !/private: true/.test(c.call));
  check(calls.length >= 4 && open.length === 0, `every Realtime channel the phone opens is private (${open.map((c) => c.f).join(", ") || `${calls.length} calls`})`);
}

/* ------------------------------------------------------------------ 5. who may join and send, on PostgreSQL */
const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const A = uid(1); // finishes round 1
const B = uid(2); // still playing round 1
const C = uid(3); // left the room
const OUT = uid(4); // never in the room
const CODE = "LV4K";

function runDb(db: LocalDb): void {
  const q = (sql: string) => {
    const out = db.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out.trim();
  };
  q(`INSERT INTO auth.users (id) VALUES ('${A}'), ('${B}'), ('${C}'), ('${OUT}')`);
  q(`SET session_replication_role = replica;
     INSERT INTO public.duels (id, room_code, round_order, round_count, current_round, status) VALUES ('${ROOM}', '${CODE}', '[]'::jsonb, 3, 1, 'in_progress');
     INSERT INTO public.duel_players (duel_id, player_slot, display_name, user_id, status) VALUES
       ('${ROOM}', 1, 'Ann', '${A}', 'active'), ('${ROOM}', 2, 'Bo', '${B}', 'active'), ('${ROOM}', 3, 'Cy', '${C}', 'left');
     INSERT INTO public.round_results (duel_id, player_slot, round_number, score) VALUES ('${ROOM}', 1, 1, 120);`);
  const as = (u: string, topic: string, sql: string) =>
    db.psql(`BEGIN; SELECT set_config('request.jwt.claims', '{"sub":"${u}","role":"authenticated"}', true); SELECT set_config('realtime.topic', '${topic}', true); SET LOCAL ROLE authenticated; ${sql}; ROLLBACK;`);
  const probe = (topic: string) => q(`INSERT INTO realtime.messages (topic, extension, payload, event, private) VALUES ('${topic}', 'broadcast', '{}', 'probe', true)`);
  const canRead = (u: string, topic: string) => {
    const out = as(u, topic, `SELECT count(*) FROM realtime.messages WHERE topic = '${topic}'`);
    const lines = out.out.split("\n").map((l) => l.trim()).filter(Boolean);
    return out.ok && lines[lines.length - 1] === "1";
  };
  const canSend = (u: string, topic: string) =>
    as(u, topic, `INSERT INTO realtime.messages (topic, extension, payload, event, private) VALUES ('${topic}', 'broadcast', '{}', 'live', true)`).ok;

  const live1 = `room-live-${ROOM}:1`;
  const watch1 = `room-watch-${ROOM}:1`;
  const followB = `room-follow-${ROOM}:1:2`;
  const followA = `room-follow-${ROOM}:1:1`;
  const live3 = `room-live-${ROOM}:3`;
  const follow3 = `room-follow-${ROOM}:3:2`;
  const watch3 = `room-watch-${ROOM}:3`;
  for (const t of [live1, watch1, followB, followA, live3, follow3, watch3, `room-live-${ROOM}:4`, `room-live-${ROOM}:0`]) probe(t);

  check(canRead(A, live1) && canSend(A, live1) && canRead(B, live1) && canSend(B, live1), "live: players in the room read and send in round 1");
  check(!canRead(C, live1) && !canSend(C, live1) && !canRead(OUT, live1) && !canSend(OUT, live1), "live: a player who left, or anyone outside the room, can neither join nor send");
  check(!canRead(A, live3) && !canSend(A, live3) && !canRead(B, live3), "live: the final round (round 3 of 3) is closed to everyone");
  check(!canRead(A, `room-live-${ROOM}:4`) && !canRead(A, `room-live-${ROOM}:0`), "live: a round outside the room's rounds is refused");

  check(canRead(A, watch1) && !canRead(B, watch1), "watch: only a player whose own result is stored joins");
  check(!canSend(A, watch1) && !canSend(B, watch1), "watch: nobody sends (the server broadcasts reactions)");
  check(!canRead(C, watch1) && !canRead(OUT, watch1) && !canRead(A, watch3), "watch: not for a player who left, an outsider, or the final round");

  check(canSend(B, followB) && !canSend(A, followB), "follow: only the seat's own player streams on its topic");
  check(canRead(A, followB) && !canRead(B, followB), "follow: a finished player reads it; the followed player and anyone still playing don't");
  check(!canSend(A, followA), "follow: a player whose result is stored no longer streams");
  check(!canRead(C, followB) && !canRead(OUT, followB) && !canSend(OUT, followB), "follow: not for a player who left or an outsider");
  check(!canSend(B, follow3) && !canRead(A, follow3), "follow: none in the final round");
  check(!canRead(A, `room-follow-${ROOM}:1`) && !canRead(A, `room-follow-${ROOM}:1:2:3`), "follow: a topic without exactly one seat is refused");

  q(`INSERT INTO public.round_results (duel_id, player_slot, round_number, score) VALUES ('${ROOM}', 2, 1, 90)`);
  check(!canSend(B, followB) && canRead(B, watch1) && canRead(B, followA), "once Bo's result is stored: no more streaming, and Bo may watch");

  // The existing room topics keep their exact rule (security-rooms-check proves them in full).
  q(`INSERT INTO realtime.messages (topic, extension, payload, event, private) VALUES ('race-ghosts-${ROOM}:1', 'broadcast', '{}', 'probe', true), ('duel-${CODE}', 'broadcast', '{}', 'probe', true), ('room-chat-${ROOM}', 'broadcast', '{}', 'probe', true)`);
  check(canRead(A, `race-ghosts-${ROOM}:1`) && canSend(A, `race-ghosts-${ROOM}:1`) && !canSend(C, `race-ghosts-${ROOM}:1`), "race-ghosts: unchanged");
  check(canRead(A, `duel-${CODE}`) && canRead(C, `duel-${CODE}`) && !canSend(A, `duel-${CODE}`), "duel-<code>: unchanged");
  check(canRead(A, `room-chat-${ROOM}`) && !canSend(A, `room-chat-${ROOM}`) && !canRead(C, `room-chat-${ROOM}`), "room-chat: unchanged");
  check(!canRead(A, "room-live-anything") && !canRead(A, `room-lives-${ROOM}:1`) && !canRead(A, "some-other-topic"), "any other topic is refused");
  const anon = db.psql(`BEGIN; SELECT set_config('realtime.topic', '${live1}', true); SET LOCAL ROLE anon; SELECT count(*) FROM realtime.messages; ROLLBACK;`);
  check(!anon.ok || anon.out.trim().endsWith("0"), "anon reads nothing");
  check(q(`SELECT count(*) FROM pg_policies WHERE schemaname = 'realtime' AND tablename = 'messages'`) === "2", "still exactly two policies on realtime.messages");
}

if (!postgresBin()) {
  if (process.env["CI"]) check(false, "no PostgreSQL binaries on the CI runner");
  else console.log("  NOTE no PostgreSQL binaries found: the database part didn't run (CI runs it)");
} else {
  const db = startLocalDb("live-channel-check-");
  try {
    check(db.failed === null, `all migrations apply in order${db.failed ? ` (${db.failed.file}: ${db.failed.error})` : ""}`);
    if (!db.failed) runDb(db);
  } catch (err) {
    check(false, `database part threw: ${err instanceof Error ? err.message : String(err)}`);
  } finally {
    db.stop();
  }
}

console.log(`live-channel-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS");
