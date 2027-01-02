/** The matches live Curl Champ's screen check and compare sheets are made of, and a page whose clock can be hurried or held. Not a check. */
import type { Browser, Page } from "playwright";
import type { PuzzleData } from "../src/lib/duel/types";
import { dealOneLive } from "../src/lib/live/match/deal.server";
import type { CurlScene } from "./live-curlchamp-harness";
import { curlPlan } from "./live-curlchamp-plans";
import { openLive, type OpenLive } from "./live-rally-bench";

export const CURL_KEY = "curlchamp@2";
/** The app's own Curl Champ puzzle, dealt live as the deal stamps it. */
export const liveCurl = (seed: number): PuzzleData => {
  const plain = { type: "curling", seed, curlRev: 9, pauseMs: 46_200, timeLimitMs: 73_000, speedPar: 1, puzzleScoreRev: 3, noRunZero: 1 } as unknown as PuzzleData;
  return dealOneLive(plain, [[CURL_KEY], [CURL_KEY]], { field: true, crowd: false, stages: [CURL_KEY] });
};

/** A scene whose ends come out as `gains` says (live-curlchamp-plans.ts), from this player's side. */
export function curlScene(seed: number, gains: readonly number[], over: Partial<CurlScene> & { opener?: 0 | 1 } = {}): CurlScene {
  const { opener = 0, ...scene } = over;
  const [mine, theirs] = curlPlan(seed, gains, { opener, decider: scene.decider ?? false });
  return { seed, mine, theirs, ...scene };
}

/**
 * A match lasts three minutes: the page's clock (Date, performance, its timers) runs `__speed(n)` times as fast as the real one, or as good as
 * stands still for a picture. Everything in it goes by that clock, the live server too, so the match is the same one.
 */
export const CLOCK = `(() => {
  const real = Date.now.bind(Date), RealDate = Date, wait = window.setTimeout.bind(window), every = window.setInterval.bind(window);
  let speed = 1, from = real(), at = from;
  const now = () => at + (real() - from) * speed;
  window.Date = new Proxy(RealDate, { construct: (D, a) => (a.length ? new D(...a) : new D(now())), get: (D, k) => (k === "now" ? () => Math.floor(now()) : Reflect.get(D, k)) });
  const first = from;
  performance.now = () => now() - first;
  window.setTimeout = (f, ms = 0, ...a) => wait(f, ms / Math.max(1, speed), ...a);
  window.setInterval = (f, ms = 0, ...a) => every(f, ms, ...a);
  window.__speed = (n) => { at = now(); from = real(); speed = n; };
})();`;
export const speed = (page: Page, n: number): Promise<void> => page.evaluate((to) => (window as unknown as { __speed(n: number): void }).__speed(to), n);

export const openCurl = (browser: Browser, origin: string, scene: CurlScene, size: { w: number; h: number; scale?: number; reducedMotion?: boolean }, { puzzle, first = "", ...opts }: OpenLive = {}) =>
  openLive(browser, origin, "__curl", scene, puzzle ?? liveCurl(scene.seed), size, { ...opts, first: CLOCK + first });
/** Waits for `cond`, of `r`, the page's own note of the match. */
export const until = (page: Page, cond: string, ms = 60_000): Promise<boolean> =>
  page.waitForFunction(`(() => { const r = window.__curl; return r && r.at && (${cond}); })()`, null, { timeout: ms, polling: 20 }).then(() => true, () => false);
