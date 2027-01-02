/**
 * Slipstream's round plumbing (slipstreamRev 1 and, dealt since 22 Dec 2026, 2; Sports; docs/arcade-standard/slipstream.md): the phone sends
 * its ride log; the server replays it on the STORED seed (a seed from the level's proved deal,
 * slipstreamDeal.server.ts) at the stored level and keeps its own score (makeArcadeRun).
 *
 * Registered (the second half, Dec 2026): the puzzle shape is types.ts's SlipstreamPuzzleData; `slipstreamDealOf` reads a
 * stored puzzle as Slipstream's.
 */
import type { Level } from "@/lib/levels/levels";
import { LEVELS } from "@/lib/levels/levels";
import {
  popcount, slipstreamCheckpoint, slipstreamGameFor, slipstreamLevelOf, slipstreamStdParts, SLIPSTREAM_REV, SLIPSTREAM_REV_2, SLIPSTREAM_REV_3, SLIPSTREAM_REV_4, SS_CHECKPOINT_INTERVAL, SS_CHECKPOINT_KEYS, SS_RIVALS,
  type SlipstreamCheckpoint, type SlipstreamState,
} from "@/lib/arcade/slipstream";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";

export type { SlipstreamPuzzleData } from "./types";
import type { SlipstreamPuzzleData } from "./types";

/** The round's clock: the 75 s run + 3 s, as the other arcade games; slipstreamRev 4's 90 s + 3 s. */
export { SLIPSTREAM_TIME_MS, SLIPSTREAM4_TIME_MS } from "./types";

/** A stored puzzle read as Slipstream's, or null (an unregistered stage reads its puzzle through this). */
export function slipstreamDealOf(puzzle: unknown): SlipstreamPuzzleData | null {
  if (!puzzle || typeof puzzle !== "object") return null;
  const p = puzzle as Record<string, unknown>;
  if (p["type"] !== "slipstream" || typeof p["seed"] !== "number" || !Number.isInteger(p["seed"]) || (p["slipstreamRev"] !== SLIPSTREAM_REV && p["slipstreamRev"] !== SLIPSTREAM_REV_2 && p["slipstreamRev"] !== SLIPSTREAM_REV_3 && p["slipstreamRev"] !== SLIPSTREAM_REV_4)) return null;
  const level = p["level"];
  if (level !== undefined && !(typeof level === "string" && (LEVELS as readonly string[]).includes(level))) return null;
  return p as unknown as SlipstreamPuzzleData;
}

const runs = new Map<string, ReturnType<typeof makeArcadeRun<SlipstreamState, SlipstreamCheckpoint>>>();
function runFor(level?: Level | null, rev: number = SLIPSTREAM_REV) {
  const lv = slipstreamLevelOf(level);
  const key = `${rev}|${lv}`;
  let r = runs.get(key);
  if (!r) {
    r = makeArcadeRun<SlipstreamState, SlipstreamCheckpoint>({ tag: "slipstream", game: slipstreamGameFor(lv, rev), checkpoint: slipstreamCheckpoint, keys: SS_CHECKPOINT_KEYS, interval: SS_CHECKPOINT_INTERVAL });
    runs.set(key, r);
  }
  return r;
}

export const encodeSlipstreamRun = runFor("normal").encode;
export const decodeSlipstreamRun = runFor("normal").decode;

export interface SlipstreamResult extends FlatReplay<SlipstreamState, SlipstreamCheckpoint> {
  finished: boolean;
  /** The finish tick (0 when not finished). */
  time: number;
  par: number;
  place: number;
  beaten: number;
  rivals: number;
  draftTicks: number;
  slingshots: number;
  /** Swoops with a burst and attacks covered (the second half's gestures). */
  swoops: number;
  covers: number;
  parts: StdPart[];
}

/** The single place a Slipstream score is worked out, on the stored seed, level and stamp (slipstreamRev 1 when absent). */
export function replaySlipstreamRun(seed: number, raw: string, level?: Level | null, rev: number = SLIPSTREAM_REV): SlipstreamResult {
  const r = runFor(level, rev).replay(seed, raw);
  const s = r.state;
  const beaten = popcount(s.beaten);
  return {
    ...r,
    finished: s.ended === 1,
    time: s.ended === 1 ? s.endTick : 0,
    par: s.rivals.par,
    place: 1 + SS_RIVALS - beaten,
    beaten,
    rivals: SS_RIVALS,
    draftTicks: s.draftTicks,
    slingshots: s.slings,
    swoops: s.swoops,
    covers: s.covers,
    parts: slipstreamStdParts(s) ?? [],
  };
}
