/**
 * The live packet (stage 3 PR 1, 30 Nov 2026; docs/live/README.md): what one phone tells the others a few times a second
 * on its room's live topic. Display only. The server never reads it; stored scores come from the server's own replay of
 * the input log, and every screen snaps to them when the result arrives. A faked packet can move a dot for a moment and
 * nothing else, so a receiver keeps a packet only when it is well formed, from another seat in the room, inside the
 * round's clock, newer than that seat's last one and within the game's real maximum; anything else is dropped quietly.
 *
 * A genuine score is never dropped (the planning review, 30 Nov 2026): the score's range is the game's own maximum
 * (liveScoreMax), never a flat 0–200, and a score's jump between packets is not judged at all: a card game's finish adds
 * its clear, par and speed parts in one step, Five Hands its column and multiplier at the pick, Overcharge doubles units
 * for 8 s. The sender clamps to the same maximum, so an honest phone's packet is always in range.
 *
 * Pure: no React, no Supabase.
 */
import { MAX_PLAYERS, type PuzzleType } from "@/lib/duel/types";
import { roundMaxFor } from "@/lib/duel/roundMax";

import { unpackTrail } from "./rival/wire";

/**
 * Room moments a sender may announce: codes, never words. The milestones' names (Charged, Supercharged, Overload,
 * Lightning) are under review (planning review, 30 Nov 2026), so the wire carries the milestone's step (3 and 4: Lane C's
 * third and fourth, `COMBO_MILESTONES`), and the words are chosen where a moment is drawn (PR 7), once Joe decides.
 */
export const MOMENT_CODES = ["m3", "m4"] as const;
export type MomentCode = (typeof MOMENT_CODES)[number];

export interface LivePacket {
  /** The sender's seat (player slot, "1"…"16"): never an account id. */
  k: string;
  /** The sender's server-clock time, ms. */
  t: number;
  /** Live run score, 0 to the game's maximum (liveScoreMax; arcade only, puzzles never send one: rule 7). */
  sc?: number;
  /** Points a run would lose if it went wrong now, on top of `sc` (Charge & Bank, 22 Dec 2026): the TV shows it, nothing else does. */
  rk?: number;
  /** Progress along a course, 0–PROGRESS_MAX. */
  pr?: number;
  /** A course game's ghost position, in the sim's own units. */
  gx?: number;
  gy?: number;
  /** A ranked race's last second of places (rival/wire.ts, 2 Jan 2027): the opponent's ghost. A page that doesn't know it leaves it out. */
  tr?: readonly number[];
  /** 1 once the sender's own stored result says the run ended early (its last life, the base; ticker/rules.ts): the ticker's "is out". */
  o?: 1;
  /** A room moment. */
  m?: MomentCode;
  /** The seat this (finished) player is following, so that seat streams its inputs; absent when following nobody. */
  f?: number;
}

export const PROGRESS_MAX = 1000;
/** A packet stamped further than this outside the round's clock is not from this round. */
export const PACKET_CLOCK_SLACK_MS = 5_000;

/**
 * A game whose running score can go above its round maximum (`roundMaxFor`) is listed here with its real maximum.
 * None today: every arcade game's score is its sim's `score(state)`, the function the server stores, and its parts add
 * up to at most 200 (arcade-standard-check), Overcharge's doubled units capped by their part and the 200 total and Five
 * Hands capped at 200. live-channel-check proves each active arcade game's parts fit its maximum here.
 */
export const LIVE_SCORE_MAX: Readonly<Partial<Record<string, number>>> = {};

/** The highest live score a game can genuinely show. */
export function liveScoreMax(type: string): number {
  return LIVE_SCORE_MAX[type] ?? roundMaxFor(type as PuzzleType);
}
/** A sender's moments: at most one every this long; one too soon and its moments are ignored for the rest of the round. */
export const MOMENT_GAP_MS = 10_000;

const GHOST_LIMIT = 1 << 24;

export function isSeatKey(key: unknown): key is string {
  return typeof key === "string" && /^[1-9][0-9]?$/.test(key) && Number(key) <= MAX_PLAYERS;
}

