/**
 * Crazy Golf from above in the signed look (December 2026: the pier at dusk; golfRev 5 on, display only): the hole the
 * 3D view stands on its deck (three/games/minigolf3d.ts), painted for the 2D view, its map and the reveal. The same
 * pieces in the same colours: mown turf in a cream kerb with a brass line, the striped windmill and towers, spring,
 * soft and steering pads, the navy flag. Everything that collides stands on the sim's own segments and circles.
 */
import type { ArenaSceneView } from "./arenaScene.renderer";
import { px } from "./engine";
import { MG_CUP_R, MG_MILL_H, MG_MILL_PHI, MG_PAD_ABSORB, MG_PAD_SPRING, MG_SAIL_R, MG_TUNNEL_R, mgMillAngle, mgSails, type MgHole } from "./minigolf";
import { paintBunkersV3, paintGroundLight, paintPondsV3 } from "./minigolfV3Ground.renderer";
import { ANG_FULL } from "./trig";

const CREAM = "#F2DDC8";
const CREAM_LIT = "#FFF4E4";
const CREAM_DARK = "#B9917C";
const RED = "#C4263E";
const RED_DARK = "#7E1428";
const NAVY = "#1E3478";
const BRASS = "#D9A441";
const TEAL = "#1F7F72";
const TEAL_DARK = "#0E4640";

/** Whether a hole is drawn this way: golfRev 5's own holes and every one since. */
export const pierHole = (h: MgHole): boolean => h.pads !== undefined;

const outlines = new WeakMap<MgHole, [number, number][]>();
/**
 * The fairway's drawn edge (world px): the sim's own outline with each corner turned in a curve, as the signed kerb's. A
 * curve leaves its corner by at most 1.8 px, inside the 2 px of the bounds rule. Both views draw it.
 */
export function pierOutline(h: MgHole): [number, number][] {
  const known = outlines.get(h);
  if (known) return known;
  const pts: [number, number][] = [];
  for (let i = 0; i < h.poly.length; i += 2) {
    const q: [number, number] = [px(h.poly[i]!), px(h.poly[i + 1]!)];
    const l = pts[pts.length - 1];
    if (!l || Math.hypot(l[0] - q[0], l[1] - q[1]) > 0.01) pts.push(q);
  }
  const n = pts.length;
  const out: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const p = pts[i]!;
    const a = pts[(i + n - 1) % n]!;
    const b = pts[(i + 1) % n]!;
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]);
    const lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const ux = [(a[0] - p[0]) / la, (a[1] - p[1]) / la] as const;
    const uy = [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb] as const;
    // Half the angle the way turns through here, and the curve that keeps within 1.8 px of the corner.
    const half = (Math.PI - Math.acos(Math.max(-1, Math.min(1, ux[0] * uy[0] + ux[1] * uy[1])))) / 2;
    if (half < 0.03) {
      out.push(p);
      continue;
    }
    const cut = Math.min(3.6 / Math.sin(half), la * 0.48, lb * 0.48);
    for (let k = 0; k <= 6; k++) {
      const t = k / 6;
      const u = (1 - t) * (1 - t);
      const v = t * t;
      out.push([p[0] + ux[0] * cut * u + uy[0] * cut * v, p[1] + ux[1] * cut * u + uy[1] * cut * v]);
    }
  }
  outlines.set(h, out);
  return out;
}

function outline(ctx: CanvasRenderingContext2D, h: MgHole): void {
  ctx.beginPath();
  for (const [x, y] of pierOutline(h)) ctx.lineTo(x, y);
  ctx.closePath();
}
const circle = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void => {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
};
const line = (ctx: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number): void => {
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.stroke();
};
const noise = (n: number): number => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};

