/**
 * Three Cups' table, drawn on a canvas (Dec 2026, the second half): the signed Attention gallery's round 3
 * (docs/mockups/attention-galleries/three-cups.html on PR 719, Joe 14 Dec 2026). A purple felt table seen close, from
 * behind the cups down to the controls, a stitched gold mat round the cups, a spotlight; lit silver cups as wide as the
 * row allows (Expert's five fill the width); the charge a glowing gold orb with little arcs crackling off it.
 *
 * Display only: the stage (cups.tsx) works out where every cup is from the stored run (`cupsPoses`) and the pick log's
 * replay, and hands this file a picture to draw. Nothing here reads or writes an answer, a clock or a score. The felt,
 * the mat and the spotlight do not move, so they are drawn once per size into a canvas of their own and copied.
 */

/** Cup spacing (in cup widths) and a cup's height (in its width), as the gallery draws them. */
const SPACING = 1.06;
const CUP_H = 1.24;
/** How high a cup lifts to show the charge, as a share of its height. */
export const CUPS_LIFT_SHARE = 0.62;
/** How far a swapping cup leaves the line (its arc), as a share of the cup's width. */
const ARC_SHARE = 0.32;

export interface CupsGeometry {
  w: number;
  h: number;
  cups: number;
  cupW: number;
  cupH: number;
  /** The cups' rims rest on this line. */
  baseY: number;
  tableTop: number;
  tableBot: number;
}

/** Where everything sits on a board `w` × `h` (CSS px) with `cups` cups: the gallery's own sums. */
export function cupsGeometry(w: number, h: number, cups: number): CupsGeometry {
  const cupW = Math.min(160, (w - 8) / (cups * SPACING - SPACING + 1.1));
  const cupH = cupW * CUP_H;
  const baseY = Math.round(Math.max(cupH * 1.9 + 24, h - cupH * 0.42 - 64));
  const tableTop = Math.round(Math.max(cupH * 0.9, Math.min(h * 0.34, baseY - cupH * 1.9)));
  return { w, h, cups, cupW, cupH, baseY, tableTop, tableBot: h - 16 };
}

/** A slot's centre (a fraction between slots while a cup moves). */
export function cupsSlotX(g: CupsGeometry, slot: number): number {
  return g.w / 2 + (slot - (g.cups - 1) / 2) * g.cupW * SPACING;
}

/** One cup as drawn: its slot (a fraction while it moves), its swap arc (−1 behind … 1 in front), how far it is lifted. */
export interface CupDraw {
  slot: number;
  /** The swap's arc: −1 … 1 (behind the line, smaller; in front, larger). */
  arc: number;
  /** Lifted off the table: 0 … 1 of CUPS_LIFT_SHARE of its height. */
  raise: number;
  /** A ring on the felt round its rim (a colour), or none. */
  ring?: string | null;
  /** A warm glow inside it (0 … 1). */
  lit?: number;
  /** A red cross on the felt under it (a pick that found nothing). */
  cross?: boolean;
  /** Lifting or lifted in this picture (for the tap column's `data-raised`, read by the checks). */
  up?: boolean;
}

export interface CupsPicture {
  cups: CupDraw[];
  /** The charge on the felt (its slot), how big (1 normal) and how hot its glow (1 normal); null when hidden. */
  charge: { slot: number; scale?: number; power?: number } | null;
  /** Bolts from the charge's slot to these cups (the win: every cup lit in turn), each with its share drawn (0 … 1). */
  bolts?: { from: number; to: number }[];
  /** The charge's way through the round's last swaps, slot by slot (the loss), drawn dashed on the felt. */
  path?: number[];
  /** Seconds, for the crackle and the pulse (display only). */
  t: number;
  /** The finish's light on the table: 0 … 1 lights it gold (the win), −1 … 0 dims it (the loss). */
  wash?: number;
}

