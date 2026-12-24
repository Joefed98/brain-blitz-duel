/**
 * Builds Grappler's proved deal on swingRev 21 (the race through the jungle, 22 Dec 2026): src/lib/duel/swingDealV21.server.ts.
 *
 *   bun scripts/swing-race-deal.ts [--check]
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { swingCheckpoint, SWING_CHECKPOINT_INTERVAL } from "../src/lib/arcade/swing";
import { SWING_REV_RACE, swingRaceGameFor, swingRaceInit, SWING_RACE_LEVELS, type SwingRaceState } from "../src/lib/arcade/swingRace";
import { encodeSwingRun } from "../src/lib/duel/swing";
import type { PuzzleData } from "../src/lib/duel/types";
import { asPhone, dealCandidates, graded, runDealScript, type ActionLevel } from "./action-gameplay-lib";
import { fromRest, shortcutSaves, swingRacePlan } from "./swing-race-oracle";

export const swingRacePuzzle = (seed: number, level: ActionLevel, rev: number = SWING_REV_RACE): PuzzleData => ({ type: "swing", seed, swingRev: rev, ...(level === "normal" ? {} : { level }) }) as PuzzleData;

/** A log as the phone sends it, and the server's grade of it. */
export function swingRaceProof(seed: number, level: ActionLevel, events: readonly ArcadeInputEvent[], rev: number = SWING_REV_RACE) {
  const { raw, state } = asPhone({ game: swingRaceGameFor(level, rev), checkpoint: swingCheckpoint as never, interval: SWING_CHECKPOINT_INTERVAL, encode: encodeSwingRun as never }, seed, events);
  return { raw, state: state as SwingRaceState, ...graded(swingRacePuzzle(seed, level, rev), raw) };
}
/** Ticks the proof has to spare on the target. */
export const SWING_RACE_SPARE = 90;
/** Ticks every direct flight past a safe ring saves, both ways flown as well as they can be. */
export const SHORTCUT_SAVES = 4;
/** The course with the moving ring `i` stopped where it was caught: `at` of the way from the middle of its rail (-1 to 1). */
export function railAt(s: SwingRaceState, i: number, at: number): SwingRaceState {
  const n = s.sliders!.findIndex((sl) => sl.i === i), sl = s.sliders![n]!;
  return { ...s, slideLock: 1 << n, anchors: s.anchors.map((a, k) => (k === i ? { x: sl.x + Math.trunc(sl.amp * at), y: a.y } : a)) };
}
/** Where on its rail a moving ring is proved: both ends, the middle and half way. */
export const RAIL_POINTS = [-1, -0.5, 0, 0.5, 1] as const;
/** Every ring a fall can put the hero back on has a way on from a standstill, a moving one wherever on its rail it was caught. */
export const restProved = (s: SwingRaceState): boolean =>
  s.anchors.every((_, i) => (s.sliders!.some((sl) => sl.i === i) ? RAIL_POINTS.every((at) => fromRest(railAt(s, i, at), i) !== null) : fromRest(s, i) !== null));
if (import.meta.main)
  runDealScript({
    file: "src/lib/duel/swingDealV21.server.ts",
    doc: `Grappler's proved deal on swingRev 21 (the race through the jungle, 22 Dec 2026; built by \`bun scripts/swing-race-deal.ts\`,\n * do not edit): for each level, the seeds on whose course every vine has a way on from a standstill (a moving one\n * wherever it was caught), every direct flight past a safe vine saves time, and a thumb-paced run crosses the line\n * ${SWING_RACE_SPARE} ticks or more inside the target with no fall for exactly 200 through the server's grade.`,
    name: "SWING_V21_DEAL",
    pick: "swingDealSeedV21",
    candidates: dealCandidates(320, 0x5357),
    max: 200,
    keep: (level, seed) => {
      const s = swingRaceInit(seed, level);
      if (!restProved(s) || !s.race.low.every((r) => shortcutSaves(s, r) >= SHORTCUT_SAVES)) return false;
      const plan = swingRacePlan(s);
      if (plan.finish === null || plan.finish > SWING_RACE_LEVELS[level].target - SWING_RACE_SPARE) return false;
      const g = swingRaceProof(seed, level, plan.events);
      return g.score === 200 && !g.flagged && g.state.race.falls === 0 && (g.state.caught ?? 0) === 0;
    },
  });
