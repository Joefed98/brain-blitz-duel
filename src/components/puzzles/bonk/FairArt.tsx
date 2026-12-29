/**
 * Bonk's fairground figures as small canvases of their own (the Now / Next banner's hats, the intro still's burrows), drawn
 * by the same code as the lawn's (whackFairArt.renderer.ts). Display only.
 */
import { useEffect, useRef } from "react";

import { drawFairFigure, FAIR_HAT_BOX } from "@/lib/arcade/whackFair.renderer";

type Figure = Parameters<typeof drawFairFigure>[1];
/** The part of each drawing to show, in hole units (x, y, width, height). */
const VIEW: Record<Figure, readonly [number, number, number, number]> = {
  gold: FAIR_HAT_BOX.gold,
  red: FAIR_HAT_BOX.red,
  burrow: [-66, -100, 132, 142],
  "gopher-gold": [-66, -100, 132, 142],
  "gopher-red": [-66, -100, 132, 142],
  hedgehog: [-66, -100, 132, 142],
};

/** One figure, as wide as its box; its height follows from the drawing's own shape. */
export function FairArt({ figure, className }: { figure: Figure; className?: string }) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const [x, y, w, h] = VIEW[figure];
  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    const paint = () => {
      const width = node.clientWidth, ratio = Math.min(3, window.devicePixelRatio || 1);
      const pw = Math.round(width * ratio), ph = Math.round((width * ratio * h) / w);
      if (pw < 1 || (node.width === pw && node.height === ph && node.dataset["drawn"] === figure)) return;
      node.width = pw;
      node.height = ph;
      node.dataset["drawn"] = figure;
      const ctx = node.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(pw / w, 0, 0, pw / w, (-x * pw) / w, (-y * pw) / w);
      drawFairFigure(ctx, figure);
    };
    paint();
    const watch = new ResizeObserver(paint);
    watch.observe(node);
    return () => watch.disconnect();
  }, [figure, x, y, w, h]);
  return <canvas ref={canvas} aria-hidden="true" className={className} style={{ aspectRatio: `${w} / ${h}` }} />;
}
