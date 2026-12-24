/**
 * The arcade stage's 3D view (the 3D engine, 14 Dec 2026; display only). For a game whose 3D switch is on
 * (lib/three/gate.ts), loads its view (three.js comes with it, on demand) onto a second canvas under the stage's 2D
 * canvas. The stage keeps its sim loop, input log and pointer mapping exactly as they are; while the view is up it
 * draws the world through `view.draw` and the 2D layer through `view.overlay`, and on any failure, a lost context or
 * the device conditions turning (reduced motion, Battery saver, the low-end step-down) the view goes away and the 2D
 * renderer draws from the next frame. Nothing is loaded for a game whose switch is off.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { loadThreeView, markWebglFailed, noteViewFailed, threeConditionsHold, threeViewWanted } from "@/lib/three/gate";
import type { ThreeView } from "@/lib/three/view";

export interface ArenaThreeView<S> {
  /** The 3D canvas's ref, when the view is wanted (render it); null otherwise. */
  canvas: React.RefObject<HTMLCanvasElement | null> | null;
  /** Whether the 3D view is drawing (the 2D canvas then clears to transparent). */
  shown: boolean;
  /** The live view, read in the draw loop; null while it loads, after a fallback, or when not wanted. */
  view: React.RefObject<ThreeView<S> | null>;
  /** Drops the view for the rest of the stage's life: the 2D renderer draws from the next frame. */
  fallback: () => void;
}

export function useArenaThreeView<S>(game: string | undefined, active: boolean, state: React.RefObject<S>): ArenaThreeView<S> {
  const [wanted, setWanted] = useState(false);
  const [shown, setShown] = useState(false);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const view = useRef<ThreeView<S> | null>(null);
  const gaveUp = useRef(false);

  const fallback = useCallback(() => {
    gaveUp.current = true;
    const v = view.current;
    view.current = null;
    if (v) {
      try {
        v.dispose();
      } catch {
        /* already gone */
      }
    }
    setShown(false);
    setWanted(false);
  }, []);

  // Asked once the stage is on screen (never during server rendering): the switch, the conditions, WebGL.
  useEffect(() => {
    if (game && active && !gaveUp.current && threeViewWanted(game)) setWanted(true);
  }, [game, active]);

  useEffect(() => {
    if (!wanted || !game) return;
    let cancelled = false;
    void loadThreeView(game).then(async (mod) => {
      const node = canvas.current;
      if (cancelled || !mod || !node || !threeConditionsHold() || !mod.supports(state.current as never)) {
        if (!cancelled && !mod) fallback();
        return;
      }
      try {
        const v = (await mod.create(node, state.current as never, () => {
          markWebglFailed();
          fallback();
        })) as ThreeView<S> | null;
        if (cancelled) {
          v?.dispose();
          return;
        }
        if (!v) {
          markWebglFailed();
          fallback();
          return;
        }
        view.current = v;
        setShown(true);
      } catch (error) {
        if (!cancelled) {
          noteViewFailed(error);
          fallback();
        }
      }
    });
    return () => {
      cancelled = true;
      const v = view.current;
      view.current = null;
      v?.dispose();
      setShown(false);
    };
  }, [wanted, game, fallback, state]);

  return { canvas: wanted ? canvas : null, shown, view, fallback };
}
