/**
 * Vertigo (vertigoRev 1, Dec 2026): the deal's own proved run (vgOracleEvents) played through the dev audit hook
 * (ArcadeCanvasStage reads it). The mid-play frame: the first nine seconds, shot about 5.5 s in; the solve: the whole run, so the Dart goes
 * through the gate, the finish plays and the run is sent to be graded. The "full" reveal swaps in the same run.
 */
import { STAGE, isPracticeGrade, type Driver } from "../driver";
import { vgLevelOf, vgOracleEvents } from "../../../src/lib/arcade/vertigo";
import { vertigoOracleRun } from "../../vertigo-oracle";

/* eslint-disable @typescript-eslint/no-explicit-any */
const eventsOf = (puzzle: any) => vgOracleEvents(Number(puzzle.seed), vgLevelOf(puzzle.level)).map((e) => ({ ...e, d: e.d ?? 0 }));

export const vertigoDriver: Driver = {
  board: `${STAGE} canvas`,
  solveFromStart: true,
  // VERTIGO_SHOT_START=1: the mid-play frame is the untouched start (the mockup's first frame), nothing played.
  // VERTIGO_SHOT_LOSS=1: the solve plays the proved run only to tick 800, so the Dart runs wide and goes over the edge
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
  answer: (puzzle) => vertigoOracleRun(Number(puzzle.seed), vgLevelOf(puzzle.level)).raw,
};
