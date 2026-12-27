/**
 * Stampede's round plumbing (stampedeRev 1, 27 Dec 2026; docs/arcade-standard/stampede.md): the phone sends its steering
 * log; the server replays it on the STORED seed (one of the level's proved deals, stampedeDeal.server.ts) at the stored
 * level and keeps its own score (makeArcadeRun).
 */
import { ST_CHECKPOINT_INTERVAL, ST_CHECKPOINT_KEYS, STAMPEDE_REV, stampedeGameFor, stCheckpoint, stLevelOf, stStdParts, type StCheckpoint, type StState } from "@/lib/arcade/stampede";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";

const runs = new Map<string, ReturnType<typeof makeArcadeRun<StState, StCheckpoint>>>();
function runFor(level: string | null | undefined, rev: number) {
  const key = `${rev}|${stLevelOf(level)}`;
  let r = runs.get(key);
  if (!r) {
    r = makeArcadeRun<StState, StCheckpoint>({ tag: "stampede", game: stampedeGameFor(level, rev), checkpoint: stCheckpoint, keys: ST_CHECKPOINT_KEYS, interval: ST_CHECKPOINT_INTERVAL });
    runs.set(key, r);
  }
  return r;
}

export const encodeStampedeRun = runFor("normal", STAMPEDE_REV).encode;
export const decodeStampedeRun = runFor("normal", STAMPEDE_REV).decode;

export interface StampedeResult extends FlatReplay<StState, StCheckpoint> {
  parts: StdPart[];
}

export function replayStampedeRun(seed: number, raw: string, level?: string | null, rev: number = STAMPEDE_REV, observe?: (s: StState) => void): StampedeResult {
  const r = runFor(level, rev).replay(seed, raw, observe);
  return { ...r, parts: stStdParts(r.state) ?? [] };
}
