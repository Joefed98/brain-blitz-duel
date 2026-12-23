/**
 * Codebreaker's 3D board, the light half (Logic, Dec 2026; display only): whether the board is drawn in three.js, and its
 * module by dynamic import, so three.js never reaches the first screen or the game's own chunk. No three.js import here
 * (three.js only under src/lib/three/, and only in the heavy modules). Safe Cracker's vault gate's rules:
 *  - the game is on THREE_PUZZLE_GAMES (src/config/threeConfig.ts), and a check has not set `window.__DUELZ_3D_OFF__`;
 *  - the arcade engine's device conditions (gate.ts threeConditionsHold: no reduced motion, no Battery saver, no low-end
 *    step-down), read again every time the stage draws;
 *  - WebGL 2 works (gate.ts webglAvailable; a lost context or a failed build marks it unusable for the visit).
 * Otherwise the stage draws the 2D board (src/puzzles/codebreakerScene.ts), the same picture.
 */
import { THREE_PUZZLE_GAMES } from "@/config/threeConfig";
import type { CodebreakerBoardModule } from "./codebreakerBoardTypes";
import { threeConditionsHold, webglAvailable } from "./gate";

/** Whether Codebreaker's board is drawn in 3D on this device now. False on the server. */
export function codebreakerBoardWanted(): boolean {
  if (typeof window === "undefined") return false;
  if ((window as unknown as { __DUELZ_3D_OFF__?: boolean }).__DUELZ_3D_OFF__ === true) return false;
  return THREE_PUZZLE_GAMES.includes("codebreaker") && threeConditionsHold() && webglAvailable();
}

let load: Promise<CodebreakerBoardModule | null> | null = null;

/** The board's 3D module (three.js with it), once a visit; null when it fails to load. */
export function loadCodebreakerBoard(): Promise<CodebreakerBoardModule | null> {
  load ??= import("@/lib/three/games/codebreaker3d").then((m) => m.codebreakerBoard as CodebreakerBoardModule).catch(() => null);
  return load;
}
