// Round 5 table plastics, portals and lighting from 03-pinball.html.
import { light as glow, unlight as noGlow } from "./gallery.renderer";
type Ctx = CanvasRenderingContext2D;
type Pt = [number, number];
export function tube(ctx: Ctx, pts: Pt[], fill: string, edge: string, w: number) {
  const path = () => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  };
  const nrm = (a: Pt, b: Pt): Pt => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      d = Math.hypot(dx, dy) || 1;
    return [-dy / d, dx / d];
  };
  // one offset point per vertex: the segment's normal at the ends, the mitre (bisector) at a bend
  const side = (o: number): Pt[] =>
    pts.map((p, i) => {
      const n1 = i > 0 ? nrm(pts[i - 1]!, p) : null,
        n2 = i < pts.length - 1 ? nrm(p, pts[i + 1]!) : null;
      const first = (n1 ?? n2)!;
      let [nx, ny] = first;
      if (n1 && n2) {
        nx += n2[0];
        ny += n2[1];
      }
      const len = Math.hypot(nx, ny) || 1;
      nx /= len;
      ny /= len;
      const k = w / 2 / Math.max(0.5, nx * first[0] + ny * first[1]);
      return [p[0] + nx * k * o, p[1] + ny * k * o];
    });
  ctx.save();
  ctx.lineCap = "butt";
  ctx.lineJoin = "miter";
  ctx.miterLimit = 4;
  ctx.save();
  ctx.translate(4, 6);
  ctx.strokeStyle = "rgba(0,0,0,0.35)";
  ctx.lineWidth = w + 4;
  path();
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = fill;
  ctx.lineWidth = w;
  path();
  ctx.stroke();
  ctx.setLineDash([2, 5]);
  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.lineWidth = w - 6;
  path();
  ctx.stroke();
  ctx.setLineDash([]);
  glow(ctx, edge, 10);
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1.6;
  for (const o of [-1, 1]) {
    ctx.beginPath();
    side(o).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  }
  noGlow(ctx);
  portal(ctx, pts[0]!, pts[1]!, edge, w);
  portal(ctx, pts[pts.length - 1]!, pts[pts.length - 2]!, edge, w);
  ctx.restore();
}
// Today's square tunnel portal: a dark mouth across the tube's end, framed in the tube's colour, its lit lip on the
// end line itself (local +y runs into the tube).
export function portal(ctx: Ctx, at: Pt, into: Pt, edge: string, w: number) {
  const hw = w / 2 + 1;
  ctx.save();
  ctx.translate(at[0], at[1]);
  ctx.rotate(Math.atan2(into[1] - at[1], into[0] - at[0]) - Math.PI / 2);
  const g = ctx.createLinearGradient(0, 0, 0, 11);
  g.addColorStop(0, "rgba(4,2,10,0.95)");
  g.addColorStop(1, "rgba(16,7,30,0.55)");
  ctx.fillStyle = g;
  ctx.fillRect(-hw, 0, hw * 2, 11);
  glow(ctx, edge, 8);
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-hw, 0, hw * 2, 11);
  ctx.fillStyle = edge;
  ctx.fillRect(-hw - 0.5, -1, hw * 2 + 1, 2);
  noGlow(ctx);
  ctx.restore();
}
// Today's three short cyan posts beside the ramp mouths (pinball4.ts P4_RAMPS posts: one right of the left mouth,
// one each side of the right mouth), drawn as today's lit guide rails with a chrome cap, ending level with the mouth.
export function mouthPost(ctx: Ctx, x: number, y0: number, y1: number) {
  capsule(ctx, x, y0, x, y1, 2.6, "rgba(0,0,0,0.5)", 1.5, 2.5);
  capsule(ctx, x, y0, x, y1, 2.6, "#0E7F72");
  glow(ctx, "#3DFFE0", 6);
  capsule(ctx, x, y0, x, y1, 1.7, "#3DFFE0", -0.4, 0);
  noGlow(ctx);
  capsule(ctx, x, y0, x, y1, 0.5, "rgba(236,255,251,0.9)", -0.8, 0);
  chromePost(ctx, x, y0, 3.4);
}
export function tri(ctx: Ctx, x: number, y: number, sz: number, col: string, lit: boolean, a = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.beginPath();
  ctx.moveTo(0, -sz);
  ctx.lineTo(sz, sz * 0.7);
  ctx.lineTo(-sz, sz * 0.7);
  ctx.closePath();
  if (lit) {
    glow(ctx, col, 12);
    ctx.fillStyle = col;
    ctx.fill();
    noGlow(ctx);
  } else {
    ctx.fillStyle = "rgba(20,60,40,0.85)";
    ctx.fill();
  }
  ctx.restore();
}
// Today's 3D parts (pinball.renderer.ts): capsules with a contact shadow, a bevel edge, a body and a specular line.
export function capsule(
  ctx: Ctx,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  r: number,
  col: string,
  dx = 0,
  dy = 0,
) {
  ctx.strokeStyle = col;
  ctx.lineWidth = r * 2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(ax + dx, ay + dy);
  ctx.lineTo(bx + dx, by + dy);
  ctx.stroke();
}
export function chromePost(ctx: Ctx, x: number, y: number, r: number) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, 0.3, x, y, r);
  g.addColorStop(0, "#FFFFFF");
  g.addColorStop(0.45, "#C6CEDC");
  g.addColorStop(1, "#4E5666");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}
