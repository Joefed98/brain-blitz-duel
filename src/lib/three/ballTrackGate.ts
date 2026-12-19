/**
 * Ball Tracker's 3D board, the light half (btRev 11, comebacks build 2, 18 Dec 2026; display only): whether the board is
 * drawn in three.js, and its module by dynamic import, so three.js never reaches the first screen or the game's own
 * chunk. No three.js import here (three.js only under src/lib/three/, and only in the heavy modules).
 *
 * The board is drawn in 3D only when all of these hold; otherwise the 2D board (SVG) draws:
 *  - the game is on THREE_PUZZLE_GAMES (src/config/threeConfig.ts), and a check has not set `window.__DUELZ_3D_OFF__`;
 *  - the engine's device conditions (gate.ts threeConditionsHold: no reduced motion, no Battery saver, no low-end
 *    step-down), read again every time the stage draws;
 *  - WebGL 2 works (gate.ts webglAvailable; a lost context or a failed build marks it unusable for the visit).
 * The paddles' buttons, the tags and the finish words stay in the DOM over the canvas and take every touch.
 */
import { THREE_PUZZLE_GAMES } from "@/config/threeConfig";
import type { BtlBoard } from "@/lib/duel/ballTrackLogic";
import type { BtBoardLayout, BtBoardPose } from "./ballTrackBoard";
import { threeConditionsHold, webglAvailable } from "./gate";

export interface BallTrack3dView {
  /** Draws the board for this layout and pose on the view's canvas (CSS px × ratio). */
  draw(board: BtlBoard, layout: BtBoardLayout, pose: BtBoardPose, ratio: number): void;
  dispose(): void;
}

export interface BallTrack3dModule {
  /** Builds the view on `canvas`; null (or a throw) means the 2D board draws. `onLost` fires on a lost context. */
  create(canvas: HTMLCanvasElement, onLost: () => void): BallTrack3dView | null;
}

/** Whether Ball Tracker's board is drawn in 3D on this device now. False on the server. */
export function ballTrack3dWanted(): boolean {
  if (typeof window === "undefined") return false;
  if ((window as unknown as { __DUELZ_3D_OFF__?: boolean }).__DUELZ_3D_OFF__ === true) return false;
  return THREE_PUZZLE_GAMES.includes("balltrack") && threeConditionsHold() && webglAvailable();
}

let load: Promise<BallTrack3dModule | null> | null = null;

/** The board's 3D module (three.js with it), once a visit; null when it fails to load. */
export function loadBallTrack3d(): Promise<BallTrack3dModule | null> {
  load ??= import("@/lib/three/games/balltrack3d").then((m) => m.ballTrack3d as BallTrack3dModule).catch(() => null);
  return load;
}
