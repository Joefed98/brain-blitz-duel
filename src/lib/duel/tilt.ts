/** Tilt round plumbing: the server replays with the STORED seed and keeps its own score. */

import {
  tiltCheckpoint,
  tiltGame,
  tiltRev2Game,
  tiltBandGame,
  tiltTunecGame,
  tiltTargetGame,
  tiltStrictGame,
  tiltExpandGame,
  TILT_REV_EXPAND,
  TILT_REV_LIFT,
  tiltLiftGame,
  tiltStdGame,
  tiltParGame,
  tiltBigGame,
  tiltThreeGame,
  TILT_REV_THREE,
  TILT_REV_STD,
  TILT_REV_PAR,
  TILT_REV_BIG,
  TILT_REV_TUNEC,
  TILT_REV_TARGET, TILT_REV_STRICT,
  TILT_REV_BAND,
  TILT_REV,
  TILT_CHECKPOINT_INTERVAL,
  TILT_CHECKPOINT_KEYS,
  tiltExtra,
  tiltLevelGame, tiltLevelGameV13,
  tiltLeanGame, tiltLeanLevelGame, TILT_REV_LEAN,
  TILT_REV_PLATES,
  isTiltLevel,
  type TiltLevel,
  type TiltCheckpoint,
  type TiltState,
} from "@/lib/arcade/tilt";
import { TILT_REV_TIMED, tiltPlatesGame } from "@/lib/arcade/tiltPlates";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";

const run = makeArcadeRun<TiltState, TiltCheckpoint>({
  tag: "tilt",
  game: tiltGame,
  checkpoint: tiltCheckpoint,
  keys: TILT_CHECKPOINT_KEYS,
  interval: TILT_CHECKPOINT_INTERVAL,
});

/** tiltRev 2 replays on its own game object (same encoding). */
const runRev2 = makeArcadeRun<TiltState, TiltCheckpoint>({
  tag: "tilt",
  game: tiltRev2Game,
  checkpoint: tiltCheckpoint,
  keys: TILT_CHECKPOINT_KEYS,
  interval: TILT_CHECKPOINT_INTERVAL,
});
/** tiltRev 3: rev-2 play on the Oct 2026 score bands. */
/** tiltRev 4 (Tuning C): amber start away from its cup, stars at the holes' mouths. */
const runTunec = makeArcadeRun<TiltState, TiltCheckpoint>({
  tag: "tilt",
  game: tiltTunecGame,
  checkpoint: tiltCheckpoint,
  keys: TILT_CHECKPOINT_KEYS,
  interval: TILT_CHECKPOINT_INTERVAL,
});
/** tiltRev 5 (scoring targets): tiltRev 4 play on the lifted curve. */
const runTarget = makeArcadeRun<TiltState, TiltCheckpoint>({
  tag: "tilt",
  game: tiltTargetGame,
  checkpoint: tiltCheckpoint,
  keys: TILT_CHECKPOINT_KEYS,
  interval: TILT_CHECKPOINT_INTERVAL,
});
const runStrict = makeArcadeRun<TiltState, TiltCheckpoint>({
  tag: "tilt",
  game: tiltStrictGame,
  checkpoint: tiltCheckpoint,
  keys: TILT_CHECKPOINT_KEYS,
  interval: TILT_CHECKPOINT_INTERVAL,
});
/** tiltRev 9: tiltRev 8's play on the lifted curves. */
const runLift = makeArcadeRun<TiltState, TiltCheckpoint>({
  tag: "tilt",
  game: tiltLiftGame,
  checkpoint: tiltCheckpoint,
  keys: TILT_CHECKPOINT_KEYS,
  interval: TILT_CHECKPOINT_INTERVAL,
});
/** tiltRev 10 (the arcade scoring standard): tiltRev 9's mazes less the quick stars, a fourth maze, straight-line parts to 200. */
const runStd = makeArcadeRun<TiltState, TiltCheckpoint>({
  tag: "tilt",
  game: tiltStdGame,
  checkpoint: tiltCheckpoint,
  keys: TILT_CHECKPOINT_KEYS,
  interval: TILT_CHECKPOINT_INTERVAL,
});
/** tiltRev 11 (3 Nov 2026): tiltRev 10's play less the gold stars, scored on par times and a clean run. */
const runPar = makeArcadeRun<TiltState, TiltCheckpoint>({
  tag: "tilt",
  game: tiltParGame,
  checkpoint: tiltCheckpoint,
  keys: TILT_CHECKPOINT_KEYS,
  interval: TILT_CHECKPOINT_INTERVAL,
});
/** tiltRev 12 (3 Nov 2026): tiltRev 11's play and parts with bigger marbles and keys. */
const runBig = makeArcadeRun<TiltState, TiltCheckpoint>({
  tag: "tilt",
  game: tiltBigGame,
  checkpoint: tiltCheckpoint,
  keys: TILT_CHECKPOINT_KEYS,
  interval: TILT_CHECKPOINT_INTERVAL,
});
/** tiltRev 13 (22 Nov 2026): Normal plays tiltRev 12's first three mazes, the parts over three. */
const runThree = makeArcadeRun<TiltState, TiltCheckpoint>({
  tag: "tilt",
  game: tiltThreeGame,
  checkpoint: tiltCheckpoint,
  keys: TILT_CHECKPOINT_KEYS,
  interval: TILT_CHECKPOINT_INTERVAL,
});
/** tiltRev 8 (the expansion): three bigger mazes, ice, keys and gates, quick stars; up to 200. */
const runExpand = makeArcadeRun<TiltState, TiltCheckpoint>({
  tag: "tilt",
  game: tiltExpandGame,
  checkpoint: tiltCheckpoint,
  keys: TILT_CHECKPOINT_KEYS,
  interval: TILT_CHECKPOINT_INTERVAL,
});
const runBand = makeArcadeRun<TiltState, TiltCheckpoint>({
  tag: "tilt",
  game: tiltBandGame,
  checkpoint: tiltCheckpoint,
  keys: TILT_CHECKPOINT_KEYS,
  interval: TILT_CHECKPOINT_INTERVAL,
});

