/**
 * Hundred Metres' four levels (Dec 2026, sprintRev 1, the first half): plain data, one row a level. Not yet in
 * GAME_LEVELS (src/lib/levels/gameLevels.ts): the second half lists them there and the deal stamps `level` off Normal.
 * Every figure is a starting point; nothing here was tuned toward a target (the kit players' figures are in
 * docs/hundred-metres-dec-2026.md).
 *
 * The deal copies its level's numbers into the stored puzzle (sprint.server.ts), so the replay reads the stored copy and
 * a later retune never changes a stored race.
 */

export type SprintLevelName = "easy" | "normal" | "hard" | "expert";
export const SPRINT_LEVEL_NAMES: readonly SprintLevelName[] = ["easy", "normal", "hard", "expert"];

export interface SprintLevel {
  name: SprintLevelName;
  /** Hurdles in the race (Easy: every other one of the ten). */
  hurdles: number;
  /** Seeded wobble of each hurdle's place, ± mm (Expert's uneven spacing). */
  hurdleJitterMm: number;
  /** A clean jump takes off between this far before the hurdle… */
  zoneFarMm: number;
  /** …and this far before it (closer is too late). */
  zoneNearMm: number;
  /** A step's gap may differ from the step before's by at most this share (per cent) before the runner stumbles. */
  rhythmTolPct: number;
  /** Speed points are full for a race time this fast… */
  speedFullMs: number;
  /** …and nothing at this slow. */
  speedZeroMs: number;
}

export const SPRINT_LEVELS: Readonly<Record<SprintLevelName, SprintLevel>> = {
  easy: { name: "easy", hurdles: 5, hurdleJitterMm: 0, zoneFarMm: 3_000, zoneNearMm: 400, rhythmTolPct: 50, speedFullMs: 12_000, speedZeroMs: 22_000 },
  normal: { name: "normal", hurdles: 10, hurdleJitterMm: 300, zoneFarMm: 2_400, zoneNearMm: 600, rhythmTolPct: 40, speedFullMs: 11_000, speedZeroMs: 20_000 },
  hard: { name: "hard", hurdles: 10, hurdleJitterMm: 600, zoneFarMm: 2_000, zoneNearMm: 700, rhythmTolPct: 30, speedFullMs: 10_800, speedZeroMs: 18_000 },
  expert: { name: "expert", hurdles: 10, hurdleJitterMm: 1_500, zoneFarMm: 1_700, zoneNearMm: 800, rhythmTolPct: 25, speedFullMs: 10_700, speedZeroMs: 16_000 },
};

/** A stored level name (absent = Normal) as the level's row. */
export function sprintLevelOf(level: string | null | undefined): SprintLevel {
  return level === "easy" || level === "hard" || level === "expert" ? SPRINT_LEVELS[level] : SPRINT_LEVELS.normal;
}

/** Easy on the level pace (2 Jan 2027): a longer strip and a looser beat. The deal stores its own strip and beat (`rules`). */
export const SPRINT_PACE_EASY: SprintLevel = { ...SPRINT_LEVELS.easy, zoneFarMm: 3_600, zoneNearMm: 300, rhythmTolPct: 70 };

/** The second lap (paceRev 2): Easy's speed line sits where a good runner and a master differ, and Expert's round is shorter. */
export const SPRINT_PACE2_EASY: SprintLevel = { ...SPRINT_PACE_EASY, speedFullMs: 10_400, speedZeroMs: 20_000 };
export const SPRINT_PACE2_EXPERT_TIME_MS = 21_000;

/** One plain line a level, for the intro and the "?" help once the second half lists the levels. */
export const SPRINT_LEVEL_ABOUT: Readonly<Record<SprintLevelName, string>> = {
  easy: "Five hurdles, a long take-off window and a forgiving rhythm.",
  normal: "Ten hurdles, evenly spaced.",
  hard: "Ten hurdles, a shorter take-off window and a stricter rhythm.",
  expert: "Ten unevenly spaced hurdles, the shortest take-off window and the strictest rhythm.",
};
