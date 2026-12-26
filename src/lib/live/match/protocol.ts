/**
 * The live match server's message format (Wave 0 PR 1, docs/wave-0/plan.md section 1.4). JSON text frames; every
 * message carries `v` (the protocol version) and `m` (its kind). Phones send `hello`, `in`, `end` and `ping`; the server
 * sends `start`, `ok`, `sync`, `done`, `rival`, `pong` and `err`. Kinds reserved for later waves (`atk`, `feed`, `pad`)
 * are refused by name, so a later phone talking to an older server gets a clear answer.
 *
 * Decoding never throws: anything malformed comes back as `{ ok: false, reason }`. Every number is an integer inside a
 * fixed range, so nothing a phone sends can make the judge allocate or loop without bound.
 *
 * Pure: no React, no Supabase, no Cloudflare. Imported by the phone (PR 4), the live Worker (PR 2) and checks.
 */
import { MAX_INPUT_EVENTS, TICKS_PER_SECOND, type ArcadeInputEvent } from "@/lib/arcade/engine";

export const LIVE_PROTOCOL_VERSION = 1;

/** A phone sends a batch this often while its run is live, whether or not it holds new events (plan, question 7). */
export const LIVE_BATCH_MS = 100;
/** How far behind wall time a seat's judged tick may fall before the server steps it on with no input (question 1). */
export const LIVE_GRACE_MS = 5_000;
export const LIVE_GRACE_TICKS = (LIVE_GRACE_MS * TICKS_PER_SECOND) / 1000;
/** How far ahead of wall time a phone's reported tick is taken (clock skew); beyond it the report is held back. */
export const LIVE_AHEAD_TICKS = 30;
/** Events in one `in` message at most. */
export const LIVE_MAX_EVENTS_PER_MESSAGE = 64;
/** Checkpoints in one `in` message at most. */
export const LIVE_MAX_CHECKPOINTS_PER_MESSAGE = 8;
/** The largest frame the server reads, in characters (a full message of 64 events is about 2 KB). */
export const LIVE_MAX_FRAME_CHARS = 16_000;
/** A ticket's largest size, in characters. */
export const LIVE_MAX_TICKET_CHARS = 2_000;
/** The largest tick anything may name: far beyond any run, small enough to stay an exact integer everywhere. */
export const LIVE_TICK_MAX = 1_000_000;
/** The largest payload value an event may carry before the game's own ranges judge it. */
const PAYLOAD_MAX = 1_000_000;
const TIME_MAX = 8.64e15;
const SCORE_MAX = 1_000_000;
const CHECKSUM_MAX = 0xffffffff;

/** Socket roles (plan 1.4): `player` in wave 0; the rest are reserved and refused until their wave. */
export const LIVE_ROLES = ["player", "watch", "pad", "tv"] as const;
export type LiveRole = (typeof LIVE_ROLES)[number];
export const LIVE_ROLES_ON: readonly LiveRole[] = ["player"];

/** Message kinds reserved for later waves: Versus attacks, the event feed, Party controllers. */
export const LIVE_RESERVED_KINDS = ["atk", "feed", "pad"] as const;

/** One event on the wire: [t, k, a, b, c, d], all integers. */
export type WireEvent = readonly [number, number, number, number, number, number];
/** One checkpoint on the wire: [tick, checksum]. */
export type WireCheckpoint = readonly [number, number];

/* ------------------------------ Phone to server ------------------------------ */

export interface HelloMessage {
  v: 1;
  m: "hello";
  /** The signed ticket (ticket.ts). */
  ticket: string;
  /** Events the phone holds for this run (0 before its first). */
  have: number;
  /** The newest tick the phone has simulated (0 before its first). */
  tk: number;
}

export interface InMessage {
  v: 1;
  m: "in";
  /** The run-wide index of the first event in `ev`. */
  n: number;
  ev: WireEvent[];
  /** The newest tick the phone has simulated. */
  tk: number;
  /** Checkpoints taken since the last batch: [tick, checksum]. */
  cp?: WireCheckpoint[];
}

export interface EndMessage {
  v: 1;
  m: "end";
  tk: number;
  /** The phone's own score, for comparison only: never stored or trusted. */
  score: number;
}

export interface PingMessage {
  v: 1;
  m: "ping";
  /** The phone's own clock, ms, echoed back in `pong`. */
  c: number;
}

export type ClientMessage = HelloMessage | InMessage | EndMessage | PingMessage;

/* ------------------------------ Server to phone ------------------------------ */

