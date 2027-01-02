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
  /** wavRev 20: what the last stages reach; each stage between is part of the way there (`FLEET_BUILD`). */
  late?: Partial<Record<"shotEvery" | "attackEvery" | "warnTicks" | "boltFp" | "gapPx" | "stepTicks", number>>;
}

export const FLEET_LEVELS: Readonly<Record<Level, FleetLevel>> = {
  easy: { lives: 4, shotEvery: 78, attackEvery: 190, warnTicks: 54, boltFp: 1100, gapPx: 150, stepTicks: 26, dropPx: 16, leaderHp: 2, cannonHp: 3, midCoreHp: 6, generatorHp: 3, weaponHp: 2, coreHp: 10, reinforce: 2, parSeconds: 66 },
  normal: { lives: 3, shotEvery: 60, attackEvery: 150, warnTicks: 45, boltFp: 1300, gapPx: 130, stepTicks: 22, dropPx: 20, leaderHp: 3, cannonHp: 4, midCoreHp: 8, generatorHp: 4, weaponHp: 3, coreHp: 14, reinforce: 2, parSeconds: 70 },
  hard: { lives: 3, shotEvery: 48, attackEvery: 124, warnTicks: 40, boltFp: 1450, gapPx: 118, stepTicks: 20, dropPx: 22, leaderHp: 3, cannonHp: 5, midCoreHp: 9, generatorHp: 5, weaponHp: 4, coreHp: 16, reinforce: 3, parSeconds: 74 },
  expert: { lives: 2, shotEvery: 40, attackEvery: 104, warnTicks: 36, boltFp: 1600, gapPx: 108, stepTicks: 18, dropPx: 24, leaderHp: 4, cannonHp: 5, midCoreHp: 10, generatorHp: 5, weaponHp: 4, coreHp: 18, reinforce: 3, parSeconds: 76 },
};

/**
 * wavRev 20 (2 Jan 2027, the difficulty pass): the same levers, but a run builds. A wave starts from the level's own row and
 * moves towards its `late` figures, all the way there for wave five and the mothership.
 */
export const FLEET20_LEVELS: Readonly<Record<Level, FleetLevel>> = {
  easy: { lives: 4, shotEvery: 185, attackEvery: 400, warnTicks: 66, boltFp: 950, gapPx: 155, stepTicks: 24, dropPx: 9, leaderHp: 2, cannonHp: 3, midCoreHp: 6, generatorHp: 3, weaponHp: 2, coreHp: 8, reinforce: 2, parSeconds: 54, late: { shotEvery: 24, attackEvery: 98, warnTicks: 44, boltFp: 2600, gapPx: 112 } },
  normal: { lives: 3, shotEvery: 170, attackEvery: 350, warnTicks: 66, boltFp: 950, gapPx: 155, stepTicks: 24, dropPx: 9, leaderHp: 2, cannonHp: 4, midCoreHp: 6, generatorHp: 3, weaponHp: 2, coreHp: 8, reinforce: 2, parSeconds: 54, late: { shotEvery: 14, attackEvery: 140, warnTicks: 42, boltFp: 2500, gapPx: 108 } },
  hard: { lives: 3, shotEvery: 130, attackEvery: 280, warnTicks: 58, boltFp: 1300, gapPx: 155, stepTicks: 24, dropPx: 9, leaderHp: 2, cannonHp: 5, midCoreHp: 6, generatorHp: 3, weaponHp: 2, coreHp: 8, reinforce: 3, parSeconds: 54, late: { shotEvery: 18, attackEvery: 105, warnTicks: 38, boltFp: 3000, gapPx: 104 } },
  expert: { lives: 3, shotEvery: 60, attackEvery: 240, warnTicks: 50, boltFp: 900, gapPx: 155, stepTicks: 20, dropPx: 12, leaderHp: 2, cannonHp: 5, midCoreHp: 8, generatorHp: 3, weaponHp: 2, coreHp: 12, reinforce: 3, parSeconds: 56, late: { shotEvery: 18, attackEvery: 102, warnTicks: 38, boltFp: 3000, gapPx: 104 } },
};
/** How far each stage is from the level's start to its `late` figures, per cent: waves one to three, the gunship, waves four and five, the mothership. */
export const FLEET_BUILD = [0, 15, 35, 50, 75, 100, 100] as const;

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

