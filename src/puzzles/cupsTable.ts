/**
 * Three Cups' stage, drawn on a canvas (the signed December 2026 look, "Centre stage"): the higher view down onto a round
 * table under one lamp, a red curtain behind it and a row of bulbs along its front edge, with tall silver cups in a row.
 *
 * Display only: the stage (cups.tsx) works out where every cup is from the stored run (`cupsPoses`) and the pick log's
 * replay, and hands this file a picture to draw. Nothing here reads or writes an answer, a clock or a score. The curtain,
 * the table and the cup itself do not move, so each is drawn once per size into a canvas of its own and copied.
 *
 * Everything is laid out in the signed picture's own px (a phone's play area, 375 to 390 wide); a smaller board (the intro
 * example, the reveal's replay) draws the same scene scaled down.
 */

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
/** Below this height the scene is drawn scaled down. */
const LEAST_H = 540;

export interface CupsTable {
  /** The scene's own size, and how many CSS px one of its px takes (1 on a phone). */
  w: number;
  h: number;
  k: number;
  cups: number;
  cx: number;
  /** Cup to cup, and a cup's size: its lip's width, and its top's middle to its foot. */
  gap: number;
  cupW: number;
  cupH: number;
  /** The foot of every cup standing in the row. */
  base: number;
  /** How far a cup lifts off the charge, and how far a swap swings behind and in front of the row. */
  lift: number;
  back: number;
  front: number;
  /** The table's outer edge: an ellipse. */
  rim: { cy: number; a: number; b: number };
  orb: number;
}

const byCups = (cups: number, three: number, five: number) => three + ((Math.min(5, Math.max(3, cups)) - 3) / 2) * (five - three);

/** Where everything stands on a board `w` × `h` (CSS px) with `cups` cups. */
export function cupsTable(w: number, h: number, cups: number): CupsTable {
  // A small board is the same scene drawn smaller; a tablet's, larger.
  const k = h < LEAST_H ? h / LEAST_H : Math.max(1, Math.min(1.6, w / 480, h / 760));
  const W = w / k;
  const H = h / k;
  const d = Math.max(-80, Math.min(260, H - 615));
  const top = 84;
  const bottom = H - 46.5;
  const b = (bottom - top) / 2;
  const gap = (Math.min(W, 440) * 0.985) / Math.max(3, cups);
  const base = byCups(cups, 435.5, 421) + byCups(cups, 0.594, 0.562) * d;
  return {
    w: W,
    h: H,
    k,
    cups,
    cx: W / 2,
    gap,
    cupW: gap * byCups(cups, 0.873, 0.885),
    cupH: byCups(cups, 203.5, 176.5) + byCups(cups, 0.184, 0.116) * d,
    base,
    lift: byCups(cups, 92, 80),
    back: Math.min(0.165 * H, base - byCups(cups, 203.5, 176.5) - 140),
    front: Math.min(0.168 * H, bottom - 42 - base),
    rim: { cy: (top + bottom) / 2, a: Math.max(1.262 * b, W * 0.5), b },
    orb: byCups(cups, 24, 14.5),
  };
}

/** A slot's middle (a fraction between slots while a cup moves), in the scene's px. */
export function cupsTableX(g: CupsTable, slot: number): number {
  return g.cx + (slot - (g.cups - 1) / 2) * g.gap;
}

/** One cup as drawn. */
export interface TableCup {
  slot: number;
  /** The swap's swing: −1 behind the row (higher, smaller) … 1 in front (lower, larger). */
  arc: number;
  /** Lifted off the table, 0 … 1 (a little over 1 is drawn too). */
  raise: number;
  /** Lifting or lifted (for the tap column's `data-raised`, read by the checks). */
  up?: boolean;
  /** Tipping over towards the front of the table, 0 … 1 (the loss's empty cup). */
  tip?: number;
}

/** The lights over the table while a finish plays. */
export interface TableLights {
  /** The two side spotlights: how bright, how far they have swung onto the charge (0 … 1), and how tight. */
  spots?: { on: number; meet: number; tight: number; slot: number };
  /** A fan of light rising off the charge. */
  rays?: number;
  /** The lamp narrows to one cold beam on the charge (0 … 1), and the house dims with it. */
  narrow?: { on: number; slot: number };
  dim?: number;
  /** Little arcs to the cups on either side of the charge. */
  arcs?: number;
}

export interface TablePicture {
  cups: TableCup[];
  /** The charge on the table (its slot) and its size (1 normal); null while hidden. */
  charge: { slot: number; size?: number } | null;
  lights?: TableLights;
  /** Seconds, for the charge's crackle (display only). */
  t: number;
}

/* ================================ small helpers ================================ */

