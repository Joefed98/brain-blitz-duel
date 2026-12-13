/**
 * live-protocol-check (Wave 0 PR 1, docs/wave-0/plan.md section 4.2): the live match server's message format and ticket
 * (src/lib/live/match/protocol.ts, ticket.ts).
 *
 *  1. Every message kind round-trips through encode and decode unchanged, both ways.
 *  2. Every malformed or out-of-range message is refused with a reason, never thrown: wrong version, unknown or reserved
 *     kinds, extra fields, non-integers, out-of-range numbers, unordered events, events past the reported tick, too many
 *     events, oversized frames; plus 20,000 random frames and mutations of valid ones (seeded).
 *  3. The clock rules: the wall tick, the floor (grace behind wall, reaching the run's end one grace after it), the
 *     ceiling, and when the floor next passes a tick.
 *  4. Tickets: sign and verify round-trip; a bad signature, another secret, a changed payload, an expired ticket, a
 *     reserved role, a malformed or oversized token and a short secret are each refused with a reason, never thrown.
 *
 *   bun scripts/live-protocol-check.ts
 */
import { MAX_INPUT_EVENTS } from "../src/lib/arcade/engine";
import {
  decodeClientMessage,
  decodeServerMessage,
  encodeMessage,
  LIVE_AHEAD_TICKS,
  LIVE_GRACE_TICKS,
  LIVE_MAX_EVENTS_PER_MESSAGE,
  LIVE_MAX_FRAME_CHARS,
  LIVE_RESERVED_KINDS,
  liveCeilingTick,
  liveFloorPassesAt,
  liveFloorTick,
  liveWallTick,
  type ClientMessage,
  type ServerMessage,
} from "../src/lib/live/match/protocol";
import { isLiveTicket, signLiveTicket, ticketSetupKey, verifyLiveTicket, type LiveTicket } from "../src/lib/live/match/ticket";

const failures: string[] = [];
let passes = 0;
const check = (ok: boolean, message: string) => {
  if (ok) passes++;
  else failures.push(message);
};

/* 1. Round trips */
const clients: ClientMessage[] = [
  { v: 1, m: "hello", ticket: "abc.def", have: 0, tk: 0 },
  { v: 1, m: "hello", ticket: "x".repeat(1999), have: 120, tk: 4321 },
  { v: 1, m: "in", n: 0, ev: [], tk: 6 },
  { v: 1, m: "in", n: 7, ev: [[12, 1, -3, 0, 0, 0], [40, 3, 0, 0, 0, 0]], tk: 41, cp: [[300, 123456], [600, 4294967295]] },
  { v: 1, m: "end", tk: 5400, score: 187 },
  { v: 1, m: "ping", c: 1765600000000 },
];
for (const msg of clients) {
  const back = decodeClientMessage(encodeMessage(msg));
  check(back.ok && JSON.stringify(back.msg) === JSON.stringify(msg), `client ${msg.m} round-trips (${JSON.stringify(back)})`);
}
const servers: ServerMessage[] = [
  { v: 1, m: "start", t0: 1765600000000, now: 1765600000123 },
  { v: 1, m: "ok", n: 3, tk: 120, wall: 140 },
  { v: 1, m: "sync", log: { seat: 2, from: 0, ev: [[5, 1, 2, 0, 0, 0], [9, 2, -1, 0, 0, 0]], through: 30 }, why: "forced" },
  { v: 1, m: "done", score: 150, stored: null },
  { v: 1, m: "done", score: 150, stored: 150 },
  { v: 1, m: "rival", seat: 1, tk: 600, score: 40 },
  { v: 1, m: "pong", c: 5, now: 6 },
  { v: 1, m: "err", why: "round settled" },
];
for (const msg of servers) {
  const back = decodeServerMessage(encodeMessage(msg));
  check(back.ok && JSON.stringify(back.msg) === JSON.stringify(msg), `server ${msg.m} round-trips (${JSON.stringify(back)})`);
}

