/** What the live Worker posts when a room's match is over, signed (../match/sign.ts), and the strict reading of it. The main app's side is settle.server.ts. Pure. */
import { LEVELS } from "@/lib/levels/levels";
import { LIVE_RULES } from "../match/rules";
import { CROWD_SEATS, type CrowdSetup } from "./game";
import type { CrowdRow } from "./host";

export const CROWD_SETTLE_PATH = "/api/live/crowd";
/** A call is refused when its own time is further than this from the main app's. */
export const CROWD_SETTLE_FRESH_MS = 5 * 60_000;
/** Sixteen full logs and room to spare. */
export const CROWD_SETTLE_MAX_CHARS = 2_000_000;

export interface CrowdSettleBody {
  v: 1;
  kind: "crowd";
  at: number;
  room: string;
  gi: number;
  round: number;
  game: string;
  rev: number;
  seed: number;
  setup: CrowdSetup;
  /** Null for a void match (`why`). */
  record: string | null;
  why?: string;
  /** How many of each seat's inputs came later than the settling delay allows; left out when none did. */
  late?: number[];
  /** The seats that never came to a ranked match, which others ran: they count as leaving. */
  noShow?: number[];
}

export function crowdSettleBody({ room, gi, round, game, rev, seed, setup, late, done }: CrowdRow, at: number): string {
  return JSON.stringify({ v: 1, kind: "crowd", at, room, gi, round, game, rev, seed, setup, record: done?.record ?? null, ...(done?.why ? { why: done.why } : {}), ...(late?.some(Boolean) ? { late } : {}), ...(done?.noShow ? { noShow: done.noShow } : {}) } satisfies CrowdSettleBody);
}

const whole = (v: unknown, low: number, high: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= low && v <= high;

export function readCrowdSettleBody(raw: string): CrowdSettleBody | null {
  let b: Partial<Record<keyof CrowdSettleBody, unknown>> | null;
  try {
    b = JSON.parse(raw) as typeof b;
  } catch {
    return null;
  }
  if (!b || typeof b !== "object" || b.v !== 1 || b.kind !== "crowd") return null;
  const setup = b.setup as Partial<CrowdSetup> | null | undefined;
  const ok =
    typeof b.room === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(b.room) && whole(b.gi, 0, 1_000_000) && whole(b.round, 1, 99) && whole(b.at, 0, 8.64e15) &&
    typeof b.game === "string" && whole(b.rev, 0, 1000) && whole(b.seed, -0x80000000, 0xffffffff) && (b.record === null || typeof b.record === "string") &&
    (b.why === undefined || (typeof b.why === "string" && b.why.length <= 80)) && (b.late === undefined || (Array.isArray(b.late) && b.late.every((n) => whole(n, 0, 1_000_000)))) &&
    (b.noShow === undefined || (Array.isArray(b.noShow) && b.noShow.length < CROWD_SEATS && b.noShow.every((n) => whole(n, 0, CROWD_SEATS - 1)))) &&
    !!setup && typeof setup === "object" && (LEVELS as readonly unknown[]).includes(setup.level) && Array.isArray(setup.deal) && setup.deal.every((n) => whole(n, -1_000_000_000, 1_000_000_000)) && (!("rules" in setup) || setup.rules === LIVE_RULES);
  return ok ? (b as CrowdSettleBody) : null;
}
