/**
 * Lightbender's pieces (the Pattern redesign, 14 Dec 2026; Joe's signed-off gallery, PR 720, round 3's
 * `games/lightbender.js`, round 4 for size): every sprite in public/pattern-art/laser/ drawn in code, the gallery's SVG
 * ported to canvas. Today's purple board and brick walls, lit from the top: the squares raised violet tiles with a fine
 * top highlight; the walls stacks of orange bricks with dark mortar and a lit top on each course; the gems silver
 * six-point stars (dark) that burn white-cyan in a soft cyan light (lit); the bombs round and black with a cap, a fuse
 * and a lit spark; the emitter a brass lamp with a glowing lens (facing right, the board turns it); the mirrors silver
 * plates (the board stands them on brass turntables); the splitter a violet glass diamond. Every piece casts the gallery's soft drop shadow.
 *
 * Each sprite is exactly one cell box (160 × 160, the box the board lays it on), so nothing is drawn outside its
 * square. Deterministic: a rebuild writes the same bytes.
 *
 *   bun scripts/laser-art.ts            write the sprites
 *   bun scripts/laser-art.ts --check    fail unless every sprite on disk is what this draws
 *   bun scripts/laser-art.ts --sheet=<png>   also write a contact sheet (review only)
 *
 * A tool, not a check. Presentation only: no rule, deal or score reads a sprite.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createCanvas, type SKRSContext2D } from "@napi-rs/canvas";

const OUT = new URL("../public/pattern-art/laser/", import.meta.url);
const BOX = 160;
const QUALITY = 90;
/** The gallery draws each piece on the square's pitch (the box plus its share of the 2 px gap): its fractions use it. */
const CELL = BOX * (35.6 / 33.6);
/** The gallery's absolute pixel widths (strokes, corner radii), at its 390 px phone's 35.4 px squares, in sprite px. */
const K = BOX / 33.6;

const args = process.argv.slice(2);
const CHECK = args.includes("--check");
const SHEET = args.find((a) => a.startsWith("--sheet="))?.slice(8);

type Ctx = SKRSContext2D;
type Stop = [number, string];

function lin(x: Ctx, x0: number, y0: number, x1: number, y1: number, stops: Stop[]) {
  const g = x.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}
/** An SVG objectBoundingBox radial gradient (cx, cy, r as fractions of the box at bx, by, size s). */
function radBox(x: Ctx, bx: number, by: number, s: number, cx: number, cy: number, r: number, stops: Stop[]) {
  const g = x.createRadialGradient(bx + cx * s, by + cy * s, 0, bx + cx * s, by + cy * s, r * s);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}
function rrect(x: Ctx, px: number, py: number, w: number, h: number, r: number) {
  x.beginPath();
  x.roundRect(px, py, w, h, r);
}
/** The gallery's `obj` shadow: straight down 0.07 of a square, softened 0.05, at 0.6. */
function objShadow(x: Ctx) {
  x.shadowColor = "rgba(0,0,0,0.6)";
  x.shadowBlur = CELL * 0.05 * 2;
  x.shadowOffsetX = 0;
  x.shadowOffsetY = CELL * 0.07;
}
function noShadow(x: Ctx) {
  x.shadowColor = "transparent";
  x.shadowBlur = 0;
  x.shadowOffsetY = 0;
}
/** The gallery's `glow` filter: the shape blurred under itself, a little stronger. */
function glowed(x: Ctx, blur: number, draw: () => void) {
  x.save();
  x.filter = `blur(${blur}px)`;
  draw();
  x.restore();
  draw();
}

/* ------------------------------------------------------------------ the squares */
function drawFloor(x: Ctx, c: number) {
  // A raised violet tile lit from the top (the gallery's `tile`), corners a tenth of a square, a fine highlight on top.
  rrect(x, 0, 0, c, c, CELL * 0.1);
  x.fillStyle = lin(x, 0, 0, 0, c, [[0, "#4a2f9a"], [1, "#35207a"]]);
  x.fill();
  rrect(x, K, 0, c - 2 * K, 1.2 * K, 0.6 * K);
  x.fillStyle = "rgba(255,255,255,0.18)";
  x.fill();
}

