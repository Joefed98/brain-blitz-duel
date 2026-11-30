/**
 * The live packet (stage 3 PR 1, 30 Nov 2026; docs/live/README.md): what one phone tells the others a few times a second
 * on its room's live topic. Display only. The server never reads it; stored scores come from the server's own replay of
 * the input log, and every screen snaps to them when the result arrives. A faked packet can move a dot for a moment and
 * nothing else, so a receiver keeps a packet only when it is well formed, from another seat in the room, inside the
 * round's clock and a believable step on from that seat's last one; anything else is dropped quietly.
 *
 * Pure: no React, no Supabase.
 */
import { MAX_PLAYERS } from "@/lib/duel/types";
import { SCORE_CEILING } from "@/lib/duel/roundMax";

/** Room moments a sender may announce (Lane C's combo milestones from OVERLOAD up). */
export const MOMENT_CODES = ["overload", "lightning"] as const;
export type MomentCode = (typeof MOMENT_CODES)[number];

export interface LivePacket {
  /** The sender's seat (player slot, "1"…"16"): never an account id. */
  k: string;
  /** The sender's server-clock time, ms. */
  t: number;
  /** Live run score, 0–SCORE_CEILING (arcade only; puzzles never send one: rule 7). */
  sc?: number;
  /** Progress along a course, 0–PROGRESS_MAX. */
  pr?: number;
  /** A course game's ghost position, in the sim's own units. */
  gx?: number;
  gy?: number;
  /** A room moment. */
  m?: MomentCode;
  /** The seat this (finished) player is following, so that seat streams its inputs; absent when following nobody. */
  f?: number;
}

export const PROGRESS_MAX = 1000;
/** A packet stamped further than this outside the round's clock is not from this round. */
export const PACKET_CLOCK_SLACK_MS = 5_000;
/** Most a live score can believably rise or fall in a second, plus a step for a feature landing between packets. */
export const SCORE_STEP_PER_S = 60;
export const SCORE_STEP_EXTRA = 40;
/** Most progress can believably move in a second (a whole course is never under ~40 s). */
export const PROGRESS_STEP_PER_S = 60;
export const PROGRESS_STEP_EXTRA = 20;
/** A sender's moments: at most one every this long; one too soon and its moments are ignored for the rest of the round. */
export const MOMENT_GAP_MS = 10_000;

const GHOST_LIMIT = 1 << 24;

export function isSeatKey(key: unknown): key is string {
  return typeof key === "string" && /^[1-9][0-9]?$/.test(key) && Number(key) <= MAX_PLAYERS;
}

const whole = (v: unknown, lo: number, hi: number): number | undefined =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : undefined;

/** The packet a sender puts on the wire: rounded and clamped, empty fields left out. */
export function encodePacket(p: LivePacket): LivePacket {
  const out: LivePacket = { k: p.k, t: Math.round(p.t) };
  const sc = whole(p.sc, 0, SCORE_CEILING);
  if (sc !== undefined) out.sc = sc;
  const pr = whole(p.pr, 0, PROGRESS_MAX);
  if (pr !== undefined) out.pr = pr;
  const gx = whole(p.gx, -GHOST_LIMIT, GHOST_LIMIT);
  const gy = whole(p.gy, -GHOST_LIMIT, GHOST_LIMIT);
  if (gx !== undefined && gy !== undefined) {
    out.gx = gx;
    out.gy = gy;
  }
  if (p.m && (MOMENT_CODES as readonly string[]).includes(p.m)) out.m = p.m;
  const f = whole(p.f, 1, MAX_PLAYERS);
  if (f !== undefined && f === p.f) out.f = f;
  return out;
}

export interface PacketContext {
  /** The seats in the room still playing or watching (not left). */
  seats: ReadonlySet<string>;
  /** This phone's own seat: its own packets are never kept. */
  mySeat: string;
  /** The round's clock on the server, ms. */
  roundStartMs: number;
  roundEndMs: number;
}

/**
 * A received payload as a packet, or null. Out-of-range numbers are refused (not clamped): an honest sender clamps
 * before sending, so anything out of range came from something else.
 */
export function decodePacket(raw: unknown, ctx: PacketContext): LivePacket | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  if (!isSeatKey(r.k) || r.k === ctx.mySeat || !ctx.seats.has(r.k)) return null;
  if (typeof r.t !== "number" || !Number.isFinite(r.t)) return null;
  if (r.t < ctx.roundStartMs - PACKET_CLOCK_SLACK_MS || r.t > ctx.roundEndMs + PACKET_CLOCK_SLACK_MS) return null;
  const inRange = (v: unknown, lo: number, hi: number) => v === undefined || (typeof v === "number" && Number.isInteger(v) && v >= lo && v <= hi);
  if (!inRange(r.sc, 0, SCORE_CEILING) || !inRange(r.pr, 0, PROGRESS_MAX)) return null;
  if (!inRange(r.gx, -GHOST_LIMIT, GHOST_LIMIT) || !inRange(r.gy, -GHOST_LIMIT, GHOST_LIMIT)) return null;
  if ((r.gx === undefined) !== (r.gy === undefined)) return null;
  if (r.m !== undefined && !(MOMENT_CODES as readonly unknown[]).includes(r.m)) return null;
  if (!inRange(r.f, 1, MAX_PLAYERS)) return null;
  const p: LivePacket = { k: r.k, t: r.t };
  if (r.sc !== undefined) p.sc = r.sc as number;
  if (r.pr !== undefined) p.pr = r.pr as number;
  if (r.gx !== undefined) {
    p.gx = r.gx as number;
    p.gy = r.gy as number;
  }
  if (r.m !== undefined) p.m = r.m as MomentCode;
  if (r.f !== undefined) p.f = r.f as number;
  return p;
}

/** Whether `next` is a believable step on from the same seat's last kept packet (`prev`). Older or equal times are refused. */
export function plausibleStep(prev: LivePacket | undefined, next: LivePacket): boolean {
  if (!prev) return true;
  if (next.t <= prev.t) return false;
  const s = (next.t - prev.t) / 1000;
  if (prev.sc !== undefined && next.sc !== undefined && Math.abs(next.sc - prev.sc) > SCORE_STEP_PER_S * s + SCORE_STEP_EXTRA) return false;
  if (prev.pr !== undefined && next.pr !== undefined && Math.abs(next.pr - prev.pr) > PROGRESS_STEP_PER_S * s + PROGRESS_STEP_EXTRA) return false;
  return true;
}

/**
 * A round's moments, per sender: the first is kept, another within MOMENT_GAP_MS silences that sender's moments for the
 * rest of the round. One per round (a new round makes a new one).
 */
export class MomentGate {
  private readonly last = new Map<string, number>();
  private readonly silenced = new Set<string>();
  accept(seat: string, atMs: number): boolean {
    if (this.silenced.has(seat)) return false;
    const before = this.last.get(seat);
    if (before !== undefined && atMs - before < MOMENT_GAP_MS) {
      this.silenced.add(seat);
      return false;
    }
    this.last.set(seat, atMs);
    return true;
  }
}