function lin(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, stops: readonly (readonly [number, string])[]): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}
function rad(ctx: Ctx, x: number, y: number, r0: number, r: number, stops: readonly (readonly [number, string])[]): CanvasGradient {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}
function ell(ctx: Ctx, x: number, y: number, rx: number, ry: number): void {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, TAU);
}
/** A soft light: a radial fade in an ellipse. */
function glow(ctx: Ctx, x: number, y: number, rx: number, ry: number, colour: string, alpha: number, add = true): void {
  if (!(alpha > 0.004) || !(rx > 0)) return;
  ctx.save();
  if (add) ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  ctx.fillStyle = rad(ctx, 0, 0, 0, rx, [[0, colour], [1, "rgba(0,0,0,0)"]]);
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, TAU);
  ctx.fill();
  ctx.restore();
}
/** A small seeded random, for grain, dust and the crackle (display only, never a game's). */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function sheet(w: number, h: number): { c: HTMLCanvasElement; ctx: Ctx } | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  const ctx = c.getContext("2d");
  return ctx ? { c, ctx } : null;
}

/* ================================ the still scene ================================ */

const LAMP_Y = 49;

/** The curtain's folds: one row of soft pleats, fanned a little wider towards the table. */
function drawCurtain(ctx: Ctx, g: CupsTable, foot: number): void {
  const fold = 33;
  const row = ctx.createLinearGradient(g.cx - fold * 24, 0, g.cx + fold * 24, 0);
  const n = 48 * 6;
  for (let i = 0; i <= n; i++) {
    const p = 0.5 + 0.5 * Math.cos(((i / 6) % 1) * TAU);
    const m = Math.pow(p, 1.35);
    row.addColorStop(i / n, `rgb(${Math.round(36 + 108 * m)},${Math.round(7 + 23 * m)},${Math.round(25 + 29 * m)})`);
  }
  for (let y = 0; y < foot; y += 2) {
    ctx.save();
    const s = 1 + (y - 68) * 0.00105;
    ctx.translate(g.cx, 0);
    ctx.scale(s, 1);
    ctx.translate(-g.cx, 0);
    ctx.fillStyle = row;
    ctx.fillRect(g.cx - g.w / 2 / s - 2, y, g.w / s + 4, 2.4);
    ctx.restore();
  }
  ctx.fillStyle = lin(ctx, 0, 0, 0, Math.min(foot, 90), [[0, "rgba(12,2,14,0.72)"], [0.55, "rgba(12,2,14,0.3)"], [1, "rgba(12,2,14,0)"]]);
  ctx.fillRect(0, 0, g.w, Math.min(foot, 90));
}

/** The table's edge in from its outer rim by `inset` px. */
function ring(ctx: Ctx, g: CupsTable, inset: number): void {
  ell(ctx, g.cx, g.rim.cy, g.rim.a - inset, g.rim.b - inset);
}

