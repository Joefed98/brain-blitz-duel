/** The browser behind live-versus-screen-check and its sheets, over live-rally-bench.ts. Not a check. */
import type { Browser } from "playwright";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { splitPuzzle } from "../src/lib/duel/secrets";
import type { PuzzleData } from "../src/lib/duel/types";
import { dealOneLive } from "../src/lib/live/match/deal.server";
import { openLive, startBench, type OpenLive } from "./live-rally-bench";
import { versusKit } from "./live-versus-bots";
import type { VersusScene } from "./live-versus-harness";

export const startVersus = () => startBench("live-versus-harness.tsx");

/** The app's own puzzle dealt live, as the deal stamps it and a phone gets it. */
export const versusPuzzle = (key: string, seed: number): PuzzleData => {
  const plain = withSeededRandom(seed, () => generatePuzzle(versusKit(key).type as never, { bankSeed: seed })) as PuzzleData;
  return splitPuzzle(dealOneLive(plain, [[key], [key]], { field: true, crowd: false, stages: [key] })).pub as unknown as PuzzleData;
};

/** `seed` is the room's draw; the match runs on the seed that puzzle carries. */
export function openVersus(browser: Browser, origin: string, scene: VersusScene, size: { w: number; h: number; scale?: number; reducedMotion?: boolean }, opts: Omit<OpenLive, "puzzle"> = {}) {
  const live = versusPuzzle(scene.key, scene.seed);
  return openLive(browser, origin, "__versus", { ...scene, seed: (live as unknown as { seed: number }).seed } as VersusScene, live, size, opts);
}
