/**
 * Blockfall / Blockzone round plumbing (blockfallRev 1, and 2 since 3 Nov 2026): the phone sends its move log; the server replays it on the STORED seed
 * (a seed from the proved deal, blockfallDeal.server.ts) and keeps its own score (makeArcadeRun).
 */
import type { Level } from "@/lib/levels/levels";
import {
  bfCheckpoint, bfStackHeight, blockfallGameFor, blockfallStdParts, BF_CHECKPOINT_INTERVAL, BF_CHECKPOINT_KEYS, BF_ROWS, type BfCheckpoint, type BfState,
} from "@/lib/arcade/blockfall";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";

const run = makeArcadeRun<BfState, BfCheckpoint>({ tag: "blockfall", game: blockfallGameFor(1), checkpoint: bfCheckpoint, keys: BF_CHECKPOINT_KEYS, interval: BF_CHECKPOINT_INTERVAL });
/** blockfallRev 2 (Blockzone, 3 Nov 2026): its own game (90 s, the soft drop, no hold); the same wire format. */
const runZone = makeArcadeRun<BfState, BfCheckpoint>({ tag: "blockfall", game: blockfallGameFor(2), checkpoint: bfCheckpoint, keys: BF_CHECKPOINT_KEYS, interval: BF_CHECKPOINT_INTERVAL });

/** Blockzone's runner at a level (stage 3 of the Retro overhaul): Normal's own, else one built on the level's game, by
 * stamp (blockfallRev 3, D5's ladder: the levels' own table; blockfallRev 2's levels replay on theirs). */
const runZoneByLevel = new Map<string, typeof runZone>();
function runZoneFor(level?: Level | null, rev?: number | null): typeof runZone {
  // blockfallRev 4 (Overcharge, stage 12 O1): its own runner at every level, Normal included; so are blockfallRev 5's and 6's.
  if ((rev ?? 2) >= 4) return runOverchargeFor(level, rev === 7 ? 7 : rev === 6 ? 6 : rev === 5 ? 5 : 4);
  if (!level || level === "normal") return runZone;
  const stamp = (rev ?? 2) >= 3 ? 3 : 2;
  const key = `${stamp}:${level}`;
  let r = runZoneByLevel.get(key);
  if (!r) {
    r = makeArcadeRun<BfState, BfCheckpoint>({ tag: "blockfall", game: blockfallGameFor(stamp, level), checkpoint: bfCheckpoint, keys: BF_CHECKPOINT_KEYS, interval: BF_CHECKPOINT_INTERVAL });
    runZoneByLevel.set(key, r);
  }
  return r;
}

const runOverchargeByLevel = new Map<string, typeof runZone>();
function runOverchargeFor(level: Level | null | undefined, rev: number): typeof runZone {
  const key = rev + ":" + (level ?? "normal");
  let r = runOverchargeByLevel.get(key);
  if (!r) {
    r = makeArcadeRun<BfState, BfCheckpoint>({ tag: "blockfall", game: blockfallGameFor(rev, level), checkpoint: bfCheckpoint, keys: BF_CHECKPOINT_KEYS, interval: BF_CHECKPOINT_INTERVAL });
    runOverchargeByLevel.set(key, r);
  }
  return r;
}

export const encodeBlockfallRun = run.encode;
export const decodeBlockfallRun = run.decode;

export interface BlockfallResult extends FlatReplay<BfState, BfCheckpoint> {
  lines: number;
  doubles: number;
  triples: number;
  quads: number;
  /** The stack's height at the end (BF_ROWS when topped out). */
  height: number;
  toppedOut: boolean;
  pieces: number;
  /** blockfallRev 6: rows cleared by a cascade (0 before it). */
  chained: number;
  parts: StdPart[];
}

/** The single place a Blockfall / Blockzone score is worked out (no stamp: blockfallRev 1). */
export function replayBlockfallRun(seed: number, raw: string, rev?: number | null, level?: Level | null): BlockfallResult {
  const r = ((rev ?? 1) >= 2 ? runZoneFor(level, rev) : run).replay(seed, raw);
  const s = r.state;
  const toppedOut = s.ended === 2;
  return {
    ...r, lines: s.lines, doubles: s.doubles, triples: s.triples, quads: s.quads, height: toppedOut ? BF_ROWS : bfStackHeight(s.board), toppedOut,
    pieces: s.pieces, chained: s.chained ?? 0, parts: blockfallStdParts(s) ?? [],
  };
}
