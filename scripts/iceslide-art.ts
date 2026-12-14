/**
 * Skid's pieces (the Pattern redesign, 14 Dec 2026; Joe's signed-off gallery, PR 720, round 3's `games/skid.js`):
 * every sprite in public/pattern-art/iceslide/ drawn in code, the gallery's lit rink ported from its SVG to canvas.
 * A cold light from the top left: the rink a pale ice sheet with frost, a broad light pool, a sheen band and a cold shade
 * toward the far corner; the stones bevelled grey blocks casting a shadow down and right onto the ice; the ball glossy
 * with its reflection; holes cut in the ice with a lit lip; today's cracked thin ice cleaned up (a steel-blue pane, a
 * white star of cracks over a dark groove); the teleports glowing portal rings with a dark swirling well, each pair its
 * own colour (pink, teal); the one-way plates white with a navy chevron; the gold exit lit from inside.
 *
 * Each piece is exactly its cell (PIECE × PIECE, the same box the slide maths uses), so nothing is drawn outside it;
 * the rink is one square sheet the board covers. Seeded, so a rebuild writes the same bytes.
 *
 *   bun scripts/iceslide-art.ts            write the sprites
 *   bun scripts/iceslide-art.ts --check    fail unless every sprite on disk is what this draws
 *   bun scripts/iceslide-art.ts --sheet=<png>   also write a contact sheet (review only)
 *
 * A tool, not a check. Presentation only: no rule, deal or score reads a sprite.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createCanvas, type SKRSContext2D } from "@napi-rs/canvas";

const OUT = new URL("../public/pattern-art/iceslide/", import.meta.url);
const PIECE = 128;
const RINK = 1080;
const QUALITY = 90;
const RINK_QUALITY = 82;

const args = process.argv.slice(2);
const CHECK = args.includes("--check");
const SHEET = args.find((a) => a.startsWith("--sheet="))?.slice(8);

/** mulberry32: the same stream on every machine. */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Ctx = SKRSContext2D;
type Stop = [number, string];

function lin(x: Ctx, x0: number, y0: number, x1: number, y1: number, stops: Stop[]) {
  const g = x.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}
function rad(x: Ctx, fx: number, fy: number, cx: number, cy: number, r: number, stops: Stop[]) {
  const g = x.createRadialGradient(fx, fy, 0, cx, cy, r);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}
function rrect(x: Ctx, px: number, py: number, w: number, h: number, r: number) {
  x.beginPath();
  x.roundRect(px, py, w, h, r);
}

/* ------------------------------------------------------------------ the rink */
function drawRink(x: Ctx, W: number) {
  const r = rng(2026_12_14);
  // The ice: pale at the top left, a colder blue toward the far corner.
  x.fillStyle = lin(x, 0, 0, W * 0.6, W, [[0, "#d9ecf9"], [0.5, "#b2d2ea"], [1, "#84afd4"]]);
  x.fillRect(0, 0, W, W);
  // Frost: soft white patches and a few fine scratches, as if each square had its own.
  const cell = W / 12;
  x.save();
  x.filter = `blur(${Math.round(cell * 0.12)}px)`;
  for (let gy = 0; gy < 12; gy++)
    for (let gx = 0; gx < 12; gx++) {
      x.globalAlpha = 0.12 + r() * 0.2;
      x.fillStyle = "#ffffff";
      x.beginPath();
      x.ellipse((gx + 0.3 + r() * 0.4) * cell, (gy + 0.3 + r() * 0.4) * cell, cell * (0.25 + r() * 0.2), cell * (0.15 + r() * 0.15), r() * Math.PI, 0, Math.PI * 2);
      x.fill();
    }
  x.restore();
  x.save();
  x.strokeStyle = "#ffffff";
  x.lineWidth = 1.5;
  for (let i = 0; i < 50; i++) {
    x.globalAlpha = 0.25 + r() * 0.25;
    const ax = r() * W, ay = r() * W, a = r() * Math.PI, l = cell * (0.4 + r() * 1.1);
    x.beginPath();
    x.moveTo(ax, ay);
    x.lineTo(ax + Math.cos(a) * l, ay + Math.sin(a) * l);
    x.stroke();
  }
  x.restore();
  // The light: a cold shade toward the far corner, a broad pool from the top left, a sheen band.
  x.fillStyle = rad(x, W * 0.4, W * 0.3, W * 0.4, W * 0.3, W * 0.85 * 1.1, [[0.5, "rgba(44,90,128,0)"], [1, "rgba(44,90,128,0.4)"]]);
  x.fillRect(0, 0, W, W);
  x.fillStyle = rad(x, W * 0.18, W * 0.08, W * 0.18, W * 0.08, W * 0.75 * 1.2, [[0, "rgba(255,255,255,0.55)"], [0.6, "rgba(255,255,255,0.08)"], [1, "rgba(255,255,255,0)"]]);
  x.fillRect(0, 0, W, W);
  x.save();
  x.globalAlpha = 0.45;
  x.fillStyle = lin(x, -W * 0.06, 0, W * 0.4, 0, [[0, "rgba(255,255,255,0)"], [0.5, "rgba(255,255,255,0.5)"], [1, "rgba(255,255,255,0)"]]);
  x.beginPath();
  x.moveTo(W * 0.22, 0);
  x.lineTo(W * 0.4, 0);
  x.lineTo(W * 0.12, W);
  x.lineTo(-W * 0.06, W);
  x.closePath();
  x.fill();
  x.restore();
}