/* 2. Refusals */
const refused = (raw: unknown, label: string) => {
  let threw = false;
  let result: ReturnType<typeof decodeClientMessage> | null = null;
  try {
    result = decodeClientMessage(raw);
  } catch {
    threw = true;
  }
  check(!threw && result !== null && !result.ok && typeof result.reason === "string" && result.reason.length > 0, `refused with a reason: ${label} (${JSON.stringify(result)})`);
};
const ev = (t: number, k = 1, a = 0): number[] => [t, k, a, 0, 0, 0];
refused(42, "not text");
refused("{", "not JSON");
refused("[]", "an array");
refused("null", "null");
refused(JSON.stringify({ m: "ping", c: 1 }), "no version");
refused(JSON.stringify({ v: 2, m: "ping", c: 1 }), "version 2");
refused(JSON.stringify({ v: 1 }), "no kind");
refused(JSON.stringify({ v: 1, m: "boo" }), "unknown kind");
for (const kind of LIVE_RESERVED_KINDS) {
  const r = decodeClientMessage(JSON.stringify({ v: 1, m: kind }));
  check(!r.ok && /reserved/.test(r.reason), `reserved kind ${kind} is refused by name (${JSON.stringify(r)})`);
}
refused(JSON.stringify({ v: 1, m: "ping", c: 1, extra: 1 }), "an extra field");
refused(JSON.stringify({ v: 1, m: "ping", c: 1.5 }), "a fraction");
refused(JSON.stringify({ v: 1, m: "ping", c: -1 }), "a negative time");
refused(JSON.stringify({ v: 1, m: "hello", ticket: "", have: 0, tk: 0 }), "an empty ticket");
refused(JSON.stringify({ v: 1, m: "hello", ticket: "x".repeat(2001), have: 0, tk: 0 }), "an oversized ticket");
refused(JSON.stringify({ v: 1, m: "hello", ticket: "a", have: MAX_INPUT_EVENTS + 1, tk: 0 }), "have past the cap");
refused(JSON.stringify({ v: 1, m: "in", n: 0, ev: [ev(5)], tk: 4 }), "an event past the reported tick");
refused(JSON.stringify({ v: 1, m: "in", n: 0, ev: [ev(5), ev(5)], tk: 9 }), "two events on one tick");
refused(JSON.stringify({ v: 1, m: "in", n: 0, ev: [ev(6), ev(5)], tk: 9 }), "events out of order");
refused(JSON.stringify({ v: 1, m: "in", n: 0, ev: [ev(0)], tk: 9 }), "an event on tick 0");
refused(JSON.stringify({ v: 1, m: "in", n: 0, ev: [[5, 1, 0, 0, 0]], tk: 9 }), "an event of five numbers");
refused(JSON.stringify({ v: 1, m: "in", n: 0, ev: [[5, 1, "a", 0, 0, 0]], tk: 9 }), "a text payload");
refused(JSON.stringify({ v: 1, m: "in", n: 0, ev: [[5, 1, 2e6, 0, 0, 0]], tk: 9 }), "a huge payload");
refused(JSON.stringify({ v: 1, m: "in", n: 0, ev: Array.from({ length: LIVE_MAX_EVENTS_PER_MESSAGE + 1 }, (_, i) => ev(i + 1)), tk: 1000 }), "too many events");
refused(JSON.stringify({ v: 1, m: "in", n: MAX_INPUT_EVENTS, ev: [ev(5)], tk: 9 }), "past the run's input cap");
refused(JSON.stringify({ v: 1, m: "in", n: 0, ev: {}, tk: 9 }), "events not a list");
refused(JSON.stringify({ v: 1, m: "in", n: 0, ev: [], tk: 9, cp: [[300]] }), "a short checkpoint");
refused(JSON.stringify({ v: 1, m: "in", n: 0, ev: [], tk: 9, cp: [[300, -1]] }), "a negative checksum");
refused(JSON.stringify({ v: 1, m: "in", n: 0, ev: [], tk: 9, cp: Array.from({ length: 9 }, (_, i) => [300 * (i + 1), 1]) }), "too many checkpoints");
refused(JSON.stringify({ v: 1, m: "end", tk: 9, score: "150" }), "a text score");
refused(`{"v":1,"m":"ping","c":1,"pad":"${"x".repeat(LIVE_MAX_FRAME_CHARS)}"}`, "an oversized frame");

