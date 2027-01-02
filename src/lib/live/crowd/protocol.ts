/**
 * The messages and the ticket of a room's shared field (docs/live/server-plan.md section 12). A phone says exactly what a
 * two-seat phone says (`FieldClientMessage`, checked by the same `decodeFieldMessage`); the server's answers are its own,
 * because one answer goes to the whole room: it is written once and sent as it is to every phone and TV.
 *
 * The ticket is signed like the settle call (../match/sign.ts) with the secret both Workers hold. It carries the round's
 * whole setup, so the first valid one sets the match up and every other must say the same. What may differ is who holds
 * it: the seat, the role, who else was in the room when it was made, and whether a TV may look.
 */
import { LEVELS } from "@/lib/levels/levels";
import { LIVE_RULES } from "../match/rules";
import { bodySigned, signBody } from "../match/sign";
import { FIELD_PROTOCOL_VERSION, type FieldEcho, type FieldSeatEvent, type LiveKept } from "../field/protocol";
import type { OpenedAt, OwnSecret } from "../match/secrets";
import { CROWD_SEATS, type CrowdMove, type CrowdResult, type CrowdSetup } from "./game";

/** The server answers the room at most this often. */
export const CROWD_FRAME_MS = 100;
/** How often a phone speaks: with something to say, and with nothing. */
export const CROWD_SEND_MS = 100;
export const CROWD_IDLE_MS = 250;
/** Each phone is told the time at most this often. */
export const CROWD_CLOCK_MS = 1_000;
/** From the first player's arrival: how long the others have before the match starts without them, and how long one alone waits. */
export const CROWD_GATHER_MS = 6_000;
export const CROWD_WAIT_MS = 15_000;
/** The fewest who can start, a ranked race too (Joe, 26 Dec 2026). The room has 3 or more; this is for the night two of them don't turn up. */
export const CROWD_FEWEST = 2;
/** From the gathering to tick 0, and the pause before a match goes on after the server restarted. */
export const CROWD_COUNTDOWN_MS = 3_000;
export const CROWD_RESUME_MS = 2_000;
/** Silent for this long and the seat has left the field. The match goes on; they can come back in. */
export const CROWD_AWAY_MS = 10_000;
/** A phone sends at most about 10 a second; past this its socket is closed. */
export const CROWD_MSG_RATE = 60;
/** Screens looking on at once. */
export const CROWD_MAX_TVS = 20;

export type CrowdServerMessage =
  /**
   * The seats that are here. `enough`: so many that the match starts at `by` (server ms) at the latest. Else `by` is when it
   * is called off unless somebody else comes. Sent again whenever that changes.
   */
  | { v: 1; m: "wait"; in: number[]; enough: boolean; by: number; now: number }
  /** To one phone that has come while the match gathers: which seat it is. */
  | { v: 1; m: "you"; seat: number }
  /**
   * The match as it stands (`seat` -1: this screen only watches; `playing` false: came too late, so watches this one).
   * Tick `tick` falls at server time `at`. `state` is settled to `thr`; `ev` and `mv` are what is known beyond it. `g` names
   * this server's run: a frame from another belongs to another start. `seq`: the number of this player's last input it has.
   */
  | { v: 1; m: "start"; g: number; e: number; seat: number; playing: boolean; seed: number; setup: CrowdSetup; at: number; tick: number; thr: number; state: unknown; ev: FieldSeatEvent[]; mv: CrowdMove[]; seq: number; now: number }
  /**
   * To everybody alike: settled to `thr` (checksum `sum`); the inputs settled since the last (in a game whose players can't
   * touch each other, `apart`, those that came in); and how many of each seat's inputs since its `start` are done with. `op`: what has opened since, in a game with secrets.
   */
  | { v: 1; m: "f"; g: number; thr: number; sum: number; ev: FieldSeatEvent[]; mv: CrowdMove[]; ack: number[]; op?: OpenedAt[]; now: number }
  /** To one phone: everything of its own that is still hidden (../match/secrets.ts). Nobody else is told there was one. */
  | { v: 1; m: "own"; own: OwnSecret[] }
  /** In a game with a `view`, in place of `f`: the match as this screen alone may see it. Its `start` has no seed, inputs or moves either. */
  | { v: 1; m: "v"; g: number; state: unknown; ack: number; playing: boolean; now: number }
  /** One phone's clock answered. */
  | ({ v: 1; m: "t" } & FieldEcho)
  | { v: 1; m: "show"; seat: number; d: number[] }
  /** The stored record. Null when the match was void (nobody came to play against). */
  | { v: 1; m: "done"; record: string | null; result: CrowdResult | null; kept: LiveKept }
  | { v: 1; m: "err"; why: string };

/** A server message on the phone or the TV. The server is trusted; this only survives a broken frame. */
export function readCrowdMessage(raw: unknown): CrowdServerMessage | null {
  try {
    const body = JSON.parse(String(raw)) as CrowdServerMessage;
    return body?.v === FIELD_PROTOCOL_VERSION && typeof body.m === "string" ? body : null;
  } catch {
    return null;
  }
}

/* ------------------------------ The ticket ------------------------------ */

