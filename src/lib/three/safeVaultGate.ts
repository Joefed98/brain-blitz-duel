/**
 * Safe Cracker's 3D vault, the light half (the Logic redesign, 14 Dec 2026; display only): whether the vault is drawn in
 * three.js, and its module by dynamic import, so three.js never reaches the first screen or the game's own chunk. No
 * three.js import here (three-tilt-check's rule: three.js only under src/lib/three/, and only in the heavy modules).
 *
 * The vault is drawn in 3D only when all of these hold; otherwise the stage draws the 2D vault (CSS) exactly as before:
 *  - the game is on THREE_PUZZLE_GAMES (src/config/threeConfig.ts), and a check has not set `window.__DUELZ_3D_OFF__`;
 *  - the arcade engine's device conditions (gate.ts threeConditionsHold: no reduced motion, no Battery saver, no low-end
 *    step-down), read again every time the stage draws;
 *  - WebGL 2 works (gate.ts webglAvailable; a lost context or a failed build marks it unusable for the visit).
 */
import { THREE_PUZZLE_GAMES } from "@/config/threeConfig";
import { threeConditionsHold, webglAvailable } from "./gate";
import type { SafeVaultModule } from "./safeVaultTypes";

/** Whether Safe Cracker's vault is drawn in 3D on this device now. False on the server. */
export function safeVaultWanted(): boolean {
  if (typeof window === "undefined") return false;
  if ((window as unknown as { __DUELZ_3D_OFF__?: boolean }).__DUELZ_3D_OFF__ === true) return false;
  return THREE_PUZZLE_GAMES.includes("safe") && threeConditionsHold() && webglAvailable();
}

let load: Promise<SafeVaultModule | null> | null = null;

/** The vault's 3D module (three.js with it), once a visit; null when it fails to load. */
export function loadSafeVault(): Promise<SafeVaultModule | null> {
  load ??= import("@/lib/three/games/safe3d").then((m) => m.safeVault as SafeVaultModule).catch(() => null);
  return load;
}
