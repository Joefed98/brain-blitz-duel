/**
 * Whether a game draws its 3D view (14 Dec 2026; display only). The light half of the 3D engine: no three.js import,
 * so the arcade stage and RoundIntro can ask without pulling three.js into the first screen or any shared chunk.
 * three.js, the view and its assets load only through `loadThreeView` (a dynamic import from here), which only a game
 * whose switch is on ever calls.
 *
 * A 3D view is drawn only when all of these hold; otherwise the game's 2D renderer draws, exactly as before:
 *  - the game is switched on: THREE_ENGINE_GAMES (src/config/threeConfig.ts), or for this visit only
 *    the URL flag `?3d=<ids>` (Joe's phone test: always in a development build, in production only for
 *    THREE_URL_FLAG_GAMES, empty by default; `?3d=off` clears it), or on this device only the localStorage key
 *    "duelz-3d:v1" (comma-separated ids), or a check's `window.__DUELZ_3D__` (an array of ids; never set by the app);
 *  - the game has a 3D view (THREE_VIEWS);
 *  - no reduced motion, no Battery saver, no low-end step-down (`arcadeReducedEffects()`, lib/fx/lowEnd.ts);
 *  - WebGL works (`webglAvailable`, probed once); a lost context or a view that fails to build falls back at once.
 */
import { isSoftwareGl } from "./software";
import { THREE_ENGINE_GAMES, THREE_URL_FLAG_GAMES } from "@/config/threeConfig";
import { reducedMotion } from "@/lib/arcade/art.renderer";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import type { ThreeViewModule } from "./view";

export const THREE_SWITCH_KEY = "duelz-3d:v1";
/** The URL flag's memory for the visit (session storage), so it survives the app's own navigation. */
export const THREE_URL_KEY = "duelz-3d-url:v1";

/** Whether this build honours the URL flag for a game: any game in development, THREE_URL_FLAG_GAMES in production. */
export function threeUrlFlagAllowed(game: string, dev: boolean = !!import.meta.env?.DEV): boolean {
  return dev || THREE_URL_FLAG_GAMES.includes(game);
}

/** The URL flag's games for this visit (null: no flag seen), read from `?3d=` and remembered for the visit. */
function urlFlagList(): readonly string[] | null {
  try {
    const asked = new URLSearchParams(window.location.search).get("3d");
    if (asked !== null) window.sessionStorage.setItem(THREE_URL_KEY, asked);
    const stored = window.sessionStorage.getItem(THREE_URL_KEY);
    if (stored === null) return null;
    const ids = stored.split(",").map((s) => s.trim()).filter(Boolean);
    // "off" clears the visit's 3D (where the flag is honoured at all); ids this build doesn't honour change nothing.
    if (ids.includes("off")) return import.meta.env?.DEV || THREE_URL_FLAG_GAMES.length ? [] : null;
    const allowed = ids.filter((g) => threeUrlFlagAllowed(g));
    return allowed.length ? allowed : null;
  } catch {
    return null;
  }
}

/**
 * The games with a 3D view, each its own chunk (with three.js) loaded on demand. A new 3D game adds one line here and a
 * module exporting `threeView` (view.ts's ThreeViewModule).
 */
