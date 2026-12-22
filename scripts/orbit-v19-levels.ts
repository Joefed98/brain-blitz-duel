/**
 * Orbit's level settings as gameLevels.ts carried them until orbitRev 20 (22 Dec 2026): what orbitRev 16's fuel banks were
 * built from (scripts/orbit-fuel-bank.ts) and what orbitRev 17 to 19's ladder courses and lines are held to
 * (orbit-ladder-check, orbit-levels-check). A record: never changed.
 */
export const ORBIT_V19_LEVEL_SETTINGS: Readonly<Record<string, unknown>> = {
  easy: { tank: 240, checkpoints: "auto", latMin: 30, latMax: 150, liftMin: 130, liftSpan: 70, window: 4, holesFrom: 25, beltsFrom: 25, belts: "none", minWindow: 4, lines: { speedFullLeft: 2025, dustFull: 22, slingsFull: 3, fieldsFull: 3, perfectFull: 16 } },
  hard: { tank: 140, checkpoints: "one", latMin: 110, latMax: 270, liftMin: 170, liftSpan: 80, window: 3, holesFrom: 15, beltsFrom: 25, belts: { from: 2, every: 4 }, minWindow: 3, lines: { speedFullLeft: 102, dustFull: 22, slingsFull: 3, fieldsFull: 2, perfectFull: 5 } },
  expert: { tank: 120, checkpoints: "none", latMin: 140, latMax: 300, liftMin: 190, liftSpan: 80, window: 2, holesFrom: 11, beltsFrom: 21, belts: { from: 1, every: 3 }, minWindow: 3, lines: { speedFullLeft: 102, dustFull: 22, slingsFull: 3, fieldsFull: 3, perfectFull: 6 } },
};
/** The old settings of a level, as gameLevelSettings("orbit", level) gave them. */
export const orbitV19LevelSettings = <T>(level: string): T | undefined => ORBIT_V19_LEVEL_SETTINGS[level] as T | undefined;