/** The pier's boards, laid across the picture in the evening light. */
export function paintPierDeck(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, plank = 15): void {
  ctx.fillStyle = "#7C4F40";
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (let j = Math.floor(y0 / plank); j * plank < y1; j++) {
    const y = j * plank;
    ctx.fillStyle = `hsl(${13 + noise(j) * 6} ${30 + noise(j + 40) * 8}% ${35 + noise(j + 90) * 9}%)`;
    ctx.fillRect(x0, y, x1 - x0, plank);
    ctx.fillStyle = "rgba(255,206,170,.16)";
    ctx.fillRect(x0, y + 0.8, x1 - x0, 1);
    ctx.fillStyle = "rgba(34,12,12,.62)";
    ctx.fillRect(x0, y + plank - 1.2, x1 - x0, 1.4);
    ctx.fillStyle = "rgba(60,26,20,.13)";
    for (let k = 0; k < 3; k++) ctx.fillRect(x0, y + 3 + noise(j * 7 + k) * (plank - 6), x1 - x0, 0.7);
    const cut = x0 + noise(j + 7) * (x1 - x0);
    ctx.fillStyle = "rgba(34,12,12,.5)";
    ctx.fillRect(cut, y, 1.2, plank);
  }
}

/** The arena slot round the 2D world. */
export function pierScene(ctx: CanvasRenderingContext2D, view: ArenaSceneView): void {
  const { left, top, right, bottom } = view;
  paintPierDeck(ctx, left, top, right, bottom);
  // Measured on the world, not on the piece painted: the world's own canvas and the scene round it must meet unseen.
  const cx = view.worldW / 2;
  const cy = view.worldH * 0.42;
  const g = ctx.createRadialGradient(cx, cy, Math.min(view.worldW, view.worldH) * 0.3, cx, cy, Math.max(view.worldW, view.worldH) * 0.9);
  g.addColorStop(0, "rgba(255,170,96,.12)");
  g.addColorStop(1, "rgba(30,14,40,.4)");
  ctx.fillStyle = g;
  ctx.fillRect(left, top, right - left, bottom - top);
}

/** A wall on its sim segment: cream timber with a lit edge, capped red (`cap`) or crenellated. */
function wall(ctx: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, r: number, kind: "cap" | "castle" | "rail"): void {
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(6,18,8,.34)";
  ctx.lineWidth = 2 * r;
  line(ctx, ax + 2, ay + 3, bx + 2, by + 3);
  ctx.strokeStyle = CREAM_DARK;
  line(ctx, ax, ay, bx, by);
  ctx.strokeStyle = kind === "rail" ? "#FFFFFF" : CREAM;
  ctx.lineWidth = Math.max(1, 2 * r - 1.6);
  line(ctx, ax - 0.4, ay - 0.5, bx - 0.4, by - 0.5);
  if (kind === "cap") {
    ctx.strokeStyle = RED;
    ctx.lineWidth = Math.max(1.4, 2 * r - 3.4);
    line(ctx, ax, ay, bx, by);
    ctx.strokeStyle = "rgba(255,170,160,.6)";
    ctx.lineWidth = 0.8;
    line(ctx, ax - r * 0.25, ay - r * 0.3, bx - r * 0.25, by - r * 0.3);
  } else if (kind === "castle") {
    const l = Math.hypot(bx - ax, by - ay);
    ctx.lineCap = "butt";
    ctx.setLineDash([7, 6]);
    ctx.lineDashOffset = -3;
    ctx.strokeStyle = CREAM_LIT;
    ctx.lineWidth = 2 * r - 1;
    if (l > 8) line(ctx, ax, ay, bx, by);
  }
  ctx.restore();
}

/** A striped round tower from above: its wall's stripes round the rim, its copper cone and gold ball. */
function tower(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, colour: string): void {
  ctx.fillStyle = "rgba(6,18,8,.4)";
  circle(ctx, x + 3, y + 5, r);
  ctx.fill();
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 ? colour : CREAM;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, r, (i / 16) * Math.PI * 2, ((i + 1) / 16) * Math.PI * 2);
    ctx.fill();
  }
  cone(ctx, x, y, r * 0.76);
}
function cone(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r);
  g.addColorStop(0, "#6FC9B8");
  g.addColorStop(0.5, TEAL);
  g.addColorStop(1, TEAL_DARK);
  ctx.fillStyle = g;
  circle(ctx, x, y, r);
  ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = "#F0C45E";
  circle(ctx, x, y, Math.max(1.6, r * 0.16));
  ctx.fill();
}

