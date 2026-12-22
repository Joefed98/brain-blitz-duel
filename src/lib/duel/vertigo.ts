/**
 * Vertigo round plumbing (vertigoRev 1): the phone sends its steering, hops and boosts with the sim tick each applied on; the server replays
 * them with the STORED seed and level (makeArcadeRun) and keeps its own score. The level is the stored puzzle's `level`
 * (puzzleLevel; none: Normal): its table plays in the sim, never the registry's.
 */
import {
  vertigoGameFor, vertigoStdParts, vgCheckpoint, vgLevelOf, VG_CHECKPOINT_INTERVAL, VG_CHECKPOINT_KEYS, vgDeal, vgReached,
  type VgCheckpoint, type VgLevel, type VgState,
} from "@/lib/arcade/vertigo";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";

const runs = new Map<VgLevel, ReturnType<typeof makeArcadeRun<VgState, VgCheckpoint>>>();
function runFor(level: VgLevel) {
  let r = runs.get(level);
  if (!r) {
    r = makeArcadeRun<VgState, VgCheckpoint>({ tag: "vertigo", game: vertigoGameFor(level), checkpoint: vgCheckpoint, keys: VG_CHECKPOINT_KEYS, interval: VG_CHECKPOINT_INTERVAL });
    runs.set(level, r);
  }
  return r;
}

/** The wire format is the same at every level. */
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
  parts: StdPart[];
}

/** The single place a Vertigo score is worked out (vertigoRev 1; `level` the stored puzzle's, none: Normal). */
export function replayVertigoRun(seed: number, raw: string, _rev?: number | null, level?: unknown, observe?: (state: VgState) => void): VertigoResult {
  const lv = vgLevelOf(level);
  // `observe` (display only, the reveal's run summary): each state the replay steps to; it never changes the replay.
  const r = runFor(lv).replay(seed, raw, observe);
  const s = r.state;
  const deal = vgDeal(r.state.seed, lv);
  return {
    ...r, gems: s.gems, gemsTotal: deal.gems.length, coursePct: Math.floor((vgReached(s, deal) * 100) / (deal.gate - deal.s0)),
    hops: s.hops, boosts: s.boosts, finished: s.ended === 1, parts: vertigoStdParts(s) ?? [],
  };
}
