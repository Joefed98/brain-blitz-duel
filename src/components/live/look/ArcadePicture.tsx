import { useEffect, useMemo, useRef } from "react";

import { NO_LOOK, type GameLook } from "@/lib/arcade/skins/look";
import { arenaFrame, canvasRatio, cancelArenaFrame } from "@/lib/battery";
import type { PuzzleData } from "@/lib/duel/types";
import { makePlaybackDrawer } from "@/lib/replay/playback.renderer";
import { fitOf } from "@/lib/live/look/fit";
import type { LookSeat } from "@/lib/live/look/seat";

/** Another player's arcade game as they see it, played again on this phone from what their phone sent (src/lib/live/look/seat.ts). */
export function ArcadePicture({ watched, puzzle, look = NO_LOOK, character, name }: { watched: LookSeat; puzzle: PuzzleData; look?: GameLook | undefined; character: string | null; name: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawer = useMemo(() => makePlaybackDrawer(puzzle, character ? { ...look, character } : look), [puzzle, look, character]);
  useEffect(() => {
    const el = canvas.current;
    if (!el || !drawer) return;
    let jumped = true;
    let frame = 0;
    const loop: FrameRequestCallback = () => {
      frame = arenaFrame(loop);
      const ctx = el.getContext("2d");
      if (!ctx) return;
      const ratio = canvasRatio();
      const w = Math.max(1, Math.round(el.clientWidth * ratio));
      const h = Math.max(1, Math.round(el.clientHeight * ratio));
      if (el.width !== w || el.height !== h) {
        el.width = w;
        el.height = h;
      }
      if (watched.step(Date.now())) jumped = true;
      if (!watched.sim || !watched.heard) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const fit = drawer.drawIn ? fitOf(puzzle, drawer.worldW, w / ratio, h / ratio) : null;
      if (fit) {
        ctx.setTransform(fit.sx * ratio, 0, 0, fit.sy * ratio, 0, 0);
        drawer.drawIn!(ctx, watched.sim.state, fit);
      } else {
        const scale = Math.min(w / drawer.worldW, h / drawer.worldH);
        ctx.setTransform(scale, 0, 0, scale, (w - drawer.worldW * scale) / 2, (h - drawer.worldH * scale) / 2);
        drawer.draw(ctx, watched.sim.state, jumped);
      }
      jumped = false;
    };
    frame = arenaFrame(loop);
    return () => cancelArenaFrame(loop, frame);
  }, [drawer, puzzle, watched]);
  return <canvas ref={canvas} className="wm-canvas" role="img" aria-label={`${name}’s screen`} />;
}
