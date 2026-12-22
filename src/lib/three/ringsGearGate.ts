/**
 * Turntable's 3D plate, the light half (ringsRev 5, comebacks build 2, 18 Dec 2026; display only): whether the plate is
 * drawn in three.js, and its module by dynamic import, so three.js never reaches the first screen or the game's own
 * chunk. No three.js import here (three.js only under src/lib/three/, and only in the heavy modules).
 *
 * The plate is drawn in 3D only when all of these hold; otherwise the 2D plate (SVG, seen straight down) draws:
 *  - the game is on THREE_PUZZLE_GAMES (src/config/threeConfig.ts), and a check has not set `window.__DUELZ_3D_OFF__`;
 *  - the engine's device conditions (gate.ts threeConditionsHold), read again every time the stage draws;
 *  - WebGL 2 works (gate.ts webglAvailable; a lost context or a failed build marks it unusable for the visit).
 * The tap layer, the tags and the finish words stay in the DOM over the canvas and take every touch.
 */
import { THREE_PUZZLE_GAMES } from "@/config/threeConfig";
import type { GearTrain } from "@/lib/duel/ringsGear";
import type { GearPlateLayout, GearPlatePose } from "./ringsGearBoard";
import { threeConditionsHold, webglAvailable } from "./gate";

export interface RingsGear3dView {
  /** Draws the plate for this layout and pose on the view's canvas (CSS px × ratio). */
  draw(train: GearTrain, layout: GearPlateLayout, pose: GearPlatePose, ratio: number): void;
  dispose(): void;
}

export interface RingsGear3dModule {
  /** Builds the view on `canvas`; null (or a throw) means the 2D plate draws. `onLost` fires on a lost context. */
  create(canvas: HTMLCanvasElement, onLost: () => void): RingsGear3dView | null;
}

/** Whether Turntable's plate is drawn in 3D on this device now. False on the server. */
export function ringsGear3dWanted(): boolean {
  if (typeof window === "undefined") return false;
  if ((window as unknown as { __DUELZ_3D_OFF__?: boolean }).__DUELZ_3D_OFF__ === true) return false;
  return THREE_PUZZLE_GAMES.includes("rings") && threeConditionsHold() && webglAvailable();
}

let load: Promise<RingsGear3dModule | null> | null = null;

/** The plate's 3D module (three.js with it), once a visit; null when it fails to load. */
export function loadRingsGear3d(): Promise<RingsGear3dModule | null> {
  load ??= import("@/lib/three/games/rings3d").then((m) => m.ringsGear3d as RingsGear3dModule).catch(() => null);
  return load;
}
