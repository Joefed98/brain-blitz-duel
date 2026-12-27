/**
 * The live ticket (Wave 0 PR 1, docs/wave-0/plan.md section 1.3): what lets one phone into one seat of one round of a
 * live room game. The main app signs it (PR 3's `liveTicketFn`, for a seated player still in the room) and the live
 * Worker checks it (PR 2) with no database call: HMAC-SHA-256 over the payload with a secret both Workers hold
 * (`LIVE_HMAC_KEY`). The payload carries the round's whole setup, so the first valid ticket creates the round's judge and
 * every later ticket for it must carry the same setup.
 *
 * Seats, never account ids (C1b's rule). Format: `<base64url(JSON payload)>.<base64url(signature)>`. WebCrypto only, so
 * it runs the same in Bun, Workers and browsers. Verifying never throws.
 */
import { LEVELS, type Level } from "@/lib/levels/levels";
import { LIVE_MAX_TICKET_CHARS, LIVE_ROLES, LIVE_ROLES_ON, type LiveRole } from "./protocol";
import { LIVE_RULES, type LiveRules } from "./rules";

export interface LiveFieldPart {
  decider: boolean;
  ranked: boolean;
  slots: number[];
  /** Only in a ranked or knockout match (FieldSetup in ../field/game.ts). */
  mustWin?: true;
  /** The rules for how it ends (rules.ts); left out for a round dealt before them. */
  rules?: LiveRules;
  /** The round's own deadlines, server ms (../attempt/): the first player is in by the first, and no match is still on after the second. Both or neither. */
  joinBy?: number;
  playBy?: number;
}

export interface LiveTicket {
  /** The room's id (a uuid). */
  room: string;
  /** The room's game index (Play again starts a new one). */
  gi: number;
  round: number;
  /** The player slot, 1…16. */
  seat: number;
  role: LiveRole;
  type: string;
  seed: number;
  rev: number;
  level: Level;
  /** The seat's tick 0: the room's puzzle phase start, server ms. */
  t0: number;
  /** The room's last round: rivals are never shown (stage 3's rule). */
  dark: boolean;
  /** Rivals are hidden from this share of the run on, per mille (800 for rated games' final 20 %; 1000 = never). */
  quiet: number;
  /** The ticket stops working at this server ms (the round's close). */
  exp: number;
  /**
   * A shared-field match only (../field/): whether it is a decider, whether it is ranked (a no-show then loses), and the
   * room's player slot at each of the match's seats (`seat` is then the seat in the match, not the slot).
   */
  field?: LiveFieldPart;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const TYPE = /^[a-z][a-z0-9]{1,31}$/;
const TIME_MAX = 8.64e15;
const KEYS = ["room", "gi", "round", "seat", "role", "type", "seed", "rev", "level", "t0", "dark", "quiet", "exp"] as const;

function isInt(value: unknown, low: number, high: number): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= low && value <= high;
}

function isFieldPart(value: unknown): boolean {
  if (typeof value !== "object" || value === null || Object.keys(value).length !== 3 + ("mustWin" in value ? 1 : 0) + ("rules" in value ? 1 : 0) + ("joinBy" in value ? 2 : 0)) return false;
  const { decider, ranked, slots, mustWin = true, rules = LIVE_RULES, joinBy = 0, playBy = 0 } = value as { [K in keyof LiveFieldPart]?: unknown };
  const seated = Array.isArray(slots) && slots.length > 0 && slots.length <= 16 && new Set(slots).size === slots.length && slots.every((s) => isInt(s, 1, 16));
  return typeof decider === "boolean" && typeof ranked === "boolean" && mustWin === true && rules === LIVE_RULES && isInt(joinBy, 0, TIME_MAX) && isInt(playBy, joinBy, TIME_MAX) && ("playBy" in value) === ("joinBy" in value) && seated;
}

