/**
 * Charge & Bank round plumbing (bankRev 1, Dec 2026, first half; docs/arcade-standard/chargebank.md): the phone sends its
 * input log; the server replays it on the STORED seed (a seed from the level's proved deal, chargebankDeal.server.ts) and
 * keeps its own score (makeArcadeRun). Registered in the second half (18 Dec 2026); the stage still reads a stored puzzle
 * defensively through `chargebankDealOf`.
 */
import { isLevel, type Level } from "@/lib/levels/levels";
import {
  BANK_REV, CB_CHECKPOINT_INTERVAL, CB_CHECKPOINT_KEYS, CB_RUN_TICKS, cbCheckpoint, chargebankGameFor, chargebankStdParts, cbLevelOf,
  type CbCheckpoint, type CbState,
} from "@/lib/arcade/chargebank";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";

export type { ChargebankPuzzleData } from "./types";
import type { ChargebankPuzzleData } from "./types";

/** The round's clock: the 60 s run plus 3 s, as the other arcade games (kept in types.ts with the other clocks). */
export { CHARGEBANK_TIME_MS } from "./types";

/** A stored puzzle read as Charge & Bank's, or null (the stage's guard while the type is not in PuzzleData). */
export function chargebankDealOf(puzzle: unknown): ChargebankPuzzleData | null {
  if (!puzzle || typeof puzzle !== "object") return null;
  const p = puzzle as Record<string, unknown>;
  if (p["type"] !== "chargebank" || p["bankRev"] !== BANK_REV) return null;
  const seed = p["seed"];
  if (typeof seed !== "number" || !Number.isInteger(seed)) return null;
  const level = p["level"];
  if (level !== undefined && (!isLevel(level) || level === "normal")) return null;
  return { type: "chargebank", seed, bankRev: BANK_REV, ...(level ? { level } : {}) };
}

const runs = new Map<Level, ReturnType<typeof makeArcadeRun<CbState, CbCheckpoint>>>();
function runFor(level?: Level | null) {
  const name = cbLevelOf(level);
  let r = runs.get(name);
  if (!r) {
    r = makeArcadeRun<CbState, CbCheckpoint>({
      tag: "chargebank", game: chargebankGameFor(name), checkpoint: cbCheckpoint, keys: CB_CHECKPOINT_KEYS, interval: CB_CHECKPOINT_INTERVAL,
    });
    runs.set(name, r);
  }
  return r;
}

/** The wire format is the same at every level. */
export const encodeChargebankRun = runFor("normal").encode;
export const decodeChargebankRun = runFor("normal").decode;

export interface ChargebankResult extends FlatReplay<CbState, CbCheckpoint> {
  banked: number;
  deposits: number;
  clutches: number;
  /** Deposits made while a warning light was lit. */
  pressured: number;
  biggest: number;
  wipes: number;
  lostWiped: number;
  lostEnd: number;
  taps: number;
  surges: number;
  parts: StdPart[];
}

/** The single place a Charge & Bank score is worked out. */
export function replayChargebankRun(seed: number, raw: string, level?: Level | null, observe?: (state: CbState) => void): ChargebankResult {
  const r = runFor(level).replay(seed, raw, observe);
  const s = r.state;
  return {
    ...r, banked: s.banked, deposits: s.deposits, clutches: s.clutches, pressured: s.pressured, biggest: s.biggest, wipes: s.wipes, lostWiped: s.lostWiped,
    lostEnd: s.lostEnd, taps: s.taps, surges: s.surges, parts: chargebankStdParts(s),
  };
}
