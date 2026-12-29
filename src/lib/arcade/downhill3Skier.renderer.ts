/**
 * Downhill's skier in the flat view (downhillRev 3; December 2026; display only): pictures of the final Captain on his skis,
 * cut from the 3D view by scripts/shots/flat-cuts.ts, stood where the sim has him through the same chase camera. The
 * picture is the one nearest his lean and heading; what is left of the lean tips it a little, so nothing snaps.
 */
import { characterNow } from "./cast/cast";
import { castSheet, dressSheet } from "./cast/castSuit.renderer";
import { project } from "./chaseCam";
import { DH_BEAT, DH_LEAN_MAX, downhillBeat, type DownhillState } from "./downhill";
import { DOWNHILL_LEANS, DOWNHILL_YAWS, nearestOf } from "./downhillCuts";
import { DOWNHILL_FLAT, DOWNHILL_FLAT_URL } from "./downhillFlat.data";
import { dvX, dvZ, type HillCam } from "./downhillView";
import { drawCut, flatSheet, type FlatCut } from "./flatSheet";

/** Asked for as the stage opens, so the pictures are there by the first frame. */
export const loadDownhillFlat = (): void => Object.values(DOWNHILL_FLAT_URL).forEach((u) => void flatSheet(u));

let shade: { of: HTMLCanvasElement; c: HTMLCanvasElement } | null = null;
/** The same pictures as flat blue shapes, for the shadow he throws. */
function shadows(img: HTMLCanvasElement): HTMLCanvasElement {
  if (shade?.of === img) return shade.c;
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext("2d");
  if (g) {
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = "#6082cd"; // design-lint-ignore: game art (his shadow on the snow)
    g.fillRect(0, 0, c.width, c.height);
  }
  shade = { of: img, c };
  return c;
}

let ease = { tick: -1, tuck: 0 };
/** Which picture shows him, and what is left of his lean (radians to tip it by). */
export function skierCut(s: Readonly<DownhillState>, home: number, tuck: number): { name: keyof (typeof DOWNHILL_FLAT)["skier"]; tip: number } {
  if (home > 0.45) return { name: "rest", tip: 0 };
  const lean = Math.max(-1, Math.min(1, s.lean / DH_LEAN_MAX)), i = nearestOf(DOWNHILL_LEANS, lean), tip = (lean - DOWNHILL_LEANS[i]!) * 0.35, push = [...s.pops].reverse().find((p) => p.k === 7 || p.k === 8), age = push && !s.ended ? (s.tick - push.t) / 60 : 9;
  if (Math.abs(lean) < 0.25) {
    if (age < 0.09) return { name: "plant", tip };
    if (age < 0.42) return { name: "drive", tip };
    if (s.flat > 0 && !s.ended && tuck < 0.3) {
      const { off } = downhillBeat(s.flat);
      if ((off <= 0 ? -off : DH_BEAT - off) < 9) return { name: "plant", tip };
    }
    if (tuck > 0.3 && tuck < 0.7) return { name: "half", tip };
  }
  if (tuck >= 0.5) return { name: `t${i}` as "t0", tip };
  return { name: `s${i}${nearestOf(DOWNHILL_YAWS, Math.atan2(s.vx, Math.max(51, s.vy)))}` as "s00", tip };
}

/** Draws him; false until his pictures have arrived. `home` 0…1 how far he has come to rest over the line. */
export function drawDaySkier(ctx: CanvasRenderingContext2D, cam: HillCam, s: Readonly<DownhillState>, home: number, still: boolean): boolean {
  const his = flatSheet(DOWNHILL_FLAT_URL.skier);
  if (!his) return false;
  const who = characterNow();
  const img = who ? dressSheet(his, castSheet("downhill", who), who) : his;
  const x = dvX(s.px / 256), z = dvZ(s.py / 256), at = (X: number, up: number, Z: number) => project(cam, { x: X, y: cam.hill.y(Z) + up, z: Z }), feet = at(x, 0, z);
  if (!feet) return true;
  const want = s.tuck && !s.ended ? 1 : 0, ticks = s.tick - ease.tick;
  ease = { tick: s.tick, tuck: still || ticks < 0 || ticks > 90 ? want : ease.tuck + (want - ease.tuck) * (1 - Math.exp(-ticks / 9.6)) };
  const { name, tip } = skierCut(s, home, ease.tuck), cut = DOWNHILL_FLAT.skier[name] as FlatCut, roll = Math.atan2(cam.rs, cam.rc);
  // The day's shadow: back up the hill to the left, as the gates' own.
  const far = at(x - 1.24, 0, z - 0.72);
  if (far) {
    const [sx, sy, w, h, ax, ay, m] = cut as readonly [number, number, number, number, number, number, number], k = feet.k / m, tall = (feet.k * 0.92) / m;
    ctx.save();
    ctx.globalAlpha *= 0.5;
    ctx.translate(feet.x, feet.y);
    ctx.transform(k, 0, ((feet.x - far.x) * tall) / feet.k, ((feet.y - far.y) * tall) / feet.k, 0, 0);
    ctx.drawImage(shadows(img), sx, sy, w, h, -ax, -ay, w, h);
    ctx.restore();
  }
  drawCut(ctx, img, cut, feet.x, feet.y, feet.k, roll + tip);
  return true;
}