export function starPath(ctx: Ctx, x: number, y: number, ro: number, ri: number) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? ri : ro,
      a = -Math.PI / 2 + (i * Math.PI) / 5;
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
}
// Today's star bumper, a little bigger (R 21, today 17): contact shadow, a bevelled pink skirt, a dark domed cap
// with a rim light, the magenta star; a hit lights the cap white-pink.
export function bumper(ctx: Ctx, x: number, y: number, R: number, hit: boolean) {
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.beginPath();
  ctx.arc(x + 3, y + 4, R - 1, 0, Math.PI * 2);
  ctx.fill();
  glow(ctx, "#FF4DFF", hit ? 30 : 18);
  const rg = ctx.createLinearGradient(x - R, y - R, x + R, y + R);
  rg.addColorStop(0, "#FFB3FF");
  rg.addColorStop(0.45, "#FF4DFF");
  rg.addColorStop(1, "#7A1680");
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.arc(x, y, R, 0, Math.PI * 2);
  ctx.fill();
  noGlow(ctx);
  ctx.strokeStyle = "rgba(60,0,60,0.6)";
  ctx.lineWidth = 1;
  ctx.stroke();
  const cg = ctx.createRadialGradient(x - 5, y - 6, 1, x, y, R - 4);
  cg.addColorStop(0, hit ? "#FFE6FF" : "#6E3784");
  cg.addColorStop(0.6, hit ? "#FF7AF0" : "#2E0C3A");
  cg.addColorStop(1, hit ? "#B02AA8" : "#1A0522");
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.arc(x, y, R - 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,200,255,0.6)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, R - 7, Math.PI * 1.05, Math.PI * 1.55);
  ctx.stroke();
  starPath(ctx, x, y, 9, 3.8);
  ctx.fillStyle = hit ? "#FFFFFF" : "rgba(255,77,255,0.95)";
  ctx.fill();
  ctx.fillStyle = "rgba(255,230,255,0.85)";
  ctx.beginPath();
  ctx.arc(x - 0.5, y - 0.5, 1.8, 0, Math.PI * 2);
  ctx.fill();
}
// Today's slingshot: purple plastic with fine pink hatching and a lit inner triangle, under a bevelled gold rail.
export function sling(ctx: Ctx, pts: Pt[], hit: boolean) {
  const [a, m, b] = pts as [Pt, Pt, Pt];
  ctx.save();
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  const g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
  g.addColorStop(0, "#4A1878");
  g.addColorStop(1, "#2A0C4C");
  ctx.fillStyle = g;
  ctx.fill();
  ctx.clip();
  ctx.strokeStyle = "rgba(255,110,220,0.28)";
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  for (let d = -160; d < 160; d += 4) {
    ctx.moveTo(a[0] + d, a[1] - 20);
    ctx.lineTo(a[0] + d + 70, a[1] + 150);
  }
  ctx.stroke();
  const cx = (a[0] + m[0] + b[0]) / 3,
    cy = (a[1] + m[1] + b[1]) / 3;
  ctx.beginPath();
  pts.forEach(([x, y], i) => {
    const X = cx + (x - cx) * 0.5,
      Y2 = cy + (y - cy) * 0.5;
    i ? ctx.lineTo(X, Y2) : ctx.moveTo(X, Y2);
  });
  ctx.closePath();
  const ig = ctx.createRadialGradient(cx, cy, 1, cx, cy, 26);
  ig.addColorStop(0, hit ? "rgba(255,240,255,0.95)" : "rgba(255,190,250,0.6)");
  ig.addColorStop(1, "rgba(255,77,255,0.2)");
  ctx.fillStyle = ig;
  ctx.fill();
  ctx.strokeStyle = "rgba(255,160,240,0.75)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
  // the gold rail on the hypotenuse, bevelled (shadow, dark edge, gold body, white spec), chrome posts at the ends
  const [p, q] = [a, b];
  capsule(ctx, p[0], p[1], q[0], q[1], 4, "rgba(0,0,0,0.5)", 2, 3);
  capsule(ctx, p[0], p[1], q[0], q[1], 4, "#A8820F");
  glow(ctx, "#FFD84A", hit ? 18 : 6);
  capsule(ctx, p[0], p[1], q[0], q[1], 2.9, "#FFD84A", -0.4, -0.6);
  noGlow(ctx);
  capsule(ctx, p[0], p[1], q[0], q[1], 0.7, "rgba(255,248,214,0.95)", -1, -1.6);
  for (const [x, y] of pts) chromePost(ctx, x, y, 4);
}
// Today's drop target: an orange capsule with a contact shadow, a rust edge and a peach specular line.
export function dropTarget(ctx: Ctx, x: number, y: number, up: boolean, hit: boolean) {
  if (!up) {
    capsule(ctx, x - 7, y, x + 7, y, 3, "rgba(255,138,60,0.22)");
    return;
  }
  capsule(ctx, x - 7, y, x + 7, y, 4, "rgba(0,0,0,0.5)", 1.5, 3);
  capsule(ctx, x - 7, y, x + 7, y, 4, "#A9461A");
  glow(ctx, "#FF8A3C", hit ? 20 : 8);
  capsule(ctx, x - 7, y, x + 7, y, 3.8, "#FF8A3C", 0, -0.6);
  noGlow(ctx);
  capsule(ctx, x - 7, y, x + 7, y, 0.75, "#FFD3B2", -0.5, -2.2);
}
// Today's spinner: a brushed-chrome bar across the orbit lane (gold while lit), turning after the ball goes through.
export function spinner(ctx: Ctx, x0: number, x1: number, y: number, t: number, lit: boolean) {
  const ph = lit ? (t % 700) / 700 : 0,
    cos = Math.cos(ph * 14 * Math.PI),
    h = 2 + 8 * Math.abs(ph > 0 ? cos : 1);
  const y0 = y - h / 2,
    body = ctx.createLinearGradient(0, y0, 0, y0 + h);
  body.addColorStop(0, lit ? "#FFF0B0" : "#F2F6FC");
  body.addColorStop(0.5, lit ? "#C99A1E" : "#8C98A8");
  body.addColorStop(1, lit ? "#6E5108" : "#3E4656");
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.fillRect(x0 + 2, y0 + 4, x1 - x0, h);
  if (lit) glow(ctx, "#FFD84A", 10);
  ctx.fillStyle = body;
  ctx.fillRect(x0, y0, x1 - x0, h);
  noGlow(ctx);
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.fillRect(x0 + 2, cos >= 0 ? y0 : y0 + h - 1, x1 - x0 - 4, 1);
  for (const x of [x0, x1]) chromePost(ctx, x, y, 3.2);
}
