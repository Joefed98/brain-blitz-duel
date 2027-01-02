/**
 * Bastion round plumbing: the server replays with the STORED seed (and revision) and keeps its own score.
 *
 * Unstamped puzzles are the original Bastion (the shapes turret, src/lib/arcade/bastion.ts) and replay exactly as
 * before through `replayBastionRun`; `bastionRev 2` (1 Nov 2026) is the tank-defence shooter
 * (src/lib/arcade/bastionTank.ts) through `replayBastionTankRun`; `bastionRev 3` (3 Nov 2026, Iron Wall: eased waves 4–5,
 * a wider green zone, the drones) through the same call with the stored stamp; `bastionRev 8` (22 Dec 2026, River Valley)
 * is its own sim (src/lib/arcade/bastionValley.ts) through `replayBastionValleyRun`.
 */

import {
  basCheckpoint,
  basDestroyed,
  bastionGame,
  BAS_CHECKPOINT_INTERVAL,
  BAS_CHECKPOINT_KEYS,
  type BasCheckpoint,
  type BasState,
} from "@/lib/arcade/bastion";
import {
  bastionLadderGames,
  bastionOcGames,
  bastionBigGames,
  BASTION_REV_BIG,
  BASTION_REV_OC,
  bastionLadderLevelOf,
  bastionLevelGames,
  bastionLevelOf,
  bastionPlanOf,
  bastionStdParts,
  bastionTankCheckpoint,
  bastionIronGame,
  bastionTankGame,
  BASTION_REV_LADDER,
  BASTION_REV_LEVELS,
  BASTION_REV_TANK,
  BT2_CHECKPOINT_INTERVAL,
  BT2_CHECKPOINT_KEYS,
  type BastionTankState,
  type Bt2Checkpoint,
} from "@/lib/arcade/bastionTank";
import {
  bastionArmourGames,
  bastionPartsGames,
  bastionValleyGames,
  valleyArmour,
  valleyCheckpoint,
  valleyParts,
  valleyTankCount,
  valleyWave,
  BASTION_REV_ARMOUR,
  BASTION_REV_PARTS,
  BASTION_REV_VALLEY,
  VALLEY_CHECKPOINT_INTERVAL,
  VALLEY_CHECKPOINT_KEYS,
  type ValleyCheckpoint,
  type ValleyState,
} from "@/lib/arcade/bastionValley";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatRun, type FlatReplay } from "./arcadeRun";

const run = makeArcadeRun<BasState, BasCheckpoint>({
  tag: "bastion",
  game: bastionGame,
  checkpoint: basCheckpoint,
  keys: BAS_CHECKPOINT_KEYS,
  interval: BAS_CHECKPOINT_INTERVAL,
});

const tankRun = makeArcadeRun<BastionTankState, Bt2Checkpoint>({
  tag: "bastion",
  game: bastionTankGame,
  checkpoint: bastionTankCheckpoint,
  keys: BT2_CHECKPOINT_KEYS,
  interval: BT2_CHECKPOINT_INTERVAL,
});

const ironRun = makeArcadeRun<BastionTankState, Bt2Checkpoint>({
  tag: "bastion",
  game: bastionIronGame,
  checkpoint: bastionTankCheckpoint,
  keys: BT2_CHECKPOINT_KEYS,
  interval: BT2_CHECKPOINT_INTERVAL,
});

/** bastionRev 4's replays, one a level (the difficulty levels, 15 Nov 2026; Expert is a bastionRev 3 deal). */
const levelRuns = {
  easy: makeArcadeRun<BastionTankState, Bt2Checkpoint>({ tag: "bastion", game: bastionLevelGames.easy, checkpoint: bastionTankCheckpoint, keys: BT2_CHECKPOINT_KEYS, interval: BT2_CHECKPOINT_INTERVAL }),
  normal: makeArcadeRun<BastionTankState, Bt2Checkpoint>({ tag: "bastion", game: bastionLevelGames.normal, checkpoint: bastionTankCheckpoint, keys: BT2_CHECKPOINT_KEYS, interval: BT2_CHECKPOINT_INTERVAL }),
  hard: makeArcadeRun<BastionTankState, Bt2Checkpoint>({ tag: "bastion", game: bastionLevelGames.hard, checkpoint: bastionTankCheckpoint, keys: BT2_CHECKPOINT_KEYS, interval: BT2_CHECKPOINT_INTERVAL }),
};

