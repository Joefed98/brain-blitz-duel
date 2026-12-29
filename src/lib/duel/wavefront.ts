/** Wavefront round plumbing: the server replays with the STORED seed and keeps its own score. */

import type { Level } from "@/lib/levels/levels";
import {
  wavCheckpoint,
  wavefrontGame,
  wavefrontGameFor,
  WAV_REV,
  WAV_REV_BAND,
  WAV_REV_SHAPES,
  WAV_REV_TUNEC,
  WAV_REV_TALL,
  WAV_REV_TARGET, WAV_REV_STRICT, WAV_REV_EXPAND, WAV_REV_PHONE, WAV_REV_STD, WAV_REV_KEEP, WAV_REV_CHARGE, WAV_REV_BIG, WAV_REV_WIDE, WAV_REV_OVERCHARGE, WAV_REV_RETRO,
  WAV_CHECKPOINT_INTERVAL,
  WAV_CHECKPOINT_KEYS,
  type WavCheckpoint,
  type WavState,
} from "@/lib/arcade/wavefront";
import { WAV_REV_FLEET } from "@/lib/arcade/wavefrontFleet";
import { makeArcadeRun, type FlatRun, type FlatReplay } from "./arcadeRun";

const run = makeArcadeRun<WavState, WavCheckpoint>({
  tag: "wavefront",
  game: wavefrontGame,
  checkpoint: wavCheckpoint,
  keys: WAV_CHECKPOINT_KEYS,
  interval: WAV_CHECKPOINT_INTERVAL,
});

const runV2 = makeArcadeRun<WavState, WavCheckpoint>({
  tag: "wavefront",
  game: wavefrontGameFor(WAV_REV),
  checkpoint: wavCheckpoint,
  keys: WAV_CHECKPOINT_KEYS,
  interval: WAV_CHECKPOINT_INTERVAL,
});
/** Oct 2026 score-band revision. */
const runBand = makeArcadeRun<WavState, WavCheckpoint>({
  tag: "wavefront",
  game: wavefrontGameFor(WAV_REV_BAND),
  checkpoint: wavCheckpoint,
  keys: WAV_CHECKPOINT_KEYS,
  interval: WAV_CHECKPOINT_INTERVAL,
});

/** Tuning A: shaped formations for waves 2–5. */
const runShapes = makeArcadeRun<WavState, WavCheckpoint>({
  tag: "wavefront",
  game: wavefrontGameFor(WAV_REV_SHAPES),
  checkpoint: wavCheckpoint,
  keys: WAV_CHECKPOINT_KEYS,
  interval: WAV_CHECKPOINT_INTERVAL,
});

/** Tuning C: slower drops on waves 3 and 4, the boss kill timed. */
const runTunec = makeArcadeRun<WavState, WavCheckpoint>({
  tag: "wavefront",
  game: wavefrontGameFor(WAV_REV_TUNEC),
  checkpoint: wavCheckpoint,
  keys: WAV_CHECKPOINT_KEYS,
  interval: WAV_CHECKPOINT_INTERVAL,
});

/** Taller worlds batch 1 (wavRev 6): the 390 × 730 world. */
const runTall = makeArcadeRun<WavState, WavCheckpoint>({
  tag: "wavefront",
  game: wavefrontGameFor(WAV_REV_TALL),
  checkpoint: wavCheckpoint,
  keys: WAV_CHECKPOINT_KEYS,
  interval: WAV_CHECKPOINT_INTERVAL,
});

/** Scoring targets (wavRev 7): wavRev 6 play on the gentler curve. */
const runTarget = makeArcadeRun<WavState, WavCheckpoint>({
  tag: "wavefront",
  game: wavefrontGameFor(WAV_REV_TARGET),
  checkpoint: wavCheckpoint,
  keys: WAV_CHECKPOINT_KEYS,
  interval: WAV_CHECKPOINT_INTERVAL,
});
const runStrict = makeArcadeRun<WavState, WavCheckpoint>({
  tag: "wavefront",
  game: wavefrontGameFor(WAV_REV_STRICT),
  checkpoint: wavCheckpoint,
  keys: WAV_CHECKPOINT_KEYS,
  interval: WAV_CHECKPOINT_INTERVAL,
});

/** Expansion x200 (wavRev 10): the taller arena, longer waves, power-ups, streaks and boss weak points. */
const runExpand = makeArcadeRun<WavState, WavCheckpoint>({
  tag: "wavefront",
  game: wavefrontGameFor(WAV_REV_EXPAND),
  checkpoint: wavCheckpoint,
  keys: WAV_CHECKPOINT_KEYS,
  interval: WAV_CHECKPOINT_INTERVAL,
});

/** Joe's phone notes (wavRev 11): power-ups from carriers and saucers, no streak, the mothership only after wave 5. */
const runPhone = makeArcadeRun<WavState, WavCheckpoint>({
  tag: "wavefront",
  game: wavefrontGameFor(WAV_REV_PHONE),
  checkpoint: wavCheckpoint,
  keys: WAV_CHECKPOINT_KEYS,
  interval: WAV_CHECKPOINT_INTERVAL,
});

/** The arcade scoring standard (wavRev 12): wavRev 11 play scored in fixed parts that total 200. */
const runStd = makeArcadeRun<WavState, WavCheckpoint>({
  tag: "wavefront",
  game: wavefrontGameFor(WAV_REV_STD),
  checkpoint: wavCheckpoint,
  keys: WAV_CHECKPOINT_KEYS,
  interval: WAV_CHECKPOINT_INTERVAL,
});