function drawBrick(x: Ctx, c: number) {
  // Three courses of orange brick on dark mortar, a lit top on each course.
  const o = 0;
  const w = c - 2 * o;
  rrect(x, o, o, w, w, 2 * K);
  x.fillStyle = lin(x, 0, o, 0, o + w, [[0, "#e08a5a"], [0.5, "#c2602f"], [1, "#8c3a18"]]);
  x.fill();
  x.save();
  rrect(x, o, o, w, w, 2 * K);
  x.clip();
  const rows = 3;
  const bh = w / rows;
  x.strokeStyle = "#5a2410";
  x.lineWidth = 1.2 * K;
  for (let k = 0; k < rows; k++) {
    x.fillStyle = "rgba(255,210,176,0.45)";
    x.fillRect(o + 0.7 * K, o + k * bh + 0.6 * K, w - 1.4 * K, 1.1 * K);
    for (const f of k % 2 ? [0.25, 0.75] : [0.5]) {
      x.beginPath();
      x.moveTo(c * f, o + k * bh);
      x.lineTo(c * f, o + (k + 1) * bh);
      x.stroke();
    }
    if (k) {
      x.beginPath();
      x.moveTo(o, o + k * bh);
      x.lineTo(o + w, o + k * bh);
      x.stroke();
    }
  }
  // A soft shade at the foot of the wall, as its cast shadow starts.
  x.fillStyle = lin(x, 0, o + w * 0.82, 0, o + w, [[0, "rgba(60,20,6,0)"], [1, "rgba(60,20,6,0.35)"]]);
  x.fillRect(o, o + w * 0.82, w, w * 0.18);
  x.restore();
}

/* ------------------------------------------------------------------ gems */
function gemPath(x: Ctx, cx: number, cy: number, r: number) {
  x.beginPath();
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2 - Math.PI / 2;
    const rr = k % 2 ? r * 0.78 : r;
    const px = cx + Math.cos(a) * rr;
    const py = cy + Math.sin(a) * rr;
    if (k) x.lineTo(px, py);
    else x.moveTo(px, py);
  }
  x.closePath();
}

function drawGemDark(x: Ctx, c: number) {
  const m = c / 2;
  const r = CELL * 0.32;
  x.save();
  objShadow(x);
  gemPath(x, m, m, r);
  x.fillStyle = radBox(x, m - r, m - r, 2 * r, 0.38, 0.32, 0.75, [[0, "#f4f6ff"], [0.45, "#b9c0d4"], [1, "#5d6478"]]);
  x.fill();
  x.restore();
  gemPath(x, m, m, r);
  x.strokeStyle = "#e8ecff";
  x.lineWidth = 0.8 * K;
  x.stroke();
}

function drawGemLit(x: Ctx, c: number) {
  const m = c / 2;
  // The soft cyan light round it (the gallery's `lit` glow), kept inside the square.
  x.save();
  x.filter = `blur(${Math.round(CELL * 0.08)}px)`;
  x.beginPath();
  x.arc(m, m, CELL * 0.33, 0, Math.PI * 2);
  x.fillStyle = "rgba(95,240,255,0.6)";
  x.fill();
  x.restore();
  const r = CELL * 0.34;
  gemPath(x, m, m, r);
  x.fillStyle = radBox(x, m - r, m - r, 2 * r, 0.4, 0.35, 0.7, [[0, "#ffffff"], [0.5, "#c8fbff"], [1, "#27d8f0"]]);
  x.fill();
  x.strokeStyle = "#ffffff";
  x.lineWidth = 1 * K;
  x.stroke();
  x.beginPath();
  x.moveTo(m - CELL * 0.12, m - CELL * 0.14);
  x.lineTo(m, m - CELL * 0.26);
  x.lineTo(m + CELL * 0.1, m - CELL * 0.12);
  x.closePath();
  x.fillStyle = "rgba(255,255,255,0.85)";
  x.fill();
}