export interface StartMessage {
  v: 1;
  m: "start";
  /** The seat's tick 0, server ms. */
  t0: number;
  /** Server ms now. */
  now: number;
}

export interface OkMessage {
  v: 1;
  m: "ok";
  /** Events taken (stored, once the live Worker stores before answering) so far: the phone may drop them. */
  n: number;
  /** The server's judged tick for this seat. */
  tk: number;
  /** The server's wall tick for this seat. */
  wall: number;
}

/** Why the server asks a phone to rebuild from its log. */
export const SYNC_REASONS = ["reconnect", "forced", "refused", "desync", "conflict"] as const;
export type SyncReason = (typeof SYNC_REASONS)[number];

/**
 * One shape for everything that carries a seat's log (plan 1.9): `sync` now, the watchers' relay and the TV later.
 * `ev` are the seat's events from index `from`; `through` is the tick the log runs to (the server's judged tick).
 */
export interface LogSlice {
  seat: number;
  from: number;
  ev: WireEvent[];
  through: number;
}

export interface SyncMessage {
  v: 1;
  m: "sync";
  log: LogSlice;
  why: SyncReason;
}

export interface DoneMessage {
  v: 1;
  m: "done";
  /** The live judged score. */
  score: number;
  /** The stored score, once the main app has graded the run (null until then). */
  stored: number | null;
}

export interface RivalMessage {
  v: 1;
  m: "rival";
  seat: number;
  tk: number;
  score: number;
}

export interface PongMessage {
  v: 1;
  m: "pong";
  c: number;
  now: number;
}

export interface ErrMessage {
  v: 1;
  m: "err";
  why: string;
}

export type ServerMessage = StartMessage | OkMessage | SyncMessage | DoneMessage | RivalMessage | PongMessage | ErrMessage;

/* --------------------------------- Clock rules --------------------------------- */

/** A seat's wall tick at `nowMs`: whole ticks since its `t0`, never below 0 nor past the run. */
export function liveWallTick(t0: number, nowMs: number, runTicks: number): number {
  const ticks = Math.floor(((nowMs - t0) * TICKS_PER_SECOND) / 1000);
  return ticks < 0 ? 0 : ticks > runTicks ? runTicks : ticks;
}

/**
 * The lowest tick a seat may be judged at, at `nowMs`: `LIVE_GRACE_TICKS` behind wall time, never below 0 nor past the
 * run. Below it the server (and, in a live round, the phone) step with no input. Worked out from the unclamped wall, so
 * the floor reaches the run's end one grace after the run's own end.
 */
export function liveFloorTick(t0: number, nowMs: number, runTicks: number): number {
  const floor = Math.floor(((nowMs - t0) * TICKS_PER_SECOND) / 1000) - LIVE_GRACE_TICKS;
  return floor < 0 ? 0 : floor > runTicks ? runTicks : floor;
}

/** The first server ms at which the floor passes `tick` (the alarm's next deadline for a seat judged at `tick`). */
export function liveFloorPassesAt(t0: number, tick: number): number {
  return t0 + Math.ceil(((tick + 1 + LIVE_GRACE_TICKS) * 1000) / TICKS_PER_SECOND);
}

/** The highest tick a phone's report is taken to for a wall tick. */
export function liveCeilingTick(wall: number, runTicks: number): number {
  return Math.min(runTicks, wall + LIVE_AHEAD_TICKS);
}

/* ------------------------------------ Events ------------------------------------ */

export function toWire(event: ArcadeInputEvent): WireEvent {
  return [event.t, event.k, event.a, event.b, event.c, event.d];
}

export function fromWire(event: WireEvent): ArcadeInputEvent {
  return { t: event[0], k: event[1], a: event[2], b: event[3], c: event[4], d: event[5] };
}

/* ------------------------------------ Decoding ------------------------------------ */

export type Decoded<T> = { ok: true; msg: T } | { ok: false; reason: string };

const fail = (reason: string): { ok: false; reason: string } => ({ ok: false, reason });

function isInt(value: unknown, low: number, high: number): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= low && value <= high;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Only the named keys (and `v`, `m`) may appear: anything else is a malformed message. */
function onlyKeys(body: Record<string, unknown>, keys: readonly string[]): string | null {
  for (const key of Object.keys(body)) if (key !== "v" && key !== "m" && !keys.includes(key)) return key;
  return null;
}

