/** The hall under a live Curl Champ's canvas, for the match and for its replay: Practice's 3D one where the phone has it, and the drawn one where not. */
import { useEffect, useRef, type ReactNode } from "react";
import { useArenaThreeView } from "@/components/puzzles/useArenaThreeView";
import type { CurlingState } from "@/lib/arcade/curling";
import { CURL_PRESENT } from "@/lib/arcade/curling.renderer";
import { CURL_HALL_PICTURES } from "@/lib/arcade/curlingHall.renderer";
import { preloadSportsSprites } from "@/lib/arcade/sportsSprites";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { threeConditionsHold } from "@/lib/three/gate";
import { drawCurlTable, hallBox, type CurlPicture } from "./table.renderer";

export function useHall(first: CurlingState): { under: ReactNode; draw(ctx: CanvasRenderingContext2D, picture: CurlPicture, size: { width: number; height: number }, now: number): void } {
  const state = useRef(first);
  const three = useArenaThreeView("curling", true, state);
  // The frame loop keeps the draw of the first render, and the 3D canvas comes later.
  const latest = useRef(three);
  latest.current = three;
  useEffect(() => {
    preloadSportsSprites("curling-hall", CURL_HALL_PICTURES);
    return () => {
      CURL_PRESENT.aim = null;
    };
  }, []);
  return {
    under: three.canvas ? <canvas ref={three.canvas} aria-hidden="true" data-three-view="curling" data-three-fill="" className="pointer-events-none absolute inset-0 h-full w-full rounded-xl" style={{ opacity: three.shown ? 1 : 0 }} /> : null,
    draw(ctx, picture, size, now) {
      state.current = picture.look.s;
      const { view, canvas, fallback } = latest.current;
      const hall = view.current;
      let world = !hall;
      if (hall)
        try {
          if (!threeConditionsHold()) throw new Error("the 3D view's conditions no longer hold");
          const { x, width, height } = hallBox(size);
          if (canvas?.current) canvas.current.dataset["box"] = `${x.toFixed(1)},0`;
          CURL_PRESENT.aim = picture.aim;
          hall.draw(picture.look.s, { width, height }, arcadeCanvasRatio(), now);
        } catch {
          fallback();
          world = true;
        }
      drawCurlTable(ctx, picture, size, now, world);
    },
  };
}
