/**
 * Flail's and Swallow the Sun's levels as plain data (flailRev 1, swallowRev 1; docs/arcade-standard/flail.md and swallow.md
 * "Levels"), for the Games page and the lever pictures, so neither loads a sim. A mirror of FLAIL_LEVELS and SWALLOW_LEVELS:
 * flail-check and swallow-check prove they agree, field for field.
 */
export interface FlailLevelPlain {
  /** Enemy speed ×1/100, and the speed the ball burns at (1/256 px a tick). */
  speed: number;
  burn: number;
  /** Whole turns the ball may go round one way before it is cold, and how hard the ships rush in when it is slow, ×1/100. */
  turns: number;
  rush: number;
  shields: number;
  bossHp: number;
  /** 1 when your own burning ball costs a shield. */
  ownBall: 0 | 1;
  /** 1 when the boss carries a turning plate. */
  bossPlate: 0 | 1;
  /** How many of each the six waves hold. */
  armour: number;
  guards: number;
  chargers: number;
  twins: number;
  mines: number;
}
/** The swung ball (flailRev 1 and 2). */
export const FLAIL_LEVELS_PLAIN: Readonly<Record<"easy" | "hard" | "expert", FlailLevelPlain>> = {
  easy: { speed: 66, burn: 2048, turns: 6, rush: 90, shields: 5, bossHp: 3, ownBall: 0, bossPlate: 0, armour: 4, guards: 0, chargers: 0, twins: 0, mines: 4 },
  hard: { speed: 98, burn: 2624, turns: 3, rush: 120, shields: 4, bossHp: 4, ownBall: 1, bossPlate: 1, armour: 2, guards: 3, chargers: 6, twins: 0, mines: 4 },
  expert: { speed: 108, burn: 2816, turns: 3, rush: 130, shields: 4, bossHp: 5, ownBall: 1, bossPlate: 1, armour: 2, guards: 3, chargers: 4, twins: 6, mines: 4 },
};
/** Normal, as rooms deal it (the picture's yardstick). */
export const FLAIL_NORMAL_PLAIN: FlailLevelPlain = { speed: 86, burn: 2432, turns: 4, rush: 105, shields: 4, bossHp: 5, ownBall: 1, bossPlate: 0, armour: 8, guards: 0, chargers: 0, twins: 0, mines: 4 };

/** Flail on the thrown ball (flailRev 3), as practice and rooms deal it: what the level's picture and the Games page read. */
export interface FlailThrowPlain {
  /** How fast a formation comes on, a full-speed throw (1/256 px a tick), how far a throw bends to the best cut and how fast formations turn (65536 a turn). */
  creep: number;
  full: number;
  help: number;
  turn: number;
  shields: number;
  bossHp: number;
  /** Armoured ships in the six waves. */
  armour: number;
  mines: 0 | 1;
  chargers: 0 | 1;
}
export const FLAIL_THROW_PLAIN: Readonly<Record<"easy" | "hard" | "expert", FlailThrowPlain>> = {
  easy: { creep: 41, full: 3072, help: 2503, turn: 0, shields: 5, bossHp: 2, armour: 2, mines: 0, chargers: 0 },
  hard: { creep: 84, full: 3584, help: 1043, turn: 52, shields: 4, bossHp: 5, armour: 7, mines: 1, chargers: 0 },
  expert: { creep: 97, full: 3840, help: 626, turn: 83, shields: 4, bossHp: 6, armour: 9, mines: 1, chargers: 1 },
};
export const FLAIL_THROW_NORMAL_PLAIN: FlailThrowPlain = { creep: 61, full: 3328, help: 1669, turn: 21, shields: 4, bossHp: 4, armour: 4, mines: 0, chargers: 0 };

export interface SwallowLevelPlain {
  /** How wide the skim is, ×1/1000 of your own radius; how fast it peels; how much bigger the big worlds are, ×1/100. */
  band: number;
  strip: number;
  ladder: number;
  /** World speed ×1/100, and what a bump leaves you, ×1/1000. */
  move: number;
  tear: number;
  sun: number;
  fade: number;
  /** Big worlds that swing round each other in pairs, and 1 when the sun throws flares. */
  pairs: number;
  flares: 0 | 1;
}
export const SWALLOW_LEVELS_PLAIN: Readonly<Record<"easy" | "hard" | "expert", SwallowLevelPlain>> = {
  easy: { band: 700, strip: 700, ladder: 130, move: 60, tear: 640, sun: 112, fade: 400, pairs: 0, flares: 0 },
  hard: { band: 450, strip: 950, ladder: 103, move: 120, tear: 480, sun: 150, fade: 800, pairs: 2, flares: 0 },
  expert: { band: 430, strip: 1000, ladder: 104, move: 130, tear: 600, sun: 154, fade: 600, pairs: 3, flares: 1 },
};
export const SWALLOW_NORMAL_PLAIN: SwallowLevelPlain = { band: 480, strip: 950, ladder: 103, move: 105, tear: 520, sun: 150, fade: 800, pairs: 0, flares: 0 };
