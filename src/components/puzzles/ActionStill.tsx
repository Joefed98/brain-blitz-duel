import { useEffect, useRef } from "react";
import { canvasRatio } from "@/lib/battery";
import { actionArtVersion, preloadActionArt } from "@/lib/arcade/actionArt";

/**
 * An Action intro still (December 2026; display only): CardStill for a game whose look is drawn from pictures. It draws one
 * frame at once and again as the game's pictures arrive (they are asked for here, so they are there when the round starts).
 */
export function ActionStill({ game, width, height, draw, caption, shownW = 150 }: { game: string; width: number; height: number; draw: (ctx: CanvasRenderingContext2D, size: { width: number; height: number }) => void; caption: string; shownW?: number }) {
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
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, shownW, shownH);
      // Drawn at the world's own size, scaled down whole.
      ctx.scale(shownW / width, shownH / height);
      draw(ctx, { width, height });
    };
    paint();
    // A few looks while the pictures come in; then it rests.
    const timers = [80, 200, 400, 800, 1600, 3200, 6000].map((ms) => setTimeout(paint, ms));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <canvas ref={ref} width={shownW} height={shownH} aria-hidden="true" style={{ width: shownW, height: shownH, borderRadius: 10 }} />
      <p className="text-center text-xs text-muted-foreground">{caption}</p>
    </div>
  );
}
