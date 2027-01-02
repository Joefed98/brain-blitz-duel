/** The page the race's films are shot on (rig.ts): the real view, 3D or 2D, driven by a run's own log on a held clock. */
import { setSvrLive } from "../../src/lib/arcade/swerveRace.live";
import { threeView } from "../../src/lib/three/games/swerverace3d";
import { drawSvr, svrNewView } from "../../src/lib/arcade/swerveRace.renderer";
import { preloadActionArt } from "../../src/lib/arcade/actionArt";
import { svrClone, svrInit, svrStep, type SvrState } from "../../src/lib/arcade/swerveRace";
import type { SvrLevel, SvrRev } from "../../src/lib/arcade/swerveRaceCourse";
type Ev = { t: number; a: number; b: number; c: number };
const w = window as unknown as Record<string, unknown>;
let view3d: Awaited<ReturnType<typeof threeView.create>> = null,
  s: SvrState,
  log = new Map<number, Ev>();
const V = svrNewView(),
  size = { width: innerWidth, height: innerHeight },
  flat = document.querySelector<HTMLCanvasElement>("#flat")!,
  deep = document.querySelector<HTMLCanvasElement>("#deep")!;
flat.width = size.width * devicePixelRatio;
flat.height = size.height * devicePixelRatio;
const g = flat.getContext("2d")!;
w["start"] = async (seed: number, level: SvrLevel, events: Ev[], three: boolean, rev: SvrRev) => {
  s = svrInit(seed, level, 5400, rev);
  log = new Map(events.map((e) => [e.t, e]));
  setSvrLive(V);
  await document.fonts.load("800 20px Archivo").catch(() => undefined);
  if (three)
    view3d = await threeView.create(deep, s, () => {
      w["lost"] = "lost";
    });
  else preloadActionArt("swerve");
  return !!view3d;
};
/** Steps to a tick and draws it there; the clock runs with the ticks. */
let flick = 0,
  fx = 0,
  fy = 0;
w["to"] = (tick: number, drawFrom: number) => {
  while (s.tick < tick && !s.done) {
    const e = log.get(s.tick + 1) ?? null,
      n = svrClone(s);
    svrStep(n, e);
    s = n;
    const act = e ? (e.c >> 1) & 7 : 0;
    if (act) {
      flick = s.tick;
      fx = act === 1 ? -1 : act === 2 ? 1 : 0;
      fy = act === 3 ? -1 : act === 4 ? 1 : 0;
    }
    if (s.tick < drawFrom) continue;
    const y = size.height - 84,
      k = Math.max(0, 1 - (s.tick - flick) / 14);
    V.thumbs.stick = { x: 84, y, tx: 84 + (s.ea / 8192) * 42, ty: y - (s.eb / 8192) * 42 };
    V.thumbs.engine =
      s.engine || k > 0 ? { x: size.width - 84, y, dx: fx * k * 40, dy: fy * k * 40 } : null;
    if (s.tick < tick) {
      const b = s;
      void b;
    }
    const now = s.tick * (1000 / 60);
    g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    if (view3d) {
      view3d.draw(s, size, devicePixelRatio, now);
      g.clearRect(0, 0, size.width, size.height);
      view3d.overlay(g, s, size);
    } else drawSvr(g, s, size, V, now);
  }
  return {
    tick: s.tick,
    v: Math.round(s.speed / 1092.27),
    done: s.done,
    part: s.part,
    cue: s.cue,
    lost: w["lost"],
  };
};
w["ready"] = true;