/** wavRev 13 (the scoring audit): wavRev 12's play; the life that ends the run is free, lives take at most half the core. */
const runKeep = makeArcadeRun<WavState, WavCheckpoint>({
  tag: "wavefront",
  game: wavefrontGameFor(WAV_REV_KEEP),
  checkpoint: wavCheckpoint,
  keys: WAV_CHECKPOINT_KEYS,
  interval: WAV_CHECKPOINT_INTERVAL,
});

/** wavRev 14 (the Retro overhaul): wavRev 13 plus the charged shot (hold, lift to blast). */
const runCharge = makeArcadeRun<WavState, WavCheckpoint>({
  tag: "wavefront",
  game: wavefrontGameFor(WAV_REV_CHARGE),
  checkpoint: wavCheckpoint,
  keys: WAV_CHECKPOINT_KEYS,
  interval: WAV_CHECKPOINT_INTERVAL,
});

export type WavefrontRun = FlatRun<WavCheckpoint>;

export interface WavefrontResult extends FlatReplay<WavState, WavCheckpoint> {
  wave: number;
  shapesDown: number;
  saucers: number;
  armourHits: number;
  wavesCleared: number;
  lives: number;
  survived: boolean;
  /** wavRev 2 (0 on original rounds): hits on the boss, 1 if destroyed, ships that rammed the player. */
  bossHits: number;
  bossKilled: number;
  rammed: number;
  /** wavRev 10 (0 on older rounds): best hit streak, open-core hits, cannons destroyed, power-ups caught, shield blocks. */
  bestStreak: number;
  weakHits: number;
  cannonsDown: number;
  powerups: number;
  shieldBlocks: number;
}

export const encodeWavefrontRun = run.encode;
export const decodeWavefrontRun = run.decode;

/** wavRev 15 (the Retro overhaul, stage 3): the larger hit cells; one runner per level. */
const runBigByLevel = new Map<string, typeof runCharge>();
function runBigFor(level?: Level | null): typeof runCharge {
  const key = level ?? "normal";
  let r = runBigByLevel.get(key);
  if (!r) {
    r = makeArcadeRun<WavState, WavCheckpoint>({ tag: "wavefront", game: wavefrontGameFor(WAV_REV_BIG, level), checkpoint: wavCheckpoint, keys: WAV_CHECKPOINT_KEYS, interval: WAV_CHECKPOINT_INTERVAL });
    runBigByLevel.set(key, r);
  }
  return r;
}

/** wavRev 16 (the wider formation): one runner per level. */
const runWideByLevel = new Map<string, typeof runCharge>();
function runWideFor(level?: Level | null): typeof runCharge {
  const key = level ?? "normal";
  let r = runWideByLevel.get(key);
  if (!r) {
    r = makeArcadeRun<WavState, WavCheckpoint>({ tag: "wavefront", game: wavefrontGameFor(WAV_REV_WIDE, level), checkpoint: wavCheckpoint, keys: WAV_CHECKPOINT_KEYS, interval: WAV_CHECKPOINT_INTERVAL });
    runWideByLevel.set(key, r);
  }
  return r;
}

/** wavRev 17 (Overcharge, stage 12 O1): one runner per level. */
const runOverchargeByLevel = new Map<string, typeof runCharge>();
function runOverchargeFor(rev: number, level?: Level | null): typeof runCharge {
  const key = rev + ":" + (level ?? "normal");
  let r = runOverchargeByLevel.get(key);
  if (!r) {
    r = makeArcadeRun<WavState, WavCheckpoint>({ tag: "wavefront", game: wavefrontGameFor(rev, level), checkpoint: wavCheckpoint, keys: WAV_CHECKPOINT_KEYS, interval: WAV_CHECKPOINT_INTERVAL });
    runOverchargeByLevel.set(key, r);
  }
  return r;
}

/** The single place a Wavefront score is worked out. */
export function replayWavefrontRun(seed: number, raw: string, rev?: number | null, level?: Level | null): WavefrontResult {
  const result = (rev === WAV_REV_FLEET || rev === WAV_REV_RETRO || rev === WAV_REV_OVERCHARGE ? runOverchargeFor(rev, level) : rev === WAV_REV_WIDE ? runWideFor(level) : rev === WAV_REV_BIG ? runBigFor(level) : rev === WAV_REV_CHARGE ? runCharge : rev === WAV_REV_KEEP ? runKeep : rev === WAV_REV_STD ? runStd : rev === WAV_REV_PHONE ? runPhone : rev === WAV_REV_EXPAND ? runExpand : rev === WAV_REV_STRICT ? runStrict : rev === WAV_REV_TARGET ? runTarget : rev === WAV_REV_TALL ? runTall : rev === WAV_REV_TUNEC ? runTunec : rev === WAV_REV_SHAPES ? runShapes : rev === WAV_REV_BAND ? runBand : rev === WAV_REV ? runV2 : run).replay(seed, raw);
  const s = result.state;
  return {
    ...result,
    wave: s.wave,
    shapesDown: s.shapesDown,
    saucers: s.saucers,
    armourHits: s.armourHits,
    wavesCleared: s.wavesCleared,
    lives: s.lives,
    survived: s.ended !== 2,
    bossHits: s.bossHits ?? 0,
    bossKilled: s.bossKilled ?? 0,
    rammed: s.rammed ?? 0,
    bestStreak: s.bestStreak ?? 0,
    weakHits: s.weakHits ?? 0,
    cannonsDown: s.cannonsDown ?? 0,
    powerups: s.powerups ?? 0,
    shieldBlocks: s.shieldBlocks ?? 0,
  };
}
