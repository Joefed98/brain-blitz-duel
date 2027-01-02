/** The Storm dealt live, on its own bench page (live-rally-bench.ts). Not a check. */
import type { Browser } from "playwright";
import type { PuzzleData } from "../src/lib/duel/types";
import { dealOneLive } from "../src/lib/live/match/deal.server";
import { openLive, startBench, type OpenLive } from "./live-rally-bench";
import type { StormScene } from "./live-storm-harness";

export const STORM_KEY = "stormlive@1";
/** The app's Storm puzzle dealt live, as the deal stamps it. */
export const liveStorm = (seed: number): PuzzleData => {
  const plain = { type: "storm", seed, stormRev: 3, level: "normal", timeLimitMs: 93_000 } as unknown as PuzzleData;
  return dealOneLive(plain, [[STORM_KEY], [STORM_KEY]], { field: true, crowd: false, stages: [STORM_KEY] });
};
export const startStormBench = () => startBench("live-storm-harness.tsx");
export const openStorm = (browser: Browser, origin: string, scene: StormScene, size: Parameters<typeof openLive>[5], { puzzle, ...opts }: OpenLive = {}) => openLive(browser, origin, "__storm", scene, puzzle ?? liveStorm(scene.seed), size, opts);
