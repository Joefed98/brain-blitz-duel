/**
 * Cue Ball's table on poolRev 9 as the signed look has it (December 2026; display only): a bright green cloth, cushions a
 * shade darker with a lit line along the nose, burl rails with a white inlay, cream leather round each pocket and a dark
 * hall. Drawn from above for the 2D view and, small, for the corner map; the burl is the 3D view's too. Every cushion and
 * pocket stands on the sim's own (POOL_CUSHIONS, POOL_JAWS, POOL_POCKETS). Older rounds keep the parlour table.
 */
import { artHash } from "./art.renderer";
import type { ArenaSceneView } from "./arenaScene.renderer";
import { POOL_BAULK_Y, POOL_CB, POOL_CL, POOL_CR, POOL_CT, POOL_CUSHIONS, POOL_JAWS, POOL_MID_Y, POOL_POCKETS, POOL_W } from "./pool";

const px = (u: number) => u / 256;

/** The hall's dark round the table. */
export const POOL_HALL = "#0E0703";
export const POOL_HALL_CLOTH = "#04782A";
const CUSHION = "#034F1D";
const NOSE = "#86D08C";
/** The cushions' depth and the rails' outer edge (world px outside the cloth). */
const CUSHION_D = 14;
const RAIL_D = 29;

/** Each cushion as the sim has it: its nose, then its two jaws back to the rail (world px). */
export const POOL_CUSHION_SHAPES: readonly { x: number; y: number }[][] = POOL_CUSHIONS.flatMap((c) => {
  const at = (x: number, y: number) => POOL_JAWS.find((j) => Math.abs(j.ax - x) < 3 && Math.abs(j.ay - y) < 3);
  const ja = at(c.ax, c.ay);
  const jb = at(c.bx, c.by);
  if (!ja || !jb) return [];
  return [
    [
      { x: px(c.ax), y: px(c.ay) },
      { x: px(c.bx), y: px(c.by) },
      { x: px(jb.bx), y: px(jb.by) },
      { x: px(ja.bx), y: px(ja.by) },
    ],
  ];
});

function canvasOf(w: number, h: number): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

let burl: HTMLCanvasElement | null = null;
/** Burl veneer, 256 x 256 and seamless: orange brown, dark clouds, tight eyes. The same every time. */
export function poolBurl(): HTMLCanvasElement | null {
  if (burl) return burl;
  const c = canvasOf(256, 256);
  const g = c?.getContext("2d");
  if (!c || !g) return null;
  g.fillStyle = "#B4571B";
  g.fillRect(0, 0, 256, 256);
  const blob = (i: number, salt: number, size: number, colour: string, a: number) => {
    const h = artHash(i, salt);
    const x = h % 256;
    const y = (h >>> 8) % 256;
    const r = size * (0.5 + ((h >>> 16) % 100) / 100);
    for (const ox of [0, -256, 256])
      for (const oy of [0, -256, 256]) {
        if (x + ox + r < 0 || x + ox - r > 256 || y + oy + r < 0 || y + oy - r > 256) continue;
        const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        q.addColorStop(0, `rgba(${colour},${a})`);
        q.addColorStop(1, `rgba(${colour},0)`);
        g.fillStyle = q;
        g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
      }
  };
  for (let i = 0; i < 46; i++) blob(i, 31, 34, i % 2 ? "228,124,44" : "96,34,8", 0.42);
  for (let i = 0; i < 170; i++) blob(i, 37, 11, i % 3 ? "78,24,4" : "240,146,62", 0.38);
  for (let i = 0; i < 420; i++) blob(i, 41, 3.4, i % 4 ? "58,16,2" : "255,176,92", 0.5);
  burl = c;
  return c;
}

function poly(ctx: CanvasRenderingContext2D, pts: readonly { x: number; y: number }[]): void {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
}

/** The hall over a rectangle: near black, a little warm light low on the far wall. */
export function paintPoolHall(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number): void {
  ctx.fillStyle = POOL_HALL;
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
}

/** The play screen round the table. */
export function poolHallScene(ctx: CanvasRenderingContext2D, view: ArenaSceneView): void {
  paintPoolHall(ctx, view.left, view.top, view.right, view.bottom);
}