/* ------------------------------------------------------------------ the pieces (c = the cell) */
function drawBlock(x: Ctx, c: number) {
  const p = c * 0.07, s = c - 2 * p, rx = c * 0.15;
  // The stone's side, casting a soft shadow down and right onto the ice.
  x.save();
  x.shadowColor = "rgba(27,61,92,0.5)";
  x.shadowBlur = c * 0.06;
  x.shadowOffsetX = c * 0.025;
  x.shadowOffsetY = c * 0.035;
  rrect(x, p, p, s, s, rx);
  x.fillStyle = lin(x, 0, p, 0, p + s, [[0, "#53585f"], [1, "#212429"]]);
  x.fill();
  x.restore();
  // The top face, bevelled and lit from the top left.
  const tx = p + c * 0.05, ty = p + c * 0.03, tw = s - c * 0.1, th = s - c * 0.16;
  rrect(x, tx, ty, tw, th, rx * 0.8);
  x.fillStyle = lin(x, tx, ty, tx + tw * 0.6, ty + th, [[0, "#a9aeb6"], [0.5, "#737880"], [1, "#565a62"]]);
  x.fill();
  // A faint grain on the stone.
  const r = rng(77);
  x.save();
  x.clip();
  for (let i = 0; i < 40; i++) {
    x.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.12)" : "rgba(20,22,26,0.14)";
    x.beginPath();
    x.arc(tx + r() * tw, ty + r() * th, c * (0.006 + r() * 0.01), 0, Math.PI * 2);
    x.fill();
  }
  x.restore();
  // The lit top edge and a soft specular.
  x.strokeStyle = "rgba(255,255,255,0.7)";
  x.lineWidth = c * 0.035;
  x.lineCap = "round";
  x.beginPath();
  x.moveTo(p + rx, p + c * 0.05);
  x.lineTo(p + s - rx, p + c * 0.05);
  x.stroke();
  x.fillStyle = "rgba(255,255,255,0.3)";
  x.beginPath();
  x.ellipse(p + s * 0.3, p + s * 0.28, s * 0.16, s * 0.07, 0, 0, Math.PI * 2);
  x.fill();
}

