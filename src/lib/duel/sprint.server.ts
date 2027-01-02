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
  SPRINT_REV_AGREED,
  SPRINT_TIME_MS,
  sprintDealProblems,
  type SprintPuzzleData,
} from "./sprint";
import { speedPreAgreedPinned } from "./speedGameplay";
import { levelPace2Live, levelPaceLive } from "./levelPace";
import { SPRINT_PACE2_EASY, SPRINT_PACE2_EXPERT_TIME_MS, SPRINT_PACE_EASY, sprintLevelOf, type SprintLevelName } from "./sprintLevels";

export function generateSprint(seed: number, levelName?: SprintLevelName | null): SprintPuzzleData {
  const level = levelName === "easy" && levelPaceLive() ? (levelPace2Live() ? SPRINT_PACE2_EASY : SPRINT_PACE_EASY) : sprintLevelOf(levelName);
  const rng = seededRng(seed);
  const all = Array.from({ length: 10 }, (_, k) => SPRINT_FIRST_HURDLE_MM + k * SPRINT_HURDLE_GAP_MM);
  const base = level.hurdles >= 10 ? all : all.filter((_, k) => k % 2 === 0).slice(0, level.hurdles);
  const hurdles: number[] = [];
  for (const h of base) {
    const wobble = level.hurdleJitterMm > 0 ? rng.int(-level.hurdleJitterMm, level.hurdleJitterMm) : 0;
    const prev = hurdles[hurdles.length - 1] ?? 0;
    // Keep each hurdle past the one before's take-off window and short of the line.
    hurdles.push(Math.max(prev + level.zoneFarMm + 1_000, h + Math.round(wobble / 10) * 10));
  }
  const puzzle: SprintPuzzleData = {
    type: "sprint",
    sprintRev: SPRINT_REV,
    timeLimitMs: level.name === "expert" && levelPace2Live() ? SPRINT_PACE2_EXPERT_TIME_MS : SPRINT_TIME_MS,
    goMs: SPRINT_GO_MS,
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

/** The live deal: the same race stamped sprintRev 2 (the agreed gameplay), or sprintRev 1 with the older era pinned. */
export function generateSprintLive(seed: number, levelName?: SprintLevelName | null): SprintPuzzleData {
  const puzzle = generateSprint(seed, levelName);
  // The live race always runs its own 25 s (sprintLiveGame.runTicks), whatever the solo round's clock.
  return speedPreAgreedPinned() ? puzzle : { ...puzzle, sprintRev: SPRINT_REV_AGREED, timeLimitMs: SPRINT_TIME_MS };
}
