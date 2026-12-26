/**
 * Outpost round plumbing (outpostRev 1 and 2): the phone sends its builds, upgrades, specials and early calls with the sim tick
 * each applied on; the server replays them with the STORED seed and level (makeArcadeRun) and keeps its own score. The
 * level is the stored puzzle's `level` (puzzleLevel; none: Normal): its map and waves play in the sim, never the registry's.
 */
import {
  outpostGameFor, outpostStdParts, opCheckpoint, opDealOf, opHeld, opLevelOf, OP_CHECKPOINT_INTERVAL, OP_CHECKPOINT_KEYS, OP_HEARTS, OUTPOST_REV_CROSSING,
  type OpCheckpoint, type OpLevel, type OpState,
} from "@/lib/arcade/outpost";
import { opCrossingTally } from "@/lib/arcade/outpostCrossing";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";

const runs = new Map<string, ReturnType<typeof makeArcadeRun<OpState, OpCheckpoint>>>();
function runFor(level: OpLevel, rev?: number | null) {
  const key = `${rev === OUTPOST_REV_CROSSING ? 2 : 1}:${level}`;
  let r = runs.get(key);
  if (!r) {
    r = makeArcadeRun<OpState, OpCheckpoint>({ tag: "outpost", game: outpostGameFor(level, rev), checkpoint: opCheckpoint, keys: OP_CHECKPOINT_KEYS, interval: OP_CHECKPOINT_INTERVAL });
    runs.set(key, r);
  }
  return r;
}

/** The wire format is the same at every level and stamp. */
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

/** The single place an Outpost score is worked out (`rev` and `level` the stored puzzle's; none: outpostRev 1, Normal). */
export function replayOutpostRun(seed: number, raw: string, rev?: number | null, level?: unknown, observe?: (state: OpState) => void): OutpostResult {
  const lv = opLevelOf(level);
  // `observe` (display only, the reveal): each state the replay steps to; it never changes the replay.
  const r = runFor(lv, rev).replay(seed, raw, observe);
  const s = r.state;
  const deal = opDealOf(s);
  const old = opHeld(deal, s);
  // outpostRev 2: the early waves that count are the ones called on a real overlap and destroyed.
  const x = deal.x ? opCrossingTally(deal, s) : null;
  const held = x?.held ?? old.held;
  const earlyHeld = x?.early ?? old.earlyHeld;
  return {
    ...r, held, waves: deal.rules.waves, hearts: Math.max(0, Math.min(OP_HEARTS, s.hearts)), coins: s.coins, par: deal.par, earlyHeld,
    specials: s.specials, upgrades: s.upgrades, chainHits: s.chainHits, freezeHeld: s.freezeHeld, finished: s.ended === 1,
    parts: outpostStdParts(s) ?? [],
  };
}