/** Levels (stage 3): one run per level on tiltRev 12 (the same encoding). */
const levelRuns = new Map<TiltLevel, typeof runBig>();
const levelRunsV13 = new Map<TiltLevel, typeof runBig>();
/** D6's levels on tiltRev 13 (TILT_LEVELS_V13). */
function levelRunV13(level: TiltLevel): typeof runBig {
  let r = levelRunsV13.get(level);
  if (!r) {
    r = makeArcadeRun<TiltState, TiltCheckpoint>({ tag: "tilt", game: tiltLevelGameV13(level), checkpoint: tiltCheckpoint, keys: TILT_CHECKPOINT_KEYS, interval: TILT_CHECKPOINT_INTERVAL });
    levelRunsV13.set(level, r);
  }
  return r;
}
function levelRun(level: TiltLevel): typeof runBig {
  let r = levelRuns.get(level);
  if (!r) {
    r = makeArcadeRun<TiltState, TiltCheckpoint>({ tag: "tilt", game: tiltLevelGame(level), checkpoint: tiltCheckpoint, keys: TILT_CHECKPOINT_KEYS, interval: TILT_CHECKPOINT_INTERVAL });
    levelRuns.set(level, r);
  }
  return r;
}

/** tiltRev 14 (the Strategy redesign build): the leaned game, Normal and each level (its own input range: the pad). */
const runLean = makeArcadeRun<TiltState, TiltCheckpoint>({ tag: "tilt", game: tiltLeanGame, checkpoint: tiltCheckpoint, keys: TILT_CHECKPOINT_KEYS, interval: TILT_CHECKPOINT_INTERVAL });
const leanRuns = new Map<TiltLevel, typeof runLean>();
function leanLevelRun(level: TiltLevel): typeof runLean {
  let r = leanRuns.get(level);
  if (!r) {
    r = makeArcadeRun<TiltState, TiltCheckpoint>({ tag: "tilt", game: tiltLeanLevelGame(level), checkpoint: tiltCheckpoint, keys: TILT_CHECKPOINT_KEYS, interval: TILT_CHECKPOINT_INTERVAL });
    leanRuns.set(level, r);
  }
  return r;
}

/** tiltRev 15 (22 Dec 2026): pressure plates, Normal and each level; tiltRev 16 the same with its own maze times. */
const plateRuns = new Map<string, typeof runLean>();
function plateRun(level?: TiltLevel, rev: 15 | 16 = 15): typeof runLean {
  const key = `${rev}:${level ?? "normal"}`;
  let r = plateRuns.get(key);
  if (!r) {
    r = makeArcadeRun<TiltState, TiltCheckpoint>({ tag: "tilt", game: tiltPlatesGame(level, rev), checkpoint: tiltCheckpoint, keys: TILT_CHECKPOINT_KEYS, interval: TILT_CHECKPOINT_INTERVAL });
    plateRuns.set(key, r);
  }
  return r;
}

export type TiltResult = FlatReplay<TiltState, TiltCheckpoint> & ReturnType<typeof tiltExtra>;

export const encodeTiltRun = run.encode;
export const decodeTiltRun = run.decode;

/** The single place a Tilt score is worked out. */
export function replayTiltRun(seed: number, raw: string, rev?: number | null, level?: unknown): TiltResult {
  // Levels (stage 3, 15 Nov 2026): a tiltRev 12 round dealt at easy, hard or expert replays on that level's game; a level
  // on any other stamp, or none, replays exactly as before.
  if (rev === TILT_REV_BIG && isTiltLevel(level)) {
    const r = levelRun(level).replay(seed, raw);
    return { ...r, ...tiltExtra(r.state) };
  }
  // D6 (23 Nov 2026): a tiltRev 13 round dealt at a level replays on TILT_LEVELS_V13's game.
  if (rev === TILT_REV_THREE && isTiltLevel(level)) {
    const r = levelRunV13(level).replay(seed, raw);
    return { ...r, ...tiltExtra(r.state) };
  }
  // tiltRev 14 (the Strategy redesign build, 18 Dec 2026): the leaned game, at its level when dealt at one.
  if (rev === TILT_REV_LEAN) {
    const r = (isTiltLevel(level) ? leanLevelRun(level) : runLean).replay(seed, raw);
    return { ...r, ...tiltExtra(r.state) };
  }
  // tiltRev 15 (22 Dec 2026): pressure plates, at its level when dealt at one.
  if (rev === TILT_REV_PLATES || rev === TILT_REV_TIMED) {
    const r = plateRun(isTiltLevel(level) ? level : undefined, rev).replay(seed, raw);
    return { ...r, ...tiltExtra(r.state) };
  }
  const result = (rev === TILT_REV_THREE ? runThree : rev === TILT_REV_BIG ? runBig : rev === TILT_REV_PAR ? runPar : rev === TILT_REV_STD ? runStd : rev === TILT_REV_LIFT ? runLift : rev === TILT_REV_EXPAND ? runExpand : rev === TILT_REV_STRICT ? runStrict : rev === TILT_REV_TARGET ? runTarget : rev === TILT_REV_TUNEC ? runTunec : rev === TILT_REV_BAND ? runBand : rev === TILT_REV ? runRev2 : run).replay(seed, raw);
  return { ...result, ...tiltExtra(result.state) };
}