/** The landing pads, each exactly its sim circle: plush, lime spring turf on white, the navy steering plate. */
function pads(ctx: CanvasRenderingContext2D, h: MgHole): void {
  for (const p of h.pads ?? []) {
    const x = px(p.x);
    const y = px(p.y);
    const r = px(p.r);
    ctx.save();
    circle(ctx, x, y, r);
    if (p.kind === MG_PAD_ABSORB) {
      ctx.fillStyle = "#0B4420";
      ctx.fill();
      ctx.clip();
      ctx.lineWidth = 0.9;
      for (let i = 0; i < 150; i++) {
        const a = noise(i) * Math.PI * 2;
        const d = Math.sqrt(noise(i + 300)) * r;
        ctx.strokeStyle = i % 3 ? "#14602C" : "#2B8340";
        line(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d, x + Math.cos(a) * d + 1.4, y + Math.sin(a) * d - 3);
      }
    } else if (p.kind === MG_PAD_SPRING) {
      ctx.fillStyle = "#FFF9EE";
      ctx.fill();
      const g = ctx.createRadialGradient(x, y, 1, x, y, r - 2);
      g.addColorStop(0, "#D9F07A");
      g.addColorStop(0.55, "#A5D63C");
      g.addColorStop(1, "#6FAE22");
      ctx.fillStyle = g;
      circle(ctx, x, y, r - 2.4);
      ctx.fill();
      ctx.strokeStyle = "rgba(60,110,16,.45)";
      ctx.lineWidth = 1.2;
      for (const k of [0.35, 0.65]) {
        circle(ctx, x, y, r * k);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = NAVY;
      ctx.fill();
      ctx.strokeStyle = BRASS;
      ctx.lineWidth = 2.2;
      circle(ctx, x, y, r - 1.1);
      ctx.stroke();
      ctx.translate(x, y);
      ctx.rotate(Math.atan2(p.dy, p.dx));
      ctx.scale(r, r);
      ctx.fillStyle = "#F6ECD9";
      ctx.beginPath();
      for (const [a, b] of [[0.68, 0], [0.1, 0.46], [0.1, 0.17], [-0.58, 0.17], [-0.58, -0.17], [0.1, -0.17], [0.1, -0.46]] as const) ctx.lineTo(a, b);
      ctx.fill();
    }
    ctx.restore();
  }
}

/** The windmill standing on its house: the tower rises away from the doorway, under the turning sails. */
function millTower(ctx: CanvasRenderingContext2D, m: NonNullable<MgHole["windmills"]>[number]): void {
  const H = m.h ?? MG_MILL_H;
  const top = -H - 20;
  const foot = 24;
  const head = 15;
  ctx.save();
  ctx.translate(px(m.x), px(m.y));
  if (!m.across) ctx.rotate(-Math.PI / 2);
  const wide = (y: number) => foot + ((head - foot) * (y + 9)) / (top + 9);
  for (let i = 0; i < 7; i++) {
    const at = (k: number, y: number) => (k / 3.5 - 1) * wide(y);
    ctx.fillStyle = i % 2 ? CREAM : RED;
    ctx.beginPath();
    ctx.moveTo(at(i, -9), -9);
    ctx.lineTo(at(i + 1, -9), -9);
    ctx.lineTo(at(i + 1, top), top);
    ctx.lineTo(at(i, top), top);
    ctx.fill();
  }
  const shade = ctx.createLinearGradient(-foot, 0, foot, 0);
  shade.addColorStop(0, "rgba(255,240,220,.16)");
  shade.addColorStop(0.5, "rgba(0,0,0,0)");
  shade.addColorStop(1, "rgba(40,6,24,.42)");
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.moveTo(-foot, -9);
  ctx.lineTo(foot, -9);
  ctx.lineTo(head, top);
  ctx.lineTo(-head, top);
  ctx.fill();
  const g = ctx.createLinearGradient(-head, 0, head, 0);
  g.addColorStop(0, "#3FA595");
  g.addColorStop(1, TEAL_DARK);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-head - 3, top);
  ctx.quadraticCurveTo(-head * 0.7, top - 12, 0, top - 24);
  ctx.quadraticCurveTo(head * 0.7, top - 12, head + 3, top);
  ctx.fill();
  ctx.fillStyle = "#F0C45E";
  circle(ctx, 0, top - 25, 2.2);
  ctx.fill();
  ctx.restore();
}

