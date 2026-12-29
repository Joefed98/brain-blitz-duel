/**
 * The Reactor round plumbing (reactorRev 1, 19 Dec 2026): the phone sends its held-key changes and alarm taps on the
 * sim tick each applied on; the server rebuilds the deal from the STORED seed and level, replays the inputs and keeps
 * its own score (makeArcadeRun). reactorRev 2 (22 Dec 2026) plays Peak Demand and reactorRev 3 (26 Dec 2026) its bet; a round with no stamp plays reactorRev 1.
 */
import {
  rcCheckpoint, rcCleanAlarms, reactorGameFor, reactorStdParts, RC_CHECKPOINT_INTERVAL, RC_CHECKPOINT_KEYS, rcRevOf, rcRules,
  type RcCheckpoint, type RcState,
} from "@/lib/arcade/reactor";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import type { Level } from "@/lib/levels/levels";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";

const RUNS = new Map<string, ReturnType<typeof makeArcadeRun<RcState, RcCheckpoint>>>();
function runFor(level: Level | null | undefined, rev?: number | null) {
  const lv = level ?? "normal";
  const key = `${lv}:${rcRevOf(rev)}`;
  let r = RUNS.get(key);
  if (!r) {
    r = makeArcadeRun<RcState, RcCheckpoint>({ tag: "reactor", game: reactorGameFor(lv, rev), checkpoint: rcCheckpoint, keys: RC_CHECKPOINT_KEYS, interval: RC_CHECKPOINT_INTERVAL });
    RUNS.set(key, r);
  }
  return r;
}

/** Encodes a run (the format is the same at every level). */
export function encodeReactorRun(r: Parameters<ReturnType<typeof runFor>["encode"]>[0]): string {
  return runFor("normal").encode(r);
}
export const decodeReactorRun = (raw: string) => runFor("normal").decode(raw);

export interface ReactorResult extends FlatReplay<RcState, RcCheckpoint> {
  /** Output units (power in band 1 a tick, 2 a doubled tick), doubled ticks and each system's ticks in band. */
  out: number;
  od: number;
  inBand: number[];
  systems: number;
  alarms: number;
  cleanAlarms: number;
  meltdown: boolean;
  /** Times power went over the top and cut the output (reactorRev 3; 0 before). */
  cuts: number;
  finished: boolean;
  parts: StdPart[];
}

/** The single place a Reactor score is worked out. */
export function replayReactorRun(seed: number, raw: string, rev?: number | null, level?: Level | null): ReactorResult {
  const r = runFor(level, rev).replay(seed, raw);
  const s = r.state;
  const rules = rcRules(s.level, s.rev);
  return {
    ...r, out: s.out, od: s.od, inBand: s.inBand.slice(0, rules.sys), systems: rules.sys, alarms: rules.alarms,
    cleanAlarms: rcCleanAlarms(s), meltdown: s.ended === 2, cuts: s.cuts ?? 0, finished: s.ended === 1, parts: reactorStdParts(s) ?? [],
  };
}