export const THREE_VIEWS: Readonly<Record<string, () => Promise<ThreeViewModule<never>>>> = {
  tilt: () => import("@/lib/three/games/tilt3d").then((m) => m.threeView as unknown as ThreeViewModule<never>),
  // Bomb Defusal's case (the Attention redesign, 14 Dec 2026): a puzzle, drawn by BombCase (src/puzzles/bombCase.tsx).
  bomb: () => import("@/lib/three/games/bomb3d").then((m) => m.threeView as unknown as ThreeViewModule<never>),
  // Topsy-Turvy (the Pattern redesign, 14 Dec 2026): a DOM puzzle, its view laid over the board's box (topsyBoard.tsx).
  gravity: () => import("@/lib/three/games/topsy3d").then((m) => m.threeView as unknown as ThreeViewModule<never>),
  clayshoot: () => import("@/lib/three/games/clayshoot3d").then((m) => m.threeView as unknown as ThreeViewModule<never>),
  // Downhill (Sports, Dec 2026): the chase camera behind Captain Joulz on the lit piste (Joe's gallery #724).
  downhill: () => import("@/lib/three/games/downhill3d").then((m) => m.threeView as unknown as ThreeViewModule<never>),
  // Slipstream (Sports, Dec 2026): the banked velodrome behind Captain Joulz's bike (Joe's signed-off gallery #725).
  slipstream: () => import("@/lib/three/games/slipstream3d").then((m) => m.threeView as unknown as ThreeViewModule<never>),
  // Apex (the Sports redesign, Dec 2026): the chase-camera circuit built from the sim's track (racing3d.ts, racingRev 5).
  racing: () => import("@/lib/three/games/racing3d").then((m) => m.threeView as unknown as ThreeViewModule<never>),
  // Rally's neon table (the Retro redesign, rallyRev 16, 18 Dec 2026): procedural, through rallyCourt.ts's camera.
  rally: () => import("@/lib/three/games/rally3d").then((m) => m.threeView as unknown as ThreeViewModule<never>),
  // Tempo's note highway (the Retro redesign, beatRev 15, 18 Dec 2026): procedural, through beatHighway.ts's camera.
  beat: () => import("@/lib/three/games/beat3d").then((m) => m.threeView as unknown as ThreeViewModule<never>),
  // Top Bins' night stadium (comebacks build 2, freekickRev 8): the sim's own camera, modelled players, the gold hoop.
  freekick: () => import("@/lib/three/games/freekick3d").then((m) => m.threeView as unknown as ThreeViewModule<never>),
  // Home Run's night park (comebacks build 2, homerunRev 7): light towers, the Joulz Park board, the camera following the hit.
  homerun: () => import("@/lib/three/games/homerun3d").then((m) => m.threeView as unknown as ThreeViewModule<never>),
  // Puck Rush (Sports, Dec 2026): the arena air-hockey table, behind the per-game switch like the others.
  puckrush: () => import("@/lib/three/games/puckrush3d").then((m) => m.threeView as unknown as ThreeViewModule<never>),
  // Vertigo (Action, Dec 2026): the Dart on the floating course, behind the per-game switch like the others.
  vertigo: () => import("@/lib/three/games/vertigo3d").then((m) => m.threeView as unknown as ThreeViewModule<never>),
  // Orbit (the Action redesign build, 18 Dec 2026): the chase camera on orbitRev 19 (orbit3d.ts).
  orbit: () => import("@/lib/three/games/orbit3d").then((m) => m.threeView as unknown as ThreeViewModule<never>),
  // Roofbound (the December 2026 looks): the lava cave, and the one Captain running it (flipCave3d.ts, flipRev 16).
  flip: () => import("@/lib/three/games/flipCave3d").then((m) => m.threeView as unknown as ThreeViewModule<never>),
  // Iron Wall (the Action redesign build, 18 Dec 2026): first person from the wall (bastion3d.ts), display only.
  bastion: () => import("@/lib/three/games/bastion3d").then((m) => m.threeView as unknown as ThreeViewModule<never>),
  // Ringer's comeback cabinet (alleyRollRev 3, 18 Dec 2026): behind the switch like the others (src/config/threeConfig.ts).
  alleyroll: () => import("@/lib/three/games/ringer3d").then((m) => m.threeView as unknown as ThreeViewModule<never>),
  // Swish's comeback booth (binRev 10, 18 Dec 2026): behind the switch like the others.
  bintoss: () => import("@/lib/three/games/swish3d").then((m) => m.threeView as unknown as ThreeViewModule<never>),
  // Flightpath's comeback range (bullRev 10, 18 Dec 2026): behind the switch like the others.
  bullseye: () => import("@/lib/three/games/flight3d").then((m) => m.threeView as unknown as ThreeViewModule<never>),
  // Swerve's comeback rock field (swerveRev 2, 18 Dec 2026): behind the switch like the others.
  swerve: () => import("@/lib/three/games/swerve3d").then((m) => m.threeView as unknown as ThreeViewModule<never>),
  // Swerve's race (swerveRev 6, 31 Dec 2026, and 7): the chase camera through the rock field. A view of its own, so the older stamps' stays as it was.
  swerverace: () => import("@/lib/three/games/swerverace3d").then((m) => m.threeView as unknown as ThreeViewModule<never>),
  // Curl Champ (the signed Sports redesign, curlRev 5, Dec 2026): the arena, the stones and Captain Joulz in 3D.
  curling: () => import("@/lib/three/games/curling3d").then((m) => m.threeView as unknown as ThreeViewModule<never>),
  // Crazy Golf (the signed Sports redesign, golfRev 5, Dec 2026): the evening course, the low strike view and the plan.
  minigolf: () => import("@/lib/three/games/minigolf3d").then((m) => m.threeView as unknown as ThreeViewModule<never>),
  // Cue Ball (the signed Sports redesign, poolRev 6, Dec 2026): the table under its lamps, tilted 30° from your end.
  pool: () => import("@/lib/three/games/pool3d").then((m) => m.threeView as unknown as ThreeViewModule<never>),
  // The Divide (Joulz, Dec 2026): smoked-glass tiles, the gold slab and real lights for the sparks (games/divide.md's note).
  divide: () => import("@/lib/three/games/divide3d").then((m) => m.threeView as unknown as ThreeViewModule<never>),
  // Outpost (Strategy, Dec 2026): the crystal towers, core and orbs over the violet rock, behind the per-game switch.
  outpost: () => import("@/lib/three/games/outpost3d").then((m) => m.threeView as unknown as ThreeViewModule<never>),
  // All-Rounder (rounderRev 1, 2 Jan 2027): the night meeting, all five events in one stadium.
  allrounder: () => import("@/lib/three/games/allrounder3d").then((m) => m.threeView as unknown as ThreeViewModule<never>),
};