/** bastionRev 5's replays, one a level (D5's ladder, 23 Nov 2026; every level, Expert included, is bastionRev 5). */
/** bastionRev 6's runs, one a level (Overcharge, stage 12 O3). */
const ocRuns = {
  easy: makeArcadeRun<BastionTankState, Bt2Checkpoint>({ tag: "bastion", game: bastionOcGames.easy, checkpoint: bastionTankCheckpoint, keys: BT2_CHECKPOINT_KEYS, interval: BT2_CHECKPOINT_INTERVAL }),
  normal: makeArcadeRun<BastionTankState, Bt2Checkpoint>({ tag: "bastion", game: bastionOcGames.normal, checkpoint: bastionTankCheckpoint, keys: BT2_CHECKPOINT_KEYS, interval: BT2_CHECKPOINT_INTERVAL }),
  hard: makeArcadeRun<BastionTankState, Bt2Checkpoint>({ tag: "bastion", game: bastionOcGames.hard, checkpoint: bastionTankCheckpoint, keys: BT2_CHECKPOINT_KEYS, interval: BT2_CHECKPOINT_INTERVAL }),
  expert: makeArcadeRun<BastionTankState, Bt2Checkpoint>({ tag: "bastion", game: bastionOcGames.expert, checkpoint: bastionTankCheckpoint, keys: BT2_CHECKPOINT_KEYS, interval: BT2_CHECKPOINT_INTERVAL }),
};
/** bastionRev 7: bastionRev 6's runs with the far tanks larger. */
const bigRuns = {
  easy: makeArcadeRun<BastionTankState, Bt2Checkpoint>({ tag: "bastion", game: bastionBigGames.easy, checkpoint: bastionTankCheckpoint, keys: BT2_CHECKPOINT_KEYS, interval: BT2_CHECKPOINT_INTERVAL }),
  normal: makeArcadeRun<BastionTankState, Bt2Checkpoint>({ tag: "bastion", game: bastionBigGames.normal, checkpoint: bastionTankCheckpoint, keys: BT2_CHECKPOINT_KEYS, interval: BT2_CHECKPOINT_INTERVAL }),
  hard: makeArcadeRun<BastionTankState, Bt2Checkpoint>({ tag: "bastion", game: bastionBigGames.hard, checkpoint: bastionTankCheckpoint, keys: BT2_CHECKPOINT_KEYS, interval: BT2_CHECKPOINT_INTERVAL }),
  expert: makeArcadeRun<BastionTankState, Bt2Checkpoint>({ tag: "bastion", game: bastionBigGames.expert, checkpoint: bastionTankCheckpoint, keys: BT2_CHECKPOINT_KEYS, interval: BT2_CHECKPOINT_INTERVAL }),
};
const ladderRuns = {
  easy: makeArcadeRun<BastionTankState, Bt2Checkpoint>({ tag: "bastion", game: bastionLadderGames.easy, checkpoint: bastionTankCheckpoint, keys: BT2_CHECKPOINT_KEYS, interval: BT2_CHECKPOINT_INTERVAL }),
  normal: makeArcadeRun<BastionTankState, Bt2Checkpoint>({ tag: "bastion", game: bastionLadderGames.normal, checkpoint: bastionTankCheckpoint, keys: BT2_CHECKPOINT_KEYS, interval: BT2_CHECKPOINT_INTERVAL }),
  hard: makeArcadeRun<BastionTankState, Bt2Checkpoint>({ tag: "bastion", game: bastionLadderGames.hard, checkpoint: bastionTankCheckpoint, keys: BT2_CHECKPOINT_KEYS, interval: BT2_CHECKPOINT_INTERVAL }),
  expert: makeArcadeRun<BastionTankState, Bt2Checkpoint>({ tag: "bastion", game: bastionLadderGames.expert, checkpoint: bastionTankCheckpoint, keys: BT2_CHECKPOINT_KEYS, interval: BT2_CHECKPOINT_INTERVAL }),
};

export type BastionRun = FlatRun<BasCheckpoint>;

export interface BastionResult extends FlatReplay<BasState, BasCheckpoint> {
  destroyed: number;
  health: number;
  survived: boolean;
}

export const encodeBastionRun = run.encode;
export const decodeBastionRun = run.decode;

/** The single place an original (unstamped) Bastion score is worked out. */
export function replayBastionRun(seed: number, raw: string): BastionResult {
  const result = run.replay(seed, raw);
  const s = result.state;
  return { ...result, destroyed: basDestroyed(s), health: s.health, survived: s.ended !== 2 };
}

/* ------------------------------------------------------------ bastionRev 2 */

export interface BastionTankResult extends FlatReplay<BastionTankState, Bt2Checkpoint> {
  /** Hit points destroyed, tanks destroyed, weak-spot hits, fast reloads, jams, shots, hits and the base left. */
  destroyedHp: number;
  kills: number;
  weak: number;
  fast: number;
  jams: number;
  shots: number;
  hits: number;
  base: number;
  /** Drones shot down (bastionRev 3; 0 on rev 2). */
  drones: number;
  /** The wave reached (1–5) and whether the base fell. */
  wave: number;
  fell: boolean;
  std: true;
  parts: StdPart[];
}

export const encodeBastionTankRun = tankRun.encode;
export const decodeBastionTankRun = tankRun.decode;

/* ------------------------------------------------------------ bastionRev 8 */

