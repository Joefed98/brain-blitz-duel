/**
 * Outpost round plumbing (outpostRev 1): the phone sends its builds, upgrades, specials and early calls with the sim tick
 * each applied on; the server replays them with the STORED seed and level (makeArcadeRun) and keeps its own score. The
 * level is the stored puzzle's `level` (puzzleLevel; none: Normal): its map and waves play in the sim, never the registry's.
 */
import {
  outpostGameFor, outpostStdParts, opCheckpoint, opDealOf, opHeld, opLevelOf, OP_CHECKPOINT_INTERVAL, OP_CHECKPOINT_KEYS, OP_HEARTS,
  type OpCheckpoint, type OpLevel, type OpState,
} from "@/lib/arcade/outpost";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";

const runs = new Map<OpLevel, ReturnType<typeof makeArcadeRun<OpState, OpCheckpoint>>>();
function runFor(level: OpLevel) {
  let r = runs.get(level);
  if (!r) {
    r = makeArcadeRun<OpState, OpCheckpoint>({ tag: "outpost", game: outpostGameFor(level), checkpoint: opCheckpoint, keys: OP_CHECKPOINT_KEYS, interval: OP_CHECKPOINT_INTERVAL });
    runs.set(level, r);
  }
  return r;
}

/** The wire format is the same at every level. */
export const encodeOutpostRun = runFor("normal").encode;
export const decodeOutpostRun = runFor("normal").decode;

export interface OutpostResult extends FlatReplay<OpState, OpCheckpoint> {
  /** Waves held (every orb destroyed) of the deal's; hearts left of four; coins unspent and the deal's par. */
  held: number;
  waves: number;
  hearts: number;
  coins: number;
  par: number;
  /** Waves called early and held; specials fired; upgrades bought; Chain hits; orbs held by Freeze. */
  earlyHeld: number;
  specials: number;
  upgrades: number;
  chainHits: number;
  freezeHeld: number;
  /** Every wave done with a heart left. */
  finished: boolean;
  parts: StdPart[];
}

/** The single place an Outpost score is worked out (outpostRev 1; `level` the stored puzzle's, none: Normal). */
export function replayOutpostRun(seed: number, raw: string, _rev?: number | null, level?: unknown, observe?: (state: OpState) => void): OutpostResult {
  const lv = opLevelOf(level);
  // `observe` (display only, the reveal): each state the replay steps to; it never changes the replay.
  const r = runFor(lv).replay(seed, raw, observe);
  const s = r.state;
  const deal = opDealOf(s);
  const { held, earlyHeld } = opHeld(deal, s);
  return {
    ...r, held, waves: deal.rules.waves, hearts: Math.max(0, Math.min(OP_HEARTS, s.hearts)), coins: s.coins, par: deal.par, earlyHeld,
    specials: s.specials, upgrades: s.upgrades, chainHits: s.chainHits, freezeHeld: s.freezeHeld, finished: s.ended === 1,
    parts: outpostStdParts(s) ?? [],
  };
}
