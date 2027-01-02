/**
 * Charge & Bank round plumbing (bankRev 1, Dec 2026, first half; docs/arcade-standard/chargebank.md): the phone sends its
 * input log; the server replays it on the STORED seed (a seed from the level's proved deal, chargebankDeal.server.ts) and
 * keeps its own score (makeArcadeRun). Registered in the second half (18 Dec 2026); the stage still reads a stored puzzle
 * defensively through `chargebankDealOf`.
 *
 * bankRev 2 (22 Dec 2026): timed pulses, true and false warnings and one scoring measure (src/lib/arcade/chargebank2.ts);
 * the same wire format. Every function takes the stamp, bankRev 1's rules when none is given.
 *
 * bankRev 4 (1 Jan 2027): the beat and the catch (src/lib/arcade/chargebank4.ts). The same wire format again, with each press
 * carrying how long before its tick's end the finger landed (`a`, 0 on every older stamp).
 */
import { isLevel, type Level } from "@/lib/levels/levels";
import { BANK_REV, CB_CHECKPOINT_INTERVAL, CB_CHECKPOINT_KEYS, cbLevelOf, type CbCheckpoint, type CbState } from "@/lib/arcade/chargebank";
import { BANK_REV_CATCH } from "@/lib/arcade/chargebank4";
import { BANK_REV_BEAT, BANK_REV_PULSE, bankRevOf, chargebankCheckpointOf, chargebankGameOf, chargebankPartsOf } from "@/lib/arcade/chargebank2";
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
  if (p["type"] !== "chargebank" || (p["bankRev"] !== BANK_REV && p["bankRev"] !== BANK_REV_PULSE && p["bankRev"] !== BANK_REV_BEAT && p["bankRev"] !== BANK_REV_CATCH)) return null;
  const seed = p["seed"];
  if (typeof seed !== "number" || !Number.isInteger(seed)) return null;
  const level = p["level"];
  if (level !== undefined && (!isLevel(level) || level === "normal")) return null;
  return { type: "chargebank", seed, bankRev: p["bankRev"], ...(level ? { level } : {}) };
}

const runs = new Map<string, ReturnType<typeof makeArcadeRun<CbState, CbCheckpoint>>>();
function runFor(level?: Level | null, rev: number = BANK_REV) {
  const name = cbLevelOf(level);
  const key = `${name}:${bankRevOf(rev)}`;
  let r = runs.get(key);
  if (!r) {
    r = makeArcadeRun<CbState, CbCheckpoint>({
      tag: "chargebank", game: chargebankGameOf(name, rev), checkpoint: chargebankCheckpointOf, keys: CB_CHECKPOINT_KEYS, interval: CB_CHECKPOINT_INTERVAL,
    });
    runs.set(key, r);
  }
  return r;
}

/** The wire format is the same at every level and stamp. */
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

/** The single place a Charge & Bank score is worked out (on the stored round's own stamp). */
export function replayChargebankRun(seed: number, raw: string, level?: Level | null, observe?: (state: CbState) => void, rev: number = BANK_REV): ChargebankResult {
  const r = runFor(level, rev).replay(seed, raw, observe);
  const s = r.state;
  return {
    ...r, banked: s.banked, deposits: s.deposits, clutches: s.clutches, pressured: s.pressured, biggest: s.biggest, wipes: s.wipes, lostWiped: s.lostWiped,
    lostEnd: s.lostEnd, taps: s.taps, surges: s.surges, parts: chargebankPartsOf(s),
  };
}