function drawOrnament(ctx: Ctx, x: number, y: number, up: 1 | -1): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, up);
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.scale(s, 1);
    ctx.fillStyle = "#DDAE72";
    ctx.beginPath();
    ctx.moveTo(8, -0.6);
    ctx.quadraticCurveTo(20, -5.6, 34, -4.6);
    ctx.quadraticCurveTo(45, -3.6, 54, 1.4);
    ctx.quadraticCurveTo(38, -1.4, 28, 0);
    ctx.lineTo(19, 3.4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(64, 3, 1.9, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.moveTo(0, -9.4);
  ctx.lineTo(6.3, 0);
  ctx.lineTo(0, 9.4);
  ctx.lineTo(-6.3, 0);
  ctx.closePath();
  ctx.fillStyle = "#A8694F";
  ctx.fill();
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = "#F6D590";
  ctx.stroke();
  ctx.restore();
}

function drawTable(ctx: Ctx, g: CupsTable): void {
  const { cx, rim, w: W, h: H } = g;
  const top = rim.cy - rim.b;
  const bottom = rim.cy + rim.b;
  // The front of the table, below its rim: a plum board with a row of bulbs.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, rim.cy, W, H - rim.cy);
  ctx.clip();
  ell(ctx, cx, rim.cy, rim.a + 22, rim.b + 38);
  ctx.fillStyle = lin(ctx, cx - 210, 0, cx + 210, 0, [[0, "#2B1120"], [0.22, "#5E212C"], [0.5, "#4A1628"], [0.8, "#6E2A30"], [1, "#2B1120"]]);
  ctx.fill();
  ctx.strokeStyle = lin(ctx, cx - 210, 0, cx + 210, 0, [[0, "#6B4324"], [0.3, "#F0C878"], [0.5, "#B4653A"], [0.72, "#E9BE70"], [1, "#6B4324"]]);
  ctx.lineWidth = 0.9;
  for (const o of [29.5, 32]) {
    ell(ctx, cx, rim.cy, rim.a + o * 0.6, rim.b + o);
    ctx.stroke();
  }
  ctx.restore();
  // Its wooden edge: lit at the back under the lamp, dark at the front.
  ctx.save();
  ctx.shadowColor = "rgba(8,2,12,0.85)";
  ctx.shadowBlur = 5;
  ring(ctx, g, -1);
  ctx.fillStyle = "#1C0A14";
  ctx.fill();
  ctx.restore();
  ring(ctx, g, 0);
  ctx.fillStyle = lin(ctx, 0, top, 0, bottom, [[0, "#C6743F"], [0.05, "#B8623B"], [0.18, "#9C4A33"], [0.5, "#6A2C2C"], [0.86, "#43161F"], [1, "#4A1A20"]]);
  ctx.fill();
  for (let i = 0; i < 6; i++) {
    ring(ctx, g, 4.5 + i * 2);
    ctx.lineWidth = i % 2 ? 0.7 : 1;
    ctx.strokeStyle = i % 2 ? "rgba(255,190,130,0.26)" : "rgba(60,14,16,0.42)";
    ctx.stroke();
  }
  // Its gold edges.
  const gold = lin(ctx, cx - 230, 0, cx + 230, 0, [[0, "#A06A2C"], [0.26, "#F7D88C"], [0.42, "#C8843C"], [0.56, "#FBE29C"], [0.72, "#C58A40"], [1, "#94602A"]]);
  ring(ctx, g, 1.4);
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = gold;
  ctx.stroke();
  ring(ctx, g, 3.4);
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = "#FFF0B8";
  ctx.stroke();
  // The felt.
  ring(ctx, g, 17);
  ctx.fillStyle = "#12071C";
  ctx.fill();
  ctx.save();
  ring(ctx, g, 19);
  ctx.clip();
  const mid = g.base - g.cupH * 0.42;
  ctx.save();
  ctx.translate(cx, mid);
  ctx.scale(rim.a / 419, (rim.b / 330.75) * 0.84);
  const felt = rad(ctx, 0, 0, 0, 360, [[0, "#8C6B98"], [0.22, "#80628F"], [0.42, "#66497F"], [0.58, "#4A3065"], [0.72, "#34214D"], [0.86, "#25163A"], [1, "#170B28"]]);
  ctx.fillStyle = felt;
  ctx.fillRect(-1200, -1200, 2400, 2400);
  ctx.restore();
  // Its weave, and a few pale specks.
  ctx.strokeStyle = "rgba(18,6,34,0.10)";
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  for (let x = -H; x < W + H; x += 2.6) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x + H, H);
  }
  ctx.stroke();
  const r = rng(5);
  for (let i = 0; i < 1500; i++) {
    ctx.fillStyle = r() > 0.45 ? "rgba(230,205,240,0.10)" : "rgba(10,2,22,0.13)";
    ctx.fillRect(r() * W, top + r() * (bottom - top), 0.9, 0.9);
  }
  ctx.restore();
  ring(ctx, g, 18);
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = gold;
  ctx.stroke();
  // The gold lines and the stitching inside the edge.
  ring(ctx, g, 34);
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = "#C8925F";
  ctx.stroke();
  ring(ctx, g, 36.6);
  ctx.lineWidth = 0.6;
  ctx.strokeStyle = "rgba(214,164,120,0.8)";
  ctx.stroke();
  ctx.save();
  ring(ctx, g, 44);
  ctx.lineWidth = 1.4;
  ctx.setLineDash([7, 5]);
  ctx.strokeStyle = "rgba(170,132,122,0.72)";
  ctx.stroke();
  ctx.restore();
  drawOrnament(ctx, cx, top + 39, 1);
  drawOrnament(ctx, cx, bottom - 37, -1);
  // The bulbs along the front.
  const step = 30;
  for (let i = -Math.floor((W / 2 - 8) / step); i * step < W / 2 - 4; i++) {
    const dx = i * step;
    const a = rim.a + 9.5;
    if (Math.abs(dx) > a * 0.96) continue;
    const y = rim.cy + (rim.b + 15.5) * Math.sqrt(1 - (dx / a) ** 2);
    glow(ctx, cx + dx, y, 21, 21, "rgba(255,136,44,1)", 0.95);
    ctx.beginPath();
    ctx.arc(cx + dx, y, 5.8, 0, TAU);
    ctx.fillStyle = "#E48E3E";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + dx, y, 4.2, 0, TAU);
    ctx.fillStyle = "#7A3420";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + dx, y, 3, 0, TAU);
    ctx.fillStyle = rad(ctx, cx + dx, y, 0, 3, [[0, "#FFFFFF"], [0.6, "#FFF1CC"], [1, "#FFD98A"]]);
    ctx.fill();
  }
}

