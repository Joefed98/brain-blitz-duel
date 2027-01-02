/** The room and the browser behind live Puck Rush's screen check and its compare sheets (live-rally-bench.ts `openLive`, live-puck-rush-harness.tsx). Not a check. */
import type { Browser } from "playwright";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import type { PuzzleData } from "../src/lib/duel/types";
import { dealOneLive } from "../src/lib/live/match/deal.server";
import type { PuckRushScene } from "./live-puck-rush-harness";
import { openLive, type OpenLive } from "./live-rally-bench";

export const PUCK_ENTRY = "live-puck-rush-harness.tsx";
export const PUCK_KEY = "puckrushlive@1";
/** The app's own Puck Rush, dealt live, as the deal stamps it. */
export const livePuckRush = (seed: number): PuzzleData => {
  const plain = withSeededRandom(41, () => generatePuzzle("puckrush")) as unknown as object;
  return dealOneLive({ ...plain, seed } as unknown as PuzzleData, [[PUCK_KEY], [PUCK_KEY]], { field: true, crowd: false, stages: [PUCK_KEY] });
};
export const openPuck = (browser: Browser, origin: string, scene: PuckRushScene, size: Parameters<typeof openLive>[5], opts: Omit<OpenLive, "puzzle"> = {}) => openLive(browser, origin, "__puck", scene, livePuckRush(scene.seed), size, opts);