/** The table from above in world px (POOL_W x POOL_H), with no balls. `plan`: the corner map's, plainer and darker. */
export function paintPoolHallTable(ctx: CanvasRenderingContext2D, plan = false): void {
  const l = POOL_CL - RAIL_D;
  const t = POOL_CT - RAIL_D;
  const w = POOL_CR - POOL_CL + RAIL_D * 2;
  const h = POOL_CB - POOL_CT + RAIL_D * 2;
  const wood = poolBurl();
  ctx.save();
  // The frame: a dark edge, the burl, lit from above.
  if (!plan) {
    ctx.shadowColor = "rgba(0,0,0,0.9)";
    ctx.shadowBlur = 14;
  }
  ctx.fillStyle = "#2A0F05";
  ctx.beginPath();
  ctx.roundRect(l, t, w, h, 16);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(l + 1.5, t + 1.5, w - 3, h - 3, 15);
  ctx.clip();
  const fill = wood ? ctx.createPattern(wood, "repeat") : null;
  if (fill && typeof DOMMatrix !== "undefined") fill.setTransform(new DOMMatrix().scale(0.42));
  ctx.fillStyle = fill ?? "#B4571B";
  ctx.fillRect(l, t, w, h);
  if (plan) {
    ctx.fillStyle = "rgba(44,12,4,0.35)";
    ctx.fillRect(l, t, w, h);
  }
  ctx.strokeStyle = "rgba(24,6,0,0.55)";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(l + 1, t + 1, w - 2, h - 2, 15);
  ctx.stroke();
  // The polish catches the lamps halfway down each long rail.
  if (!plan)
    for (const x of [l, POOL_CR + CUSHION_D])
      for (const y of [POOL_CT + 150, POOL_CB - 150]) {
        const s = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        s.addColorStop(0, "rgba(255,232,206,0.62)");
        s.addColorStop(0.5, "rgba(255,214,176,0.24)");
        s.addColorStop(1, "rgba(255,214,176,0)");
        ctx.save();
        ctx.translate(x + 7, y);
        ctx.scale(11, 76);
        ctx.fillStyle = s;
        ctx.fillRect(-1, -1, 2, 2);
        ctx.restore();
      }
  ctx.restore();
  // The white inlay down the middle of each rail, broken at the pockets, with its sights.
  if (!plan) {
    const m = 23;
    const lines: [number, number, number, number][] = [
      [56, POOL_CT - m, 334, POOL_CT - m],
      [56, POOL_CB + m, 334, POOL_CB + m],
    ];
    for (const x of [POOL_CL - m, POOL_CR + m]) lines.push([x, 82, x, POOL_MID_Y - 24], [x, POOL_MID_Y + 24, x, 674]);
    ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(40,10,0,0.55)";
    ctx.lineWidth = 3;
    const all = () => {
      ctx.beginPath();
      for (const [x0, y0, x1, y1] of lines) {
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
      }
      ctx.stroke();
    };
    all();
    ctx.strokeStyle = "#FBE9DC";
    ctx.lineWidth = 1.5;
    all();
    ctx.fillStyle = "#FFFFFF";
    for (const [x0, y0, x1, y1] of lines)
      for (const k of [0.25, 0.5, 0.75]) {
        const x = x0 + (x1 - x0) * k;
        const y = y0 + (y1 - y0) * k;
        ctx.beginPath();
        ctx.moveTo(x, y - 3);
        ctx.lineTo(x + 3, y);
        ctx.lineTo(x, y + 3);
        ctx.lineTo(x - 3, y);
        ctx.fill();
      }
  }
  // The cloth, out under the cushions, brightest under the lamps.
  ctx.fillStyle = plan ? "#0F4A28" : "#01350F";
  ctx.fillRect(POOL_CL - CUSHION_D, POOL_CT - CUSHION_D, POOL_CR - POOL_CL + CUSHION_D * 2, POOL_CB - POOL_CT + CUSHION_D * 2);
  const cx = (POOL_CL + POOL_CR) / 2;
  const light = ctx.createRadialGradient(cx, POOL_MID_Y + 20, 40, cx, POOL_MID_Y + 20, 400);
  light.addColorStop(0, plan ? "#22703F" : "#068030");
  light.addColorStop(0.55, plan ? "#1D673A" : "#037227");
  light.addColorStop(1, plan ? "#13502B" : "#00561A");
  ctx.fillStyle = light;
  ctx.fillRect(POOL_CL - 1, POOL_CT - 1, POOL_CR - POOL_CL + 2, POOL_CB - POOL_CT + 2);
  if (!plan) {
    // The nap: fine flecks, lying up the table.
    for (let i = 0; i < 2600; i++) {
      const q = artHash(i, 13);
      ctx.fillStyle = q % 2 ? "rgba(190,255,190,0.035)" : "rgba(0,20,0,0.07)";
      ctx.fillRect(POOL_CL + (q % (POOL_CR - POOL_CL)), POOL_CT + ((q >>> 9) % (POOL_CB - POOL_CT - 3)), 0.8, 2);
    }
  }
  // The cushions' shade on the cloth.
  const shade = (x0: number, y0: number, x1: number, y1: number) => {
    const s = ctx.createLinearGradient(x0, y0, x1, y1);
    s.addColorStop(0, `rgba(0,18,4,${plan ? 0.35 : 0.72})`);
    s.addColorStop(1, "rgba(0,18,4,0)");
    ctx.fillStyle = s;
    if (y0 === y1) ctx.fillRect(Math.min(x0, x1), POOL_CT, Math.abs(x1 - x0), POOL_CB - POOL_CT);
    else ctx.fillRect(POOL_CL, Math.min(y0, y1), POOL_CR - POOL_CL, Math.abs(y1 - y0));
  };
  shade(POOL_CL, 0, POOL_CL + 12, 0);
  shade(POOL_CR, 0, POOL_CR - 12, 0);
  shade(0, POOL_CT, 0, POOL_CT + 16);
  shade(0, POOL_CB, 0, POOL_CB - 9);
  // The baulk line and the spot.
  ctx.strokeStyle = plan ? "rgba(190,220,190,0.4)" : "rgba(222,240,206,0.72)";
  ctx.lineWidth = plan ? 2 : 1.2;
  ctx.beginPath();
  ctx.moveTo(POOL_CL + 1, POOL_BAULK_Y);
  ctx.lineTo(POOL_CR - 1, POOL_BAULK_Y);
  ctx.stroke();
  ctx.fillStyle = "rgba(226,246,214,0.85)";
  ctx.beginPath();
  ctx.arc(cx, POOL_CT + (POOL_CB - POOL_CT) * 0.22, 1.5, 0, Math.PI * 2);
  ctx.fill();
  // The cushions on the sim's own lines, lit along the nose.
  for (const c of POOL_CUSHION_SHAPES) {
    const [a, b, , d] = c as [{ x: number; y: number }, { x: number; y: number }, { x: number; y: number }, { x: number; y: number }];
    const g = a.y === b.y ? ctx.createLinearGradient(0, d.y, 0, a.y) : ctx.createLinearGradient(d.x, 0, a.x, 0);
    g.addColorStop(0, plan ? "#0E4324" : "#02350F");
    g.addColorStop(0.35, plan ? "#15522D" : CUSHION);
    g.addColorStop(1, plan ? "#175A32" : "#04631F");
    ctx.fillStyle = g;
    poly(ctx, c);
    ctx.fill();
    if (plan) continue;
    const ix = a.x === b.x ? Math.sign(d.x - a.x) * 1.6 : 0;
    const iy = a.y === b.y ? Math.sign(d.y - a.y) * 1.6 : 0;
    ctx.strokeStyle = NOSE;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(a.x + ix, a.y + iy);
    ctx.lineTo(b.x + ix, b.y + iy);
    ctx.stroke();
  }
  for (const p of POOL_POCKETS) paintPocket(ctx, px(p.x), px(p.y), px(p.r), p.corner, plan);
  ctx.restore();
}

