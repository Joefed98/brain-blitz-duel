/**
 * Grappler's level settings as gameLevels.ts carried them until swingRev 21 (the race, 22 Dec 2026): what swingRev 18 and
 * 19's levels are held to (swing-ladder-check, swing-levels-check). A record: never changed.
 */
export const SWING_V19_LEVEL_SETTINGS: Readonly<Record<string, unknown>> = {
  easy: { reachPx: 250, slidingVines: 5, stallTicks: 200, pterodactyl: false, darkRuns: 0, vineSwing: 100, chase: "none", chasePx: 0, parLaterTicks: 120, courseFullPct: 35, gatesFull: 3, streakFull: 18, parCapTicks: 30, parFullTicks: 900, missKeepsStreak: true },
  hard: { reachPx: 220, slidingVines: 26, stallTicks: 55, pterodactyl: true, darkRuns: 6, vineSwing: 125, chase: "first vine", chasePx: 3.7, parLaterTicks: 6, courseFullPct: 70, gatesFull: 5, streakFull: 19, parCapTicks: 150, parFullTicks: 4400, missKeepsStreak: false },
  expert: { reachPx: 205, slidingVines: 30, stallTicks: 50, pterodactyl: true, darkRuns: 7, vineSwing: 145, chase: "first vine", chasePx: 4.1, parLaterTicks: 0, courseFullPct: 70, gatesFull: 5, streakFull: 19, parCapTicks: 150, parFullTicks: 4100, missKeepsStreak: false },
};
/** The old settings of a level, as gameLevelSettings("swing", level) gave them. */
export const swingV19LevelSettings = <T>(level: string): T | undefined => SWING_V19_LEVEL_SETTINGS[level] as T | undefined;