function parseFrame(raw: unknown): Decoded<Record<string, unknown>> {
  if (typeof raw !== "string") return fail("not a text frame");
  if (raw.length > LIVE_MAX_FRAME_CHARS) return fail("frame too large");
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail("not JSON");
  }
  if (!isObject(body)) return fail("not an object");
  if (body["v"] !== LIVE_PROTOCOL_VERSION) return fail("unsupported protocol version");
  if (typeof body["m"] !== "string") return fail("no message kind");
  return { ok: true, msg: body };
}

function decodeEvents(value: unknown): Decoded<WireEvent[]> {
  if (!Array.isArray(value)) return fail("events are not a list");
  if (value.length > LIVE_MAX_EVENTS_PER_MESSAGE) return fail("too many events in one message");
  const out: WireEvent[] = [];
  let previous = 0;
  for (const item of value) {
    if (!Array.isArray(item) || item.length !== 6) return fail("an event is not six numbers");
    const [t, k, a, b, c, d] = item as unknown[];
    if (!isInt(t, 1, LIVE_TICK_MAX)) return fail("an event's tick is out of range");
    if (!isInt(k, 0, 1000)) return fail("an event's kind is out of range");
    for (const p of [a, b, c, d]) if (!isInt(p, -PAYLOAD_MAX, PAYLOAD_MAX)) return fail("an event's payload is out of range");
    if ((t as number) <= previous) return fail("events are not in strictly increasing tick order");
    previous = t as number;
    out.push([t, k, a, b, c, d] as WireEvent);
  }
  return { ok: true, msg: out };
}

function decodeCheckpoints(value: unknown): Decoded<WireCheckpoint[]> {
  if (!Array.isArray(value)) return fail("checkpoints are not a list");
  if (value.length > LIVE_MAX_CHECKPOINTS_PER_MESSAGE) return fail("too many checkpoints in one message");
  const out: WireCheckpoint[] = [];
  for (const item of value) {
    if (!Array.isArray(item) || item.length !== 2) return fail("a checkpoint is not two numbers");
    const [tick, sum] = item as unknown[];
    if (!isInt(tick, 1, LIVE_TICK_MAX) || !isInt(sum, 0, CHECKSUM_MAX)) return fail("a checkpoint is out of range");
    out.push([tick, sum] as WireCheckpoint);
  }
  return { ok: true, msg: out };
}

/** A phone's message, checked field by field. Never throws. */
export function decodeClientMessage(raw: unknown): Decoded<ClientMessage> {
  const frame = parseFrame(raw);
  if (!frame.ok) return frame;
  const body = frame.msg;
  const m = body["m"] as string;
  if ((LIVE_RESERVED_KINDS as readonly string[]).includes(m)) return fail(`message kind ${m} is reserved for a later wave`);
  switch (m) {
    case "hello": {
      const extra = onlyKeys(body, ["ticket", "have", "tk"]);
      if (extra) return fail(`unknown field ${extra}`);
      const ticket = body["ticket"];
      if (typeof ticket !== "string" || ticket.length === 0 || ticket.length > LIVE_MAX_TICKET_CHARS) return fail("no ticket");
      if (!isInt(body["have"], 0, MAX_INPUT_EVENTS)) return fail("have is out of range");
      if (!isInt(body["tk"], 0, LIVE_TICK_MAX)) return fail("tk is out of range");
      return { ok: true, msg: { v: 1, m: "hello", ticket, have: body["have"] as number, tk: body["tk"] as number } };
    }
    case "in": {
      const extra = onlyKeys(body, ["n", "ev", "tk", "cp"]);
      if (extra) return fail(`unknown field ${extra}`);
      if (!isInt(body["n"], 0, MAX_INPUT_EVENTS)) return fail("n is out of range");
      if (!isInt(body["tk"], 0, LIVE_TICK_MAX)) return fail("tk is out of range");
      const ev = decodeEvents(body["ev"]);
      if (!ev.ok) return ev;
      if ((body["n"] as number) + ev.msg.length > MAX_INPUT_EVENTS) return fail("beyond the run's input cap");
      const lastTick = ev.msg.length ? ev.msg[ev.msg.length - 1]![0] : 0;
      if (lastTick > (body["tk"] as number)) return fail("an event is on a tick the phone has not reached");
      const msg: InMessage = { v: 1, m: "in", n: body["n"] as number, ev: ev.msg, tk: body["tk"] as number };
      if (body["cp"] !== undefined) {
        const cp = decodeCheckpoints(body["cp"]);
        if (!cp.ok) return cp;
        msg.cp = cp.msg;
      }
      return { ok: true, msg };
    }
    case "end": {
      const extra = onlyKeys(body, ["tk", "score"]);
      if (extra) return fail(`unknown field ${extra}`);
      if (!isInt(body["tk"], 0, LIVE_TICK_MAX)) return fail("tk is out of range");
      if (!isInt(body["score"], -SCORE_MAX, SCORE_MAX)) return fail("score is out of range");
      return { ok: true, msg: { v: 1, m: "end", tk: body["tk"] as number, score: body["score"] as number } };
    }
    case "ping": {
      const extra = onlyKeys(body, ["c"]);
      if (extra) return fail(`unknown field ${extra}`);
      if (!isInt(body["c"], 0, TIME_MAX)) return fail("c is out of range");
      return { ok: true, msg: { v: 1, m: "ping", c: body["c"] as number } };
    }
    default:
      return fail(`unknown message kind ${m}`);
  }
}

