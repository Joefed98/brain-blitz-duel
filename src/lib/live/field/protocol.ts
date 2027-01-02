/**
 * The live games' message format, the same for every game (docs/live/server-plan.md 2.2). JSON text frames with `v` and
 * `m`, as Wave 0's (src/lib/live/match/protocol.ts), and kinds of its own: Wave 0's server follows each phone's own
 * game, this one runs the only game there is.
 *
 * A phone sends `hello`, `in`, `show` and `again`; the server sends `wait`, `start`, `f`, `show`, `done` and `err`. A phone's message is
 * checked field by field, and nothing in it can make the server loop or allocate without bound. Decoding never throws.
 */
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { LIVE_MAX_TICKET_CHARS } from "../match/protocol";
import type { OpenedAt, OwnSecret } from "../match/secrets";
import type { FieldResult, FieldSetup } from "./game";

export const FIELD_PROTOCOL_VERSION = 1;

/** The server answers everybody at most this often. */
export const FIELD_FRAME_MS = 30;
/** How far ahead of the server's clock a phone's input may be dated (clock error). */
export const FIELD_AHEAD_TICKS = 6;
/** From both players being in to tick 0, and the pause before a match resumes after the server restarted. */
export const FIELD_COUNTDOWN_MS = 3_000;
export const FIELD_RESUME_MS = 2_000;
/** How long the server waits for a player who has never come. */
export const FIELD_WAIT_MS = 15_000;
/** How long a player may be away or silent in a match that has begun, a server restart included, before they forfeit. */
export const FIELD_AWAY_MS = 10_000;
/**
 * Heard this lately is there. When one player's time runs out and the other hasn't been heard for longer than this, the
 * match stands still until the other speaks (and wins) or their own ten seconds run out too (both had gone).
 */
export const FIELD_HERE_MS = 3_000;
/** How often a phone says it is still there while it waits for the other player. */
export const FIELD_STILL_MS = 1_000;
/** A seat's aim is passed on at most this often. */
export const FIELD_SHOW_MS = 45;
/** The match is stored this often, and at every point: the most a server restart can take back. */
export const FIELD_STORE_TICKS = 2 * TICKS_PER_SECOND;
/** Limits on what a phone may send; past the rate (several times what a phone sends) its socket is closed. */
export const FIELD_MAX_FRAME_CHARS = 4_000;
export const FIELD_MAX_EVENTS = 32;
export const FIELD_MSG_RATE = 120;
/** Being sent the whole match again is the dearest thing a phone can ask for: this often at most. It asks again if it still needs to. */
export const FIELD_AGAIN_MS = 250;
/** The numbers in one `show`. */
export const FIELD_MAX_SHOW = 16;

const MAX = 1_000_000;
const TIME_MAX = 8.64e15;

/** An input: [tick, kind, a, b, c, d]. */
export type FieldWireEvent = [number, number, number, number, number, number];
/** An input the server took, with its seat first. */
export type FieldSeatEvent = [number, number, number, number, number, number, number];

export type FieldClientMessage =
  | { v: 1; m: "hello"; ticket: string; c: number }
  /**
   * `e`: the `now` of the `start` this follows, so nothing sent before a new start is counted after it. `tk`: the tick the
   * phone is on, every input up to it sent. `c`: the phone's own clock, echoed back. `n`: the number of the first input in
   * `ev`, counted from 1 through the whole match, so one sent again after a lost line is taken once.
   */
  | { v: 1; m: "in"; e: number; tk: number; ev: FieldWireEvent[]; c: number; n?: number }
  /** Something only to be seen by the others (a cue swinging as it is aimed). Never stored, never in the game. */
  | { v: 1; m: "show"; d: number[]; c: number }
  /** "My copy differs from yours: send the match again." While the match waits to begin: "still here". */
  | { v: 1; m: "again"; c: number };

/** The phone's clock as last heard, and how long the server held it, so every answer times the round trip. */
export interface FieldEcho {
  now: number;
  c: number;
  held: number;
}

/** The main app's word on a finished match: not heard yet, stored, no contest, or held back to be looked at. */
export type LiveKept = "pending" | "stored" | "void" | "held";

