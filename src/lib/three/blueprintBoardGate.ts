/**
 * Blueprint's 3D build, the light half (Pattern, Dec 2026; display only): whether the build is drawn in three.js, and its
 * module by dynamic import, so three.js never reaches the first screen or the game's own chunk. No three.js import here.
 * Codebreaker's board gate's rules (codebreakerBoardGate.ts): the game is on THREE_PUZZLE_GAMES, no check has set
 * `window.__DUELZ_3D_OFF__`, the device conditions hold (gate.ts threeConditionsHold) and WebGL 2 works. Otherwise the
 * stage draws the 2D build (src/puzzles/blueprintScene.ts), the same picture.
 */
import { THREE_PUZZLE_GAMES } from "@/config/threeConfig";
import type { BlueprintBoardModule } from "./blueprintBoardTypes";
import { threeConditionsHold, webglAvailable } from "./gate";

/** Whether Blueprint's build is drawn in 3D on this device now. False on the server. */
export function blueprintBoardWanted(): boolean {
  if (typeof window === "undefined") return false;
  if ((window as unknown as { __DUELZ_3D_OFF__?: boolean }).__DUELZ_3D_OFF__ === true) return false;
  return THREE_PUZZLE_GAMES.includes("blueprint") && threeConditionsHold() && webglAvailable();
}

let load: Promise<BlueprintBoardModule | null> | null = null;

/** The build's 3D module (three.js with it), once a visit; null when it fails to load. */
export function loadBlueprintBoard(): Promise<BlueprintBoardModule | null> {
  load ??= import("@/lib/three/games/blueprint3d").then((m) => m.blueprintBoard as BlueprintBoardModule).catch(() => null);
  return load;
}
