/** A board's canvas, fitted to its box. */
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";

/** The canvas at its box's size and the phone's ratio, ready to draw in CSS px. */
export function sized(node: HTMLCanvasElement | null, wrap: HTMLElement | null): { width: number; height: number } | null {
  const ctx = node?.getContext("2d");
  if (!node || !ctx || !wrap) return null;
  const [width, height] = [wrap.clientWidth, wrap.clientHeight];
  if (width < 1 || height < 1) return null;
  const ratio = arcadeCanvasRatio();
  const [w, h] = [Math.round(width * ratio), Math.round(height * ratio)];
  if (node.width !== w || node.height !== h) {
    node.width = w;
    node.height = h;
  }
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { width, height };
}
