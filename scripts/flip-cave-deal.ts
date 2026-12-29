/**
 * Builds Roofbound's proved deal on flipRev 16 (the cave of forty gates, 22 Dec 2026): src/lib/duel/flipDealV16.server.ts.
 *
 *   bun scripts/flip-cave-deal.ts [--check]
 */
import { flipCheckpoint, flipGameFor, FLIP_CHECKPOINT_INTERVAL } from "../src/lib/arcade/flip";
import { CV, FLIP_REV_CAVE, type CaveState } from "../src/lib/arcade/flipCave";
import { encodeFlipRun } from "../src/lib/duel/flip";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import type { PuzzleData } from "../src/lib/duel/types";
import { asPhone, dealCandidates, graded, runDealScript, type ActionLevel } from "./action-gameplay-lib";
import { cavePlan, caveSolve } from "./flip-cave-oracle";

export const cavePuzzle = (seed: number, level: ActionLevel): PuzzleData => ({ type: "flip", seed, flipRev: FLIP_REV_CAVE, ...(level === "normal" ? {} : { level }) }) as PuzzleData;

/** A log as the phone sends it, and the server's grade of it. */
export function caveProof(seed: number, level: ActionLevel, events: readonly ArcadeInputEvent[]) {
  const { raw, state } = asPhone({ game: flipGameFor(FLIP_REV_CAVE, level), checkpoint: flipCheckpoint as never, interval: FLIP_CHECKPOINT_INTERVAL, encode: encodeFlipRun as never }, seed, events);
  return { raw, state: state as CaveState, ...graded(cavePuzzle(seed, level), raw) };
}
/** The least ticks in a row every crossing of the proof can start on, and the least ticks between two of its inputs. */
export const CAVE_ROOM: Readonly<Record<ActionLevel, number>> = { easy: 11, normal: 9, hard: 7, expert: 5 };
export const CAVE_BEAT = 10;
/** After a crash at any gate, on whichever of its ticks, the rest of the course can still be run clean. */
export function caveForgives(seed: number, level: ActionLevel): boolean {
  const { gates, patches } = (flipGameFor(FLIP_REV_CAVE, level).init(seed) as CaveState).cave;
  const plan = cavePlan({ gates, patches }, () => false);
  // Set down before the gate ends, he waits there: nothing at a lost gate touches him.
  return gates.slice(0, -1).every((g, i) => Array.from({ length: CV.recover + 1 }, (_, k) => g.until + k).every((t) => plan.can(t, gates[i + 1]!.entry, 0)));
}

if (import.meta.main)
  runDealScript({
    file: "src/lib/duel/flipDealV16.server.ts",
    doc: `Roofbound's proved deal on flipRev 16 (the cave of forty gates, 22 Dec 2026; built by \`bun scripts/flip-cave-deal.ts\`,\n * do not edit): for each level, the seeds whose course a run clears with every gate clean and every gold landing for exactly 200\n * through the server's grade, each crossing with ${ACTION(CAVE_ROOM)} ticks or more to start on, and which can still be run clean after a crash at any gate.`,
    name: "FLIP_V16_DEAL",
    pick: "flipDealSeedV16",
    candidates: dealCandidates(320, 0x4650),
    max: 200,
    keep: (level, seed) => {
      const plan = caveSolve(seed, level);
      if (!plan || plan.least < CAVE_ROOM[level] || !caveForgives(seed, level)) return false;
      if (plan.events.some((e, i) => i > 0 && e.t - plan.events[i - 1]!.t < CAVE_BEAT)) return false;
      const g = caveProof(seed, level, plan.events);
      return g.score === 200 && !g.flagged && g.state.cave.clean === CV.gates && g.state.cave.golds === CV.choices;
    },
  });
function ACTION(r: Readonly<Record<ActionLevel, number>>): string {
  return Object.values(r).join(" / ");
}