export type FieldServerMessage =
  /** Who is in, and this phone's own seat (-1: it only watches). */
  | ({ v: 1; m: "wait"; in: number[]; seat: number } & FieldEcho)
  /**
   * The whole match so far (`seat` -1: this phone only watches): tick `tick` falls at server time `at`; `logs` are this
   * player's own inputs as taken and everybody else's up to `thr`, the settled tick. `seq`: the number of this player's
   * last input the server has. `op`: what has opened, in a game with secrets.
   */
  | ({ v: 1; m: "start"; seat: number; seed: number; setup: FieldSetup; at: number; tick: number; thr: number; logs: FieldWireEvent[][]; seq: number; op?: OpenedAt[] } & FieldEcho)
  /**
   * Settled to `thr` (checksum `sum`). `ev`: this phone's own inputs taken since the last frame. `on`: the other player's
   * that have settled since, never before: nobody learns of an input while it could still be answered in time. `no`: ticks of
   * this phone's own inputs that turned out not to count. `ack`: how many of this phone's inputs are in since its `start`. `tk`:
   * the tick each seat's inputs are known to (-1: that player is away).
   */
  | ({ v: 1; m: "f"; thr: number; sum: number; ev: FieldSeatEvent[]; on?: FieldSeatEvent[]; no?: number[]; ack: number; tk: number[]; op?: OpenedAt[] } & FieldEcho)
  /** To one phone: everything of its own that is still hidden (../match/secrets.ts). Nobody else is told there was one. */
  | { v: 1; m: "own"; own: OwnSecret[] }
  | { v: 1; m: "show"; seat: number; d: number[] }
  /**
   * The match is over. `record` is null when it was void (a player never came, or it ran out of time). `kept`: what the main
   * app has said of it, which alone decides the round (`LiveKept`); until then the result is not to be announced as won.
   */
  | { v: 1; m: "done"; record: string | null; result: FieldResult | null; kept: LiveKept }
  | { v: 1; m: "err"; why: string };

export type FieldDecoded = { ok: true; msg: FieldClientMessage } | { ok: false; why: string };

const isInt = (value: unknown, low: number, high: number): value is number => typeof value === "number" && Number.isInteger(value) && value >= low && value <= high;

export function decodeFieldMessage(raw: unknown): FieldDecoded {
  const no = (why: string): FieldDecoded => ({ ok: false, why });
  if (typeof raw !== "string") return no("not a text frame");
  if (raw.length > FIELD_MAX_FRAME_CHARS) return no("frame too large");
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return no("not JSON");
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) return no("not an object");
  const b = body as Record<string, unknown>;
  if (b["v"] !== FIELD_PROTOCOL_VERSION) return no("unsupported protocol version");
  const c = b["c"];
  if (!isInt(c, 0, TIME_MAX)) return no("no clock");
  switch (b["m"]) {
    case "hello": {
      const ticket = b["ticket"];
      if (typeof ticket !== "string" || !ticket || ticket.length > LIVE_MAX_TICKET_CHARS) return no("no ticket");
      return { ok: true, msg: { v: 1, m: "hello", ticket, c } };
    }
    case "show": {
      const { d } = b;
      if (!Array.isArray(d) || d.length > FIELD_MAX_SHOW || !d.every((n) => isInt(n, -MAX, MAX))) return no("nothing to show");
      return { ok: true, msg: { v: 1, m: "show", d: d as number[], c } };
    }
    case "again":
      return { ok: true, msg: { v: 1, m: "again", c } };
    case "in": {
      const { e, tk, ev, n } = b;
      if (!isInt(e, 0, TIME_MAX) || !isInt(tk, 0, MAX) || (n !== undefined && !isInt(n, 1, MAX))) return no("e, tk or n is out of range");
      if (!Array.isArray(ev) || ev.length > FIELD_MAX_EVENTS) return no("events are not a short list");
      const out: FieldWireEvent[] = [];
      for (const x of ev as unknown[]) {
        if (!Array.isArray(x) || x.length !== 6 || !isInt(x[0], 0, MAX) || !isInt(x[1], 0, 1000) || !x.slice(2).every((p) => isInt(p, -MAX, MAX))) return no("an event is malformed");
        out.push(x as FieldWireEvent);
      }
      return { ok: true, msg: { v: 1, m: "in", e, tk, ev: out, c, ...(n === undefined ? {} : { n }) } };
    }
    default:
      return no("unknown message kind");
  }
}

/** A server message on the phone. The server is trusted; this only survives a broken frame. */
export function readFieldServerMessage(raw: unknown): FieldServerMessage | null {
  try {
    const body = JSON.parse(String(raw)) as FieldServerMessage;
    return body?.v === FIELD_PROTOCOL_VERSION && typeof body.m === "string" ? body : null;
  } catch {
    return null;
  }
}
