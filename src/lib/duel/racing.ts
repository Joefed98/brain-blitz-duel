/** Apex (racing) round plumbing: the server replays with the STORED seed and stamp and keeps its own score (racingRev 1 to 6). */

import {
  racingCheckpoint,
  racingGameFor,
  racingLevelOf,
  racingGoTick,
  racingStdParts,
  RACING_CHECKPOINT_INTERVAL,
  RACING_REV_2,
  RACING_REV_3,
  RACING_REV_4,
  RACING_REV_5,
  RACING_REV_6,
  RACING_REV_7,
  RACING_CHECKPOINT_KEYS,
  RACING_SECTORS,
  RACING_TOTAL,
  type RacingCheckpoint,
  type RacingLevelSettings,
  type RacingState,
} from "@/lib/arcade/racing";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";

const runFor = (rev: number, lv?: RacingLevelSettings | null) =>
  makeArcadeRun<RacingState, RacingCheckpoint>({
    tag: "racing",
    game: racingGameFor(rev, lv),
    checkpoint: racingCheckpoint,
    keys: RACING_CHECKPOINT_KEYS,
    interval: RACING_CHECKPOINT_INTERVAL,
    emptyIsZero: true,
  });
const run = runFor(1);
/** racingRev 2: the same wire format, the lights longer (its own run length and checkpoint count). */
const runV2 = runFor(RACING_REV_2);
/** racingRev 3: racingRev 2's run length, the softer gravel and the pace score. */
const runV3 = runFor(RACING_REV_3);
/** racingRev 4: racingRev 3's car on the three named circuits. */
const runV4 = runFor(RACING_REV_4);
/** racingRev 5 (D6): racingRev 4's play on Normal's new pace and clean-sector figures. */
const runV5 = runFor(RACING_REV_5);
/** racingRev 6: racingRev 5's car with push-to-pass and the lanes, ranked by finish time. */
const runV6 = runFor(RACING_REV_6);
/** racingRev 7: clean exits, and one length of race. */
const runV7 = runFor(RACING_REV_7);

export interface RacingResult extends FlatReplay<RacingState, RacingCheckpoint> {
  /** Both laps completed, and on which tick (0 when not). */
  finished: boolean;
  finishTick: number;
  /** The race time of a finish in ticks (from lights out on racingRev 2; 0 when not finished). */
  raceTicks: number;
  /** Race distance in per mille (1000 = both laps). */
  distancePermille: number;
  /** Clean sectors (of RACING_SECTORS), ticks with a wheel on the grass, tyre-wall impacts. */
  clean: number;
  sectors: number;
  offTicks: number;
  wallHits: number;
  std: true;
  parts: StdPart[];
}

/** The wire format is the same on every revision. */
export const encodeRacingRun = run.encode;
export const decodeRacingRun = run.decode;

/** racingRev 4 at a difficulty level: one run per stored settings (cached). */
const levelRuns = new Map<string, ReturnType<typeof runFor>>();
function levelRun(lv: RacingLevelSettings, rev: number): ReturnType<typeof runFor> {
  const v = rev >= RACING_REV_7 ? RACING_REV_7 : rev >= RACING_REV_6 ? RACING_REV_6 : rev >= RACING_REV_5 ? RACING_REV_5 : RACING_REV_4;
  const key = `${v}:${JSON.stringify(lv)}`;
  let r = levelRuns.get(key);
  if (!r) levelRuns.set(key, (r = runFor(v, lv)));
  return r;
}

/**
 * The single place an Apex score is worked out (unstamped = racingRev 1). `level` is the stored puzzle's racingLevel
 * (racingRev 4 only; absent at Normal): its settings play in the sim, never the registry's.
 */
export function replayRacingRun(seed: number, raw: string, rev?: number | null, level?: unknown): RacingResult {
  const r = rev ?? 1;
  const lv = r >= RACING_REV_4 ? racingLevelOf(level) : null;
  const result = (lv ? levelRun(lv, r) : r >= RACING_REV_7 ? runV7 : r >= RACING_REV_6 ? runV6 : r >= RACING_REV_5 ? runV5 : r >= RACING_REV_4 ? runV4 : r >= RACING_REV_3 ? runV3 : r >= RACING_REV_2 ? runV2 : run).replay(seed, raw);
  const s = result.state;
  return {
    ...result,
    finished: s.finishTick > 0,
    finishTick: s.finishTick,
    raceTicks: s.finishTick > 0 ? s.finishTick - racingGoTick(s.rev) : 0,
    distancePermille: Math.floor((Math.min(s.s, RACING_TOTAL) * 1000) / RACING_TOTAL),
    clean: s.clean,
    sectors: RACING_SECTORS,
    offTicks: s.offTicks,
    wallHits: s.wallHits,
    std: true,
    parts: racingStdParts(s) ?? [],
  };
}