/** A won round's windmills (the 2D finish sets it): their bulbs coming up (0 to 1), and the turn (radians) run on since. */
export const pierWin = { lit: 0, turn: 0 };
/** The windmill's sails on the sim's tick: cream lattice, red and navy cloth; their feet in the doorway are the sim's own. */
export function drawPierWindmill(ctx: CanvasRenderingContext2D, m: NonNullable<MgHole["windmills"]>[number], tick: number): void {
  const { lit, turn } = pierWin;
  const base = (mgMillAngle(m, tick) / ANG_FULL) * Math.PI * 2 + turn;
  const H = m.h ?? MG_MILL_H;
  const W = m.sw ?? 14;
  const LEN = Math.floor(H / Math.cos((MG_MILL_PHI / ANG_FULL) * Math.PI * 2)) + 1;
  ctx.save();
  ctx.translate(px(m.x), px(m.y));
  if (!m.across) ctx.rotate(-Math.PI / 2);
  ctx.beginPath();
  ctx.rect(-LEN - 10, -H - LEN - 10, (LEN + 10) * 2, H + LEN + 10 + MG_SAIL_R);
  ctx.clip();
  ctx.translate(0, -H);
  for (let k = 0; k < 4; k++) {
    ctx.save();
    ctx.rotate(-(base + (k * Math.PI) / 2) * (m.across ? 1 : -1));
    ctx.fillStyle = "rgba(0,0,0,.26)";
    ctx.fillRect(-W / 2 + 3, 14, W, LEN - 14);
    ctx.fillStyle = k % 2 ? RED : NAVY;
    ctx.fillRect(-W / 2, 13, W, LEN - 13);
    ctx.fillStyle = CREAM_LIT;
    ctx.fillRect(-1.6, 0, 3.2, LEN);
    ctx.strokeStyle = CREAM_LIT;
    ctx.lineWidth = 1.1;
    ctx.strokeRect(-W / 2, 13, W, LEN - 13);
    for (let t = 19; t < LEN; t += 7) line(ctx, -W / 2, t, W / 2, t);
    for (let t = 16; lit > 0.01 && t < LEN; t += 11) {
      const g = ctx.createRadialGradient(0, t, 0, 0, t, 9);
      g.addColorStop(0, `rgba(255,214,120,${(0.75 * lit).toFixed(3)})`);
      g.addColorStop(1, "rgba(255,190,90,0)");
      ctx.fillStyle = g;
      ctx.fillRect(-9, t - 9, 18, 18);
    }
    ctx.fillStyle = "#FFE9B0";
    for (let t = 16; t < LEN; t += 11) {
      circle(ctx, 0, t, 1.5);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.fillStyle = BRASS;
  circle(ctx, 0, 0, 6);
  ctx.fill();
  ctx.fillStyle = "#FBE3A4";
  circle(ctx, -1.6, -1.8, 2);
  ctx.fill();
  ctx.restore();
  if (turn) return;
  for (const { seg: s } of mgSails(m, tick)) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = RED_DARK;
    ctx.lineWidth = MG_SAIL_R * 2;
    line(ctx, px(s.ax), px(s.ay), px(s.bx), px(s.by));
    ctx.strokeStyle = CREAM_LIT;
    ctx.lineWidth = MG_SAIL_R;
    line(ctx, px(s.ax), px(s.ay), px(s.bx), px(s.by));
    ctx.restore();
  }
}

/** The turf loop standing over its lane, leaning away from the player. */
function loop(ctx: CanvasRenderingContext2D, l: NonNullable<MgHole["loops"]>[number]): void {
  const ax = px(l.ax);
  const ay = px(l.ay);
  const bx = px(l.bx);
  const by = px(l.by);
  const len = Math.hypot(bx - ax, by - ay);
  ctx.save();
  ctx.translate((ax + bx) / 2, (ay + by) / 2);
  ctx.rotate(Math.atan2(l.dy, l.dx));
  const rx = Math.min(len * 0.28, 30);
  const ry = 30;
  ctx.fillStyle = "rgba(6,18,8,.3)";
  ctx.beginPath();
  ctx.ellipse(6, 12, rx + 4, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  const ring = (w: number, colour: string, a0 = 0, a1 = Math.PI * 2) => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.ellipse(0, -ry + 2, rx, ry, 0, a0, a1);
    ctx.stroke();
  };
  ring(15, "#8A5A48");
  ring(13, CREAM);
  ring(8.5, "#2C7E33");
  ring(8.5, "rgba(4,26,10,.45)", Math.PI * 0.55, Math.PI * 1.5);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    ctx.strokeStyle = i % 2 ? RED : CREAM_LIT;
    ctx.lineWidth = 2.2;
    line(ctx, c * (rx - 7), -ry + 2 + s * (ry - 7), c * (rx + 7), -ry + 2 + s * (ry + 7));
  }
  ctx.restore();
}