/* ------------------------------------------------------------------ bombs */
function drawBombAt(x: Ctx, c: number, hot: boolean) {
  const cx = c / 2;
  const cy = c / 2 + CELL * 0.05;
  if (hot) {
    // Red hot: a red light round the shell.
    x.save();
    x.filter = `blur(${Math.round(CELL * 0.08)}px)`;
    x.beginPath();
    x.arc(cx, cy, CELL * 0.34, 0, Math.PI * 2);
    x.fillStyle = "rgba(255,59,92,0.75)";
    x.fill();
    x.restore();
  }
  const r = CELL * 0.28;
  x.save();
  objShadow(x);
  x.beginPath();
  x.arc(cx, cy, r, 0, Math.PI * 2);
  x.fillStyle = radBox(x, cx - r, cy - r, 2 * r, 0.36, 0.3, 0.7, hot ? [[0, "#ffb39a"], [0.45, "#d8352a"], [1, "#3a0608"]] : [[0, "#7d8598"], [0.45, "#2c3242"], [1, "#07090f"]]);
  x.fill();
  x.restore();
  // The cap, the fuse and its spark.
  rrect(x, cx - CELL * 0.08, cy - CELL * 0.36, CELL * 0.16, CELL * 0.1, 1.5 * K);
  x.fillStyle = "#8a93a3";
  x.fill();
  x.beginPath();
  x.moveTo(cx, cy - CELL * 0.36);
  x.quadraticCurveTo(cx + CELL * 0.08, cy - CELL * 0.46, cx + CELL * 0.18, cy - CELL * 0.42);
  x.strokeStyle = "#c9a46a";
  x.lineWidth = 1.6 * K;
  x.lineCap = "round";
  x.stroke();
  glowed(x, CELL * 0.03, () => {
    x.beginPath();
    x.arc(cx + CELL * 0.18, cy - CELL * 0.42, CELL * 0.05, 0, Math.PI * 2);
    x.fillStyle = hot ? "#ffffff" : "#FFB43A";
    x.fill();
  });
  x.beginPath();
  x.ellipse(cx - CELL * 0.1, cy - CELL * 0.1, CELL * 0.08, CELL * 0.05, 0, 0, Math.PI * 2);
  x.fillStyle = "rgba(255,255,255,0.45)";
  x.fill();
}

/* ------------------------------------------------------------------ the emitter */
function drawEmitter(x: Ctx, c: number) {
  // The gallery's brass lamp facing right (the board turns it to the beam), its lens glowing white.
  const cx = c / 2;
  const cy = c / 2;
  x.save();
  objShadow(x);
  rrect(x, cx - CELL * 0.38, cy - CELL * 0.3, CELL * 0.56, CELL * 0.6, CELL * 0.12);
  x.fillStyle = lin(x, 0, cy - CELL * 0.3, 0, cy + CELL * 0.3, [[0, "#ffe9a8"], [0.5, "#d9a53a"], [1, "#7a5208"]]);
  x.fill();
  x.restore();
  rrect(x, cx + CELL * 0.12, cy - CELL * 0.2, CELL * 0.26, CELL * 0.4, CELL * 0.06);
  x.fillStyle = "#3a2a06";
  x.fill();
  glowed(x, CELL * 0.09, () => {
    x.beginPath();
    x.arc(cx + CELL * 0.28, cy, CELL * 0.11, 0, Math.PI * 2);
    x.fillStyle = "#F2FEFF";
    x.fill();
  });
  x.fillStyle = "rgba(255,255,255,0.6)";
  x.fillRect(cx - CELL * 0.32, cy - CELL * 0.26, CELL * 0.4, 1.4 * K);
}

/* ------------------------------------------------------------------ mirrors */
function drawMirror(x: Ctx, c: number, kind: "/" | "\\") {
  // The silver plate on its diagonal (the board draws the brass turntable under it, laserArt.tsx LaserMirror).
  const m = c / 2;
  x.save();
  x.translate(m, m);
  x.rotate(((kind === "/" ? -45 : 45) * Math.PI) / 180);
  objShadow(x);
  const pw = CELL * 0.84;
  const ph = CELL * 0.14;
  rrect(x, -pw / 2, -ph / 2, pw, ph, 2 * K);
  x.fillStyle = lin(x, -pw / 2, 0, pw / 2, 0, [[0, "#ffffff"], [0.45, "#d7dcf0"], [0.55, "#8a93ad"], [1, "#f4f6ff"]]);
  x.fill();
  noShadow(x);
  x.strokeStyle = "#2c3242";
  x.lineWidth = 0.8 * K;
  x.stroke();
  x.fillStyle = "#ffffff";
  x.fillRect(-CELL * 0.38, -CELL * 0.045, CELL * 0.76, 1.3 * K);
  x.restore();
}

