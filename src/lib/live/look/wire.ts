/**
 * Watching a player's own screen (2 Jan 2027, docs/rooms-tv-jan2.md): what travels, all of it on that player's private watching topic
 * (topics.ts) under one event. The server alone says somebody is looking; the player's phone answers with what its screen is made of:
 *   an arcade game: its input log, from which the watcher's phone plays the same game (../follow/wire.ts);
 *   a puzzle: the board's own inputs (src/lib/duel/stageState.ts), what changed since the last, or all of it.
 * It can hold no answer: the phone that sends it was never given one. Display only: the server grades what the player submits. Pure.
 */
import { decodeFollowChunk, type FollowChunk } from "../follow/wire";
import { isSeatKey } from "../packet";

export const LOOK_EVENT = "look";

/** A look lasts this long unless it is asked for again, which it is every LOOK_ASK_MS. */
export const LOOK_MS = 14_000;
export const LOOK_ASK_MS = 6_000;

/** How often the player's phone sends, by how many are looking: near real time for a few, held to what the plan carries for a crowd. */
export const lookEveryMs = (lookers: number): number => (lookers <= 3 ? 200 : lookers <= 7 ? 400 : 800);
/** A puzzle's whole board, and an arcade log from its start, go again this often, so a phone that missed something is soon right. */
export const LOOK_WHOLE_MS = { puzzle: 4_000, arcade: 10_000 } as const;

/** The server's word that somebody is looking. `n`: how many. `fresh`: one of them has nothing yet. */
export interface LookAsk {
  n: number;
  fresh: boolean;
  ms: number;
}

export function decodeAsk(raw: unknown): LookAsk | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const [n, ms] = [r["n"], r["ms"]];
  if (r["look"] !== 1 || typeof n !== "number" || !Number.isInteger(n) || n < 1 || n > 1_000 || typeof ms !== "number" || !(ms > 0) || ms > 60_000) return null;
  return { n, fresh: r["fresh"] === true, ms };
}

export interface LookPacket {
  /** The player's seat. */
  k: string;
  /** Live run score (an arcade game). */
  sc?: number;
  /** How far through, 0 to 1000, where the game says (a puzzle's goal line). */
  far?: number;
  /** An arcade game's log. */
  a?: FollowChunk;
  /** A puzzle's board: revision `r`, holding what changed since `f` (0: all of it). */
  b?: { r: number; f: number; v: Record<string, string> };
  /** The player is done: nothing more comes. */
  end?: 1;
}

/** A board's text in one packet at most. */
export const LOOK_BOARD_MAX = 48_000;

export function decodeLook(raw: unknown, seat: string): LookPacket | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const whole = (v: unknown, hi: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= hi;
  if (!isSeatKey(r["k"]) || r["k"] !== seat) return null;
  const out: LookPacket = { k: seat };
  if (r["sc"] !== undefined) {
    if (!whole(r["sc"], 1_000_000)) return null;
    out.sc = r["sc"];
  }
  if (r["far"] !== undefined) {
    if (!whole(r["far"], 1_000)) return null;
    out.far = r["far"];
  }
  if (r["a"] !== undefined) {
    const a = decodeFollowChunk(r["a"], seat);
    if (!a) return null;
    out.a = a;
  }
  const b = r["b"] as Record<string, unknown> | undefined;
  if (b !== undefined) {
    if (!b || typeof b !== "object" || !whole(b["r"], 1_000_000) || !whole(b["f"], 1_000_000) || !b["v"] || typeof b["v"] !== "object") return null;
    const values = Object.entries(b["v"] as Record<string, unknown>);
    if (!values.every((e): e is [string, string] => typeof e[1] === "string") || values.reduce((sum, [name, text]) => sum + name.length + text.length, 0) > LOOK_BOARD_MAX) return null;
    out.b = { r: b["r"], f: b["f"], v: Object.fromEntries(values) };
  }
  if (r["end"] === 1) out.end = 1;
  return out;
}
