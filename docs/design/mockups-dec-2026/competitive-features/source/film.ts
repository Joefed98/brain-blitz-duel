/** In the page: window.film(run, ticks, scale) draws a stored run at those ticks with the app's own replay drawer (the one the replay player uses) and returns JPEG data URLs. */
import type { PuzzleData } from "@/lib/duel/types";
import { analyseRound } from "@/lib/replay/analyse";
import { makePlaybackDrawer } from "@/lib/replay/playback.renderer";
type Run = { puzzle: PuzzleData; answer: string };
export async function film(run: Run, ticks: number[], scale: number, warm = 90): Promise<{ w: number; h: number; shots: string[] }> {
  const { timeline } = analyseRound(run.puzzle, run.answer)!, d = makePlaybackDrawer(run.puzzle)!;
  timeline.scanAll();
  const c = document.createElement("canvas"); c.width = Math.round((d.worldW * scale) / 2) * 2; c.height = Math.round((d.worldH * scale) / 2) * 2;
  const g = c.getContext("2d")!, shots: string[] = [];
  let last = -99;
  const paint = (t: number, jumped: boolean) => { g.setTransform(scale, 0, 0, scale, 0, 0); g.clearRect(0, 0, d.worldW, d.worldH); d.draw(g, timeline.stateAt(t), jumped); };
  paint(Math.max(0, ticks[0]! - 1), true); await new Promise((r) => setTimeout(r, 900)); // sprites load on the first draw
  for (const t of ticks) {
    const far = t - last > 4 || t < last, from = far ? Math.max(0, t - warm) : last + 1;
    for (let k = from; k <= t; k++) paint(k, far && k === from);
    last = t; shots.push(c.toDataURL("image/jpeg", 0.92));
  }
  return { w: d.worldW, h: d.worldH, shots };
}
(window as never as Record<string, unknown>).film = film;