// Random frames and mutations of valid ones: never a throw, never an acceptance of something that doesn't round-trip.
let rng = 0x5eed1234;
const rand = () => {
  rng = (rng + 0x6d2b79f5) | 0;
  let t = rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(rand() * xs.length)]!;
const junk: unknown[] = [0, -1, 1.5, 1e20, "x", "", null, true, [], {}, [1, 2], NaN, 2 ** 31, -(2 ** 31)];
let threw = 0;
let accepted = 0;
let acceptedBad = 0;
for (let i = 0; i < 20_000; i++) {
  let raw: string;
  if (i % 4 === 0) {
    raw = Array.from({ length: Math.floor(rand() * 60) }, () => String.fromCharCode(32 + Math.floor(rand() * 95))).join("");
  } else {
    const base = JSON.parse(encodeMessage(pick(clients))) as Record<string, unknown>;
    const keys = [...Object.keys(base), "extra"];
    for (let j = 0; j < 1 + Math.floor(rand() * 3); j++) {
      const key = pick(keys);
      const first = Array.isArray(base.ev) ? (base.ev as unknown[])[0] : undefined;
      if (key === "ev" && Array.isArray(first) && rand() < 0.5) {
        const row = [...(first as unknown[])];
        row[Math.floor(rand() * 6)] = pick(junk) as number;
        base.ev = [row];
      } else base[key] = pick(junk);
    }
    raw = JSON.stringify(base);
  }
  try {
    const r = decodeClientMessage(raw);
    if (r.ok) {
      accepted++;
      const again = decodeClientMessage(encodeMessage(r.msg));
      if (!again.ok || JSON.stringify(again.msg) !== JSON.stringify(r.msg)) acceptedBad++;
    }
    decodeServerMessage(raw);
  } catch {
    threw++;
  }
}
check(threw === 0, `20,000 random and mutated frames: none throws (${threw})`);
check(acceptedBad === 0, `every random frame accepted (${accepted}) is a well-formed message that round-trips (${acceptedBad} not)`);

/* 3. The clock rules */
const T0 = 1_765_600_000_000;
const RUN = 5400;
check(liveWallTick(T0, T0 - 5000, RUN) === 0, "the wall tick is 0 before t0");
check(liveWallTick(T0, T0 + 1000, RUN) === 60, "the wall tick is 60 a second after t0");
check(liveWallTick(T0, T0 + 1_000_000, RUN) === RUN, "the wall tick stops at the run's end");
check(LIVE_GRACE_TICKS === 300, `the grace is 5 s, 300 ticks (${LIVE_GRACE_TICKS})`);
check(liveFloorTick(T0, T0 + 4_999, RUN) === 0, "no floor inside the first grace");
check(liveFloorTick(T0, T0 + 10_000, RUN) === 300, "the floor is grace behind wall");
check(liveFloorTick(T0, T0 + 89_999, RUN) === RUN - LIVE_GRACE_TICKS - 1, "the floor trails the wall at the run's end");
check(liveFloorTick(T0, T0 + 95_000, RUN) === RUN, "the floor reaches the run's end one grace after it");
check(liveCeilingTick(100, RUN) === 100 + LIVE_AHEAD_TICKS && liveCeilingTick(RUN, RUN) === RUN, "the ceiling is half a second ahead, never past the run");
for (const tick of [0, 1, 299, 300, 1234, RUN - 1]) {
  const at = liveFloorPassesAt(T0, tick);
  check(liveFloorTick(T0, at, RUN) > tick && liveFloorTick(T0, at - 1, RUN) <= tick, `the floor first passes tick ${tick} at the ms liveFloorPassesAt gives`);
}

