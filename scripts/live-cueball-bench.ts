/** Opens the page behind live-cueball-screen-check (live-cueball-harness.tsx). Not a check. */
import type { Browser } from "playwright";
import type { PuzzleData } from "../src/lib/duel/types";
import { dealOneLive } from "../src/lib/live/match/deal.server";
import type { CueScene } from "./live-cueball-harness";
import { openLive, startBench, type OpenLive } from "./live-rally-bench";

export const CUE_KEY = "cueball@1";
export const liveCue = (seed: number): PuzzleData => dealOneLive({ type: "pool", seed, level: "normal", timeLimitMs: 183_000 } as unknown as PuzzleData, [[CUE_KEY], [CUE_KEY]], { field: true, crowd: false, stages: [CUE_KEY] });
export const startCueBench = () => startBench("live-cueball-harness.tsx");

/** The page's own clock, so a wait for the last of three minutes isn't three minutes: `__warp(4)` runs everything four times as fast and `__warp(0)` holds it still. */
const WARP = `(() => {
  const D = Date, P = performance.now.bind(performance), T = setTimeout.bind(window), A = requestAnimationFrame.bind(window);
  let k = 1, p0 = P(), v = p0, held = [];
  const base = D.now() - p0, now = () => v + (P() - p0) * k;
  performance.now = now;
  window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(base + now()); } static now() { return Math.floor(base + now()); } };
  window.setTimeout = (f, ms = 0, ...a) => (k ? T(f, ms / k, ...a) : (held.push([f, ms, ...a]), 0));
  window.requestAnimationFrame = (f) => A(() => f(now()));
  window.__warp = (n) => { v = now(); p0 = P(); k = n; if (k) for (const a of held.splice(0)) setTimeout(...a); };
})();`;
export const openCue = (browser: Browser, origin: string, scene: CueScene, size: { w: number; h: number; scale?: number }, { first = "", ...opts }: Omit<OpenLive, "puzzle"> = {}) =>
  openLive(browser, origin, "__cue", scene, liveCue(scene.seed), size, { ...opts, first: WARP + first });