export interface CrowdTicket extends CrowdSetup {
  kind: "crowd";
  room: string;
  /** The room's game index (Play again starts a new one). */
  gi: number;
  round: number;
  game: string;
  rev: number;
  seed: number;
  /** The round's own start, server ms: tick 0 never falls before it. */
  t0: number;
  role: "player" | "tv";
  /** The player's slot, 1 to 16; 0 for a TV. */
  slot: number;
  /** The players in the room when the ticket was made: the ones worth waiting for. */
  slots: number[];
  /** Nobody may look on: the room's last round, unless its option lights it (../lastRound.ts). */
  dark: boolean;
  /** It stops working at this server ms. */
  exp: number;
  /** The round's own deadlines, server ms (../attempt/): the first player is in by the first, and no match is still on after the second. Both or neither. */
  joinBy?: number;
  playBy?: number;
  /** A rated match: whoever comes runs, even alone, and a no-show loses to them (rules 1). */
  ranked?: true;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const whole = (v: unknown, low: number, high: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= low && v <= high;
const TIME_MAX = 8.64e15;
const KEYS = ["kind", "room", "gi", "round", "game", "rev", "seed", "level", "deal", "t0", "role", "slot", "slots", "dark", "exp"];

export function isCrowdTicket(value: unknown): value is CrowdTicket {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const t = value as Record<string, unknown>;
  const { deal, slots } = t;
  return (
    Object.keys(t).length === KEYS.length + ("joinBy" in t ? 2 : 0) + ("rules" in t ? 1 : 0) + ("ranked" in t ? 1 : 0) && (!("rules" in t) || t["rules"] === LIVE_RULES) && (!("ranked" in t) || (t["ranked"] === true && "rules" in t)) && (!("joinBy" in t) || (whole(t["joinBy"], 0, TIME_MAX) && whole(t["playBy"], t["joinBy"], TIME_MAX))) && KEYS.every((k) => k in t) &&
    t["kind"] === "crowd" && typeof t["room"] === "string" && UUID.test(t["room"]) && whole(t["gi"], 0, 1_000_000) && whole(t["round"], 1, 99) &&
    typeof t["game"] === "string" && /^[a-z][a-z0-9]{1,31}$/.test(t["game"]) && whole(t["rev"], 0, 1000) && whole(t["seed"], -0x80000000, 0xffffffff) &&
    (LEVELS as readonly unknown[]).includes(t["level"]) && Array.isArray(deal) && deal.length <= 64 && deal.every((n) => whole(n, -1_000_000_000, 1_000_000_000)) &&
    whole(t["t0"], 0, TIME_MAX) && whole(t["exp"], 0, TIME_MAX) && typeof t["dark"] === "boolean" &&
    (t["role"] === "player" ? whole(t["slot"], 1, CROWD_SEATS) : t["role"] === "tv" && t["slot"] === 0) &&
    Array.isArray(slots) && slots.length > 0 && slots.length <= CROWD_SEATS && new Set(slots).size === slots.length && slots.every((s) => whole(s, 1, CROWD_SEATS))
  );
}

/** What every ticket for one match must agree on. */
export const crowdKey = (t: CrowdTicket): string => [t.room, t.gi, t.round, t.game, t.rev, t.seed, t.level, t.deal.join(","), t.t0, ...(t.joinBy === undefined ? [] : [t.joinBy, t.playBy]), ...(t.rules ? [`rules ${t.rules}`] : []), ...(t.ranked ? ["ranked"] : [])].join("|");

/** A signed token: the payload in base64url, a dot, and its signature. Shared by the field's tickets and the show's. */
export async function signToken(payload: unknown, secret: string): Promise<string> {
  if (secret.length < 32) throw new Error("the live ticket secret is too short");
  // An emoji (a reaction's receipt) goes as its JSON escape: btoa takes plain characters only.
  const plain = JSON.stringify(payload).replace(/[^\x20-\x7e]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);
  const body = btoa(plain).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return `${body}.${await signBody(body, secret)}`;
}

/** The token's payload when the signature is good, else null. Never throws. The caller checks its shape and `exp`. */
export async function openToken(token: string, secret: string): Promise<unknown> {
  const [body, signature, more] = token.split(".");
  if (!body || !signature || more !== undefined || secret.length < 32 || !(await bodySigned(body, signature, secret))) return null;
  try {
    return JSON.parse(atob(body.replace(/-/g, "+").replace(/_/g, "/")));
  } catch {
    return null;
  }
}

export async function signCrowdTicket(ticket: CrowdTicket, secret: string): Promise<string> {
  if (!isCrowdTicket(ticket)) throw new Error("not a valid crowd ticket");
  return signToken(ticket, secret);
}

export async function verifyCrowdTicket(token: string, secret: string, now: number): Promise<{ ok: true; ticket: CrowdTicket } | { ok: false; why: string }> {
  const ticket = await openToken(token, secret);
  if (!isCrowdTicket(ticket)) return { ok: false, why: "not a ticket for this" };
  return ticket.exp <= now ? { ok: false, why: "ticket expired" } : { ok: true, ticket };
}
