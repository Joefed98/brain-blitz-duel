/**
 * Whether a game draws its 3D view (14 Dec 2026; display only). The light half of the 3D engine: no three.js import,
 * so the arcade stage and RoundIntro can ask without pulling three.js into the first screen or any shared chunk.
 * three.js, the view and its assets load only through `loadThreeView` (a dynamic import from here), which only a game
 * whose switch is on ever calls.
 *
 * A 3D view is drawn only when all of these hold; otherwise the game's 2D renderer draws, exactly as before:
 *  - the game is switched on: THREE_ENGINE_GAMES (src/config/threeConfig.ts, empty by default), or on this device only the
 *    localStorage key "duelz-3d:v1" (comma-separated ids; Joe's device testing), or a check's
 *    `window.__DUELZ_3D__` (an array of ids; never set by the app);
 *  - the game has a 3D view (THREE_VIEWS);
 *  - no reduced motion, no Battery saver, no low-end step-down (`arcadeReducedEffects()`, lib/fx/lowEnd.ts);
 *  - WebGL works (`webglAvailable`, probed once); a lost context or a view that fails to build falls back at once.
 */
import { THREE_ENGINE_GAMES } from "@/config/threeConfig";
import { reducedMotion } from "@/lib/arcade/art.renderer";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import type { ThreeViewModule } from "./view";

export const THREE_SWITCH_KEY = "duelz-3d:v1";

/**
 * The games with a 3D view, each its own chunk (with three.js) loaded on demand. A new 3D game adds one line here and a
 * module exporting `threeView` (view.ts's ThreeViewModule).
 */
export const THREE_VIEWS: Readonly<Record<string, () => Promise<ThreeViewModule<never>>>> = {
  tilt: () => import("@/lib/three/games/tilt3d").then((m) => m.threeView as unknown as ThreeViewModule<never>),
};

function overrideList(): readonly string[] | null {
  if (typeof window === "undefined") return null;
  const forced = (window as unknown as { __DUELZ_3D__?: unknown }).__DUELZ_3D__;
  if (Array.isArray(forced)) return forced.filter((x): x is string => typeof x === "string");
  try {
    const stored = window.localStorage.getItem(THREE_SWITCH_KEY);
    if (stored) return stored.split(",").map((s) => s.trim()).filter(Boolean);
  } catch {
    /* storage blocked: no override */
  }
  return null;
}

/** The game's 3D switch (config, device override or a check's), before the device conditions. */
export function threeSwitchOn(game: string): boolean {
  if (!(game in THREE_VIEWS)) return false;
  const forced = overrideList();
  return (forced ?? THREE_ENGINE_GAMES).includes(game);
}

let webgl: boolean | null = null;

/** Whether this browser gives a WebGL 2 context (probed once on a throwaway canvas; false on the server). */
export function webglAvailable(): boolean {
  if (webgl !== null) return webgl;
  webgl = false;
  if (typeof document === "undefined") return webgl;
  try {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2", { failIfMajorPerformanceCaveat: false });
    webgl = !!gl;
    (gl as WebGL2RenderingContext | null)?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    webgl = false;
  }
  return webgl;
}

/** Marks WebGL as unusable for the rest of the visit (a lost context, a failed build): every game draws in 2D. */
export function markWebglFailed(): void {
  webgl = false;
}

/** The device conditions that keep (or send) a game on its 2D renderer, read every frame. */
export function threeConditionsHold(): boolean {
  return !reducedMotion() && !arcadeReducedEffects();
}

/** The whole rule: switched on, a view exists, the device conditions hold and WebGL works. */
export function threeViewWanted(game: string): boolean {
  return threeSwitchOn(game) && threeConditionsHold() && webglAvailable();
}

const loads = new Map<string, Promise<ThreeViewModule<never> | null>>();

/** The game's 3D view module (three.js with it), once; null when it fails to load. */
export function loadThreeView(game: string): Promise<ThreeViewModule<never> | null> {
  let p = loads.get(game);
  if (!p) {
    const load = THREE_VIEWS[game];
    p = load ? load().catch(() => null) : Promise.resolve(null);
    loads.set(game, p);
  }
  return p;
}

/**
 * Rooms and practice: called as the game's intro begins (RoundIntro, beside the art and sound preloads), so three.js,
 * the view and its models are in memory before the round starts. Does nothing unless the game's 3D view is wanted.
 */
export function preloadThreeView(game: string): void {
  if (!threeViewWanted(game)) return;
  void loadThreeView(game).then((m) => m?.preload());
}
