/**
 * Builds Roofbound's proved deal on flipRev 17 (the paired gates, 26 Dec 2026): src/lib/duel/flipDealV17.server.ts.
 *
 *   bun scripts/flip-pairs-deal.ts [--check]     (or --level=<l> --out=<json> for one level, then --from=<dir>)
 */
import { flipCheckpoint, flipGameFor, FLIP_CHECKPOINT_INTERVAL } from "../src/lib/arcade/flip";
import { CAVE_STEADY_LEVELS, CV, CVP, FLIP_REV_PAIRS, GATE_BED, GATE_CRUMBLE, GATE_STEP, GATE_TRIPLE, type CaveState } from "../src/lib/arcade/flipCave";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { encodeFlipRun } from "../src/lib/duel/flip";
import type { PuzzleData } from "../src/lib/duel/types";
import { asPhone, dealCandidates, graded, runDealScript, type ActionLevel } from "./action-gameplay-lib";
import { CAVE_BEAT, CAVE_ROOM } from "./flip-cave-deal";
import { cavePlan, caveSolve } from "./flip-cave-oracle";

export const pairsPuzzle = (seed: number, level: ActionLevel, rev: number = FLIP_REV_PAIRS): PuzzleData => ({ type: "flip", seed, flipRev: rev, ...(level === "normal" ? {} : { level }) }) as PuzzleData;

/** A level's dealt figures as the level picture shows them (gameLevels.ts `flip`): every gate's changes of wall, the turned ones' too. */
export function pairsShown(level: ActionLevel) {
  const c = CAVE_STEADY_LEVELS[level];
  return { row: c.row, twoClear: c.wide, changes: c.pairMix[GATE_STEP] + 2 * c.pairMix[GATE_TRIPLE] + CV.choices * (c.turnRows - 1), beds: c.pairMix[GATE_BED], crumbling: c.pairMix[GATE_CRUMBLE], gold: c.gold };
}

/** A log as the phone sends it, and the server's grade of it. */
export function pairsProof(seed: number, level: ActionLevel, events: readonly ArcadeInputEvent[], rev: number = FLIP_REV_PAIRS) {
  const { raw, state } = asPhone({ game: flipGameFor(rev, level), checkpoint: flipCheckpoint as never, interval: FLIP_CHECKPOINT_INTERVAL, encode: encodeFlipRun as never }, seed, events);
  return { raw, state: state as CaveState, ...graded(pairsPuzzle(seed, level, rev), raw) };
}
/** After a crash at any gate, on whichever of its ticks, the rest can still be run clean, by the safe way and with every later gold. */
export function pairsForgive(seed: number, level: ActionLevel, rev: number = FLIP_REV_PAIRS): boolean {
  const { gates, patches } = (flipGameFor(rev, level).init(seed) as CaveState).cave;
  const safe = cavePlan({ gates, patches }, () => false);
  const rich = cavePlan({ gates, patches });
  const from = Array.from({ length: CV.recover + 1 }, (_, k) => k);
  return gates.slice(0, -1).every((g, i) => {
    const next = gates[i + 1]!;
    // Set down before the gate ends, he waits there: nothing at a lost gate touches him.
    if (!from.every((k) => safe.can(g.until + k, next.entry, 0))) return false;
    // The gate after a pair's first gold stands as dealt after a crash; every other keeps its later golds in reach.
    return !!next.turned || from.some((k) => rich.can(g.until + k, next.entry, 0));
  });
}

if (import.meta.main)
  runDealScript({
    file: "src/lib/duel/flipDealV17.server.ts",
    doc: `Roofbound's proved deal on flipRev 17 (the paired gates, 26 Dec 2026; built by \`bun scripts/flip-pairs-deal.ts\`, do\n * not edit): for each level, the seeds whose course a run clears with every gate clean and all ${CVP.golds} gold landings, every pair\n * turned, for exactly 200 through the server's grade, each crossing with ${Object.values(CAVE_ROOM).join(" / ")} ticks or more to start on; which can also be\n * run clean leaving every gold alone; and which can still be run clean after a crash at any gate.`,
    name: "FLIP_V17_DEAL",
    pick: "flipDealSeedV17",
    candidates: dealCandidates(600, 0x4651),
    max: 200,
    keep: (level, seed) => {
      const plan = caveSolve(seed, level, () => true, FLIP_REV_PAIRS);
      if (!plan || plan.least < CAVE_ROOM[level] || !pairsForgive(seed, level)) return false;
      if (plan.events.some((e, i) => i > 0 && e.t - plan.events[i - 1]!.t < CAVE_BEAT)) return false;
      const safe = caveSolve(seed, level, () => false, FLIP_REV_PAIRS);
      if (!safe || safe.least < CAVE_ROOM[level]) return false;
      const g = pairsProof(seed, level, plan.events);
      return g.score === 200 && !g.flagged && g.state.cave.clean === CV.gates && g.state.cave.golds === CVP.golds && g.state.cave.runs === CV.choices;
    },
  });