/* ------------------------------------------------------------------ the splitter */
function drawSplitter(x: Ctx, c: number) {
  // A violet glass diamond (the gallery's splitter in its dock), lit from the top left.
  const m = c / 2;
  const r = CELL * 0.4;
  const path = () => {
    x.beginPath();
    x.moveTo(m, m - r);
    x.lineTo(m + r, m);
    x.lineTo(m, m + r);
    x.lineTo(m - r, m);
    x.closePath();
  };
  x.save();
  objShadow(x);
  path();
  x.fillStyle = radBox(x, m - r, m - r, 2 * r, 0.38, 0.3, 0.8, [[0, "#e6ccff"], [0.45, "#b26bff"], [1, "#5a2aa8"]]);
  x.fill();
  x.restore();
  path();
  x.strokeStyle = "#e9daff";
  x.lineWidth = 1.4 * K;
  x.lineJoin = "round";
  x.stroke();
  x.beginPath();
  x.moveTo(m - r * 0.5, m - r * 0.42);
  x.lineTo(m, m - r * 0.86);
  x.lineTo(m + r * 0.18, m - r * 0.68);
  x.closePath();
  x.fillStyle = "rgba(255,255,255,0.55)";
  x.fill();
}

const PIECES: Record<string, (x: Ctx, c: number) => void> = {
  floor: drawFloor,
  brick: drawBrick,
  "mirror-slash": (x, c) => drawMirror(x, c, "/"),
  "mirror-back": (x, c) => drawMirror(x, c, "\\"),
  splitter: drawSplitter,
  "gem-dark": drawGemDark,
  "gem-lit": drawGemLit,
  bomb: (x, c) => drawBombAt(x, c, false),
  "bomb-hit": (x, c) => drawBombAt(x, c, true),
  emitter: drawEmitter,
};

const built: Array<[string, Buffer, ReturnType<typeof createCanvas>]> = [];
for (const [name, draw] of Object.entries(PIECES)) {
  const canvas = createCanvas(BOX, BOX);
  draw(canvas.getContext("2d"), BOX);
  built.push([name, await canvas.encode("webp", QUALITY), canvas]);
}

let bad = 0;
for (const [name, bytes] of built) {
  const file = new URL(`${name}.webp`, OUT);
  if (CHECK) {
    const same = existsSync(file) && Buffer.compare(readFileSync(file), bytes) === 0;
    if (!same) {
      bad++;
      console.log(`FAIL ${name}.webp differs from what laser-art.ts draws`);
    }
  } else {
    writeFileSync(file, bytes);
    console.log(`${name}.webp ${bytes.length} bytes`);
  }
}

if (SHEET) {
  const pad = 8;
  const size = 128;
  const sheet = createCanvas(pad + built.length * (size + pad), 2 * size + 3 * pad + 40);
  const x = sheet.getContext("2d");
  x.fillStyle = "#1c0f42";
  x.fillRect(0, 0, sheet.width, sheet.height);
  const floor = built.find(([n]) => n === "floor")![2];
  built.forEach(([, , canvas], i) => {
    x.drawImage(canvas, pad + i * (size + pad), pad, size, size);
    x.drawImage(floor, pad + i * (size + pad), size + 2 * pad, size, size);
    x.drawImage(canvas, pad + i * (size + pad), size + 2 * pad, size, size);
    x.drawImage(floor, pad + i * (size + pad), 2 * size + 3 * pad, 34, 34);
    x.drawImage(canvas, pad + i * (size + pad), 2 * size + 3 * pad, 34, 34);
  });
  writeFileSync(SHEET, await sheet.encode("png"));
}

if (CHECK) {
  if (bad) {
    console.log(`FAIL ${bad} sprite(s) differ`);
    process.exit(1);
  }
  console.log(`OK ${built.length} sprites match`);
}