/** A pocket: a dark leather well, and the cream collar round its outer side. */
function paintPocket(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, corner: boolean, plan: boolean): void {
  const out = Math.atan2(corner ? y - POOL_MID_Y : 0, x - POOL_W / 2);
  const dir = corner ? Math.atan2(Math.sign(Math.sin(out)), Math.sign(Math.cos(out))) : out;
  const well = ctx.createRadialGradient(x + Math.cos(dir) * r * 0.45, y + Math.sin(dir) * r * 0.45, 1, x, y, r);
  well.addColorStop(0, "#4A1C08");
  well.addColorStop(0.55, "#260C03");
  well.addColorStop(1, "#090200");
  ctx.fillStyle = well;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  const reach = corner ? 1.86 : 1.42;
  const ring = (rad: number, width: number, colour: string) => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.lineCap = "butt";
    ctx.beginPath();
    ctx.arc(x, y, rad, dir - reach, dir + reach);
    ctx.stroke();
  };
  ring(r + 3.6, 8, "rgba(20,5,0,0.6)");
  ring(r + 3.6, 6.4, plan ? "#B08A54" : "#C98A52");
  if (plan) return;
  ring(r + 4.2, 4.4, "#F0C590");
  ring(r + 5, 1.6, "#FFE6C2");
  ring(r + 0.9, 1.1, "#FFD9A6");
}
