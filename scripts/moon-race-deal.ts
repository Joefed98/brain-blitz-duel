/**
 * Builds Moon Climb's proved deal on ricoRev 9 (the race to the summit, 22 Dec 2026): src/lib/duel/moonDealV9.server.ts.
 *
 *   bun scripts/moon-race-deal.ts [--check]
 */
import { moonCheckpoint, NINJA_CHECKPOINT_INTERVAL, SURF_ICE, SURF_MOSS } from "../src/lib/arcade/ricochetNinja";
import { MOON_RACE_LEVELS, MOON_REV_RACE, moonRaceGameFor, moonRaceTower, SURF_VINE } from "../src/lib/arcade/moonRace";
import { encodeMoonRun } from "../src/lib/duel/ricochet";
import type { PuzzleData } from "../src/lib/duel/types";
import { asPhone, dealCandidates, graded, runDealScript, type ActionLevel } from "./action-gameplay-lib";
import { moonRacePlan } from "./moon-race-oracle";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";

export const moonRacePuzzle = (seed: number, level: ActionLevel, rev: number = MOON_REV_RACE): PuzzleData => ({ type: "ricochet", seed, ricoRev: rev, ...(level === "normal" ? {} : { level }) }) as PuzzleData;

/** A log as the phone sends it, and the server's grade of it. */
export function moonRaceProof(seed: number, level: ActionLevel, events: readonly ArcadeInputEvent[], rev: number = MOON_REV_RACE) {
  const { raw, state } = asPhone({ game: moonRaceGameFor(level, rev), checkpoint: moonCheckpoint as never, interval: NINJA_CHECKPOINT_INTERVAL, encode: encodeMoonRun as never }, seed, events);
  return { raw, state, ...graded(moonRacePuzzle(seed, level, rev), raw) };
}
/** Every surface, a ledge and a lantern stand on the tower. */
export function moonRaceWhole(seed: number, level: ActionLevel, rev: number = MOON_REV_RACE): boolean {
  const t = moonRaceTower(seed, level, rev);
  return [SURF_ICE, SURF_MOSS, SURF_VINE].every((k) => t.patches.some((p) => p.kind === k)) && t.ledges.length > 0 && t.sky.length > 0 && t.shurikens.length > 0;
}
/** Ticks the proof has to spare on the target. */
export const MOON_RACE_SPARE = 90;

if (import.meta.main)
  runDealScript({
    file: "src/lib/duel/moonDealV9.server.ts",
    doc: `Moon Climb's proved deal on ricoRev 9 (the race to the summit, 22 Dec 2026; built by \`bun scripts/moon-race-deal.ts\`,\n * do not edit): for each level, the seeds whose tower has every surface, a ledge, a lantern and a shuriken, and on which a\n * thumb-paced run reaches the summit ${MOON_RACE_SPARE} ticks or more inside the target for exactly 200 through the server's grade.`,
    name: "MOON_V9_DEAL",
    pick: "moonDealSeedV9",
    candidates: dealCandidates(320, 0x4d43),
    max: 200,
    keep: (level, seed) => {
      if (!moonRaceWhole(seed, level)) return false;
      const plan = moonRacePlan(seed, level, 40);
      if (plan.finish === null || plan.finish > MOON_RACE_LEVELS[level].target - MOON_RACE_SPARE) return false;
      const g = moonRaceProof(seed, level, plan.events);
      return g.score === 200 && !g.flagged && g.state.hits === 0;
    },
  });
