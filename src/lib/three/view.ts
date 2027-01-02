/**
 * The contract between the arcade stage and a game's 3D view (14 Dec 2026; types only, no three.js import).
 *
 * The stage (ArcadeCanvasStage's `view3d`) owns the sim loop, the input log, the 2D canvas and its pointer mapping, all
 * unchanged. When the gate (gate.ts) says yes it loads the game's module, gives it a second canvas laid exactly over the
 * world box (under the 2D canvas, taking no touches) and, every frame it draws, calls `draw` with the sim's state
 * (read only) and then `overlay` on the 2D canvas, cleared to transparent, for the HUD and the shared success layer.
 * Any failure (a throw, a lost context, the device conditions turning) disposes the view and the 2D renderer draws
 * from the next frame.
 */
import type { CanvasSize } from "@/lib/arcade/engine";
import type { GameLook } from "@/lib/arcade/skins/look";

export interface ThreeView<S> {
  /** Draws the world for this state on the view's canvas (CSS size `size`, the arena's world box). */
  draw(state: Readonly<S>, size: CanvasSize, ratio: number, nowMs: number): void;
  /** Draws the 2D layer over it (the HUD, words and finishes), on the stage's cleared 2D canvas. */
  overlay(ctx: CanvasRenderingContext2D, state: Readonly<S>, size: CanvasSize): void;
  /**
   * How dark the finish has made the world (0–1, a black overlay's alpha), so the stage dims the scenery beyond the
   * world box with it (Iron Wall's brick wall below the world, Joe's review round 2 of #762). Optional: 0 when absent.
   */
  finishShade?(): number;
  /**
   * The player's equipped look for this game (24 Dec 2026; display only): asked before every draw, so a look that
   * arrives after the view was built is put on then. Optional: a view without it draws the game's default.
   */
  setLook?(look: GameLook): void;
  dispose(): void;
}

export interface ThreeViewModule<S> {
  /** Whether this state's revision has a 3D look (older stamps keep the 2D renderer). */
  supports(state: Readonly<S>): boolean;
  /** Starts fetching the view's models (RoundIntro); never rejects. */
  preload(): Promise<void>;
  /**
   * Builds the view on `canvas`; null (or a throw) means the 2D renderer draws. `onLost` fires on a lost context, or with
   * "drawing" when the context stands but this game's picture can't be drawn on this phone.
   */
  create(canvas: HTMLCanvasElement, state: Readonly<S>, onLost: (why?: "drawing") => void): Promise<ThreeView<S> | null>;
}