function decodeLogSlice(value: unknown): Decoded<LogSlice> {
  if (!isObject(value)) return fail("log is not an object");
  const { seat, from, through } = value;
  if (!isInt(seat, 1, 64) || !isInt(from, 0, MAX_INPUT_EVENTS) || !isInt(through, 0, LIVE_TICK_MAX)) return fail("log header out of range");
  if (!Array.isArray(value["ev"]) || value["ev"].length > MAX_INPUT_EVENTS) return fail("log events are not a list");
  const out: WireEvent[] = [];
  let previous = 0;
  for (const item of value["ev"] as unknown[]) {
    if (!Array.isArray(item) || item.length !== 6 || !(item as unknown[]).every((x) => isInt(x, -PAYLOAD_MAX, PAYLOAD_MAX))) return fail("a log event is not six integers");
    const t = item[0] as number;
    if (t <= previous || t > through) return fail("log events are out of order or past its end");
    previous = t;
    out.push(item as unknown as WireEvent);
  }
  return { ok: true, msg: { seat, from, ev: out, through } };
}

/** A server message, for the phone. Never throws. */
export function decodeServerMessage(raw: unknown): Decoded<ServerMessage> {
  const frame = parseFrame(raw);
  if (!frame.ok) return frame;
  const body = frame.msg;
  switch (body["m"]) {
    case "start":
      if (!isInt(body["t0"], 0, TIME_MAX) || !isInt(body["now"], 0, TIME_MAX)) return fail("start out of range");
      return { ok: true, msg: { v: 1, m: "start", t0: body["t0"], now: body["now"] } };
    case "ok":
      if (!isInt(body["n"], 0, MAX_INPUT_EVENTS) || !isInt(body["tk"], 0, LIVE_TICK_MAX) || !isInt(body["wall"], 0, LIVE_TICK_MAX)) return fail("ok out of range");
      return { ok: true, msg: { v: 1, m: "ok", n: body["n"], tk: body["tk"], wall: body["wall"] } };
    case "sync": {
      if (!(SYNC_REASONS as readonly unknown[]).includes(body["why"])) return fail("unknown sync reason");
      const log = decodeLogSlice(body["log"]);
      if (!log.ok) return log;
      return { ok: true, msg: { v: 1, m: "sync", log: log.msg, why: body["why"] as SyncReason } };
    }
    case "done":
      if (!isInt(body["score"], -SCORE_MAX, SCORE_MAX)) return fail("done out of range");
      if (body["stored"] !== null && !isInt(body["stored"], -SCORE_MAX, SCORE_MAX)) return fail("done out of range");
      return { ok: true, msg: { v: 1, m: "done", score: body["score"], stored: body["stored"] as number | null } };
    case "rival":
      if (!isInt(body["seat"], 1, 64) || !isInt(body["tk"], 0, LIVE_TICK_MAX) || !isInt(body["score"], -SCORE_MAX, SCORE_MAX)) return fail("rival out of range");
      return { ok: true, msg: { v: 1, m: "rival", seat: body["seat"], tk: body["tk"], score: body["score"] } };
    case "pong":
      if (!isInt(body["c"], 0, TIME_MAX) || !isInt(body["now"], 0, TIME_MAX)) return fail("pong out of range");
      return { ok: true, msg: { v: 1, m: "pong", c: body["c"], now: body["now"] } };
    case "err":
      if (typeof body["why"] !== "string" || body["why"].length > 200) return fail("err out of range");
      return { ok: true, msg: { v: 1, m: "err", why: body["why"] } };
    default:
      return fail("unknown message kind");
  }
}

/** Both sides encode the same way: plain JSON of the typed message. */
export function encodeMessage(message: ClientMessage | ServerMessage): string {
  return JSON.stringify(message);
}
