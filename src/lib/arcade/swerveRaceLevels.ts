/** Swerve's space race (swerveRev 6): its levels, plain data on its own so the level registry can show them without the course generator. */
/** The stamps the race is flown on: 6 as first built, 7 made readable, 8 with levels that really differ (both 2 Jan 2027; docs/arcade-standard/swerve.md). */
export type SvrRev = 6 | 7 | 8;
export type SvrLevel = "easy" | "normal" | "hard" | "expert";

/** What a level changes: the ship's speed, the gaps, how sharp the bends are and how much stands in the way. The controls never change. */
export interface SvrLevelSettings {
  /** The engine's own top speed (m/s). */
  base: number;
  /** Half a slot's width (cm): the ship is 3.15 m from its middle to a wing tip, 0.5 m on its edge. */
  slot: number;
  /** How sharp the bends are (percent). */
  sharp: number;
  /** Metres between the rocks along the short ways. */
  gap: number;
  /** Clear space round every way (cm from its line to the nearest skin). */
  clear: number;
  /** How far from a way the space stays clear of dust (m). */
  wide: number;
  /** Corners in a switchback. */
  bends: number;
  /** Slots in the needles, ridges in a row. */
  needles: number;
  ridges: number;
  /** A ridge's height over the line (cm). */
  ridge: number;
  /** swerveRev 8: the formations between the launch and the run home (7 on the stamps before). */
  parts?: number;
}

export const SVR_LEVELS: Readonly<Record<SvrLevel, SvrLevelSettings>> = {
  easy: {
    base: 45,
    slot: 380,
    sharp: 88,
    gap: 48,
    clear: 820,
    wide: 40,
    bends: 3,
    needles: 2,
    ridges: 1,
    ridge: 420,
  },
  normal: {
    base: 53,
    slot: 330,
    sharp: 100,
    gap: 40,
    clear: 700,
    wide: 36,
    bends: 4,
    needles: 2,
    ridges: 2,
    ridge: 520,
  },
  hard: {
    base: 58,
    slot: 305,
    sharp: 103,
    gap: 38,
    clear: 650,
    wide: 34,
    bends: 4,
    needles: 3,
    ridges: 2,
    ridge: 580,
  },
  expert: {
    base: 65,
    slot: 285,
    sharp: 110,
    gap: 33,
    clear: 575,
    wide: 32,
    bends: 4,
    needles: 3,
    ridges: 2,
    ridge: 620,
  },
};
/** swerveRev 7's levels (2 Jan 2027): swerveRev 6's courses, flown with a slower engine. What a player earns makes up the difference. */
export const SVR_LEVELS_7: Readonly<Record<SvrLevel, SvrLevelSettings>> = {
  easy: { ...SVR_LEVELS.easy, base: 25 },
  normal: { ...SVR_LEVELS.normal, base: 34 },
  hard: { ...SVR_LEVELS.hard, base: 39 },
  expert: { ...SVR_LEVELS.expert, base: 44 },
};
/**
 * swerveRev 8 (2 Jan 2027): levels that really differ. On swerveRev 7 every course was seven formations, so a harder level's faster engine
 * carried the ship through the thicker rock in the same time. Now a harder level is a longer course as well (`parts`), and Easy is open
 * enough to be the easy one: wider slots, softer bends, more room round the way.
 */
export const SVR_LEVELS_8: Readonly<Record<SvrLevel, SvrLevelSettings>> = {
  easy: { ...SVR_LEVELS_7.easy, parts: 7, base: 33, slot: 430, sharp: 80, gap: 56, clear: 900, wide: 50 },
  normal: { ...SVR_LEVELS_7.normal, parts: 7, base: 39, slot: 345, sharp: 97, gap: 44, clear: 760, wide: 40 },
  hard: { ...SVR_LEVELS_7.hard, parts: 8, base: 43 },
  expert: { ...SVR_LEVELS_7.expert, parts: 9, base: 48, slot: 275, sharp: 114, gap: 29 },
};
export const svrLevels = (rev: SvrRev): Readonly<Record<SvrLevel, SvrLevelSettings>> =>
  rev >= 8 ? SVR_LEVELS_8 : rev >= 7 ? SVR_LEVELS_7 : SVR_LEVELS;
export const svrRevOf = (rev?: number | null): SvrRev => ((rev ?? 6) >= 8 ? 8 : (rev ?? 6) >= 7 ? 7 : 6);
export const svrLevelOf = (level?: string | null): SvrLevel =>
  level === "easy" || level === "hard" || level === "expert" ? level : "normal";
