/**
 * Safe Cracker's 3D vault: the contract between the stage and the three.js module (types only, no three.js import).
 * Every length is in CSS px in the vault's own box (x right, y down from its top-left corner), the same numbers the DOM
 * door is laid out with, so the 3D door face (the plane the DOM drums sit on) is drawn 1:1 under them.
 */
export interface SafeVaultLayout {
  /** The vault box (the canvas's CSS size). */
  width: number;
  height: number;
  /** The door's rectangle (its face is the plane z = 0, the DOM door's own box). */
  door: { x: number; y: number; w: number; h: number };
  /** The spoked wheel's centre (in the door's own box) and its diameter. */
  wheel: { cx: number; cy: number; d: number };
  /** The CSS perspective (px) the DOM door swings with: the 3D camera's distance, so both project alike. */
  perspective: number;
}

export interface SafeVaultPose {
  /** The swing: 0 shut … 1 open (OPEN_DEG into the vault, round the hinge on the left). */
  open: number;
  /** The locking pins: 1 out into the frame, 0 drawn back into the door. */
  pins: number;
  /** The wheel's turn (degrees). */
  wheelDeg: number;
  /** The gold's light inside (0 … 1). */
  glow: number;
}

export interface SafeVaultView {
  /** Draws the vault for this layout and pose on the view's canvas (CSS px × ratio). */
  draw(layout: SafeVaultLayout, pose: SafeVaultPose, ratio: number): void;
  dispose(): void;
}

export interface SafeVaultModule {
  /** Builds the view on `canvas`; null (or a throw) means the 2D vault draws. `onLost` fires on a lost context. */
  create(canvas: HTMLCanvasElement, onLost: () => void): SafeVaultView | null;
}

/** How far the door swings open (degrees, its right edge into the vault): the gallery's 72°. */
export const SAFE_DOOR_OPEN_DEG = 72;
/** The camera's vertical field of view (degrees); the perspective is the distance that draws the face plane 1:1. */
export const SAFE_VAULT_FOV = 24;

/** The CSS perspective (px) for a vault `height` px tall: the 3D camera's distance from the door's face. */
export function safeVaultPerspective(height: number): number {
  return height / 2 / Math.tan((SAFE_VAULT_FOV * Math.PI) / 360);
}
