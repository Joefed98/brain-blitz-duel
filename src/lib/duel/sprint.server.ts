/**
 * Hundred Metres' deal (Dec 2026, sprintRev 1), server only. One call builds the race from the room seed (the caller
 * salts it by type, as every generator's seed is: generate.server.ts `gameSeed`), so every player runs the same race.
 *
 * The race: ten hurdles at the standard places (13 m, then every 8.5 m), Easy every other one; each moved by a seeded
 * wobble of up to the level's `hurdleJitterMm` (Expert's uneven spacing), never closer to the one before than its
 * take-off window needs. The level's take-off window, rhythm tolerance and speed line are copied into the stored race,
 * so a later retune never changes a stored race. Integers only; no Math.random.
 */
import { seededRng } from "./seededRng";
import {
  SPRINT_FIRST_HURDLE_MM,
  SPRINT_GO_MS,
  SPRINT_HURDLE_GAP_MM,
  SPRINT_REV,
  SPRINT_SET_MS,
  SPRINT_STRIDE_REV,
  SPRINT_TIME_MS,
  sprintDealProblems,
  type SprintPuzzleData,
} from "./sprint";
import { speedPreAgreedPinned } from "./speedGameplay";
import {
  sprintLevelOf,
  SPRINT_STRIDE_LEVELS,
  type SprintLevel,
  type SprintLevelName,
} from "./sprintLevels";

export function generateSprint(seed: number, levelName?: SprintLevelName | null): SprintPuzzleData {
  return race(seed, sprintLevelOf(levelName), SPRINT_REV, SPRINT_GO_MS);
}

function race(seed: number, level: SprintLevel, sprintRev: number, goMs: number): SprintPuzzleData {
  const rng = seededRng(seed);
  const all = Array.from(
    { length: 10 },
    (_, k) => SPRINT_FIRST_HURDLE_MM + k * SPRINT_HURDLE_GAP_MM,
  );
  const base =
    level.hurdles >= 10 ? all : all.filter((_, k) => k % 2 === 0).slice(0, level.hurdles);
  const hurdles: number[] = [];
  for (const h of base) {
    const wobble =
      level.hurdleJitterMm > 0 ? rng.int(-level.hurdleJitterMm, level.hurdleJitterMm) : 0;
    const prev = hurdles[hurdles.length - 1] ?? 0;
    // Keep each hurdle past the one before's take-off window and short of the line.
    hurdles.push(Math.max(prev + level.zoneFarMm + 1_000, h + Math.round(wobble / 10) * 10));
  }
  const puzzle: SprintPuzzleData = {
    type: "sprint",
    sprintRev,
    timeLimitMs: SPRINT_TIME_MS,
    goMs,
    hurdles,
    zoneFarMm: level.zoneFarMm,
    zoneNearMm: level.zoneNearMm,
    rhythmTolPct: level.rhythmTolPct,
    speedFullMs: level.speedFullMs,
    speedZeroMs: level.speedZeroMs,
    ...(level.name !== "normal" ? { level: level.name } : {}),
  };
  const problems = sprintDealProblems(puzzle);
  if (problems.length) throw new Error(`sprint deal broke its rules: ${problems.join("; ")}`);
  return puzzle;
}

/** A single Set after the outer countdown. Both the room and the replay
 * take the same Go and level settings directly from the stored race. */
export function generateSprintLive(
  seed: number,
  levelName?: SprintLevelName | null,
): SprintPuzzleData {
  if (speedPreAgreedPinned()) return generateSprint(seed, levelName);
  return race(
    seed,
    SPRINT_STRIDE_LEVELS[sprintLevelOf(levelName).name],
    SPRINT_STRIDE_REV,
    SPRINT_SET_MS,
  );
}
