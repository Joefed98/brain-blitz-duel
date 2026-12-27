import { drawSwallow } from "../src/lib/arcade/swallow.renderer";
import { drawFlail } from "../src/lib/arcade/flail.renderer";
import { swallowGameFor } from "../src/lib/arcade/swallow";
import { flailGameFor } from "../src/lib/arcade/flail";
import { preloadSpaceArt } from "../src/lib/arcade/spaceArt.renderer";
import { decodeInputEvents } from "../src/lib/arcade/engine";
(window as any).bench = async (id: string, w: number, h: number, ratio: number, seed: number, events: any[], until: number, frames: number) => {
  preloadSpaceArt(id as any);
  await new Promise((r) => setTimeout(r, 1200));
  const g: any = id === "swallow" ? swallowGameFor("normal") : flailGameFor("normal");
  let s = g.init(seed); let k = 0; let cur: any = null;
  const step = () => { const now: any[] = []; while (k < events.length && events[k].t <= s.tick) now.push(events[k++]); s = g.step(s, now[now.length-1] ?? null); };
  const cv = document.createElement("canvas"); cv.width = w * ratio; cv.height = h * ratio; const c = cv.getContext("2d")!; document.body.append(cv);
  const draw: any = id === "swallow" ? drawSwallow : drawFlail;
  while (s.tick < until) step();
  const flush = () => c.getImageData(0, 0, 1, 1);
  const ts: number[] = [];
  for (let i = 0; i < frames; i++) { step(); step(); c.setTransform(ratio, 0, 0, ratio, 0, 0); const t0 = performance.now(); draw(c, s, { width: w, height: h }); flush(); ts.push(performance.now() - t0); }
  ts.sort((a, b) => a - b);
  return { med: +ts[ts.length >> 1]!.toFixed(1), p90: +ts[Math.floor(ts.length * 0.9)]!.toFixed(1), tick: s.tick };
};
