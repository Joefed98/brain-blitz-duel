/**
 * Vertigo (Dec 2026): the deal's own proved run (vertigoRev 1's vgOracleEvents; from vertigoRev 2 the race's vgRaceRun; from vertigoRev 4 the log stored with the deal) played through the dev audit hook
 * (ArcadeCanvasStage reads it). The mid-play frame: the first nine seconds, shot about 5.5 s in; the solve: the whole run, so the ball goes
 * through the gate, the finish plays and the run is sent to be graded. The "full" reveal swaps in the same run.
 */
import { STAGE, isPracticeGrade, type Driver } from "../driver";
import { vgLevelOf, vgOracleEvents } from "../../../src/lib/arcade/vertigo";
import { vgRaceRun } from "../../../src/lib/arcade/vertigoRaceLine";
import { vertigoOracleRun } from "../../vertigo-oracle";
import { vertigoRaceProof } from "../../vertigo-race-deal";
import { vertigoRollProof } from "../../vertigo-roll-line";

/* eslint-disable @typescript-eslint/no-explicit-any */
const races = (puzzle: any) => Number(puzzle.vertigoRev ?? 1) >= 2;
const rolls = (puzzle: any) => Number(puzzle.vertigoRev ?? 1) >= 4;
const eventsOf = (puzzle: any) =>
  (rolls(puzzle) ? vertigoRollProof(Number(puzzle.seed), puzzle.level, Number(puzzle.vertigoRev)).events : races(puzzle)
    ? vgRaceRun(Number(puzzle.seed), vgLevelOf(puzzle.level)).events
    : vgOracleEvents(Number(puzzle.seed), vgLevelOf(puzzle.level))
  ).map((e) => ({ ...e, d: e.d ?? 0 }));

export const vertigoDriver: Driver = {
  board: `${STAGE} canvas`,
  solveFromStart: true,
  // VERTIGO_SHOT_START=1: the mid-play frame is the untouched start (the mockup's first frame), nothing played.
  // VERTIGO_SHOT_LOSS=1: the solve plays the proved run only to tick 800, so it runs wide and goes over the edge
  // (the in-world loss; on the intro example about 17 s in, 83 points).
  audit: (puzzle, part) => {
    if (part === "mid" && process.env.VERTIGO_SHOT_START) return null;
    const cut = part === "mid" ? 540 : process.env.VERTIGO_SHOT_LOSS ? 800 : Infinity;
    return { events: eventsOf(puzzle).filter((e) => e.t <= cut) };
  },
  // The mid-play frame about 5.5 s in (the capture shoots 0.5 s after this): the proved run riding the first edge boost
  // strip, as the mockup's play frame. With VERTIGO_SHOT_START nothing plays and the frame is the launch pad.
  partial: async ({ wait }) => {
    if (!process.env.VERTIGO_SHOT_START) await wait(5000);
  },
  solve: async ({ page }) => {
    await page.waitForRequest((r) => isPracticeGrade(r.url()), { timeout: 180_000 });
  },
  solveShotsMs: [150, 900, 1800],
  answer: (puzzle) =>
    rolls(puzzle)
      ? vertigoRollProof(Number(puzzle.seed), puzzle.level, Number(puzzle.vertigoRev)).raw
      : races(puzzle)
      ? vertigoRaceProof(Number(puzzle.seed), vgLevelOf(puzzle.level)).raw
      : vertigoOracleRun(Number(puzzle.seed), vgLevelOf(puzzle.level)).raw,
};