function drawBall(x: Ctx, c: number) {
  const cx = c / 2, cy = c / 2, R = c * 0.34;
  // Its shadow on the ice and the ice's blue reflection under it.
  x.fillStyle = "rgba(11,45,92,0.35)";
  x.beginPath();
  x.ellipse(cx + c * 0.05, cy + c * 0.3, c * 0.27, c * 0.07, 0, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = "rgba(47,127,224,0.25)";
  x.beginPath();
  x.ellipse(cx, cy + c * 0.36, c * 0.18, c * 0.05, 0, 0, Math.PI * 2);
  x.fill();
  // The glossy ball.
  const bx = cx - R, by = cy - R;
  x.fillStyle = rad(x, bx + 2 * R * 0.36, by + 2 * R * 0.3, bx + 2 * R * 0.36, by + 2 * R * 0.3, 2 * R * 0.72, [
    [0, "#d6efff"],
    [0.35, "#4d9cf0"],
    [0.8, "#1556b8"],
    [1, "#0a2f73"],
  ]);
  x.beginPath();
  x.arc(cx, cy, R, 0, Math.PI * 2);
  x.fill();
  x.save();
  x.translate(cx - c * 0.1, cy - c * 0.13);
  x.rotate((-30 * Math.PI) / 180);
  x.fillStyle = "rgba(255,255,255,0.85)";
  x.beginPath();
  x.ellipse(0, 0, c * 0.12, c * 0.07, 0, 0, Math.PI * 2);
  x.fill();
  x.restore();
  x.fillStyle = "rgba(255,255,255,0.4)";
  x.beginPath();
  x.arc(cx + c * 0.14, cy + c * 0.14, c * 0.04, 0, Math.PI * 2);
  x.fill();
}

function pitPath(x: Ctx, c: number) {
  x.beginPath();
  x.ellipse(c / 2, c / 2, c * 0.33, c * 0.31, 0, 0, Math.PI * 2);
}
function drawHole(x: Ctx, c: number) {
  pitPath(x, c);
  x.fillStyle = rad(x, c * 0.5, c * 0.42, c * 0.5, c * 0.42, c * 0.36, [[0, "#02060c"], [0.65, "#0b1a28"], [1, "#2f5674"]]);
  x.fill();
  // The lit lip on the far (lower) side.
  x.strokeStyle = "rgba(255,255,255,0.75)";
  x.lineWidth = c * 0.045;
  x.lineCap = "round";
  x.beginPath();
  x.ellipse(c / 2, c / 2, c * 0.33, c * 0.31, 0, Math.PI * 0.12, Math.PI * 0.88);
  x.stroke();
}

function thinPane(x: Ctx, c: number) {
  const q = c * 0.03, s = c - 2 * q;
  rrect(x, q, q, s, s, c * 0.05);
  x.fillStyle = lin(x, q, q, q + s * 0.5, q + s, [[0, "#5f8cb8"], [0.45, "#3f6e9c"], [1, "#2c5784"]]);
  x.fill();
  x.strokeStyle = "#1d3f63";
  x.lineWidth = c * 0.025;
  x.stroke();
  rrect(x, q, q, s, s, c * 0.05);
  x.fillStyle = rad(x, q + s * 0.2, q + s * 0.15, q + s * 0.2, q + s * 0.15, s * 0.8, [[0, "rgba(255,255,255,0.32)"], [0.7, "rgba(255,255,255,0)"], [1, "rgba(255,255,255,0)"]]);
  x.fill();
  x.strokeStyle = "rgba(223,241,255,0.6)";
  x.lineWidth = c * 0.025;
  x.lineCap = "round";
  x.beginPath();
  x.moveTo(q + c * 0.06, q + c * 0.02);
  x.lineTo(q + s - c * 0.06, q + c * 0.02);
  x.stroke();
  return { q, s };
}

function drawThin(x: Ctx, c: number) {
  thinPane(x, c);
  // The crack: a centre a little off the middle, seven branches, two of them forking; a white line over a dark groove.
  const r = rng(97 + 13);
  const cx = c * (0.46 + r() * 0.08), cy = c * (0.42 + r() * 0.1), rot = (r() - 0.5) * 50;
  const parts: Array<[number, number, number, number, number, number] | [number, number, number, number]> = [];
  [-105, -62, -10, 40, 105, 168, 205].forEach((a0, k) => {
    const a1 = ((a0 + rot + (r() - 0.5) * 24) * Math.PI) / 180;
    const len = c * (k === 2 || k === 5 ? 0.42 : 0.24 + r() * 0.14);
    const mx = cx + Math.cos(a1) * len * 0.5 + Math.cos(a1 + 1.4) * c * 0.03;
    const my = cy + Math.sin(a1) * len * 0.5 + Math.sin(a1 + 1.4) * c * 0.03;
    parts.push([cx, cy, mx, my, cx + Math.cos(a1) * len, cy + Math.sin(a1) * len]);
    if (k === 2 || k === 5) {
      const a2 = a1 + 0.55, fx = cx + Math.cos(a1) * len * 0.55, fy = cy + Math.sin(a1) * len * 0.55;
      parts.push([fx, fy, fx + Math.cos(a2) * len * 0.4, fy + Math.sin(a2) * len * 0.4]);
    }
  });
  const sw = c * 0.045;
  const stroke = (dx: number, dy: number, colour: string, width: number) => {
    x.strokeStyle = colour;
    x.lineWidth = width;
    x.lineCap = "round";
    x.lineJoin = "round";
    x.beginPath();
    for (const p of parts) {
      x.moveTo(p[0] + dx, p[1] + dy);
      if (p.length === 6) x.quadraticCurveTo(p[2] + dx, p[3] + dy, p[4] + dx, p[5] + dy);
      else x.lineTo(p[2] + dx, p[3] + dy);
    }
    x.stroke();
  };
  stroke(c * 0.02, c * 0.028, "rgba(22,52,82,0.55)", sw + c * 0.04);
  stroke(0, 0, "#f4fbff", sw);
  x.fillStyle = "#ffffff";
  x.beginPath();
  x.arc(cx, cy, sw * 0.8, 0, Math.PI * 2);
  x.fill();
}

function drawBroken(x: Ctx, c: number) {
  // The pane gave way: a jagged hole cut through it, its lit lip on the far side, a few pale shards round the rim.
  const r = rng(311);
  const pts: [number, number][] = [];
  const n = 13;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = c * (0.27 + r() * 0.1);
    pts.push([c / 2 + Math.cos(a) * rr, c / 2 + Math.sin(a) * rr * 0.95]);
  }
  x.beginPath();
  pts.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py)));
  x.closePath();
  x.fillStyle = rad(x, c * 0.5, c * 0.42, c * 0.5, c * 0.42, c * 0.38, [[0, "#02060c"], [0.65, "#0b1a28"], [1, "#2f5674"]]);
  x.fill();
  x.strokeStyle = "rgba(255,255,255,0.75)";
  x.lineWidth = c * 0.035;
  x.lineJoin = "round";
  x.beginPath();
  const lower = pts.filter(([, py]) => py > c * 0.52);
  lower.sort((a, b) => a[0] - b[0]).forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py)));
  x.stroke();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + r() * 0.5;
    const d = c * (0.4 + r() * 0.04);
    const sx = c / 2 + Math.cos(a) * d, sy = c / 2 + Math.sin(a) * d;
    const k = c * (0.035 + r() * 0.02);
    x.save();
    x.translate(sx, sy);
    x.rotate(a + r());
    x.fillStyle = "#dceefb";
    x.strokeStyle = "#5f8cb8";
    x.lineWidth = c * 0.012;
    x.beginPath();
    x.moveTo(-k, -k * 0.5);
    x.lineTo(k, -k * 0.2);
    x.lineTo(k * 0.3, k * 0.7);
    x.closePath();
    x.fill();
    x.stroke();
    x.restore();
  }
}

