import { useEffect, useRef } from "react";
import { canvasRatio } from "@/lib/battery";
import { actionArtVersion, preloadActionArt } from "@/lib/arcade/actionArt";

/** The last frame of a stored run, drawn by the game's own renderer (One Bolt, Hit Me; display only, never a grade). */
export function RunEndPicture({ game, width, height, shownW, label, draw }: { game: string; width: number; height: number; shownW: number; label: string; draw: (ctx: CanvasRenderingContext2D, size: { width: number; height: number }) => void }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const shownH = Math.round((shownW * height) / width);
  useEffect(() => {
    const node = ref.current;
    const ctx = node?.getContext("2d");
    if (!node || !ctx) return;
    preloadActionArt(game);
    const ratio = canvasRatio();
    node.width = Math.round(shownW * ratio);
    node.height = Math.round(shownH * ratio);
    let seen = -1;
    const paint = () => {
      if (seen === actionArtVersion()) return;
      seen = actionArtVersion();
      ctx.setTransform((shownW * ratio) / width, 0, 0, (shownH * ratio) / height, 0, 0);
      ctx.clearRect(0, 0, width, height);
      draw(ctx, { width, height });
    };
    paint();
    const timers = [80, 250, 700, 1800, 4000].map((ms) => setTimeout(paint, ms));
    return () => timers.forEach(clearTimeout);
  }, [game, width, height, shownW, shownH, draw]);
  return <canvas ref={ref} role="img" aria-label={label} className="block shrink-0 self-center rounded-xl" style={{ width: shownW, height: shownH }} />;
}
