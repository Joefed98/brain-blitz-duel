/**
 * Vertigo round plumbing (vertigoRev 1 to 3; 3 plays the race's rules, so only its touches and its courses are new): the phone sends its steering, hops and boosts with the sim tick each applied on; the server replays
 * them with the STORED seed and level (makeArcadeRun) and keeps its own score. The level is the stored puzzle's `level`
 * (puzzleLevel; none: Normal): its table plays in the sim, never the registry's.
 */
import {
  VERTIGO_REV_RACE, vertigoGameFor, vertigoStdParts, vgCheckpoint, vgLevelOf, VG_CHECKPOINT_INTERVAL, VG_CHECKPOINT_KEYS, vgDeal, vgReached,
  type VgCheckpoint, type VgLevel, type VgState,
} from "@/lib/arcade/vertigo";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";

const runs = new Map<string, ReturnType<typeof makeArcadeRun<VgState, VgCheckpoint>>>();
function runFor(level: VgLevel, rev = 1) {
  const key = `${level}:${rev}`;
  let r = runs.get(key);
  if (!r) {
    r = makeArcadeRun<VgState, VgCheckpoint>({ tag: "vertigo", game: vertigoGameFor(level, rev), checkpoint: vgCheckpoint, keys: VG_CHECKPOINT_KEYS, interval: VG_CHECKPOINT_INTERVAL });
    runs.set(key, r);
  }
  return r;
}

/** The wire format is the same at every level and on both stamps. */
export const encodeVertigoRun = runFor("normal").encode;
export const decodeVertigoRun = runFor("normal").decode;

export interface VertigoResult extends FlatReplay<VgState, VgCheckpoint> {
  /** Gems taken of the course's; the share of the course reached (%); hops and boosts spent. */
  gems: number;
  gemsTotal: number;
  coursePct: number;
  hops: number;
  boosts: number;
  /** Through the gate. */
  finished: boolean;
  /** vertigoRev 2: falls taken (0 on rev 1), and the tick it crossed the line (null: it did not). */
  falls: number;
  finishTick: number | null;
  parts: StdPart[];
}

/** The single place a Vertigo score is worked out (`rev` and `level` the stored puzzle's, none: Normal). */
export function replayVertigoRun(seed: number, raw: string, rev?: number | null, level?: unknown, observe?: (state: VgState) => void): VertigoResult {
  const lv = vgLevelOf(level);
  // `observe` (display only, the reveal's run summary): each state the replay steps to; it never changes the replay.
  const stamp = (rev ?? 1) >= VERTIGO_REV_RACE ? VERTIGO_REV_RACE : 1;
  const r = runFor(lv, stamp).replay(seed, raw, observe);
  const s = r.state;
  const deal = vgDeal(r.state.seed, lv, stamp);
  return {
    ...r, gems: s.gems, gemsTotal: deal.gems.length, coursePct: Math.floor((vgReached(s, deal) * 100) / (deal.gate - deal.s0)),
    hops: s.hops, boosts: s.boosts, finished: s.ended === 1, falls: s.falls ?? 0, finishTick: s.ended === 1 ? s.endTick : null, parts: vertigoStdParts(s) ?? [],
  };
}