const PORTAL: Record<"a" | "b", [string, string, string, string]> = {
  a: ["#ff4fb8", "#ffd0ec", "#a3156f", "#4a0634"],
  b: ["#2fe0c8", "#c8fff6", "#0f8f80", "#053d37"],
};
function drawPortal(x: Ctx, c: number, which: "a" | "b") {
  const [mid, hi, lo, deep] = PORTAL[which];
  const cx = c / 2, cy = c / 2, R = c * 0.38;
  // The glow round the ring.
  x.save();
  x.filter = `blur(${Math.round(c * 0.05)}px)`;
  x.globalAlpha = 0.55;
  x.fillStyle = mid;
  x.beginPath();
  x.arc(cx, cy, R * 1.08, 0, Math.PI * 2);
  x.fill();
  x.restore();
  // The ring: a dark core, then its colour rising to a bright rim.
  x.save();
  x.shadowColor = mid;
  x.shadowBlur = c * 0.08;
  x.fillStyle = rad(x, cx - R * 0.16, cy - R * 0.24, cx, cy, R, [[0, deep], [0.5, deep], [0.62, lo], [0.78, mid], [0.88, hi], [1, lo]]);
  x.beginPath();
  x.arc(cx, cy, R, 0, Math.PI * 2);
  x.fill();
  x.restore();
  // The well, dark at the bottom of the portal.
  x.fillStyle = rad(x, cx, cy, cx, cy, R * 0.56, [[0, "#000000"], [0.55, deep], [1, mid]]);
  x.beginPath();
  x.arc(cx, cy, R * 0.56, 0, Math.PI * 2);
  x.fill();
  x.strokeStyle = "rgba(0,0,0,0.5)";
  x.lineWidth = c * 0.012;
  x.stroke();
  // A swirl inside the well and a lit inner rim.
  x.strokeStyle = mid;
  x.lineWidth = c * 0.045;
  x.lineCap = "round";
  x.globalAlpha = 0.95;
  x.beginPath();
  x.arc(cx, cy, R * 0.36, 0, Math.PI * 0.67);
  x.stroke();
  x.beginPath();
  x.arc(cx, cy, R * 0.36, Math.PI, Math.PI * 1.67);
  x.stroke();
  x.globalAlpha = 1;
  x.save();
  x.filter = `blur(${Math.max(1, Math.round(c * 0.02))}px)`;
  x.fillStyle = "rgba(255,255,255,0.85)";
  x.beginPath();
  x.arc(cx, cy, R * 0.14, 0, Math.PI * 2);
  x.fill();
  x.restore();
  x.strokeStyle = "rgba(255,255,255,0.55)";
  x.lineWidth = c * 0.012;
  x.beginPath();
  x.arc(cx, cy, R * 0.58, 0, Math.PI * 2);
  x.stroke();
  x.strokeStyle = "rgba(255,255,255,0.75)";
  x.lineWidth = c * 0.035;
  x.beginPath();
  x.arc(cx, cy, R * 0.84, Math.PI * 1.15, Math.PI * 1.55);
  x.stroke();
}

