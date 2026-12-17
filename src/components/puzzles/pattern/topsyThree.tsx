/**
 * Topsy-Turvy's 3D board on the page (the Pattern redesign, 14 Dec 2026; display only, no three.js import here): the
 * engine's arcade-stage hook (useArenaThreeView) hosts the view on a transparent canvas laid over the live board's
 * square box, and this file runs its frames. The stage keeps a `Topsy3dFrame` (topsy3dLayout.ts) of what the board
 * shows and calls `kick()` whenever it changes; the canvas draws while anything moves (a roll, the tip, a finish) and
 * stops when the board is still, so an idle board costs nothing.
 *
 * The 2D board stays mounted under the canvas (its measures, labels and checks unchanged) and is only hidden while the
 * 3D view draws. The view goes away for the rest of the round, and the 2D board shows, on reduced motion, Battery
 * saver, the low-end step-down (each read every frame, lib/three/gate.ts threeConditionsHold), no WebGL, a lost context
 * or any throw, as the engine's other fallbacks. The switch is the engine's (THREE_ENGINE_GAMES, `?3d=gravity` in a
 * development build, the device key or a check's `window.__DUELZ_3D__`): with it off nothing 3D is loaded at all.
 */
import { useCallback, useEffect, useRef, type RefObject } from "react";

import { useArenaThreeView } from "@/components/puzzles/useArenaThreeView";
import { canvasRatio } from "@/lib/battery";
import { threeConditionsHold } from "@/lib/three/gate";
import type { Topsy3dFrame } from "@/lib/three/games/topsy3dLayout";

/** After the frame says nothing moves, a few more frames are drawn (the tip's settle and the last ball's sink). */
const TAIL_MS = 120;

export interface TopsyThree {
  /** Render this canvas over the board (null when the 3D view is not wanted). */
  canvas: RefObject<HTMLCanvasElement | null> | null;
  /** The 3D view is drawing: hide the 2D board's art. */
  shown: boolean;
  /** The frame changed: draw (and keep drawing while anything moves). */
  kick: () => void;
}

export function useTopsyThree(live: boolean, frame: RefObject<Topsy3dFrame>): TopsyThree {
  const three = useArenaThreeView<Topsy3dFrame>("gravity", live, frame);
  const raf = useRef<number | null>(null);
  const { view, shown, fallback } = three;
  const canvasRef = three.canvas;

  const step = useCallback(() => {
    raf.current = null;
    const v = view.current;
    const node = canvasRef?.current;
    if (!v || !node) return;
    // The device conditions are read every frame: reduced motion, Battery saver or the low-end step-down end the view.
    if (!threeConditionsHold()) {
      fallback();
      return;
    }
    const now = performance.now();
    try {
      v.draw(frame.current, { width: node.clientWidth, height: node.clientHeight }, canvasRatio(), now);
    } catch (e) {
      // Development builds keep the reason for the checks and the frame tool (never in production).
      if (import.meta.env?.DEV) (window as unknown as { __duelzTopsy3dError?: string }).__duelzTopsy3dError = String(e);
      fallback();
      return;
    }
    if (now < frame.current.busyUntil + TAIL_MS) raf.current = requestAnimationFrame(step);
  }, [view, canvasRef, frame, fallback]);

  const kick = useCallback(() => {
    if (raf.current === null && typeof requestAnimationFrame === "function") raf.current = requestAnimationFrame(step);
  }, [step]);

  // The first frame once the view is up (and again if the canvas is resized).
  useEffect(() => {
    if (!shown) return;
    kick();
    const node = canvasRef?.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => kick());
    ro.observe(node);
    return () => ro.disconnect();
  }, [shown, kick, canvasRef]);

  useEffect(
    () => () => {
      if (raf.current !== null) cancelAnimationFrame(raf.current);
      raf.current = null;
    },
    [],
  );

  return { canvas: three.canvas, shown, kick };
}