const valleyRun = (level: keyof typeof bastionValleyGames, games = bastionValleyGames) => makeArcadeRun<ValleyState, ValleyCheckpoint>({ tag: "bastion", game: games[level], checkpoint: valleyCheckpoint, keys: VALLEY_CHECKPOINT_KEYS, interval: VALLEY_CHECKPOINT_INTERVAL });
/** bastionRev 8's runs, one a level (River Valley, 22 Dec 2026). */
const valleyRuns = { easy: valleyRun("easy"), normal: valleyRun("normal"), hard: valleyRun("hard"), expert: valleyRun("expert") };
/** bastionRev 9's. */
const partsRuns = { easy: valleyRun("easy", bastionPartsGames), normal: valleyRun("normal", bastionPartsGames), hard: valleyRun("hard", bastionPartsGames), expert: valleyRun("expert", bastionPartsGames) };
/** bastionRev 10's. */
const armourRuns = { easy: valleyRun("easy", bastionArmourGames), normal: valleyRun("normal", bastionArmourGames), hard: valleyRun("hard", bastionArmourGames), expert: valleyRun("expert", bastionArmourGames) };

export interface BastionValleyResult extends FlatReplay<ValleyState, ValleyCheckpoint> {
  destroyedHp: number;
  armour: number;
  kills: number;
  tanks: number;
  /** Tracks cut, turrets knocked out, fast reloads, shots and hits. */
  cut: number;
  silenced: number;
  fast: number;
  shots: number;
  hits: number;
  /** The base's health left (0–100) and whether it fell. */
  health: number;
  fell: boolean;
  /** The wave reached (1–5). */
  wave: number;
  std: true;
  parts: StdPart[];
}

export const encodeBastionValleyRun = valleyRuns.normal.encode;
export const decodeBastionValleyRun = valleyRuns.normal.decode;

/** Is this puzzle the River Valley defence (bastionRev 8)? Ask before `isBastionTank`. */
export function isBastionValley(rev?: number | null): boolean {
  return (rev ?? 1) >= BASTION_REV_VALLEY;
}

/** The single place a bastionRev 8 score is worked out (`level` the stored puzzle's; none is Normal). */
export function replayBastionValleyRun(seed: number, raw: string, level?: unknown, rev?: number | null): BastionValleyResult {
  const result = ((rev ?? 0) >= BASTION_REV_ARMOUR ? armourRuns : (rev ?? 0) >= BASTION_REV_PARTS ? partsRuns : valleyRuns)[bastionLadderLevelOf(level)].replay(seed, raw);
  const s = result.state;
  return {
    ...result,
    destroyedHp: s.destroyedHp,
    armour: valleyArmour(s.lvl, s.rev),
    kills: s.kills,
    tanks: valleyTankCount(s.lvl, s.rev),
    cut: s.cut,
    silenced: s.silenced,
    fast: s.fast,
    shots: s.shots,
    hits: s.hits,
    health: s.health,
    fell: s.ended === 2,
    wave: valleyWave(s) + 1,
    std: true,
    parts: valleyParts(s),
  };
}

/** Is this puzzle the tank game (bastionRev 2)? */
export function isBastionTank(rev?: number | null): boolean {
  return (rev ?? 1) >= BASTION_REV_TANK;
}

/**
 * The single place a bastionRev 2, 3, 4 or 5 score is worked out (`rev` the stored stamp, rev 2 when absent; `level` the
 * stored puzzle's level, read only on rev 4 and 5: absent is Normal; rev 4 reads anything but easy / hard as Normal).
 */
export function replayBastionTankRun(seed: number, raw: string, rev?: number | null, level?: unknown): BastionTankResult {
  const r = rev ?? BASTION_REV_TANK;
  const result = (r >= BASTION_REV_BIG ? bigRuns[bastionLadderLevelOf(level)] : r >= BASTION_REV_OC ? ocRuns[bastionLadderLevelOf(level)] : r >= BASTION_REV_LADDER ? ladderRuns[bastionLadderLevelOf(level)] : r >= BASTION_REV_LEVELS ? levelRuns[bastionLevelOf(level)] : r >= BASTION_REV_TANK + 1 ? ironRun : tankRun).replay(seed, raw);
  const s = result.state;
  return {
    ...result,
    destroyedHp: s.destroyedHp,
    kills: s.kills,
    weak: s.weak,
    fast: s.fast,
    jams: s.jams,
    shots: s.shots,
    hits: s.hits,
    base: s.base,
    drones: s.drones ?? 0,
    wave: waveOf(s),
    fell: s.ended === 2,
    std: true,
    parts: bastionStdParts(s) ?? [],
  };
}

/** The wave reached (1-based): the wave of the last tank that rolled on. */
function waveOf(s: BastionTankState): number {
  return s.nextSpawn === 0 ? 1 : (bastionPlanOf(s)[s.nextSpawn - 1]?.wave ?? 0) + 1;
}