/** The whole still hole; `deck` paints the pier under it too (the map and the reveal, which have no scene of their own). */
export function paintPierHole(ctx: CanvasRenderingContext2D, h: MgHole, deck: boolean): void {
  const b = h.box;
  if (deck) paintPierDeck(ctx, b.x - 40, b.y - 40, b.x + b.w + 40, b.y + b.h + 40);
  ctx.save();
  ctx.lineJoin = "round";
  // The kerb, outside the fairway's edge, with its brass line.
  outline(ctx, h);
  ctx.save();
  ctx.shadowColor = "rgba(20,6,16,.6)";
  ctx.shadowBlur = 12;
  ctx.shadowOffsetX = 4;
  ctx.shadowOffsetY = 7;
  ctx.strokeStyle = CREAM_DARK;
  ctx.lineWidth = 20;
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = CREAM;
  ctx.lineWidth = 17.6;
  ctx.stroke();
  ctx.strokeStyle = CREAM_LIT;
  ctx.lineWidth = 12;
  ctx.stroke();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 10.6;
  ctx.stroke();
  ctx.strokeStyle = CREAM;
  ctx.lineWidth = 8.4;
  ctx.stroke();
  ctx.fillStyle = "#2F8A34";
  ctx.fill();
  paintGroundLight(ctx, h);
  ctx.save();
  outline(ctx, h);
  ctx.clip();
  ctx.strokeStyle = "rgba(4,20,8,.16)";
  for (const w of [16, 10, 5]) {
    ctx.lineWidth = w;
    ctx.stroke();
  }
  // The way each slope runs.
  ctx.strokeStyle = "rgba(240,255,220,.4)";
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  for (const s of h.slopes) {
    const l = Math.hypot(s.ax, s.ay) || 1;
    const dx = s.ax / l;
    const dy = s.ay / l;
    for (let k = -1; k <= 1; k++) {
      const x = px(s.x0 + s.x1) / 2 + dx * k * 15;
      const y = px(s.y0 + s.y1) / 2 + dy * k * 15;
      ctx.beginPath();
      ctx.moveTo(x - dx * 5 - dy * 8, y - dy * 5 + dx * 8);
      ctx.lineTo(x, y);
      ctx.lineTo(x - dx * 5 + dy * 8, y - dy * 5 - dx * 8);
      ctx.stroke();
    }
  }
  ctx.restore();
  // A hole as wide as the view has its kerb outside the picture: its inner lip (within the 2 px of the bounds rule) shows.
  if (b.w >= 388) {
    outline(ctx, h);
    ctx.strokeStyle = CREAM_LIT;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = BRASS;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  paintBunkersV3(ctx, h, "#EFCB9C");
  paintPondsV3(ctx, h, "#E4C2A2");
  for (const q of h.bridges ?? []) bridge(ctx, px(q.x0), px(q.y0), px(q.x1), px(q.y1));
  pads(ctx, h);
  for (const t of h.tunnels ?? [])
    for (const [x, y, colour] of [[px(t.x), px(t.y), RED], [px(t.ox), px(t.oy), NAVY]] as const) {
      ctx.fillStyle = colour === RED ? "#0A0D14" : "rgba(4,20,10,.62)";
      circle(ctx, x, y, MG_TUNNEL_R);
      ctx.fill();
      ctx.strokeStyle = colour;
      ctx.lineWidth = 3.4;
      circle(ctx, x, y, MG_TUNNEL_R + 1.4);
      ctx.stroke();
      ctx.strokeStyle = BRASS;
      ctx.lineWidth = 0.9;
      circle(ctx, x, y, MG_TUNNEL_R + 3.4);
      ctx.stroke();
    }
  // The cup.
  const cx = px(h.cup.x);
  const cy = px(h.cup.y);
  ctx.fillStyle = "#FFF9EE";
  circle(ctx, cx, cy, MG_CUP_R);
  ctx.fill();
  ctx.fillStyle = "#0B0E12";
  circle(ctx, cx, cy, MG_CUP_R - 1.4);
  ctx.fill();
  // The walls on their segments: gates' own two, then the rest; a mill's house stands on its boxes.
  const skip = new Set<object>();
  const castle = new Set<object>();
  for (const g of h.gates ?? []) g.segs.forEach((s, i) => (i >= 2 ? skip.add(s) : g.kind === "castle" && castle.add(s)));
  const onDeck = (x: number, y: number) => (h.bridges ?? []).some((q) => x > px(q.x0) - 5 && x < px(q.x1) + 5 && y > px(q.y0) - 5 && y < px(q.y1) + 5);
  for (const s of h.segs) {
    if (s.r === 0 || skip.has(s)) continue;
    const at = [px(s.ax), px(s.ay), px(s.bx), px(s.by)] as const;
    wall(ctx, ...at, px(s.r), castle.has(s) ? "castle" : onDeck((at[0] + at[2]) / 2, (at[1] + at[3]) / 2) ? "rail" : "cap");
  }
  for (const g of h.gates ?? []) {
    if (g.kind === "castle") {
      const half = px(g.half);
      const x = px(g.cx);
      const y = px(g.cy);
      ctx.strokeStyle = RED_DARK;
      ctx.lineWidth = 5;
      if (g.across) line(ctx, x - half, y, x + half, y);
      else line(ctx, x, y - half, x, y + half);
      ctx.strokeStyle = RED;
      ctx.lineWidth = 3;
      if (g.across) line(ctx, x - half, y, x + half, y);
      else line(ctx, x, y - half, x, y + half);
      continue;
    }
    for (const q of g.boxes ?? []) {
      const x = px(q.x0);
      const y = px(q.y0);
      const w = px(q.x1) - x;
      const d = px(q.y1) - y;
      ctx.fillStyle = "rgba(6,18,8,.4)";
      ctx.fillRect(x + 3, y + 5, w, d);
      ctx.fillStyle = CREAM;
      ctx.fillRect(x, y, w, d);
      ctx.fillStyle = RED;
      ctx.fillRect(x + 2.4, y + 2.4, w - 4.8, d - 4.8);
      ctx.strokeStyle = "rgba(255,190,180,.5)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 4, y + 4, w - 8, d - 8);
    }
  }
  for (const m of h.windmills ?? []) millTower(ctx, m);
  for (const l of h.loops ?? []) loop(ctx, l);
  const towers = h.towers ?? [];
  towers.forEach((t, i) => tower(ctx, px(t.x), px(t.y), px(t.r), i % 2 ? NAVY : RED));
  for (const c of h.planters) {
    if (towers.includes(c)) continue;
    const x = px(c.x);
    const y = px(c.y);
    const r = px(c.r);
    ctx.fillStyle = "rgba(6,18,8,.4)";
    circle(ctx, x + 2, y + 4, r);
    ctx.fill();
    ctx.fillStyle = CREAM;
    circle(ctx, x, y, r);
    ctx.fill();
    ctx.strokeStyle = BRASS;
    ctx.lineWidth = 1;
    circle(ctx, x, y, r - 1.6);
    ctx.stroke();
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, 1, x, y, r * 0.8);
    g.addColorStop(0, "#5FA548");
    g.addColorStop(1, "#1C4A22");
    ctx.fillStyle = g;
    circle(ctx, x, y, r * 0.78);
    ctx.fill();
  }
  for (const c of h.rocks) {
    const x = px(c.x);
    const y = px(c.y);
    const r = px(c.r);
    ctx.fillStyle = "rgba(6,18,8,.4)";
    circle(ctx, x + 2, y + 4, r);
    ctx.fill();
    const facet = (k: number, colour: string, ox: number, oy: number) => {
      ctx.fillStyle = colour;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.3;
        const d = r * k * (0.94 + noise(i + (c.x % 97)) * 0.06);
        ctx.lineTo(x + ox * r + Math.cos(a) * d, y + oy * r + Math.sin(a) * d);
      }
      ctx.fill();
    };
    facet(1, "#9C7466", 0, 0);
    facet(0.78, "#C79F8B", -0.08, -0.1);
    facet(0.42, "#EBC9B2", -0.2, -0.24);
  }
  ctx.restore();
}