const whole = (v: unknown, lo: number, hi: number): number | undefined =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : undefined;

/** The packet a sender puts on the wire: rounded and clamped (the score to its game's maximum), empty fields left out. */
export function encodePacket(p: LivePacket, scoreMax: number): LivePacket {
  const out: LivePacket = { k: p.k, t: Math.round(p.t) };
  const sc = whole(p.sc, 0, scoreMax);
  if (sc !== undefined) out.sc = sc;
  const rk = whole(p.rk, 0, scoreMax);
  if (rk !== undefined) out.rk = rk;
  const pr = whole(p.pr, 0, PROGRESS_MAX);
  if (pr !== undefined) out.pr = pr;
  const gx = whole(p.gx, -GHOST_LIMIT, GHOST_LIMIT);
  const gy = whole(p.gy, -GHOST_LIMIT, GHOST_LIMIT);
  if (gx !== undefined && gy !== undefined) {
    out.gx = gx;
    out.gy = gy;
  }
  if (p.tr && unpackTrail(p.tr, Infinity)) out.tr = p.tr;
  if (p.o === 1) out.o = 1;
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
  /** The round's game's maximum (liveScoreMax). */
  scoreMax: number;
}

/**
 * A received payload as a packet, or null. Out-of-range numbers are refused (not clamped): an honest sender clamps
 * before sending, so anything out of range came from something else.
 */
export function decodePacket(raw: unknown, ctx: PacketContext): LivePacket | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const k = r["k"];
  const t = r["t"];
  const sc = r["sc"];
  const rk = r["rk"];
  const pr = r["pr"];
  const gx = r["gx"];
  const gy = r["gy"];
  const m = r["m"];
  const o = r["o"];
  const f = r["f"];
  if (!isSeatKey(k) || k === ctx.mySeat || !ctx.seats.has(k)) return null;
  if (typeof t !== "number" || !Number.isFinite(t)) return null;
  if (t < ctx.roundStartMs - PACKET_CLOCK_SLACK_MS || t > ctx.roundEndMs + PACKET_CLOCK_SLACK_MS) return null;
  const inRange = (v: unknown, lo: number, hi: number): v is number | undefined =>
    v === undefined || (typeof v === "number" && Number.isInteger(v) && v >= lo && v <= hi);
  if (!inRange(sc, 0, ctx.scoreMax) || !inRange(rk, 0, ctx.scoreMax) || !inRange(pr, 0, PROGRESS_MAX)) return null;
  if (!inRange(gx, -GHOST_LIMIT, GHOST_LIMIT) || !inRange(gy, -GHOST_LIMIT, GHOST_LIMIT)) return null;
  if ((gx === undefined) !== (gy === undefined)) return null;
  if (o !== undefined && o !== 1) return null;
  if (m !== undefined && !(MOMENT_CODES as readonly unknown[]).includes(m)) return null;
  if (!inRange(f, 1, MAX_PLAYERS)) return null;
  const p: LivePacket = { k, t };
  if (sc !== undefined) p.sc = sc;
  if (rk !== undefined) p.rk = rk;
  if (pr !== undefined) p.pr = pr;
  if (gx !== undefined && gy !== undefined) {
    p.gx = gx;
    p.gy = gy;
  }
  // A trail that isn't one is left out and the rest kept: it moves a ghost and nothing else.
  if (r["tr"] !== undefined && unpackTrail(r["tr"], ctx.roundEndMs + PACKET_CLOCK_SLACK_MS - ctx.roundStartMs)) p.tr = r["tr"] as number[];
  if (o === 1) p.o = 1;
  if (m !== undefined) p.m = m as MomentCode;
  if (f !== undefined) p.f = f;
  return p;
}

/**
 * Whether `next` may replace the same seat's last kept packet (`prev`): only a newer one. Scores and progress may jump
 * (see the top of this file): nothing a real run sends is judged unbelievable.
 */
export function newerThan(prev: LivePacket | undefined, next: LivePacket): boolean {
  return !prev || next.t > prev.t;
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