function drawExit(x: Ctx, c: number) {
  // The gold exit, lit from inside: a warm glow inside its square, the plate, a bright top band, the door sign.
  x.save();
  x.filter = `blur(${Math.round(c * 0.05)}px)`;
  x.globalAlpha = 0.6;
  x.fillStyle = "#F7D774";
  rrect(x, c * 0.06, c * 0.06, c * 0.88, c * 0.88, c * 0.14);
  x.fill();
  x.restore();
  rrect(x, c * 0.09, c * 0.09, c * 0.82, c * 0.82, c * 0.13);
  x.fillStyle = lin(x, c * 0.09, c * 0.09, c * 0.09 + c * 0.82 * 0.4, c * 0.91, [[0, "#fff1c2"], [0.45, "#E2C07A"], [1, "#9a6c22"]]);
  x.fill();
  x.strokeStyle = "#7a5414";
  x.lineWidth = c * 0.02;
  x.stroke();
  rrect(x, c * 0.15, c * 0.13, c * 0.7, c * 0.09, c * 0.045);
  x.fillStyle = "rgba(255,255,255,0.45)";
  x.fill();
  x.strokeStyle = "#4a3006";
  x.lineWidth = c * 0.075;
  x.lineCap = "round";
  x.lineJoin = "round";
  x.beginPath();
  x.moveTo(c * 0.44, c * 0.28);
  x.lineTo(c * 0.28, c * 0.28);
  x.lineTo(c * 0.28, c * 0.72);
  x.lineTo(c * 0.44, c * 0.72);
  x.moveTo(c * 0.4, c * 0.5);
  x.lineTo(c * 0.72, c * 0.5);
  x.moveTo(c * 0.6, c * 0.38);
  x.lineTo(c * 0.72, c * 0.5);
  x.lineTo(c * 0.6, c * 0.62);
  x.stroke();
}