/** A bridge's deck over the water: its boards lie across the way over. */
function bridge(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number): void {
  ctx.fillStyle = "rgba(2,14,30,.45)";
  ctx.fillRect(x0 + 3, y0 + 4, x1 - x0, y1 - y0);
  for (let y = y0, i = 0; y < y1; y += 6, i++) {
    ctx.fillStyle = `hsl(24 50% ${45 + noise(i + x0) * 9}%)`;
    ctx.fillRect(x0, y, x1 - x0, Math.min(6, y1 - y));
    ctx.fillStyle = "rgba(50,22,8,.6)";
    ctx.fillRect(x0, y, x1 - x0, 0.9);
  }
}

/** The pin and its navy flag with the hole's number, about the cup. */
export function drawPierFlag(ctx: CanvasRenderingContext2D, x: number, y: number, tick: number, number: number): void {
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(0,0,0,.4)";
  ctx.lineWidth = 1.6;
  line(ctx, x, y, x + 17, y + 20);
  ctx.strokeStyle = "#FFF9EE";
  ctx.lineWidth = 1.8;
  line(ctx, x, y, x + 2, y - 30);
  const wave = Math.sin(tick / 9) * 1.4;
  const cloth = (top: number, foot: number) => {
    ctx.beginPath();
    ctx.moveTo(x + 2, y - 30 + top);
    ctx.quadraticCurveTo(x + 13, y - 30 + top + wave, x + 24, y - 28.5 + top);
    ctx.lineTo(x + 24, y - 28.5 + foot);
    ctx.quadraticCurveTo(x + 13, y - 30 + foot + wave, x + 2, y - 30 + foot);
    ctx.closePath();
    ctx.fill();
  };
  ctx.fillStyle = "#E3B04B";
  cloth(0, 15.5);
  ctx.fillStyle = "#14285F";
  cloth(1.2, 14.3);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 11px Archivo, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(number), x + 13, y - 21.4 + wave * 0.5);
  ctx.fillStyle = "#F0C45E";
  circle(ctx, x + 2, y - 31, 1.9);
  ctx.fill();
  ctx.restore();
}
