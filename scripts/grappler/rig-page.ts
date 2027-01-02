/** The page Grappler's films are shot on (rig.ts): the real view, driven by a run's own log on a held clock. */
import { drawGrapplerRace } from "../../src/lib/arcade/grapplerRaceEnd.renderer";
import { grClone, grInit, grStep, type GrState } from "../../src/lib/arcade/grapplerRace";
import type { GrLevel } from "../../src/lib/arcade/grapplerLevels";
import { setGrThumb } from "../../src/lib/arcade/grapplerRace.live";
import { actionEdges } from "../../src/lib/arcade/actionFoot.renderer";
type Ev = { t: number; a: number; b: number; c: number };
const w = window as unknown as Record<string, unknown>;
let s: GrState, log = new Map<number, Ev>(), foot = 0;
const cv = document.querySelector<HTMLCanvasElement>("#play")!, edge = document.querySelector<HTMLCanvasElement>("#foot")!;
w["start"] = (seed: number, level: GrLevel, best: number, events: Ev[], under: number) => {
  foot = under;
  const d = devicePixelRatio;
  cv.width = innerWidth * d;
  cv.height = (innerHeight - foot) * d;
  cv.style.height = `${innerHeight - foot}px`;
  edge.width = innerWidth * d;
  edge.height = Math.max(1, foot * d);
  edge.style.cssText = `top:${innerHeight - foot}px;height:${foot}px`;
  if (foot) actionEdges.set(cv, edge.getContext("2d")!);
  s = grInit(seed, level, best);
  log = new Map(events.map((e) => [e.t, e]));
};
w["to"] = (tick: number, from: number, end = -1) => {
  const g = cv.getContext("2d")!, size = { width: innerWidth, height: innerHeight - foot }, d = devicePixelRatio;
  const shot = () => {
    g.setTransform(d, 0, 0, d, 0, 0);
    setGrThumb(s.down ? { x: size.width - 62, y: size.height - 120, pull: s.pull / 8 } : null);
    drawGrapplerRace(g, s, size, end >= 0 ? end : false);
  };
  while (s.tick < tick && !s.done && s.tick < 5400) {
    const n = grClone(s);
    grStep(n, log.get(s.tick + 1) ?? null);
    s = n;
    if (s.tick >= from) shot();
  }
  shot();
  return { tick: s.tick, done: s.done, mode: s.mode, turns: s.turns };
};
w["ready"] = true;
