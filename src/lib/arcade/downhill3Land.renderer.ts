/**
 * What stands beside Downhill's course in the flat view (downhillRev 3; December 2026; display only): pictures of the 3D
 * view's own chalets, spruces, church, people, sky and peaks, cut by scripts/shots/flat-cuts.ts. Every drawing here
 * returns false until its picture has arrived, and the renderer then draws its own plain shape.
 */
import { camSpace, screenOf, type Projected } from "./chaseCam";
import { DOWNHILL_FLAT, DOWNHILL_FLAT_URL } from "./downhillFlat.data";
import type { HillCam } from "./downhillView";
import { flatSheet, type FlatCut } from "./flatSheet";

type Ctx = CanvasRenderingContext2D;
type Land = keyof (typeof DOWNHILL_FLAT)["land"];

/** The pictures, plain and at two depths of the day's air. */
const AIR = [0.26, 0.5] as const;
let made: { of: HTMLCanvasElement; pale: HTMLCanvasElement[] } | null = null;
function sheet(haze: number): HTMLCanvasElement | null {
  const img = flatSheet(DOWNHILL_FLAT_URL.land);
  if (!img || haze < AIR[0] / 2) return img;
  if (made?.of !== img)
    made = {
      of: img,
      pale: AIR.map((a) => {
        const c = document.createElement("canvas");
        c.width = img.width;
        c.height = img.height;
        const g = c.getContext("2d");
        if (g) {
          g.drawImage(img, 0, 0);
          g.globalCompositeOperation = "source-atop";
          g.globalAlpha = a;
          g.fillStyle = "#cfe0f5"; // design-lint-ignore: game art (daylight)
          g.fillRect(0, 0, c.width, c.height);
        }
        return c;
      }),
    };
  return made.pale[haze < (AIR[0] + AIR[1]) / 2 ? 0 : 1]!;
}

/** One of them, its foot at `p`, `size` times its own size in metres. */
export function drawLand(ctx: Ctx, name: Land, p: Projected, haze: number, size = 1, lift = 0, see?: { x0: number; y0: number; x1: number; y1: number }): boolean {
  const img = sheet(haze);
  if (!img) return false;
  const [sx, sy, w, h, ax, ay, m] = DOWNHILL_FLAT.land[name] as FlatCut as readonly [number, number, number, number, number, number, number], k = (p.k * size) / m;
  const x = p.x - ax * k, y = p.y - ay * k - lift;
  // Beside the camera a chalet is drawn many times the picture's size, all of it out of sight.
  if (see && (x > see.x1 || x + w * k < see.x0 || y > see.y1 || y + h * k < see.y0)) return true;
  ctx.drawImage(img, sx, sy, w, h, x, y, w * k, h * k);
  return true;
}

/** How far off the peaks stand (m), and how much of the hill's fall ahead they keep down with (downhillMtnWorld.ts). */
const FAR = 1000, KEEP = 0.86;
/** The sky and the peaks behind everything; `drop` is how steeply the hill falls ahead (m a metre). */
export function drawPeaks(ctx: Ctx, cam: HillCam, drop: number, x0: number, y0: number, x1: number, y1: number): boolean {
  const img = flatSheet(DOWNHILL_FLAT_URL.sky);
  if (!img) return false;
  const [sx, sy, w, h, ax, ay, f] = DOWNHILL_FLAT.sky.sky, side = w / 2 / f, up = ay / f, down = (h - ay) / f, step = side / 9;
  const at = (az: number, e: number) => {
    const c = camSpace(cam, { x: cam.pos.x + Math.sin(az) * FAR, y: cam.pos.y + (Math.tan(e) - drop * KEEP) * FAR, z: cam.pos.z + Math.cos(az) * FAR });
    return c.z > 1 ? screenOf(cam, c) : null;
  };
  ctx.fillStyle = "#4b8cd9"; // design-lint-ignore: game art (sky)
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (let i = 0; i < 18; i++) {
    const az = -side + i * step, a = at(az, 0), b = at(az + step, 0);
    if (!a || !b || b.x < x0 || a.x > x1) continue;
    // In bands, each at its own height: a flat picture of the sky stretches towards its top.
    for (let n = 0, e1 = -down; n < 5; n++) {
      const e0 = e1, p = at(az + step / 2, e0);
      e1 = -down + ((n + 1) / 5) * (up + down);
      const q = at(az + step / 2, e1);
      if (!p || !q || p.y < y0) break;
      ctx.drawImage(img, sx + ax + az * f, sy + (up - e1) * f + (n === 4 ? 0.5 : 0), step * f, (e1 - e0) * f - (n === 0 || n === 4 ? 0.5 : 0), a.x, q.y - 0.4, b.x - a.x + 0.8, p.y - q.y + 0.8);
    }
  }
  return true;
}