function overrideList(): readonly string[] | null {
  if (typeof window === "undefined") return null;
  const forced = (window as unknown as { __DUELZ_3D__?: unknown }).__DUELZ_3D__;
  if (Array.isArray(forced)) return forced.filter((x): x is string => typeof x === "string");
  const flagged = urlFlagList();
  if (flagged) return flagged;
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
let software = false;

/** Whether this browser gives a WebGL 2 context (probed once on a throwaway canvas; false on the server). */
export function webglAvailable(): boolean {
  if (webgl !== null) return webgl;
  webgl = false;
  if (typeof document === "undefined") return webgl;
  try {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2", { failIfMajorPerformanceCaveat: false });
    webgl = !!gl;
    if (gl) software = isSoftwareGl(gl);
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

const undrawable = new Set<string>();
/** One game's 3D picture can't be drawn here though WebGL works: that game draws in 2D for the rest of the visit. */
export function markGameUndrawable(game: string): void {
  undrawable.add(game);
}

/** Whether an error is a file that didn't arrive (no signal, a dropped connection, a file gone after an update). */
export function isLoadFailure(error: unknown): boolean {
  // An image element rejects with its error event; three.js's loaders with "fetch for … responded with 404"; the views
  // with "no sky", "no field" (a picture that isn't there) and "arena light".
  if (typeof Event !== "undefined" && error instanceof Event) return true;
  const text = error instanceof Error ? `${error.name} ${error.message}` : String(error);
  return /failed to fetch|load failed|networkerror|network error|importing a module|dynamically imported|responded with|could not load|error loading|decod|^Error no \w+$|arena light/i.test(text);
}

/**
 * A 3D view that couldn't be made: this round draws in 2D. Only a failed build marks WebGL unusable; a model or picture
 * that didn't download says nothing about the phone, so the next game, or this one again, tries 3D afresh (24 Dec 2026).
 */
export function noteViewFailed(error: unknown): void {
  if (!isLoadFailure(error)) markWebglFailed();
}

/** The device conditions that keep (or send) a game on its 2D renderer, read every frame. */
export function threeConditionsHold(): boolean {
  return !reducedMotion() && !arcadeReducedEffects();
}

const cpuHeavy = new Set(["orbit", "racing", "vertigo", "freekick"]);

/** The whole rule: switched on, a view exists, the device conditions hold and WebGL works. */
export function threeViewWanted(game: string): boolean {
  if (!threeSwitchOn(game) || undrawable.has(game) || !threeConditionsHold() || !webglAvailable()) return false;
  // These scenes can lose the first seconds of input compiling shaders
  // and switching back on CPU-only WebGL. Pick the flat view before
  // preload. Keep the normal GPU path and explicit full-quality requests.
  if (!software || !cpuHeavy.has(game)) return true;
  return !!overrideList() || (window as { __duelzEffects?: unknown }).__duelzEffects === "full" ||
    (import.meta.env.DEV && (window as { __DUELZ_3D_FULL__?: boolean }).__DUELZ_3D_FULL__ === true);
}

const loads = new Map<string, Promise<ThreeViewModule<never> | null>>();

/** The game's 3D view module (three.js with it), once; null when it fails to load (asked for again next time). */
export function loadThreeView(game: string): Promise<ThreeViewModule<never> | null> {
  let p = loads.get(game);
  if (!p) {
    const load = THREE_VIEWS[game];
    p = load
      ? load().catch(() => {
          loads.delete(game);
          return null;
        })
      : Promise.resolve(null);
    loads.set(game, p);
  }
  return p;
}

/** A game whose dealt stamp has a view of its own beside its older one. */
const LIVE_VIEW: Readonly<Record<string, string>> = { swerve: "swerverace" };

/**
 * Rooms and practice: called as the game's intro begins (RoundIntro, beside the art and sound preloads), so three.js,
 * the view and its models are in memory before the round starts. Does nothing unless the game's 3D view is wanted.
 * Only a head start: files that can't be had now (no signal) fail quietly, and the view itself then falls back to 2D.
 */
export function preloadThreeView(type: string): void {
  const game = LIVE_VIEW[type] ?? type;
  // Roofbound is dealt as the lava sprint (flipRev 19), drawn in 2D: its 3D view is for the older caves, which no intro deals.
  if (game === "flip" || !threeViewWanted(game)) return;
  loadThreeView(game).then((m) => m?.preload()).catch(() => undefined);
}
