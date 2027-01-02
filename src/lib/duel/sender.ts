/**
 * Return to Sender's round plumbing (senderRev 1, 27 Dec 2026; 2, 30 Dec 2026; 3, 1 Jan 2027; docs/arcade-standard/sender.md): the phone sends its hold and
 * lift log; the server replays it on the STORED seed (from the level's proved deal, senderDeal.server.ts) at the stored level
 * and stamp and keeps its own score (makeArcadeRun).
 */
import type { Level } from "@/lib/levels/levels";
import { LEVELS } from "@/lib/levels/levels";
import { SENDER_CHECKPOINT_INTERVAL, SENDER_CHECKPOINT_KEYS, SENDER_REV_FIRST, senderCheckpoint, senderDomesUp, senderGameFor, isVolley, senderLevelOf, senderRevOf, senderStdParts, type SenderAnyState, type SenderCheckpoint, type SenderRev } from "@/lib/arcade/sender";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";
import type { SenderPuzzleData } from "./types";

export type { SenderPuzzleData } from "./types";
export { SENDER_TIME_MS } from "./types";

/** A stored puzzle read as Return to Sender's, or null. */
export function senderDealOf(puzzle: unknown): SenderPuzzleData | null {
  if (!puzzle || typeof puzzle !== "object") return null;
  const p = puzzle as Record<string, unknown>;
  if (p["type"] !== "sender" || !Number.isInteger(p["seed"]) || !senderRevOf(p["senderRev"])) return null;
  const level = p["level"];
  if (level !== undefined && !(typeof level === "string" && (LEVELS as readonly string[]).includes(level))) return null;
  return p as unknown as SenderPuzzleData;
}

const runs = new Map<string, ReturnType<typeof makeArcadeRun<SenderAnyState, SenderCheckpoint>>>();
function runFor(level?: Level | null, rev: SenderRev = SENDER_REV_FIRST) {
  const lv = senderLevelOf(level);
  let r = runs.get(`${lv}:${rev}`);
  if (!r) {
    r = makeArcadeRun<SenderAnyState, SenderCheckpoint>({ tag: "sender", game: senderGameFor(lv, rev), checkpoint: senderCheckpoint, keys: SENDER_CHECKPOINT_KEYS, interval: SENDER_CHECKPOINT_INTERVAL });
    runs.set(`${lv}:${rev}`, r);
  }
  return r;
}

export const encodeSenderRun = runFor("normal").encode;
export const decodeSenderRun = runFor("normal").decode;

export interface SenderResult extends FlatReplay<SenderAnyState, SenderCheckpoint> {
  cleared: boolean;
  /** Waves cleared, of six. */
  waves: number;
  sunk: number;
  returned: number;
  ships: number;
  domes: number;
  /** senderRev 3: full houses, the most of one volley sent home, and the blinks and lifts made. Absent on older stamps. */
  full?: number;
  best?: number;
  blinks?: number;
  lifts?: number;
  parts: StdPart[];
}

/** The single place a Return to Sender score is worked out, on the puzzle's own stamp (the first when absent). `observe` (display only) sees every state the replay steps to. */
export function replaySenderRun(seed: number, raw: string, level?: Level | null, observe?: (state: SenderAnyState) => void, rev: SenderRev = SENDER_REV_FIRST): SenderResult {
  const r = runFor(level, rev).replay(seed, raw, observe);
  const s = r.state;
  return {
    ...r,
    cleared: s.ended === 1,
    waves: s.ended === 1 ? s.plan.waves.length : Math.max(0, s.ships.length ? s.wave : s.wave + 1),
    sunk: s.sunk,
    returned: s.returned,
    ships: s.plan.ships,
    domes: senderDomesUp(s.domes),
    ...(isVolley(s) ? { full: s.full, best: s.best, blinks: s.blinks, lifts: s.lifts } : {}),
    parts: senderStdParts(s) ?? [],
  };
}