/** Every field present, of the right kind and inside its range, and nothing else. */
export function isLiveTicket(value: unknown): value is LiveTicket {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const { field, ...t } = value as Partial<Record<(typeof KEYS)[number] | "field", unknown>>;
  if ("field" in value && !isFieldPart(field)) return false;
  if (Object.keys(t).length !== KEYS.length || !KEYS.every((k) => k in t)) return false;
  return (
    typeof t.room === "string" && UUID.test(t.room) &&
    isInt(t.gi, 0, 1_000_000) && isInt(t.round, 1, 99) && isInt(t.seat, 1, 16) &&
    (LIVE_ROLES as readonly unknown[]).includes(t.role) &&
    typeof t.type === "string" && TYPE.test(t.type) &&
    isInt(t.seed, -0x80000000, 0xffffffff) && isInt(t.rev, 0, 1000) &&
    (LEVELS as readonly unknown[]).includes(t.level) &&
    isInt(t.t0, 0, TIME_MAX) && typeof t.dark === "boolean" && isInt(t.quiet, 0, 1000) && isInt(t.exp, 0, TIME_MAX)
  );
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> | null {
  if (!/^[A-Za-z0-9_-]*$/.test(text)) return null;
  try {
    const padded = text.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (text.length % 4)) % 4);
    const binary = atob(padded);
    const out = new Uint8Array(new ArrayBuffer(binary.length));
    for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

const keys = new Map<string, Promise<CryptoKey>>();

/** The HMAC key for a secret (cached per secret). */
function hmacKey(secret: string): Promise<CryptoKey> {
  let key = keys.get(secret);
  if (!key) {
    key = crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
    keys.set(secret, key);
  }
  return key;
}

/** Signs a ticket. The secret must be at least 32 characters. */
export async function signLiveTicket(ticket: LiveTicket, secret: string): Promise<string> {
  if (secret.length < 32) throw new Error("the live ticket secret is too short");
  if (!isLiveTicket(ticket)) throw new Error("not a valid live ticket");
  const payload = toBase64Url(encoder.encode(JSON.stringify(ticket)));
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(secret), encoder.encode(payload)));
  return `${payload}.${toBase64Url(signature)}`;
}

export type TicketCheck = { ok: true; ticket: LiveTicket } | { ok: false; reason: string };

/**
 * Checks a ticket's signature (in constant time, by WebCrypto), shape, role and expiry. Never throws. `roles`: the roles
 * the caller takes (a shared field also lets others in the room watch).
 */
export async function verifyLiveTicket(token: unknown, secret: string, nowMs: number, roles: readonly LiveRole[] = LIVE_ROLES_ON): Promise<TicketCheck> {
  if (typeof token !== "string" || token.length === 0 || token.length > LIVE_MAX_TICKET_CHARS) return { ok: false, reason: "no ticket" };
  if (secret.length < 32) return { ok: false, reason: "the server has no ticket secret" };
  const parts = token.split(".");
  if (parts.length !== 2) return { ok: false, reason: "malformed ticket" };
  const [payload, sig] = parts as [string, string];
  const signature = fromBase64Url(sig);
  if (!signature || signature.length !== 32) return { ok: false, reason: "malformed ticket" };
  let valid = false;
  try {
    valid = await crypto.subtle.verify("HMAC", await hmacKey(secret), signature, encoder.encode(payload));
  } catch {
    valid = false;
  }
  if (!valid) return { ok: false, reason: "bad signature" };
  const bytes = fromBase64Url(payload);
  if (!bytes) return { ok: false, reason: "malformed ticket" };
  let body: unknown;
  try {
    body = JSON.parse(decoder.decode(bytes));
  } catch {
    return { ok: false, reason: "malformed ticket" };
  }
  if (!isLiveTicket(body)) return { ok: false, reason: "malformed ticket" };
  if (body.exp <= nowMs) return { ok: false, reason: "ticket expired" };
  if (!roles.includes(body.role)) return { ok: false, reason: `role ${body.role} is not open yet` };
  return { ok: true, ticket: body };
}

/** The parts of a ticket every ticket for the same round must share (its setup). */
export function ticketSetupKey(ticket: LiveTicket): string {
  return [ticket.room, ticket.gi, ticket.round, ticket.type, ticket.seed, ticket.rev, ticket.level, ticket.t0, ticket.dark, ticket.quiet, ...(ticket.field ? [ticket.field.decider, ticket.field.ranked, ...ticket.field.slots, ...(ticket.field.mustWin ? ["must win"] : []), ...(ticket.field.rules ? [`rules ${ticket.field.rules}`] : []), ...(ticket.field.joinBy === undefined ? [] : [ticket.field.joinBy, ticket.field.playBy])] : [])].join("|");
}