/** The lamp's wide warm cone down onto the table, with dust in it. */
function drawLamp(ctx: Ctx, g: CupsTable): void {
  const { cx } = g;
  glow(ctx, cx, LAMP_Y + 4, 82, 74, "rgba(255,186,104,0.75)", 0.62);
  const foot = g.base + 20;
  const spread = 24 + (foot - LAMP_Y) * ((g.w * 0.5) / (g.base * 0.67));
  ctx.beginPath();
  ctx.moveTo(cx - 24, LAMP_Y);
  ctx.lineTo(cx + 24, LAMP_Y);
  ctx.lineTo(cx + spread, foot);
  ctx.lineTo(cx - spread, foot);
  ctx.closePath();
  ctx.fillStyle = lin(ctx, 0, LAMP_Y, 0, foot, [[0, "rgba(255,226,160,0.5)"], [0.14, "rgba(255,222,164,0.36)"], [0.34, "rgba(250,214,176,0.24)"], [0.62, "rgba(240,200,190,0.12)"], [0.86, "rgba(230,190,200,0.03)"], [1, "rgba(230,190,200,0)"]]);
  ctx.fill();
  const r = rng(21);
  for (let i = 0; i < 70; i++) {
    const v = r();
    const y = LAMP_Y + 16 + v * (foot - LAMP_Y) * 0.92;
    const half = 24 + (y - LAMP_Y) * ((spread - 24) / (foot - LAMP_Y));
    ctx.fillStyle = `rgba(255,236,206,${(0.2 + 0.45 * r()).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(cx + (r() * 2 - 1) * half * 0.94, y, 0.4 + r() * 0.75, 0, TAU);
    ctx.fill();
  }
  ell(ctx, cx, LAMP_Y - 2.4, 29, 10.4);
  ctx.fillStyle = "rgba(70,56,52,0.92)";
  ctx.fill();
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = "#B98A4E";
  ctx.stroke();
  ell(ctx, cx, LAMP_Y, 24.5, 6.8);
  ctx.fillStyle = "#FFE39A";
  ctx.fill();
}

/* ================================ the cup ================================ */

/** The brushed silver's shade across a cup, left edge to right edge. */
const SILVER: readonly (readonly [number, string])[] = [
  [0, "#3E3248"], [0.03, "#4E4058"], [0.1, "#94849C"], [0.2, "#9D9BAC"], [0.275, "#C7C4CF"], [0.35, "#E2E0EA"], [0.45, "#BFBCCD"],
  [0.55, "#A3A0B4"], [0.65, "#75728D"], [0.75, "#504A66"], [0.85, "#3F3B52"], [0.925, "#8A8098"], [0.975, "#5D516D"], [1, "#352A40"],
];
const LIP: readonly (readonly [number, string])[] = [
  [0, "#4A3B56"], [0.06, "#6A5872"], [0.15, "#E6CCC4"], [0.26, "#FFFDEB"], [0.37, "#8F8AA4"], [0.5, "#F8EDDB"], [0.6, "#A8A2B8"], [0.74, "#453A5D"], [0.87, "#EBC8B4"], [0.95, "#6A5872"], [1, "#4A3B56"],
];

/** A cup's shape round its foot's middle (0, 0), up being negative: the sizes every part is drawn from. */
function cupShape(w: number, h: number) {
  const R = w / 2;
  const s = w / 112;
  const topR = w * 0.34;
  const sag = R * 0.27;
  const wall = -(12.6 * s + sag);
  const bodyR = R * 0.93;
  const rAt = (y: number) => topR + 1 + (bodyR - topR - 1) * ((y + h) / (wall + h));
  return { R, s, topR, topRy: topR * 0.345, sag, wall, bodyR, rAt, bendAt: (y: number) => 0.2 + 0.08 * ((y + h) / (wall + h)) };
}

/** The silver wall with its bands and brushed lines (no lip, no top), drawn round (0, 0). */
function drawWall(ctx: Ctx, w: number, h: number): void {
  const q = cupShape(w, h);
  const foot = q.wall + q.sag;
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(-q.rAt(-h), -h);
    ctx.lineTo(-q.bodyR, q.wall);
    ctx.ellipse(0, q.wall, q.bodyR, q.sag, 0, Math.PI, 0, true);
    ctx.lineTo(q.rAt(-h), -h);
    ctx.closePath();
  };
  ctx.save();
  body();
  ctx.save();
  ctx.clip();
  // Across: the shade narrows with the cup, so it is laid row by row.
  const unit = ctx.createLinearGradient(-1, 0, 1, 0);
  for (const [o, c] of SILVER) unit.addColorStop(o, c);
  for (let y = -h; y < foot; y += 1) {
    ctx.save();
    ctx.scale(Math.max(1, q.rAt(Math.min(y, q.wall))), 1);
    ctx.fillStyle = unit;
    ctx.fillRect(-1.05, y, 2.1, 1.35);
    ctx.restore();
  }
  // Down: the lamp whitens the top; the felt's purple comes up at the foot.
  ctx.fillStyle = lin(ctx, 0, -h, 0, foot, [[0, "rgba(246,243,231,0.86)"], [0.2, "rgba(244,241,232,0.7)"], [0.34, "rgba(236,232,230,0.34)"], [0.52, "rgba(214,210,224,0.05)"], [0.72, "rgba(90,60,110,0.08)"], [1, "rgba(66,30,74,0.46)"]]);
  ctx.fillRect(-q.R, -h, w, h);
  const r = rng(17);
  const line = (y: number, colour: string, width: number) => {
    const rx = q.rAt(Math.min(y, q.wall));
    ctx.beginPath();
    ctx.ellipse(0, y - rx * q.bendAt(y), rx, rx * q.bendAt(y), 0, 0, Math.PI);
    ctx.lineWidth = width;
    ctx.strokeStyle = colour;
    ctx.stroke();
  };
  for (let i = 0; i < 74; i++) {
    const y = -h + 14 + r() * (h + foot - 6);
    line(y, r() > 0.42 ? `rgba(255,250,250,${(0.05 + 0.17 * r()).toFixed(2)})` : `rgba(70,50,80,${(0.04 + 0.12 * r()).toFixed(2)})`, 0.5 + r() * 0.9);
  }
  // The two bands.
  const band = (f: number, dark: string) => {
    const y = -h + f * h;
    line(y, dark, 2.4 * q.s);
    line(y + 1.9 * q.s, "rgba(248,222,200,0.95)", 1.2 * q.s);
  };
  band(0.172, "rgba(92,80,100,0.95)");
  band(0.196, "rgba(92,80,100,0.95)");
  for (const f of [0.868, 0.893]) {
    line(-h + f * h, "rgba(246,218,204,0.95)", 1.5 * q.s);
    line(-h + f * h + 1.7 * q.s, "rgba(60,36,66,0.55)", 1.3 * q.s);
  }
  ctx.restore();
  body();
  ctx.lineWidth = Math.max(0.9, 1.15 * q.s);
  ctx.strokeStyle = "#1E1128";
  ctx.stroke();
  ctx.restore();
}

function drawTop(ctx: Ctx, w: number, h: number, open = 1): void {
  const q = cupShape(w, h);
  const ry = q.topRy * open;
  ell(ctx, 0, -h + 3.6 * q.s, q.topR, ry);
  ctx.fillStyle = lin(ctx, -q.topR, 0, q.topR, 0, [[0, "#6A5F78"], [0.2, "#E9E6EA"], [0.42, "#8D88A2"], [0.55, "#FBF3E6"], [0.72, "#5B5378"], [0.9, "#D9D2DC"], [1, "#5F546E"]]);
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = "#3A2D46";
  ctx.stroke();
  ell(ctx, 0, -h, q.topR, ry);
  ctx.fillStyle = lin(ctx, 0, -h - ry, 0, -h + ry, [[0, "#FAE3B6"], [0.3, "#FFF9EE"], [0.55, "#FFFFFF"], [0.8, "#C9BDBB"], [1, "#FFF1DC"]]);
  ctx.fill();
  ell(ctx, 0, -h, q.topR * 0.81, ry * 0.75);
  ctx.fillStyle = lin(ctx, 0, -h - ry * 0.75, 0, -h + ry * 0.75, [[0, "#736C86"], [0.25, "#AAA2B2"], [0.5, "#E4DACF"], [0.68, "#FFF6DA"], [1, "#DCCFCD"]]);
  ctx.fill();
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = "#978B96";
  ctx.stroke();
}

function drawLip(ctx: Ctx, w: number, h: number): void {
  const q = cupShape(w, h);
  const metal = lin(ctx, -q.R, 0, q.R, 0, LIP);
  const bow = (rx: number, y: number, sag: number, width: number, style: string | CanvasGradient) => {
    ctx.beginPath();
    ctx.ellipse(0, y - sag, rx, sag, 0, Math.PI, 0, true);
    ctx.lineWidth = width;
    ctx.strokeStyle = style;
    ctx.stroke();
  };
  ctx.save();
  ctx.lineCap = "round";
  const s = q.s;
  bow(q.R * 0.955, -9.6 * s, q.sag, 6.6 * s, "#241430");
  bow(q.R * 0.955, -9.6 * s, q.sag, 4.2 * s, metal);
  bow(q.R - 5 * s, -5 * s, q.sag * 1.06, 11.6 * s, "#241430");
  bow(q.R - 5 * s, -5 * s, q.sag * 1.06, 8.8 * s, metal);
  bow(q.R * 0.9, -8.2 * s, q.sag, 1.5 * s, "#FFF0D6");
  ctx.restore();
}

/** The cup lying down: its wall, its top's edge, and its dark open mouth. */
function drawTipped(ctx: Ctx, w: number, h: number): void {
  const q = cupShape(w, h);
  drawTop(ctx, w, h, 0.9);
  drawWall(ctx, w, h);
  ell(ctx, 0, q.wall + 2 * q.s, q.R * 0.99, q.R * 0.66);
  ctx.fillStyle = "#2B2036";
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = "#E9DEDC";
  ctx.stroke();
  ell(ctx, 0, q.wall + 2 * q.s, q.R * 0.9, q.R * 0.57);
  ctx.fillStyle = lin(ctx, -q.R, 0, q.R, 0, [[0, "#1E1430"], [1, "#120A1E"]]);
  ctx.fill();
}

/* ================================ the kept drawings ================================ */

export interface TableArt {
  room: HTMLCanvasElement;
  cup: HTMLCanvasElement;
  tipped: HTMLCanvasElement;
  /** The cup drawings' foot, in their own px, and their px to one of the scene's. */
  foot: { x: number; y: number; k: number };
}

/** The still scene and the cup for one size, drawn once (`ratio` device px to one CSS px). */
export function cupsTableArt(g: CupsTable, ratio: number): TableArt | null {
  const k = ratio * g.k;
  const room = sheet(Math.round(g.w * k), Math.round(g.h * k));
  const pad = 14;
  const cw = (g.cupW + pad * 2) * k * 1.06;
  const ch = (g.cupH + g.cupW * 0.2 + pad * 2 + g.cupW * 0.4) * k * 1.06;
  const cup = sheet(cw, ch);
  const tipped = sheet(cw, ch);
  if (!room || !cup || !tipped) return null;
  room.ctx.setTransform(k, 0, 0, k, 0, 0);
  room.ctx.fillStyle = "#07030D";
  room.ctx.fillRect(0, 0, g.w, g.h);
  drawCurtain(room.ctx, g, g.rim.cy);
  if (g.rim.a < g.w / 2 + 60) {
    // A wide board: the hall falls dark round the table's sides.
    room.ctx.fillStyle = lin(room.ctx, 0, g.rim.cy - g.rim.b * 0.7, 0, g.rim.cy, [[0, "rgba(7,3,13,0)"], [1, "#07030D"]]);
    room.ctx.fillRect(0, g.rim.cy - g.rim.b * 0.7, g.w, g.h);
  }
  drawTable(room.ctx, g);
  drawLamp(room.ctx, g);
  const ck = k * 1.06;
  const foot = { x: cw / 2, y: (g.cupH + g.cupW * 0.2 + pad) * ck, k: ck };
  for (const [s, open] of [[cup, false], [tipped, true]] as const) {
    s.ctx.setTransform(ck, 0, 0, ck, foot.x, foot.y);
    if (open) drawTipped(s.ctx, g.cupW, g.cupH);
    else {
      drawWall(s.ctx, g.cupW, g.cupH);
      drawTop(s.ctx, g.cupW, g.cupH);
      drawLip(s.ctx, g.cupW, g.cupH);
    }
  }
  return { room: room.c, cup: cup.c, tipped: tipped.c, foot };
}

/* ================================ the moving parts ================================ */

const ease = (v: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, v)), 3);

function drawCharge(ctx: Ctx, x: number, y: number, r: number, t: number, mood: "play" | "win" | "loss" = "play"): void {
  glow(ctx, x, y, r * (mood === "win" ? 2.9 : 3.6), r * (mood === "win" ? 2.2 : 3.6), mood === "win" ? "rgba(255,226,170,0.8)" : "rgba(255,196,170,0.8)", mood === "win" ? 0.5 : 0.75);
  glow(ctx, x, y, r * 1.9, r * 1.9, "rgba(255,214,120,0.9)", 0.6);
  // Its little arcs run down over the felt in front of it, jumping a few times a second.
  const n = rng(3 + Math.floor(t * 7));
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#FFF6DC";
  ctx.shadowColor = "#FFDFA0";
  ctx.shadowBlur = 5;
  ctx.lineWidth = Math.max(1.1, r * 0.075);
  for (const [a, turn] of [[2.4, 0.3], [1.52, -0.12], [1.3, -0.26]] as const) {
    let ang = a + (n() - 0.5) * 0.24;
    let px = x + Math.cos(ang) * r * 0.96;
    let py = y + Math.sin(ang) * r * 0.96;
    ctx.beginPath();
    ctx.moveTo(px, py);
    for (let j = 0; j < 3; j++) {
      ang += turn * (j === 0 ? 0.4 : 0.9) + (n() - 0.5) * 0.7;
      px += Math.cos(ang) * r * 0.52;
      py += Math.sin(ang) * r * 0.46;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
  const g = ctx.createRadialGradient(x - r * 0.28, y - r * 0.3, 0, x, y, r);
  g.addColorStop(0, "#FFFFFF");
  const pale = mood === "loss";
  g.addColorStop(0.36, pale ? "#FFFBEA" : "#FFF3CC");
  g.addColorStop(0.72, pale ? "#FFEFB4" : "#F6D07A");
  g.addColorStop(1, pale ? "#F2CE72" : "#E0A437");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/** A beam from a lamp at (x0, y0) onto an ellipse of light on the table. */
function beam(ctx: Ctx, x0: number, y0: number, half: number, x: number, y: number, rx: number, ry: number, rgb: string, alpha: number): void {
  if (!(alpha > 0.004)) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.beginPath();
  ctx.moveTo(x0 - half, y0);
  ctx.lineTo(x0 + half, y0);
  ctx.lineTo(x + rx, y);
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI);
  ctx.closePath();
  ctx.fillStyle = lin(ctx, 0, y0, 0, y + ry, [[0, `rgba(${rgb},0.72)`], [0.5, `rgba(${rgb},0.34)`], [1, `rgba(${rgb},0.4)`]]);
  ctx.fill();
  ell(ctx, x, y, rx, ry);
  ctx.fillStyle = `rgba(${rgb},0.3)`;
  ctx.fill();
  ctx.restore();
}

/** Draws the picture; `art` is this size's kept drawings (cupsTableArt), `ratio` device px to one CSS px. */
export function drawCupsTable(ctx: Ctx, g: CupsTable, ratio: number, art: TableArt | null, pic: TablePicture): void {
  const k = ratio * g.k;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!art) return ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.drawImage(art.room, 0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.setTransform(k, 0, 0, k, 0, 0);
  const L = pic.lights ?? {};
  const orbR = g.orb * (pic.charge?.size ?? 1);
  const orbY = g.base - g.cupW * 0.3 + g.orb * 0.72;
  const chargeX = pic.charge ? cupsTableX(g, pic.charge.slot) : g.cx;
  const shadow = (x: number, y: number, rise: number, s: number) => {
    const a = 1 - Math.min(1, rise) * 0.62;
    ctx.fillStyle = `rgba(20,8,28,${(0.3 * a).toFixed(3)})`;
    ell(ctx, x, y - 10 * s, g.cupW * 0.585 * s, g.cupW * 0.17 * s);
    ctx.fill();
    if (rise < 0.98) {
      ctx.fillStyle = `rgba(20,8,28,${(0.86 * (1 - Math.min(1, rise * 1.6))).toFixed(3)})`;
      ell(ctx, x, y - 7 * s, g.cupW * 0.51 * s, g.cupW * 0.165 * s);
      ctx.fill();
    }
  };
  const put = (img: HTMLCanvasElement, x: number, y: number, s: number, turn = 0) => {
    ctx.save();
    ctx.translate(x, y);
    if (turn) ctx.rotate(turn);
    const u = s / art.foot.k;
    ctx.drawImage(img, -art.foot.x * u, -art.foot.y * u, img.width * u, img.height * u);
    ctx.restore();
  };
  const seat = (c: TableCup) => {
    const s = 1 + (c.arc < 0 ? 0.06 : 0.045) * c.arc;
    return { x: cupsTableX(g, c.slot), y: g.base + (c.arc < 0 ? g.back : g.front) * c.arc, s };
  };
  // Behind the row first, in front of it last: a swap's front cup passes over the back one.
  const order = pic.cups.map((_, i) => i).sort((a, b) => (pic.cups[a]!.tip ?? 0) - (pic.cups[b]!.tip ?? 0) || pic.cups[a]!.arc - pic.cups[b]!.arc);
  for (const i of order) {
    const c = pic.cups[i]!;
    if (!(c.tip && c.tip > 0)) shadow(seat(c).x, seat(c).y, c.raise, seat(c).s);
  }
  if (pic.charge && !L.narrow) drawCharge(ctx, chargeX, orbY, orbR, pic.t);
  for (const i of order) {
    const c = pic.cups[i]!;
    const at = seat(c);
    if (c.tip && c.tip > 0) {
      // The empty cup rocks, falls towards the front and rolls to rest, its mouth to the middle.
      const side = at.x > g.cx + 1 ? -1 : 1;
      const rock = Math.min(1, c.tip / 0.28);
      const v = Math.max(0, (c.tip - 0.28) / 0.72);
      const fall = ease(v);
      const turn = side * (-0.13 * rock - 1.35 * v * v * (3 - 2 * v));
      const restY = Math.min(g.base + 108, g.rim.cy + g.rim.b - 74);
      const x = at.x + side * (g.cupW * 0.12 * rock + g.cupH * 0.66 * fall);
      const y = at.y + (restY - at.y) * fall;
      ctx.fillStyle = "rgba(20,8,28,0.5)";
      ell(ctx, at.x + side * g.cupH * 0.28 * fall, at.y + (restY - at.y + 18) * fall, g.cupW * 0.5 + (g.cupH * 0.42 - g.cupW * 0.1) * fall, g.cupW * 0.18 + 8 * fall);
      ctx.fill();
      put(art.tipped, x, y, 0.87 + 0.09 * (1 - fall), turn);
      continue;
    }
    put(art.cup, at.x, at.y - c.raise * g.lift, at.s);
  }
  if (L.dim) {
    ctx.fillStyle = `rgba(7,4,22,${(0.58 * L.dim).toFixed(3)})`;
    ctx.fillRect(0, 0, g.w, g.h);
  }
  if (L.narrow) {
    const x = cupsTableX(g, L.narrow.slot);
    const rx = g.cx * (0.6 - 0.37 * ease(L.narrow.on));
    beam(ctx, g.cx, LAMP_Y + 4, 18 - 10 * L.narrow.on, x, orbY + 2, rx, rx * 0.22 + 6, "150,168,232", 0.6 * Math.min(1, L.narrow.on * 4));
    if (pic.charge) {
      glow(ctx, x, orbY + 10, 110, 74, "rgba(150,80,190,0.8)", 0.34 * L.narrow.on);
      drawCharge(ctx, x, orbY, orbR, pic.t, "loss");
    }
  }
  if (L.spots) {
    const { on, meet, tight, slot } = L.spots;
    const x = cupsTableX(g, slot);
    const m = ease(meet);
    const y = orbY + 10;
    for (const side of [-1, 1]) {
      const from = g.cx + side * g.w * 0.344;
      const wide = g.cx + side * g.w * 0.27;
      const rx = g.w * (0.245 + 0.03 * m - 0.115 * tight);
      const ry = 36 - 8 * tight;
      beam(ctx, from, 54, 7, wide + (x - wide) * m, y, rx, ry, "255,232,170", 0.62 * on);
      glow(ctx, from, 52, 24, 24, "rgba(255,206,120,0.95)", 0.9 * on);
      ctx.beginPath();
      ctx.arc(from, 52, 5.4, 0, TAU);
      ctx.fillStyle = `rgba(255,214,130,${on})`;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(from, 52, 3.4, 0, TAU);
      ctx.fillStyle = `rgba(255,253,244,${on})`;
      ctx.fill();
    }
    glow(ctx, x, y + 24, 92, 74, "rgba(255,190,190,0.7)", 0.4 * m * on);
    if (L.rays) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = lin(ctx, 0, LAMP_Y + 40, 0, orbY, [[0, "rgba(255,226,170,0)"], [0.4, "rgba(255,226,170,0.13)"], [1, "rgba(255,232,190,0.2)"]]);
      ctx.globalAlpha = L.rays;
      for (let i = -4; i <= 4; i++) {
        const tx = x + i * 19;
        ctx.beginPath();
        ctx.moveTo(x, orbY);
        ctx.lineTo(tx - 5.5, LAMP_Y + 40);
        ctx.lineTo(tx + 5.5, LAMP_Y + 40);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    if (pic.charge) drawCharge(ctx, x, orbY, orbR, pic.t, "win");
    if (L.arcs) {
      const n = rng(40 + Math.floor(pic.t * 9));
      ctx.save();
      ctx.globalAlpha = L.arcs;
      ctx.strokeStyle = "#FFEFB8";
      ctx.lineWidth = 1.4;
      for (const side of [-1, 1]) {
        const reach = Math.min(g.gap, 78);
        ctx.beginPath();
        for (let j = 0; j <= 5; j++) ctx.lineTo(x + side * (orbR + 6 + (reach - orbR - 6) * (j / 5)), orbY + (j === 5 ? 0 : (n() - 0.5) * 13));
        ctx.stroke();
        glow(ctx, x + side * reach, orbY, 11, 11, "rgba(255,206,90,0.95)", 0.8);
        ctx.beginPath();
        ctx.arc(x + side * reach, orbY, 2.6, 0, TAU);
        ctx.fillStyle = "#FFE48A";
        ctx.fill();
      }
      ctx.restore();
    }
  }
}