const CYAN = "rgba(34,228,255,0.9)"; // the gallery's pick ring and path
const GOLD = "rgba(226,192,122,0.95)"; // the win's rings

function lin(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, stops: [number, string][]): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}

/** A small seeded random, for the felt's grain and the crackle (display only, never a game's). */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, colour: string, alpha: number): void {
  if (!(r > 0) || !(alpha > 0)) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, colour);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.save();
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The still parts: the felt table, its grain, the spotlight's pool, the stitched mat, the rim and the light's cone. */
function drawRoom(ctx: CanvasRenderingContext2D, g: CupsGeometry): void {
  const { w: W, h: H, tableTop, tableBot: tb, baseY, cupW } = g;
  const shape = () => {
    ctx.beginPath();
    ctx.moveTo(W * 0.08, tableTop);
    ctx.lineTo(W * 0.92, tableTop);
    ctx.lineTo(W * 1.06, tb);
    ctx.lineTo(-W * 0.06, tb);
    ctx.closePath();
  };
  ctx.save();
  ctx.shadowColor = "rgba(8,2,18,0.6)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  shape();
  ctx.fillStyle = lin(ctx, 0, tableTop, 0, tb, [[0, "#3A2160"], [0.45, "#43286C"], [1, "#2A1446"]]);
  ctx.fill();
  ctx.restore();
  ctx.save();
  shape();
  ctx.clip();
  const r = rng(5);
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)";
    ctx.fillRect(r() * W, tableTop + r() * (tb - tableTop), 1.2, 1.2);
  }
  ctx.fillStyle = lin(ctx, 0, tableTop, 0, tableTop + 40, [[0, "rgba(0,0,0,0.4)"], [1, "rgba(0,0,0,0)"]]);
  ctx.fillRect(0, tableTop, W, 40);
  // The spotlight's pool on the felt, centred under the cups.
  const pool = ctx.createRadialGradient(W / 2, baseY / 0.5, 0, W / 2, baseY / 0.5, W * 0.75);
  pool.addColorStop(0, "rgba(255,226,190,0.34)");
  pool.addColorStop(0.6, "rgba(255,210,170,0.08)");
  pool.addColorStop(1, "rgba(0,0,0,0)");
  ctx.save();
  ctx.scale(1, 0.5);
  ctx.fillStyle = pool;
  ctx.beginPath();
  ctx.arc(W / 2, baseY / 0.5, W * 0.75, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // The stitched gold mat round the cups, in perspective.
  const iy = baseY + cupW * 0.02;
  const iw = Math.min(W * 0.47, (cupsSlotX(g, g.cups - 1) - cupsSlotX(g, 0)) / 2 + cupW * 0.95);
  const ih = cupW * 0.36 + 10;
  ctx.strokeStyle = "rgba(226,192,122,0.18)";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(W / 2, iy, iw + 5, ih + 4, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(226,192,122,0.4)";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.ellipse(W / 2, iy, iw, ih, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // The near felt falls into shadow towards the rim.
  ctx.fillStyle = lin(ctx, 0, tb - (tb - baseY) * 0.6, 0, tb, [[0, "rgba(10,2,24,0)"], [1, "rgba(10,2,24,0.45)"]]);
  ctx.fillRect(0, baseY, W, tb - baseY);
  ctx.restore();
  ctx.fillStyle = "rgba(255,220,240,0.25)";
  ctx.fillRect(W * 0.08, tableTop, W * 0.84, 1.5);
  // The near rim, a lacquered plum edge with a gold line.
  ctx.fillStyle = lin(ctx, 0, tb, 0, H, [[0, "#5A2A55"], [0.3, "#3A1638"], [1, "#1A0818"]]);
  ctx.beginPath();
  ctx.roundRect(0, tb, W, H - tb, 4);
  ctx.fill();
  ctx.fillStyle = "rgba(226,192,122,0.75)";
  ctx.fillRect(0, tb, W, 1.5);
  // A soft spotlight cone from above, over the screen's purple.
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.beginPath();
  ctx.moveTo(W * 0.4, 0);
  ctx.lineTo(W * 0.6, 0);
  ctx.lineTo(W, baseY + 20);
  ctx.lineTo(0, baseY + 20);
  ctx.closePath();
  ctx.fillStyle = lin(ctx, 0, 0, 0, baseY, [[0, "rgba(255,236,220,0.10)"], [1, "rgba(255,236,220,0.02)"]]);
  ctx.fill();
  ctx.restore();
}

function drawCharge(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, power: number): void {
  glow(ctx, x, y, s * 3.2 * power, "rgba(255,214,120,0.9)", 0.9);
  glow(ctx, x, y, s * 1.6, "rgba(34,228,255,0.6)", 0.6);
  const g = ctx.createRadialGradient(x - s * 0.3, y - s * 0.3, 0, x, y, s);
  g.addColorStop(0, "#FFFFFF");
  g.addColorStop(0.4, "#FFF1C2");
  g.addColorStop(1, "#E2A93A");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, s, 0, Math.PI * 2);
  ctx.fill();
  // Little arcs crackling off it.
  const r = rng(9 + Math.floor(t * 10));
  ctx.save();
  ctx.strokeStyle = "rgba(255,250,230,0.95)";
  ctx.lineWidth = 1.4;
  ctx.shadowColor = "#FFE7A3";
  ctx.shadowBlur = 8;
  for (let k = 0; k < 3; k++) {
    let a = r() * Math.PI * 2;
    let px = x + Math.cos(a) * s;
    let py = y + Math.sin(a) * s;
    ctx.beginPath();
    ctx.moveTo(px, py);
    for (let j = 0; j < 3; j++) {
      a += (r() - 0.5) * 1.2;
      px += Math.cos(a) * s * 0.55;
      py += Math.sin(a) * s * 0.55;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** A lit silver cup, mouth down, its rim resting at (x, y) unless lifted by `lift` px. */
function drawCup(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, lift: number, o: { ring?: string | null | undefined; lit?: number | undefined }): void {
  const h = w * CUP_H;
  const top = w * 0.62;
  // Its shadow stays on the felt (a soft ellipse; fainter as the cup rises).
  const sh = ctx.createRadialGradient(x + 4, y + 4, 0, x + 4, y + 4, w * 0.62 + lift * 0.08);
  sh.addColorStop(0, `rgba(0,0,0,${0.55 - Math.min(0.35, lift / 200)})`);
  sh.addColorStop(1, "rgba(0,0,0,0)");
  ctx.save();
  ctx.translate(x + 4, y + 4);
  ctx.scale(1, 0.25);
  ctx.translate(-(x + 4), -(y + 4));
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.arc(x + 4, y + 4, w * 0.62 + lift * 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  const yb = y - lift;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - w / 2, yb);
  ctx.lineTo(x - top / 2, yb - h);
  ctx.lineTo(x + top / 2, yb - h);
  ctx.lineTo(x + w / 2, yb);
  ctx.closePath();
  ctx.fillStyle = lin(ctx, x - w / 2, 0, x + w / 2, 0, [[0, "#4A4F66"], [0.16, "#A9AFC6"], [0.3, "#FFFFFF"], [0.42, "#D9DDEB"], [0.72, "#8A90A8"], [1, "#2E3246"]]);
  ctx.fill();
  // Its two bands.
  for (const k of [0.22, 0.62]) {
    const yy = yb - h * k;
    const ww = w - (w - top) * k;
    ctx.fillStyle = lin(ctx, x - ww / 2, 0, x + ww / 2, 0, [[0, "#3A3E52"], [0.3, "#F2F4FA"], [0.6, "#7A8098"], [1, "#262A3A"]]);
    ctx.beginPath();
    ctx.ellipse(x, yy, ww / 2 + 1, w * 0.06, 0, 0, Math.PI);
    ctx.lineTo(x - ww / 2 - 1, yy - 4);
    ctx.ellipse(x, yy - 4, ww / 2 + 1, w * 0.06, 0, Math.PI, 0, true);
    ctx.fill();
  }
  // The top cap and the rim.
  ctx.fillStyle = lin(ctx, x - top / 2, yb - h, x + top / 2, yb - h, [[0, "#6A7088"], [0.35, "#FFFFFF"], [1, "#5A6078"]]);
  ctx.beginPath();
  ctx.ellipse(x, yb - h, top / 2, w * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = lin(ctx, x - w / 2, 0, x + w / 2, 0, [[0, "#3A3E52"], [0.3, "#E8EBF4"], [1, "#262A3A"]]);
  ctx.beginPath();
  ctx.ellipse(x, yb, w / 2, w * 0.13, 0, 0, Math.PI);
  ctx.fill();
  // A specular streak.
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = "rgba(255,240,220,0.35)";
  ctx.beginPath();
  ctx.moveTo(x - w * 0.2, yb - 6);
  ctx.lineTo(x - top * 0.16, yb - h + 6);
  ctx.lineTo(x - top * 0.06, yb - h + 6);
  ctx.lineTo(x - w * 0.1, yb - 6);
  ctx.fill();
  ctx.restore();
  if (o.ring) {
    ctx.save();
    ctx.strokeStyle = o.ring;
    ctx.lineWidth = 3;
    ctx.shadowColor = o.ring;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.ellipse(x, y + 2, w * 0.62, w * 0.17, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if (o.lit) glow(ctx, x, yb - h * 0.5, w * 0.9, "rgba(255,214,120,0.9)", o.lit);
}

function drawCross(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  ctx.strokeStyle = "#FF3B5C";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.shadowColor = "#FF3B5C";
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.moveTo(x - 9, y - 9);
  ctx.lineTo(x + 9, y + 9);
  ctx.moveTo(x + 9, y - 9);
  ctx.lineTo(x - 9, y + 9);
  ctx.stroke();
  ctx.restore();
}

/** The charge's last hops, slot to slot, dashed on the felt in front of the cups, with an arrow at its end. */
function drawPath(ctx: CanvasRenderingContext2D, g: CupsGeometry, path: readonly number[]): void {
  if (path.length < 2) return;
  const y = g.baseY + 16;
  ctx.save();
  ctx.setLineDash([7, 6]);
  ctx.strokeStyle = CYAN;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cupsSlotX(g, path[0]!), y);
  for (let i = 1; i < path.length; i++) {
    const a = cupsSlotX(g, path[i - 1]!);
    const b = cupsSlotX(g, path[i]!);
    ctx.quadraticCurveTo((a + b) / 2, y + 26 + Math.min(28, Math.abs(b - a) * 0.25), b, y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  const ax = cupsSlotX(g, path[path.length - 1]!);
  const dir = Math.sign(cupsSlotX(g, path[path.length - 1]!) - cupsSlotX(g, path[path.length - 2]!)) || 1;
  ctx.fillStyle = CYAN;
  ctx.beginPath();
  ctx.moveTo(ax + 2 * dir, y + 1);
  ctx.lineTo(ax - 9 * dir, y + 9);
  ctx.lineTo(ax - 11 * dir, y - 4);
  ctx.fill();
  ctx.restore();
}

/** A bolt from the charge up into a cup (the win), jittered by the clock. */
function drawBolt(ctx: CanvasRenderingContext2D, g: CupsGeometry, from: number, to: number, t: number, seed: number): void {
  const x0 = cupsSlotX(g, from);
  const x1 = cupsSlotX(g, to);
  const orb = g.cupW * 0.17;
  const r = rng(seed * 7 + Math.floor(t * 20));
  ctx.save();
  ctx.strokeStyle = "rgba(255,246,215,0.95)";
  ctx.lineWidth = 2;
  ctx.shadowColor = "#FFE7A3";
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(x0, g.baseY - orb);
  for (let j = 1; j <= 5; j++) ctx.lineTo(x0 + (x1 - x0) * (j / 5), g.baseY - g.cupH * 0.5 - Math.sin((j / 5) * Math.PI) * 30 + (r() - 0.5) * 14);
  ctx.stroke();
  ctx.restore();
}

/** A pick window's pulsing cyan ring (the gallery's), cup by cup. */
export function cupsPickRing(t: number, cup: number): string {
  return `rgba(34,228,255,${(0.45 + 0.25 * Math.sin(t * 4 + cup)).toFixed(3)})`;
}
export const CUPS_RING_RIGHT = CYAN;
export const CUPS_RING_GOLD = GOLD;

/**
 * Draws the picture. `room` is the still table for this size (cupsRoom), copied first; the canvas is `ratio` device px
 * to one CSS px.
 */
export function drawCupsScene(ctx: CanvasRenderingContext2D, g: CupsGeometry, ratio: number, room: HTMLCanvasElement | null, pic: CupsPicture): void {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  if (room) ctx.drawImage(room, 0, 0);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  if (!room) drawRoom(ctx, g);
  // The loss dims the table (under the cups, the cross and the charge's way, which stay clear).
  if (pic.wash && pic.wash < 0) {
    ctx.fillStyle = `rgba(6,3,14,${(0.5 * Math.min(1, -pic.wash)).toFixed(3)})`;
    ctx.fillRect(0, 0, g.w, g.h);
  }
  if (pic.path) drawPath(ctx, g, pic.path);
  const orb = g.cupW * 0.17;
  if (pic.charge) drawCharge(ctx, cupsSlotX(g, pic.charge.slot), g.baseY - orb, orb * (pic.charge.scale ?? 1), pic.t, pic.charge.power ?? 1);
  // Behind the line first, in front last: a swap's front cup passes over the back one.
  const order = pic.cups.map((c, i) => i).sort((a, b) => pic.cups[a]!.arc - pic.cups[b]!.arc);
  for (const i of order) {
    const c = pic.cups[i]!;
    const arc = c.arc * g.cupW * ARC_SHARE;
    const y = g.baseY + (c.arc > 0 ? arc * 0.9 : arc);
    drawCup(ctx, cupsSlotX(g, c.slot), y, g.cupW * (1 + 0.06 * c.arc), c.raise * g.cupH * CUPS_LIFT_SHARE, { ring: c.ring, lit: c.lit });
  }
  for (const c of pic.cups) if (c.cross) drawCross(ctx, cupsSlotX(g, c.slot), g.baseY - 8);
  pic.bolts?.forEach((b, i) => drawBolt(ctx, g, b.from, b.to, pic.t, i + 1));
  // The win lights the whole table gold from the cups' line out (added light, so the cups glow with it).
  if (pic.wash && pic.wash > 0) {
    const k = Math.min(1, pic.wash);
    const glow = ctx.createRadialGradient(g.w / 2, g.baseY - g.cupH * 0.4, 0, g.w / 2, g.baseY - g.cupH * 0.4, Math.max(g.w, g.h) * 0.75);
    glow.addColorStop(0, `rgba(255,214,140,${(0.42 * k).toFixed(3)})`);
    glow.addColorStop(0.55, `rgba(226,170,90,${(0.22 * k).toFixed(3)})`);
    glow.addColorStop(1, `rgba(160,100,60,${(0.08 * k).toFixed(3)})`);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, g.w, g.h);
    ctx.restore();
  }
}

/** The still table for a size, drawn once into its own canvas (device px). */
export function cupsRoom(g: CupsGeometry, ratio: number): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(g.w * ratio));
  c.height = Math.max(1, Math.round(g.h * ratio));
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  drawRoom(ctx, g);
  return c;
}
