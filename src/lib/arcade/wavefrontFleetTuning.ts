/**
 * Wavefront wavRev 19 (docs/gameplay/games/wavefront.md): every Trial number, in one place, for Joe's tuning. Plain data
 * only (no imports from the sim). Times are ticks (60 a second), distances px. Changing a number changes what the seeds
 * play like, so re-run `bun scripts/wavefront19-deal.ts` afterwards; once rooms have dealt the stamp, a change needs the
 * next one.
 */
import type { Level } from "@/lib/levels/levels";

export interface FleetLevel {
  lives: number;
  /** Ticks between a wave's plain shots, and between its telegraphed attacks. */
  shotEvery: number;
  attackEvery: number;
  /** How long an attack is shown before it comes. */
  warnTicks: number;
  /** Enemy bolts: 1/256 px a tick. A barricade falls at `barricadePct` of it. */
  boltFp: number;
  /** The gap a barricade leaves, px. */
  gapPx: number;
  /** Ticks between the formation's steps when it is full, and how far it drops at a wall. */
  stepTicks: number;
  dropPx: number;
  /** A leader's hits. */
  leaderHp: number;
  /** The gunship: each cannon, its core. The mothership: each generator, each weapon, its core. */
  cannonHp: number;
  midCoreHp: number;
  generatorHp: number;
  weaponHp: number;
  coreHp: number;
  /** Ships a saucer brings. */
  reinforce: number;
  /** Seconds in which the mothership must fall for the full speed points. */
  parSeconds: number;
}

export const FLEET_LEVELS: Readonly<Record<Level, FleetLevel>> = {
  easy: { lives: 4, shotEvery: 78, attackEvery: 190, warnTicks: 54, boltFp: 1100, gapPx: 150, stepTicks: 26, dropPx: 16, leaderHp: 2, cannonHp: 3, midCoreHp: 6, generatorHp: 3, weaponHp: 2, coreHp: 10, reinforce: 2, parSeconds: 66 },
  normal: { lives: 3, shotEvery: 60, attackEvery: 150, warnTicks: 45, boltFp: 1300, gapPx: 130, stepTicks: 22, dropPx: 20, leaderHp: 3, cannonHp: 4, midCoreHp: 8, generatorHp: 4, weaponHp: 3, coreHp: 14, reinforce: 2, parSeconds: 70 },
  hard: { lives: 3, shotEvery: 48, attackEvery: 124, warnTicks: 40, boltFp: 1450, gapPx: 118, stepTicks: 20, dropPx: 22, leaderHp: 3, cannonHp: 5, midCoreHp: 9, generatorHp: 5, weaponHp: 4, coreHp: 16, reinforce: 3, parSeconds: 74 },
  expert: { lives: 2, shotEvery: 40, attackEvery: 104, warnTicks: 36, boltFp: 1600, gapPx: 108, stepTicks: 18, dropPx: 24, leaderHp: 4, cannonHp: 5, midCoreHp: 10, generatorHp: 5, weaponHp: 4, coreHp: 18, reinforce: 3, parSeconds: 76 },
};

export const FLEET_TUNING = {
  runSeconds: 90,
  /** The ship's own fire: a bolt every so many ticks, at most so many in flight, 1/256 px a tick. */
  fireEvery: 10,
  maxBolts: 4,
  boltSpeedFp: 11 * 256,
  /** The heavy blast: held this long, passes this many ordinary enemies, and hits a component this hard. */
  chargeTicks: 60,
  heavyPierce: 3,
  heavyDamage: 3,
  /** The deflecting pulse a full charge releases: how long, and how far beyond the ship on every side. */
  deflectTicks: 12,
  deflectPx: 16,
  deflectDamage: 2,
  /** Protection after losing a life. */
  protectTicks: 90,
  /** A wave (or boss) flies in over this long: nothing fires, nothing marches. */
  enterTicks: 72,
  /** At most this many enemy bolts at once. */
  maxReds: 26,
  barricadePct: 62,
  /** Bolts of a barricade are this far apart. */
  barricadeStep: 26,
  /** An aimed volley's three bolts: sideways speed of the outer two, 1/256 px a tick. */
  volleyFanFp: 220,
  diveTicks: 150,
  returnTicks: 90,
  /** A pincer's two dives aim this far either side of the ship. */
  pincerPx: 70,
  /** Plain shots come this much sooner (per cent) while the leader of faster fire stands. */
  fastPct: 60,
  /** The saucer: when it comes after a wave starts, its speed, and where along the screen (px travelled) it deploys. */
  saucerFrom: 150,
  saucerSpread: 90,
  saucerSpeedPx: 2,
  saucerDeployPx: 270,
  spreadVolleys: 8,
  /** Protection after the shield takes a hit. */
  shieldTicks: 30,
  /** The gunship's core opens for `open` of every `period` ticks. */
  corePeriod: 120,
  coreOpen: 70,
  /** Ships each leader leads (one leader in a wave, two in the last). */
  linkedOne: 7,
  linkedTwo: 5,
  /** Ships in a coordinated dive while its leader stands. */
  diveGroup: 3,
  /** Attacks come at this per cent of attackEvery in waves four and five, where the threats combine. */
  combinePct: 78,
  /** The gunship slides a px a tick; the mothership a px every so many. */
  mothershipStep: 3,
  /** Boss attacks come this often, per cent of the level's attackEvery. */
  bossAttackPct: 62,
} as const;

/**
 * The five waves' formations, several a wave; the seed picks one and may mirror it. F a ship, L a leader, . empty. The
 * column under a leader is always open, and its reinforcements fill it.
 */
export const FLEET_FORMS: readonly (readonly (readonly string[])[])[] = [
  [
    ["FFLFFF", "FF.FFF", "FF.FF."],
    ["FLFFFF", "F.FFFF", "F.FFF."],
    [".FFLFF", "FFF.FF", "FFF.FF"],
  ],
  [
    ["FFFLFF", "FFF.FF", "FF..FF", ".F..F."],
    ["LFFFFF", ".FFFFF", ".FF.FF", ".F...F"],
    ["FFLFFF", ".F.FFF", "FF.FF.", ".F.F.F"],
  ],
  [
    ["FFLFFF", "FF.FFF", "FF.FFF", ".F.FF."],
    ["FFFFLF", "FFFF.F", ".FFF.F", "FFF..F"],
    ["FLFFFF", "F.F.FF", "F.FFFF", "F.FFF."],
  ],
  [
    ["FLFFFF", "F.FFFF", "F.FFFF", "F.FFFF"],
    ["FFFLFF", "FFF.FF", "FFF.FF", "FFF.FF"],
    ["FFFFFL", "FFFFF.", "FFFFF.", "FFFFF."],
  ],
  [
    ["FLFFLF", "F.FF.F", "F.FF.F", "F.FF.F", "..FF.."],
    ["LFFFFL", ".FFFF.", ".FFFF.", ".FFFF."],
    ["FFLLFF", "FF..FF", "FF..FF", "FF..FF", "F....F"],
  ],
];
/** The columns and rows a formation stands on. */
export const FLEET_PITCH_X = 54;
export const FLEET_PITCH_Y = 54;
export const FLEET_TOP = 128;
