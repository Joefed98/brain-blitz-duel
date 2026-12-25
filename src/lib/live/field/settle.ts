/**
 * The call that tells the main app a live match is over (docs/live/server-plan.md 2.7): what the live Worker posts, signed
 * (../match/sign.ts), and the strict reading of it. The main app's side is settle.server.ts. Pure.
 */
import { LEVELS } from "@/lib/levels/levels";
import type { FieldResult, FieldSetup } from "./game";
import type { FieldPlace } from "./host";

export const LIVE_SETTLE_PATH = "/api/live/settle";
/** A call is refused when its own time (`at`, inside the signed body) is further than this from the main app's. */
export const LIVE_SETTLE_FRESH_MS = 5 * 60_000;
/** Two full logs and room to spare (a record is under 100 KB). */
export const LIVE_SETTLE_MAX_CHARS = 1_000_000;

export interface FieldSettlement extends FieldPlace {
  game: string;
  rev: number;
  seed: number;
  setup: FieldSetup;
  ranked: boolean;
  /** Null for a void match: somebody never came to a friendly one. */
  record: string | null;
  result: FieldResult | null;
}

export type FieldSettleBody = FieldSettlement & { v: 1; kind: "field"; at: number };

export const settleBody = (s: FieldSettlement, at: number): string => JSON.stringify({ v: 1, kind: "field", at, ...s } satisfies FieldSettleBody);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const whole = (v: unknown, low: number, high: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= low && v <= high;

/** The body, or null. The result it carries is only ever compared with the main app's own replay. */
export function readSettleBody(raw: string): FieldSettleBody | null {
  let b: Partial<Record<keyof FieldSettleBody, unknown>> | null;
  try {
    b = JSON.parse(raw) as typeof b;
  } catch {
    return null;
  }
  if (!b || typeof b !== "object" || b.v !== 1 || b.kind !== "field") return null;
  const setup = b.setup as Partial<FieldSetup> | null | undefined;
  const ok =
    typeof b.room === "string" && UUID.test(b.room) && whole(b.gi, 0, 1_000_000) && whole(b.round, 1, 99) && whole(b.at, 0, 8.64e15) &&
    Array.isArray(b.slots) && b.slots.length > 0 && new Set(b.slots).size === b.slots.length && b.slots.every((s) => whole(s, 1, 16)) &&
    typeof b.game === "string" && whole(b.rev, 0, 1000) && whole(b.seed, -0x80000000, 0xffffffff) && typeof b.ranked === "boolean" &&
    !!setup && typeof setup === "object" && typeof setup.decider === "boolean" && (!("mustWin" in setup) || setup.mustWin === true) && (LEVELS as readonly unknown[]).includes(setup.level) &&
    (b.record === null ? b.result === null : typeof b.record === "string" && !!b.result && typeof b.result === "object");
  return ok ? (b as FieldSettleBody) : null;
}