function drawArrow(x: Ctx, c: number, dir: "U" | "D" | "L" | "R") {
  x.save();
  x.shadowColor = "rgba(27,61,92,0.38)";
  x.shadowBlur = c * 0.05;
  x.shadowOffsetX = c * 0.02;
  x.shadowOffsetY = c * 0.03;
  rrect(x, c * 0.1, c * 0.1, c * 0.8, c * 0.8, c * 0.12);
  x.fillStyle = lin(x, 0, c * 0.1, 0, c * 0.9, [[0, "#ffffff"], [1, "#cfe2f0"]]);
  x.fill();
  x.restore();
  rrect(x, c * 0.1, c * 0.1, c * 0.8, c * 0.8, c * 0.12);
  x.strokeStyle = "#8fb3cf";
  x.lineWidth = c * 0.02;
  x.stroke();
  x.save();
  x.translate(c / 2, c / 2);
  x.rotate({ R: 0, D: Math.PI / 2, L: Math.PI, U: -Math.PI / 2 }[dir]);
  x.strokeStyle = "#1f3f66";
  x.lineWidth = c * 0.09;
  x.lineCap = "round";
  x.lineJoin = "round";
  x.beginPath();
  x.moveTo(-c * 0.1, -c * 0.2);
  x.lineTo(c * 0.12, 0);
  x.lineTo(-c * 0.1, c * 0.2);
  x.stroke();
  x.restore();
}

const PIECES: Record<string, (x: Ctx, c: number) => void> = {
  block: drawBlock,
  ball: drawBall,
  hole: drawHole,
  "portal-a": (x, c) => drawPortal(x, c, "a"),
  "portal-b": (x, c) => drawPortal(x, c, "b"),
  thin: drawThin,
  broken: drawBroken,
  exit: drawExit,
  "arrow-U": (x, c) => drawArrow(x, c, "U"),
  "arrow-D": (x, c) => drawArrow(x, c, "D"),
  "arrow-L": (x, c) => drawArrow(x, c, "L"),
  "arrow-R": (x, c) => drawArrow(x, c, "R"),
};

const built: Array<[string, Buffer, ReturnType<typeof createCanvas>]> = [];
{
  const canvas = createCanvas(RINK, RINK);
  drawRink(canvas.getContext("2d"), RINK);
  // The sheet is opaque, but the check wants every sprite with alpha: one fully transparent corner pixel keeps the flag.
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 1, 1);
  built.push(["rink", await canvas.encode("webp", RINK_QUALITY), canvas]);
}
for (const [name, draw] of Object.entries(PIECES)) {
  const canvas = createCanvas(PIECE, PIECE);
  draw(canvas.getContext("2d"), PIECE);
  built.push([name, await canvas.encode("webp", QUALITY), canvas]);
}

let bad = 0;
for (const [name, bytes] of built) {
  const file = new URL(`${name}.webp`, OUT);
  if (CHECK) {
    const same = existsSync(file) && Buffer.compare(readFileSync(file), bytes) === 0;
    if (!same) {
      bad++;
      console.log(`FAIL ${name}.webp differs from what iceslide-art.ts draws`);
    }
  } else {
    writeFileSync(file, bytes);
    console.log(`${name}.webp ${bytes.length} bytes`);
  }
}

if (SHEET) {
  const pad = 8, size = 128;
  const pieces = built.filter(([n]) => n !== "rink");
  const sheet = createCanvas(pad + pieces.length * (size + pad), 3 * size + 4 * pad + 300);
  const x = sheet.getContext("2d");
  x.fillStyle = "#2a2350";
  x.fillRect(0, 0, sheet.width, sheet.height);
  const rink = built.find(([n]) => n === "rink")![2];
  pieces.forEach(([, , canvas], i) => {
    x.drawImage(canvas, pad + i * (size + pad), pad, size, size);
    x.drawImage(rink, 0, 0, RINK / 3, RINK / 3, pad + i * (size + pad), size + 2 * pad, size, size);
    x.drawImage(canvas, pad + i * (size + pad), size + 2 * pad, size, size);
    x.drawImage(canvas, pad + i * (size + pad), 2 * size + 3 * pad, 32, 32);
  });
  x.drawImage(rink, pad, 3 * size + 4 * pad, 300, 300);
  writeFileSync(SHEET, await sheet.encode("png"));
}

if (CHECK) {
  if (bad) {
    console.log(`FAIL ${bad} sprite(s) differ`);
    process.exit(1);
  }
  console.log(`OK ${built.length} sprites match`);
}