/* 4. Tickets */
const SECRET = "s".repeat(40);
const ticket: LiveTicket = {
  room: "0d6f9c1e-3b1a-4e5f-9a7b-2c8d4e6f8a0b", gi: 2, round: 3, seat: 2, role: "player", type: "blockfall", seed: 1656717204,
  rev: 4, level: "normal", t0: T0, dark: false, quiet: 800, exp: T0 + 120_000,
};
const token = await signLiveTicket(ticket, SECRET);
const good = await verifyLiveTicket(token, SECRET, T0);
check(good.ok && JSON.stringify(good.ticket) === JSON.stringify(ticket), "a signed ticket verifies to its payload");
const refusedTicket = async (tok: unknown, secret: string, now: number, want: RegExp, label: string) => {
  let threwHere = false;
  let r: Awaited<ReturnType<typeof verifyLiveTicket>> | null = null;
  try {
    r = await verifyLiveTicket(tok, secret, now);
  } catch {
    threwHere = true;
  }
  check(!threwHere && r !== null && !r.ok && want.test(r.reason), `ticket refused: ${label} (${JSON.stringify(r)})`);
};
await refusedTicket(token, "t".repeat(40), T0, /signature/, "another secret");
const [payload, sig] = token.split(".") as [string, string];
const flipped = sig.slice(0, -2) + (sig.at(-2) === "A" ? "B" : "A") + sig.at(-1);
await refusedTicket(`${payload}.${flipped}`, SECRET, T0, /signature|malformed/, "a changed signature");
const forged = Buffer.from(JSON.stringify({ ...ticket, seat: 1 })).toString("base64url");
await refusedTicket(`${forged}.${sig}`, SECRET, T0, /signature/, "a changed payload with the old signature");
await refusedTicket(token, SECRET, T0 + 120_000, /expired/, "an expired ticket");
const watcher = await signLiveTicket({ ...ticket, role: "watch" }, SECRET);
await refusedTicket(watcher, SECRET, T0, /not open/, "a reserved role");
await refusedTicket("", SECRET, T0, /no ticket/, "an empty token");
await refusedTicket(42, SECRET, T0, /no ticket/, "not text");
await refusedTicket("a.b.c", SECRET, T0, /malformed/, "three parts");
await refusedTicket("!!.??", SECRET, T0, /malformed/, "not base64url");
await refusedTicket("x".repeat(2001), SECRET, T0, /no ticket/, "an oversized token");
await refusedTicket(token, "short", T0, /secret/, "a short secret on the server");
let shortThrew = false;
try {
  await signLiveTicket(ticket, "short");
} catch {
  shortThrew = true;
}
check(shortThrew, "signing with a short secret is refused");
const badShapes: unknown[] = [
  { ...ticket, room: "not-a-uuid" }, { ...ticket, seat: 17 }, { ...ticket, seat: 0 }, { ...ticket, round: 0 }, { ...ticket, level: "mega" },
  { ...ticket, quiet: 1001 }, { ...ticket, dark: 1 }, { ...ticket, type: "Block fall" }, { ...ticket, extra: 1 }, { ...ticket, t0: 1.5 },
  (({ exp: _e, ...rest }) => rest)(ticket),
];
check(badShapes.every((b) => !isLiveTicket(b)), "every malformed ticket shape is refused");
check(ticketSetupKey(ticket) === ticketSetupKey({ ...ticket, seat: 1, exp: 1, role: "player" }), "two seats of one round share the setup key");
check(ticketSetupKey(ticket) !== ticketSetupKey({ ...ticket, seed: 1 }) && ticketSetupKey(ticket) !== ticketSetupKey({ ...ticket, t0: T0 + 1 }), "a different seed or start is a different setup");

if (failures.length) {
  console.log(failures.map((f) => `FAIL ${f}`).join("\n"));
  console.log(`\nlive-protocol-check: FAIL (${failures.length} failed, ${passes} passed)`);
  process.exit(1);
}
console.log(`live-protocol-check: ${passes} passed`);
