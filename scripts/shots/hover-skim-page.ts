/** The page side of hover-skim-clip.ts: a run's states drawn with the game's own renderer. */
import { drawHoverSkim } from "../../src/lib/arcade/hoverSkim.renderer";
import { hoverSkimAdvance, hoverSkimGameFor, type HoverSkimState } from "../../src/lib/arcade/hoverSkim";
import type { Level } from "../../src/lib/levels/levels";

const w = window as unknown as Record<string, unknown>;
let states: HoverSkimState[] = [];
w["load"] = (seed: number, level: Level, best: number, acts: number[]) => {
  let s = { ...hoverSkimGameFor(level, best).init(seed) };
  states = [{ ...s }];
  for (const a of acts) {
    s = { ...s };
    hoverSkimAdvance(s, a);
    states.push(s);
  }
  return states.length;
};
w["frame"] = (i: number, W: number, H: number, ratio: number) => {
  const cv = document.querySelector("canvas")!;
  if (cv.width !== W * ratio) {
    cv.width = W * ratio;
    cv.height = H * ratio;
    cv.style.width = `${W}px`;
    cv.style.height = `${H}px`;
  }
  const c = cv.getContext("2d")!;
  c.setTransform(ratio, 0, 0, ratio, 0, 0);
  drawHoverSkim(c, states[Math.min(states.length - 1, i)]!, { width: W, height: H });
};
/** How long a frame takes to draw, ms (the canvas read back, so the drawing is really done). */
w["cost"] = (from: number, n: number, W: number, H: number, ratio: number) => {
  const c = document.querySelector("canvas")!.getContext("2d")!;
  const t = performance.now();
  for (let i = 0; i < n; i++) (w["frame"] as (a: number, b: number, d: number, e: number) => void)(from + i, W, H, ratio);
  c.getImageData(0, 0, 1, 1);
  return (performance.now() - t) / n;
};
