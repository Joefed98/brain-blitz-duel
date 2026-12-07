/**
 * Follow's wire format (stage 3 PR 8): what a followed phone sends on its own Follow topic
 * (room-follow-<room id>:<round>:<seat>, topics.ts), and how a watcher rebuilds the log from it. Display only: the server
 * never reads a Follow topic; the stored score is still the server's replay of the log the phone submits.
 *
 * A chunk carries a slice of the log from item `n` (tap ticks for tap games, t:k:a:b:c:d events for the rest), the newest
 * tick the sender's sim has run (`tk`) and its server-clock time (`t`). Every chunk of one log starts at an item count, so a
 * watcher appends only the part it hasn't got and ignores what it already has; a chunk from 0 (the catch-up for a new
 * watcher, or the regular resend) fills any gap. `end` marks the sender's last chunk (their run is over). Pure.
 */
import { decodeInputEvents, encodeInputEvents, MAX_INPUT_EVENTS, MAX_INPUT_TAPS, type ArcadeInputEvent } from "@/lib/arcade/engine";
import { isSeatKey } from "../packet";
import type { FollowLog } from "./log";

export interface FollowChunk {
  /** The sender's seat (player slot as text). */
  k: string;
  /** The log item this chunk starts at. */
  n: number;
  /** The newest tick the sender's sim has run. */
  tk: number;
  /** The sender's server-clock time, ms. */
  t: number;
  /** Events from item n (games with input events). */
  e?: string;
  /** Tap ticks from item n, comma separated (tap games). */
  p?: string;
  /** The sender's run is over: no more chunks. */
  end?: 1;
}

/** Items in one chunk at most (a 400-event chunk is about 6 KB). */
export const FOLLOW_CHUNK_ITEMS = 400;
/** Even with no new watcher, the whole log is sent again this often, so a watcher that missed a chunk catches up. */
export const FOLLOW_RESEND_MS = 15_000;
const TICK_MAX = 1_000_000;

/** The chunks that send `log` from item `from` (several when it is long). Always at least one, so `tk` travels. */
export function followChunks(seat: string, log: FollowLog, from: number, nowMs: number, end = false): FollowChunk[] {
  const taps = log.taps !== undefined;
  const items: readonly unknown[] = taps ? log.taps! : (log.events ?? []);
  const start = Math.max(0, Math.min(from, items.length));
  const out: FollowChunk[] = [];
  for (let at = start; at < items.length || out.length === 0; at += FOLLOW_CHUNK_ITEMS) {
    const slice = items.slice(at, at + FOLLOW_CHUNK_ITEMS);
    const chunk: FollowChunk = { k: seat, n: at, tk: Math.max(0, Math.round(log.tick)), t: Math.round(nowMs) };
    if (taps) chunk.p = (slice as number[]).join(",");
    else chunk.e = encodeInputEvents(slice as ArcadeInputEvent[]);
    out.push(chunk);
    if (at + FOLLOW_CHUNK_ITEMS >= items.length) break;
  }
  if (end && out.length) out[out.length - 1]!.end = 1;
  return out;
}

/** A received payload as a chunk from `seat`, or null (malformed, another seat, out of range). Refused, never clamped. */
export function decodeFollowChunk(raw: unknown, seat: string): FollowChunk | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const whole = (v: unknown, hi: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= hi;
  if (!isSeatKey(r["k"]) || r["k"] !== seat) return null;
  if (!whole(r["n"], Math.max(MAX_INPUT_EVENTS, MAX_INPUT_TAPS)) || !whole(r["tk"], TICK_MAX) || typeof r["t"] !== "number" || !Number.isFinite(r["t"])) return null;
  const e = r["e"];
  const p = r["p"];
  if ((e === undefined) === (p === undefined)) return null;
  if (e !== undefined && (typeof e !== "string" || e.length > FOLLOW_CHUNK_ITEMS * 64)) return null;
  if (p !== undefined && (typeof p !== "string" || p.length > FOLLOW_CHUNK_ITEMS * 8 || !/^[0-9,]*$/.test(p))) return null;
  const chunk: FollowChunk = { k: seat, n: r["n"] as number, tk: r["tk"] as number, t: r["t"] as number };
  if (typeof e === "string") chunk.e = e;
  if (typeof p === "string") chunk.p = p;
  if (r["end"] === 1) chunk.end = 1;
  return chunk;
}

/**
 * The watcher's copy of a followed log. `accept` appends what a chunk adds past the items already held; a chunk starting
 * beyond them (a gap) is kept back until a chunk that covers the gap arrives. `tick` is the newest tick the sender reported:
 * every input up to it is held once there is no gap, so the watcher may step up to it.
 */
export class FollowBuffer {
  readonly taps: number[] = [];
  readonly events: ArcadeInputEvent[] = [];
  /** The newest tick the sender reported with no gap behind it. */
  tick = 0;
  ended = false;
  constructor(readonly tapGame: boolean) {}

  get length(): number {
    return this.tapGame ? this.taps.length : this.events.length;
  }

  accept(chunk: FollowChunk): boolean {
    if (this.tapGame !== (chunk.p !== undefined)) return false;
    if (chunk.n > this.length) return false;
    const items = this.tapGame
      ? (chunk.p ?? "").split(",").filter(Boolean).map((v) => Number.parseInt(v, 10))
      : decodeInputEvents(chunk.e ?? "");
    const fresh = items.slice(this.length - chunk.n);
    for (const item of fresh) {
      if (this.tapGame) {
        const t = item as number;
        const last = this.taps[this.taps.length - 1];
        if (!Number.isInteger(t) || (last !== undefined && t <= last) || this.taps.length >= MAX_INPUT_TAPS) break;
        this.taps.push(t);
      } else {
        const ev = item as ArcadeInputEvent;
        const last = this.events[this.events.length - 1];
        if ((last && ev.t <= last.t) || this.events.length >= MAX_INPUT_EVENTS) break;
        this.events.push(ev);
      }
    }
    // The chunk covers the log up to its own end, so its tick stands (never moving backwards).
    if (chunk.n + items.length >= this.length) this.tick = Math.max(this.tick, chunk.tk);
    if (chunk.end) this.ended = true;
    return true;
  }
}