/**
 * What the sim hits and where it stands, px: each ship's own box, the formation's spacing and the mothership. wavRev 20's are
 * the signed December 2026 picture's (docs/design/signed-dec-2026/wavefront), each drawn within 2 px of its box.
 */
export interface FleetBody {
  shipW: number;
  shipH: number;
  /** Half the width and height of a plain ship, a leader, a ship in its plate, and a diver. */
  plain: readonly [number, number];
  lead: readonly [number, number];
  plated: readonly [number, number];
  diver: readonly [number, number];
  pitch: number;
  top: number;
  /** The room a formation leaves at the walls, and how far inside (or outside) them the mothership turns. */
  edge: number;
  motherEdge: number;
  motherW: number;
  motherH: number;
  /** The mothership's parts from its left edge: generators, outer weapons, inner weapons; and the widths of each and the core. */
  motherParts: readonly [number, number, number];
  partWidths: readonly [number, number, number];
  /** Its escorts: from its left edge, from the top, and each one's place. */
  escortX: number;
  escortY: number;
  escorts: readonly (readonly [number, number])[];
  forms: readonly (readonly (readonly string[])[])[];
}
export const FLEET_BODY_19: FleetBody = {
  shipW: 52, shipH: 40, plain: [22, 22], lead: [22, 22], plated: [22, 22], diver: [22, 22], pitch: FLEET_PITCH_X, top: FLEET_TOP, edge: 16, motherEdge: 12,
  motherW: 334, motherH: 114, motherParts: [96, 24, 134], partWidths: [30, 26, 34], escortX: 53, escortY: 224,
  escorts: [[0, 0], [54, 0], [146, 0], [200, 0], [27, 54], [173, 54]], forms: FLEET_FORMS,
};
/** wavRev 20's formations: a leader is as wide as it was signed, so the places either side of it stay open too. */
const FLEET20_FORMS: FleetBody["forms"] = [
  [
    ["F.L.FF", "FF.FFF", "FF.FF."],
    [".L.FFF", "F.FFFF", "F.FFF."],
    ["FF.L.F", "FFF.FF", ".FF.FF"],
  ],
  [
    ["FF.L.F", "FFF.FF", "FF..FF", ".F..F."],
    [".L.FFF", "F.FFFF", "F.FF.F", "F.F..F"],
    ["F.L.FF", "FF.FFF", "FF.FF.", ".F.F.F"],
  ],
  [
    ["F.L.FF", "FF.FFF", "FF.FFF", ".F.FF."],
    ["FF.L.F", "FFF.FF", ".FF.FF", "FFF..F"],
    [".L.FFF", "F.FFFF", "F.FFFF", "F.FFF."],
  ],
  [
    [".L.FFF", "F.FFFF", "F.FFFF", "F.FFFF"],
    ["FF.L.F", "FFF.FF", "FFF.FF", "FFF.FF"],
    ["F.L.FF", "FF.FFF", "FF.FFF", "FF.FFF"],
  ],
  [
    [".L..L.", "F.FF.F", "F.FF.F", "F.FF.F", "..FF.."],
    [".L.L.F", "F.F.FF", "F.F.FF", "F.F.FF"],
    [".L..L.", "F.FF.F", "F.FF.F", "F.FF.F", "F....F"],
  ],
];
export const FLEET_BODY_20: FleetBody = {
  shipW: 64, shipH: 48, plain: [22, 22], lead: [41, 34], plated: [26, 22], diver: [18, 30], pitch: 62, top: 104, edge: 4, motherEdge: -8,
  motherW: 390, motherH: 148, motherParts: [112, 28, 156], partWidths: [34, 30, 40], escortX: 55, escortY: 246,
  escorts: [[0, 0], [62, 0], [190, 0], [252, 0], [31, 62], [221, 62]], forms: FLEET20_FORMS,
};
