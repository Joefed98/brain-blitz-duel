/**
 * Breaker's look for brkRev 16 and 17 (docs/arcade-standard/breaker.md "brkRev 16"; the signed December 2026 pictures): a blue
 * court between two cyan rails, four pixel bricks (glass, steel window, chrome slot, gold window) for one, two, three and
 * four hits, a striped paddle set higher with the stored powers riding on it, and hearts top left.
 *
 * Drawn in the screen's own px. The wall and the paddle keep their sim sizes; only the open flight between them is
 * projected (`arcView`), so every edge drawn stays within 2 px of what collides. Light, rings and debris are extra.
 * Display only: it reads the state and never writes to it.
 */
import { cutSince } from "./demoFeed";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { reducedMotion } from "./art.renderer";
import {
  BRK16_LASER, BRK16_TRIPLE, BRK17_HOLD_TICKS, brk17Flight, brk17Ready, brkSettleOf, brk16Bricks, brk16Next, BRK_BALL_R, BRK_BRICK_H, BRK_BRICK_W, BRK_CAPSULE_H, BRK_CAPSULE_W, BRK_HUD_H, BRK_PADDLE_H,
  BRK_ROW_PITCH, BRK_RUN_TICKS, BRK_WALL, BRK_WALL_Y, brkCols, brkGoldDealt, brkIsGold, brkPaddleWOf, brkPaddleY, brkRowOffset, brkWallXOf, brkWorldW, type BrkState,
} from "./breaker";
import { artCanvas, artContext, type ArtCanvas } from "./cache.renderer";
import { hudInWorld } from "./hudPlacement";
import type { CanvasSize } from "./engine";
import { sidePanel, type FootSize } from "./retroFoot.renderer";
import { banked, endClock, type EndClock } from "./retroEnd.renderer";
import {
  bakeBloom, clamp, css, easeIn, easeOut, glow, hash, lerp, mix, neon, paintStars, pixelArt, pixelsPerUnit, sheet, shock, smooth, spark, starburst, TAU,
  type Ctx, type Rgb,
} from "./retroGlow.renderer";

const CYAN = "#3FF2FF";
const GOLD = "#FFD23A";
const RED = "#FF3B5C";
const PINK = "#FF3B9A";
const WHITE = "#FFFFFF";
const DARK = "#160A2A";
/** The wall's rows, top down. */
const ROWS = ["#FF2E63", "#FF6B3D", "#FFB928", "#74EE45", "#0CE6BB", "#25DAFF", "#5E74FF", "#C45CFF", "#FF47B8"] as const;
const rowColour = (row: number) => ROWS[row % ROWS.length]!;
/** Each power's colour, on its brick, its capsule and its orb. */
const POWER: Record<number, string> = { 0: GOLD, [BRK16_TRIPLE]: CYAN, [BRK16_LASER]: "#7DFF8A" };
/** Each power's sign, 11 across: two balls, three balls, a beam. */
const SIGN: Record<number, readonly string[]> = {
  0: ["01100000110", "11110001111", "11110001111", "01100000110"],
  [BRK16_TRIPLE]: ["00001100000", "00001100000", "01100001100", "11110011110", "01100001100"],
  [BRK16_LASER]: ["00000100000", "00000100000", "00000100000", "00011111000", "01111111110"],
};

/* ================================ The view ================================ */

/** World px the wall is drawn above its sim height, and the paddle's centre above the canvas's foot. */
const LIFT = 22;
const LOW = 72.5;
/** Where a sim height is drawn, both in world px: true at the wall and the paddle, stretched or squeezed between them. */
export function arcView(state: BrkState, height: number): { pad: number; y: (v: number) => number } {
  const pad = brkPaddleY(state);
  const target = height - (LOW * 420) / 390 - BRK_PADDLE_H / 2;
  const foot = BRK_WALL_Y + Math.ceil(state.bricks.length / brkCols(state)) * BRK_ROW_PITCH;
  const top = foot - LIFT;
  return { pad: target, y: (v) => (v <= foot ? v - LIFT : v >= pad - 8 ? target + (v - pad) : top + ((v - foot) * (target - 8 - top)) / (pad - 8 - foot)) };
}
interface View {
  W: number;
  H: number;
  /** Screen px a world px, and the look's own scale (1 on a 390 px screen). */
  k: number;
  u: number;
  y: (v: number) => number;
  pad: number;
}
function viewOf(s: BrkState, { width: W, height: H }: CanvasSize): View {
  const k = W / brkWorldW(s);
  const v = arcView(s, H / k);
  return { W, H, k, u: W / 390, y: (w) => v.y(w) * k, pad: v.pad * k };
}
/** A round thing's centre: its edges kept within 2 px of the projected ones where the projection changes slope. */
function flightY(v: View, y: number, r: number): number {
  const c = v.y(y);
  const lo = v.y(y - r) + (r * v.k);
  const hi = v.y(y + r) - (r * v.k);
  return clamp(c, Math.max(lo, hi) - 1.9, Math.min(lo, hi) + 1.9);
}

/* ================================ The court ================================ */

function paintCourt(c: Ctx, W: number, H: number, u: number): void {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#110C44");
  g.addColorStop(0.45, "#0A0B36");
  g.addColorStop(1, "#04051C");
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  glow(c, W * 0.5, H * 0.2, W, "#3A3BFF", 0.32);
  glow(c, W * 0.1, H * 0.66, W * 0.62, "#9A2AF0", 0.29);
  glow(c, W * 0.94, H * 0.72, W * 0.56, "#10AEDC", 0.27);
  c.lineWidth = 1;
  for (let i = 0; i < 6; i++) {
    c.strokeStyle = `rgba(96,140,255,${0.24 - i * 0.026})`;
    c.beginPath();
    c.moveTo(0, (6 + i * 8) * u);
    c.lineTo(W, (6 + i * 8) * u);
    c.stroke();
  }
  const y0 = 40 * u;
  for (let i = -8; i <= 8; i++) {
    const q = c.createLinearGradient(0, y0, 0, H);
    q.addColorStop(0, "rgba(90,130,255,0.12)");
    q.addColorStop(1, "rgba(80,150,255,0.36)");
    c.strokeStyle = q;
    c.beginPath();
    c.moveTo(W / 2 + i * 30 * u, y0);
    c.lineTo(W / 2 + i * 62 * u, H);
    c.stroke();
  }
  for (let y = 66 * u, i = 0; y < H; y += (24 + i * 2.6) * u, i++) {
    c.strokeStyle = `rgba(84,140,255,${Math.min(0.36, 0.1 + i * 0.011)})`;
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(W, y);
    c.stroke();
  }
  paintStars(c, W, H, 130, 12, { tones: ["#FFFFFF", "#FFE08A", "#7FF3FF", "#D9A0FF"], big: 0.06, q: 1.5 * u });
  for (const [a, b] of [[0.35, 0.465], [0.1, 0.707], [0.93, 0.723], [0.88, 0.912]] as const) {
    glow(c, W * a, H * b, 13 * u, "#C9D6FF", 0.9);
    c.fillStyle = "rgba(255,255,255,0.95)";
    c.fillRect(W * a - 3.6 * u, H * b - 0.6 * u, 7.2 * u, 1.2 * u);
    c.fillRect(W * a - 0.6 * u, H * b - 3.6 * u, 1.2 * u, 7.2 * u);
  }
}
/** The two rails the ball comes off: their inner edges are the sim's own walls. */
function paintRails(c: Ctx, W: number, H: number, wall: number, u: number): void {
  for (const s of [-1, 1]) {
    const x = s < 0 ? 0 : W;
    const l = c.createLinearGradient(x, 0, x - s * 60 * u, 0);
    l.addColorStop(0, css(CYAN, 0.34));
    l.addColorStop(1, css(CYAN, 0));
    c.fillStyle = l;
    c.fillRect(s < 0 ? 0 : W - 60 * u, 0, 60 * u, H);
  }
  neon(c, (p) => {
    for (const x of [wall - 2 * u, W - wall + 2 * u]) {
      p.moveTo(x, -5);
      p.lineTo(x, H + 5);
    }
  }, CYAN, 2.4 * u, { bloom: 0.9 });
}
function court(ctx: Ctx, v: View): void {
  const ratio = pixelsPerUnit(ctx);
  const art = sheet(`brk-court:${Math.round(v.W)}x${Math.round(v.H)}`, v.W, v.H, Math.min(2, ratio), (c) => {
    paintCourt(c, v.W, v.H, v.u);
    paintRails(c, v.W, v.H, BRK_WALL * v.k, v.u);
    bakeBloom(c, 0.24);
  });
  if (art) ctx.drawImage(art, 0, 0, v.W, v.H);
  else {
    ctx.fillStyle = "#0A0B36";
    ctx.fillRect(0, 0, v.W, v.H);
  }
}
/* ================================ Bricks ================================ */

const CRACKS: readonly (readonly (readonly [number, number])[])[] = [
  [[21, 0], [20, 1], [19, 2], [18, 3], [17, 4], [16, 5], [15, 6], [16, 7], [17, 7], [18, 8], [19, 8], [20, 9], [21, 9]],
  [[22, 0], [21, 1], [20, 2], [19, 3], [18, 4], [17, 5], [16, 6], [17, 7], [18, 8], [19, 9], [18, 10], [17, 11], [16, 12], [15, 13], [14, 14], [15, 15], [16, 16], [17, 17], [18, 18], [21, 8], [22, 8], [23, 7], [24, 6], [25, 6], [26, 7], [27, 8], [28, 9], [29, 10], [30, 11]],
];
const DEEPEST: readonly (readonly [number, number])[] = [...CRACKS[1]!, [31, 12], [32, 13], [33, 14], [34, 15], [14, 8], [13, 8], [12, 7], [11, 6], [10, 6], [9, 5], [8, 4], [27, 5], [28, 4], [29, 3], [30, 2]];
/** One brick, a pixel at a time. `m`: 1 glass, 2 steel with a window, 3 chrome round a dark slot, 4 gold with a window. */
function brickArt(w: number, h: number, col: string, m: number, crack: number): ArtCanvas | null {
  return sheet(`brk-brick:${w}x${h}:${col}:${m}:${crack}`, w, h, 1, (x) => {
    const P = (i: number, j: number, q: string | Rgb, a = 1) => {
      x.fillStyle = css(q, a);
      x.fillRect(i, j, 1, 1);
    };
    const body = (v: number) => (v < 0.45 ? mix(col, WHITE, 0.32 * (1 - v / 0.45)) : mix(col, DARK, 0.42 * ((v - 0.45) / 0.55)));
    const sheen = (i: number, j: number) => i < w * 0.66 - (j > 5 ? (j - 5) * 3.4 + 4 : j * 0.9) - (j > 3 ? 4 : 0);
    const G = m === 4;
    const F = G ? ["#FFC42A", "#FFFFFF", "#F2A51A", "#A85408", "#FFD66A", "#8A4606"] : ["#B9C6FF", "#F8FBFF", "#A4B0DE", "#525C84", "#E3E9FF", "#5A6590"];
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const L = i === 0;
        const R = i === w - 1;
        const T = j === 0;
        const B = j === h - 1;
        if ((L || R) && (T || B)) continue;
        let q: string | Rgb = body(j / (h - 1));
        if (m === 1) {
          if (T) q = mix(col, WHITE, 0.34);
          else if (B) q = mix(col, DARK, 0.22);
          else if (L || R) q = mix(col, DARK, L ? 0.08 : 0.3);
          else if (j === 1 && i > 1 && i < w - 2) q = mix(col, WHITE, 0.86);
          else if (j === 2 && i > 4 && i < 11) q = mix(col, WHITE, 0.92);
          else {
            if (sheen(i, j)) q = mix(q, WHITE, 0.22);
            // Light reflected back up through the lower lip of the glass.
            if (j === h - 3 && i > 2 && i < w - 4) q = mix(q, col, 0.58);
            if (i === 1 || i === 2) q = mix(q, WHITE, 0.24 - (i - 1) * 0.06);
            if (i > w - 4) q = mix(q, DARK, 0.16);
          }
        } else if (m === 3) {
          const e = Math.min(i, w - 1 - i);
          if (T || B || e === 0) q = T ? mix(col, WHITE, 0.35) : B ? mix(col, WHITE, 0.1) : col;
          else if (j < 4) q = ["#F4F7FF", "#DCE2EE", "#C2CADC"][j - 1]!;
          else if (j > h - 4) q = j === h - 2 ? "#D9DDEA" : j === h - 3 ? "#A6ADC4" : "#0C0820";
          else if (e < 3) q = mix("#CFE0F4", "#2A2C4C", clamp(Math.abs(j - h * 0.46) / (h * 0.36)) ** 1.2);
          else if (e === 3) q = "#140C2C";
          else {
            const v = (j - 4) / (h - 8);
            q = v < 0.3 ? mix(col, "#1C1640", 0.12 + v) : v < 0.62 ? mix("#1C1640", col, 0.05) : mix(col, "#1C1640", 0.42 - (v - 0.62) * 0.9);
            if (sheen(i, j)) q = mix(q, WHITE, 0.2);
          }
        } else {
          const inside = i > 3 && i < w - 4 && j > 3 && j < h - 4;
          if (T) q = mix(F[0]!, WHITE, 0.25);
          else if (B) q = F[4]!;
          else if (inside) {
            const b = i === 4 || i === w - 5 || j === 4;
            const v = (j - 4) / (h - 8);
            q = b ? F[5]! : v > 0.78 ? WHITE : mix(G ? "#FFB81E" : "#9CB6FF", G ? "#FFE27A" : "#D6E2FF", v);
            if (!b) for (const s of [0.36, 0.45, 0.75]) if (Math.abs(i - (w * s - (j - 4) * 0.55)) < 0.9) q = WHITE;
          } else if (j < 4) q = j === 1 ? WHITE : mix(F[1]!, F[0]!, (j - 1) * 0.28);
          else if (j > h - 5) q = j === h - 2 ? mix(F[3]!, "#120820", 0.3) : F[3]!;
          else q = i < w / 2 ? F[0]! : F[2]!;
        }
        P(i, j, q);
      }
    }
    if (crack) {
      const C = crack >= 3 ? DEEPEST : CRACKS[crack - 1]!;
      const k = w / 40;
      for (const [i, j] of C) if (j < h) P(Math.round(i * k) + 1, j + (j < h - 1 ? 1 : 0), "#F0EAFF", 0.85);
      for (const [i, j] of C) {
        if (j >= h) continue;
        P(Math.round(i * k), j, "#05030F");
        P(Math.round(i * k) - 1, j, "#05030F", 0.75);
      }
    }
  });
}
const haloOf = (col: string, m: number) => (m === 2 ? "#A9C4FF" : m === 4 ? "#FFB51E" : col);
interface Brick {
  x: number;
  y: number;
  w: number;
  h: number;
  col: string;
  m: number;
  crack: number;
  power: number;
}
function brick(c: Ctx, b: Brick): void {
  const X = Math.round(b.x);
  const Y = Math.round(b.y);
  const w = Math.round(b.x + b.w) - X;
  const h = Math.round(b.h);
  // Larger screens blow the same pixels up whole.
  const big = w > 48;
  const art = brickArt(big ? 39 : w, big ? 19 : h, b.col, b.m, b.crack);
  c.imageSmoothingEnabled = false;
  if (art) c.drawImage(art, X, Y, w, h);
  else {
    c.fillStyle = b.col;
    c.fillRect(X, Y, w, h);
  }
  c.imageSmoothingEnabled = true;
  if (b.power < 0) return;
  // A power brick carries its power's sign on a dark plate.
  const q = big ? w / 39 : 1;
  const px = X + Math.round(w / 2);
  const py = Y + Math.round(h / 2);
  c.fillStyle = POWER[b.power]!;
  c.fillRect(px - 9 * q, py - 5 * q, 18 * q, 10 * q);
  c.fillStyle = "#0B0720";
  c.fillRect(px - 8 * q, py - 4 * q, 16 * q, 8 * q);
  sign(c, px, py, b.power, q);
}
function sign(c: Ctx, x: number, y: number, power: number, q: number): void {
  const rows = SIGN[power]!;
  c.fillStyle = mix2(POWER[power]!);
  const x0 = Math.round(x - 5.5 * q);
  const y0 = Math.round(y - (rows.length * q) / 2);
  rows.forEach((r, j) => {
    for (let i = 0; i < r.length; i++) if (r[i] === "1") c.fillRect(x0 + i * q, y0 + j * q, q, q);
  });
}
const mix2 = (col: string) => css(mix(col, WHITE, 0.45));

/* What a canvas remembers between frames: the wall it saw, its rows as painted, and the moments still showing. */
interface Moment {
  kind: "broken" | "cracked" | "paddle" | "caught" | "lost" | "split";
  tick: number;
  x: number;
  y: number;
  col: string;
  big?: boolean;
  /** The way a charged ball was going as it struck. */
  from?: { vx: number; vy: number };
}
interface Row {
  key: string;
  halo: ArtCanvas;
  bricks: ArtCanvas;
}
interface Memo {
  tick: number;
  size: string;
  bricks: number[];
  rows: Row[];
  moments: Moment[];
  /** Each ball's last turn, for its tail. */
  turns: { x: number; y: number; vx: number; vy: number }[];
  losses: number;
  powerUps: number;
  /** The last brick broken, and where a ball was last seen (world px). */
  last: { x: number; y: number; col: string } | null;
  ball: { x: number; y: number } | null;
  /** The charged ball a tick ago, if there was one. */
  charged?: { vx: number; vy: number } | null;
}
const memos = new WeakMap<object, Memo>();
const SLACK = 26;

function brickOf(s: BrkState, i: number, v: View, slide = true): Brick {
  const cols = brkCols(s);
  const row = Math.trunc(i / cols);
  const taken = s.maxHp[i]! - s.bricks[i]!;
  const x = brkWallXOf(s) + (i % cols) * BRK_BRICK_W + (slide ? brkRowOffset(s, row, s.tick) : 0);
  const gold = brkIsGold(s, i);
  return {
    x: x * v.k + 0.8 * v.u, y: v.y(BRK_WALL_Y + row * BRK_ROW_PITCH), w: BRK_BRICK_W * v.k - 1.6 * v.u, h: BRK_BRICK_H * v.k,
    col: rowColour(row), m: gold ? 4 : Math.min(3, Math.max(1, s.maxHp[i]!)), crack: Math.min(3, taken), power: gold ? -1 : s.gold[i]! - 1,
  };
}
/** The wall, painted a row at a time and only when that row changes: its light first, then its bricks. */
function wall(ctx: Ctx, s: BrkState, v: View, m: Memo): void {
  const cols = brkCols(s);
  const rows = s.bricks.length / cols;
  const ratio = pixelsPerUnit(ctx);
  const h = BRK_BRICK_H * v.k;
  const tall = h + SLACK * 2;
  const shift = (r: number) => Math.round(brkRowOffset(s, r, s.tick) * v.k * ratio) / ratio;
  for (let r = 0; r < rows; r++) {
    const key = s.bricks.slice(r * cols, (r + 1) * cols).join("");
    const had = m.rows[r];
    if (had?.key === key) continue;
    const make = (paint: (c: Ctx, b: Brick) => void): ArtCanvas | null => {
      const layer = artCanvas(Math.round(v.W * ratio), Math.round(tall * ratio));
      const c = layer && (artContext(layer) as Ctx | null);
      if (!layer || !c) return null;
      c.scale(ratio, ratio);
      for (let i = r * cols; i < (r + 1) * cols; i++) {
        if (s.bricks[i]! <= 0) continue;
        const b = brickOf(s, i, v, false);
        paint(c, { ...b, y: SLACK });
      }
      return layer;
    };
    const halo = make((c, b) => glow(c, b.x + b.w / 2, b.y + b.h / 2, b.w * 1.02, haloOf(b.col, b.m), b.m === 4 ? 0.8 : 0.6, 0.72));
    const bricks = make(brick);
    if (!halo || !bricks) {
      for (let i = r * cols; i < (r + 1) * cols; i++) if (s.bricks[i]! > 0) brick(ctx, brickOf(s, i, v));
      continue;
    }
    m.rows[r] = { key, halo, bricks };
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(BRK_WALL * v.k, 0, v.W - 2 * BRK_WALL * v.k, v.H);
  ctx.clip();
  for (const what of ["halo", "bricks"] as const) {
    ctx.globalCompositeOperation = what === "halo" ? "lighter" : "source-over";
    for (let r = 0; r < rows; r++) {
      const row = m.rows[r];
      if (!row || row.key.replace(/0/g, "") === "") continue;
      ctx.drawImage(row[what], shift(r), Math.round(v.y(BRK_WALL_Y + r * BRK_ROW_PITCH)) - SLACK, v.W, tall);
    }
  }
  ctx.restore();
}

/* ================================ Ball, paddle, capsules, hearts ================================ */

/** A pixel ball: 7.5 px round on a phone, within 2 px of the sim's. */
function ball(ctx: Ctx, x: number, y: number, col: string, u: number, a = 1): void {
  glow(ctx, x, y, 36 * u, col, a);
  const art = pixelArt(`brk-ball:${col}`, 18, 18, 1.5, (k) => {
    k.translate(9, 9);
    k.fillStyle = WHITE;
    k.beginPath();
    k.arc(0, 0, 7.6, 0, TAU);
    k.fill();
    k.fillStyle = col;
    k.beginPath();
    k.arc(0, 0, 6, 0, TAU);
    k.fill();
    k.fillStyle = css(mix(col, "#05103A", 0.3));
    k.fillRect(-4.5, 3, 9, 1.5);
    k.fillStyle = WHITE;
    k.fillRect(-4.5, -4.5, 5.2, 3.4);
    k.fillRect(-4.5, -1.1, 3.4, 1.8);
    k.fillRect(3, 1.5, 1.5, 1.5);
  });
  if (!art) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(art, x - 9 * u, y - 9 * u, 18 * u, 18 * u);
  ctx.restore();
}
/** A tail from the ball back along the way it came. */
function tail(ctx: Ctx, x: number, y: number, dx: number, dy: number, col: string, w: number): void {
  const L = Math.hypot(dx, dy);
  if (L < 2) return;
  const nx = -dy / L;
  const ny = dx / L;
  const g = ctx.createLinearGradient(x, y, x + dx, y + dy);
  g.addColorStop(0, css(col, 1));
  g.addColorStop(0.5, css(col, 0.6));
  g.addColorStop(1, css(col, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x + nx * w, y + ny * w);
  ctx.lineTo(x + dx, y + dy);
  ctx.lineTo(x - nx * w, y - ny * w);
  ctx.fill();
  const h = ctx.createLinearGradient(x, y, x + dx * 0.6, y + dy * 0.6);
  h.addColorStop(0, "#FFFFFF");
  h.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = h;
  ctx.beginPath();
  ctx.moveTo(x + nx * w * 0.36, y + ny * w * 0.36);
  ctx.lineTo(x + dx * 0.6, y + dy * 0.6);
  ctx.lineTo(x - nx * w * 0.36, y - ny * w * 0.36);
  ctx.fill();
}
const STAGGER = [3, -2, 4, -3, 2, -1] as const;
/** The striped paddle: its foot is the sim's own width. `half`: only its left (-1) or right (1) piece. */
function bars(ctx: Ctx, w: number, h: number, col: string, u: number, half: -1 | 0 | 1 = 0): void {
  const n = 6;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const a = lerp(w / 2 - 10 * u, w / 2, t);
    const yy = -h / 2 + (i * h) / n;
    const z = STAGGER[i]! * u;
    const p = half <= 0 ? -a : z + u;
    const q = half >= 0 ? a : z - u;
    ctx.fillStyle = i === 0 || i === n - 1 ? "#FFFFFF" : i % 2 ? col : css(mix(col, "#0A3A8E", 0.42));
    ctx.fillRect(p, yy, q - p, h / n + 0.4);
    if (i && i < n - 1) {
      ctx.fillStyle = "#FFFFFF";
      if (half <= 0) ctx.fillRect(-a, yy, 2.4 * u, h / n + 0.4);
      if (half >= 0) ctx.fillRect(a - 2.4 * u, yy, 2.4 * u, h / n + 0.4);
    }
  }
}
function paddle(ctx: Ctx, x: number, y: number, w: number, col: string, u: number): void {
  glow(ctx, x, y, 118 * u, col, 0.62);
  glow(ctx, x, y + 12 * u, 90 * u, col, 0.55, 0.26);
  ctx.save();
  ctx.translate(x, y);
  bars(ctx, w, 13 * u, col, u);
  ctx.restore();
}
/** The stored powers, riding on the paddle: the next to be used first, lit. */
function orbs(ctx: Ctx, s: BrkState, x: number, y: number, u: number): void {
  const queue = s.queue ?? [];
  const next = brk16Next(s);
  const gap = Math.min(13, (brkPaddleWOf(s) * 0.9 - 24) / Math.max(1, queue.length - 1)) * u;
  queue.forEach((power, i) => {
    const ox = x + (i - (queue.length - 1) / 2) * gap;
    const col = POWER[power]!;
    const art = pixelArt(`brk-orb:${col}`, 15, 15, 1.5, (k) => {
      k.translate(7.5, 7.5);
      k.fillStyle = "#0A0626";
      k.beginPath();
      k.arc(0, 0, 6.6, 0, TAU);
      k.fill();
      k.fillStyle = col;
      k.beginPath();
      k.arc(0, 0, 4.6, 0, TAU);
      k.fill();
      k.fillStyle = "#FFFFFF";
      k.fillRect(-3, -3, 3, 3);
    });
    if (!art) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (s.pause <= 0 && i !== next && power !== BRK16_LASER && s.balls.length >= 3) ctx.globalAlpha = 0.45;
    ctx.drawImage(art, ox - 7.5 * u, y - 7.5 * u, 15 * u, 15 * u);
    ctx.restore();
    if (i === next) {
      glow(ctx, ox, y, 16 * u, col, 0.8);
      spark(ctx, ox + 5 * u, y - 5 * u, 4 * u, WHITE);
    }
  });
}
/** brkRev 17: the next still catch will keep the ball. Two lights stand up at the paddle's ends, gold once it is still enough. */
function catcher(ctx: Ctx, s: BrkState, x: number, y: number, w: number, still: boolean, u: number): void {
  const beat = reducedMotion() ? 0.8 : 0.65 + 0.35 * Math.sin(s.tick / 7);
  const col = still ? GOLD : CYAN;
  const top = y - 7 * u;
  const tall = 30 * u;
  for (const d of [-1, 1]) {
    const px = x + d * (w / 2 - 2 * u);
    const g = ctx.createLinearGradient(0, top, 0, top - tall);
    g.addColorStop(0, css(col, 0.95 * beat));
    g.addColorStop(1, css(col, 0));
    ctx.fillStyle = g;
    ctx.fillRect(px - 1.5 * u, top - tall, 3 * u, tall);
    glow(ctx, px, top - 4 * u, 22 * u, col, 0.7 * beat);
  }
}
let flight: { key: string; path: { x: number; y: number }[] } = { key: "", path: [] };
/**
 * brkRev 17: where the held ball will go, as the sim itself will play it: gold beads up to its first bounce, smaller and
 * fainter after it, up to the next, where a ring of light marks what it meets.
 */
function aimLine(ctx: Ctx, s: BrkState, v: View): void {
  // Played out again when the aim turns, a brick goes or a tenth of a second has passed (the rows slide).
  const key = `${s.rng}|${s.paddleX}|${s.aimX}|${s.hits}|${s.shots}|${Math.trunc(s.tick / 6)}`;
  if (flight.key !== key) flight = { key, path: brk17Flight(s) };
  const { path } = flight;
  const { k, u } = v;
  const at = path.map((p) => [p.x * k, flightY(v, p.y, BRK_BALL_R)] as const);
  if (at.length < 3) return;
  // The bounce: the first tick the flight turns.
  let turn = at.length;
  for (let i = 2; i < path.length; i++) {
    const [a, b, c] = [path[i - 2]!, path[i - 1]!, path[i]!];
    if (Math.sign(c.x - b.x) !== Math.sign(b.x - a.x) || Math.sign(c.y - b.y) !== Math.sign(b.y - a.y)) {
      turn = i;
      break;
    }
  }
  const gap = 15 * u;
  let run = gap - (reducedMotion() ? 0 : ((s.tick % 30) / 30) * gap) + 10 * u;
  ctx.save();
  for (let i = 1; i < at.length; i++) {
    const [x0, y0] = at[i - 1]!;
    const [x1, y1] = at[i]!;
    const L = Math.hypot(x1 - x0, y1 - y0);
    for (; run <= L; run += gap) {
      const f = L ? run / L : 0;
      const after = i >= turn;
      const r = (after ? 1.7 : 2.6) * u;
      ctx.fillStyle = css(GOLD, after ? 0.6 : 0.95);
      ctx.beginPath();
      ctx.arc(lerp(x0, x1, f), lerp(y0, y1, f), r, 0, TAU);
      ctx.fill();
    }
    run -= L;
  }
  ctx.restore();
  const hit = at[Math.min(turn, at.length) - 1]!;
  glow(ctx, hit[0], hit[1], 24 * u, GOLD, 0.75);
}
/** A falling power: a small capsule carrying its sign, within 2 px of the sim's own. */
function capsule(ctx: Ctx, x: number, y: number, power: number, k: number, u: number): void {
  const col = POWER[power]!;
  // Drawn 2 px bigger all round than the box that catches, the most the bounds rule allows.
  const w = Math.round(BRK_CAPSULE_W * k) + 4;
  const h = Math.round(BRK_CAPSULE_H * k) + 4;
  glow(ctx, x, y, 42 * u, col, 0.85);
  const X = Math.round(x - w / 2);
  const Y = Math.round(y - h / 2);
  const box = (i: number, q: string) => {
    ctx.fillStyle = q;
    ctx.fillRect(X + i + 1, Y + i, w - 2 * i - 2, h - 2 * i);
    ctx.fillRect(X + i, Y + i + 1, w - 2 * i, h - 2 * i - 2);
  };
  box(0, css(mix(col, "#3A1A02", 0.62)));
  box(1, col);
  ctx.fillStyle = css(mix(col, WHITE, 0.8));
  ctx.fillRect(X + 3, Y + 1, w - 6, 1);
  box(2, "#1A1034");
  sign(ctx, X + w / 2, Y + h / 2, power, Math.max(1, Math.round(u)));
}
const HEART = ["011000110", "111101111", "111111111", "111111111", "011111110", "001111100", "000111000", "000010000"];
function hearts(ctx: Ctx, left: number, of: number, u: number, lost: number): void {
  for (let i = 0; i < of; i++) {
    const X = (13 + i * 20.4) * u;
    const Y = 14 * u;
    const on = i < left;
    if (on) glow(ctx, X + 8 * u, Y + 7 * u, 19 * u, "#FF3B8C", 0.7);
    else if (i === left && lost < 1) glow(ctx, X + 8 * u, Y + 7 * u, 34 * u, RED, 1 - lost);
    const q = 1.8 * u;
    HEART.forEach((r, j) => {
      for (let n = 0; n < r.length; n++) {
        if (r[n] !== "1") continue;
        ctx.fillStyle = on ? css(n < 3 && j < 2 ? "#FFE4EE" : mix("#FF5A98", "#D01A5E", j / 8)) : "rgba(120,90,140,0.36)";
        ctx.fillRect(X + n * q, Y + j * q, q + 0.1, q + 0.1);
      }
    });
  }
}

/* ================================ Moments ================================ */

function watch(s: BrkState, v: View, m: Memo): void {
  const log = (e: Omit<Moment, "tick">) => m.moments.push({ ...e, tick: s.tick });
  const before = m.bricks;
  if (before.length === s.bricks.length) {
    s.bricks.forEach((left, i) => {
      const was = before[i]!;
      if (left >= was) return;
      const b = brickOf(s, i, v);
      const at = { x: b.x + b.w / 2, y: b.y + b.h / 2, col: b.m === 4 ? GOLD : b.m === 2 ? "#CFE0FF" : b.col };
      // Charged as it struck: the hit that spends the charge counts too.
      const by = m.charged ?? s.balls.find((q) => (q.c ?? 0) > 0);
      const charged = Boolean(by);
      if (left <= 0) m.last = { x: at.x / v.u, y: at.y / v.u, col: at.col };
      log({ kind: left <= 0 ? "broken" : "cracked", ...at, big: charged || b.m === 4, ...(by ? { from: { vx: by.vx, vy: by.vy } } : {}) });
    });
  }
  const over = s.cleared || s.tick >= BRK_RUN_TICKS || Boolean(s.out);
  s.balls.forEach((b, i) => {
    const t = m.turns[i];
    const x = b.x / 256;
    const y = b.y / 256;
    if (!t || Math.sign(t.vx) !== Math.sign(b.vx) || Math.sign(t.vy) !== Math.sign(b.vy)) {
      if (t && (t.vy > 0 || b.l) && b.vy < 0 && y > brkPaddleY(s) - 50) log({ kind: "paddle", x: x * v.k, y: v.pad - 7 * v.u, col: (b.c ?? 0) > 0 ? GOLD : CYAN, big: (b.c ?? 0) > 0 });
      m.turns[i] = { x: x - b.vx / 256, y: y - b.vy / 256, vx: b.vx, vy: b.vy };
    }
  });
  m.turns.length = s.balls.length;
  if (s.losses > m.losses) log({ kind: "lost", x: (m.ball?.x ?? s.paddleX) * v.k, y: v.H, col: RED });
  else if (!over || s.cleared) {
    const low = s.balls.reduce<{ x: number; y: number } | null>((a, b) => (!a || b.y > a.y ? b : a), null);
    if (low) m.ball = { x: low.x / 256, y: low.y / 256 };
  }
  if (s.powerUps > m.powerUps) log({ kind: "caught", x: s.paddleX * v.k, y: v.pad, col: POWER[(s.queue ?? []).at(-1) ?? 0]! });
  m.losses = s.losses;
  m.powerUps = s.powerUps;
  const hot = s.balls.find((q) => (q.c ?? 0) > 0);
  m.charged = hot ? { vx: hot.vx, vy: hot.vy } : null;
  m.bricks = s.bricks.slice();
  m.tick = s.tick;
  m.moments = m.moments.filter((e) => s.tick - e.tick < 42).slice(-24);
}
/** Square chips of the broken brick, thrown out and falling. */
// Keep the spray with the visual event. A fragment shows a narrow edge as it tumbles.
const sprays = new WeakMap<Moment, { dx: number; dy: number; size: number; colour: string | Rgb }[]>();
function chips(ctx: Ctx, e: Moment, t: number, u: number, n: number): void {
  let spray = sprays.get(e);
  if (!spray || spray.length !== n) {
    spray = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * TAU + hash(i, e.tick) * 1.2;
      const d = 12 + 34 * hash(i, e.tick, 3);
      return {
        dx: Math.cos(a) * d * 1.3,
        dy: Math.sin(a) * d * 0.7,
        size: 2 + 3.4 * hash(i, e.tick, 5),
        colour: i % 3 ? e.col : mix(e.col, WHITE, 0.7),
      };
    });
    sprays.set(e, spray);
  }
  const travel = easeOut(t) * u, fall = 60 * t * t * u, alpha = 1 - easeIn(t);
  for (const piece of spray) {
    const q = piece.size * u * (1 - t * 0.5);
    const h = Math.ceil(q * (0.3 + 1.4 * Math.abs((t * piece.size) % 1 - 0.5)));
    ctx.fillStyle = css(piece.colour, alpha);
    ctx.fillRect(Math.round(e.x + piece.dx * travel - q / 2), Math.round(e.y + piece.dy * travel + fall - h / 2), Math.ceil(q), h);
  }
}
function moments(ctx: Ctx, s: BrkState, m: Memo, v: View): void {
  const { u } = v;
  const still = reducedMotion();
  const low = arcadeReducedEffects();
  // One ring a run of hits: a charged ball breaks brick after brick, and stacked rings would only turn to white.
  let big: Moment | undefined;
  for (let i = m.moments.length - 1; i >= 0; i--) {
    const hit = m.moments[i]!;
    if (hit.kind === "broken" && hit.big) {
      big = hit;
      break;
    }
  }
  for (const e of m.moments) {
    const age = s.tick - e.tick;
    if (e.kind === "broken") {
      const t = age / 34;
      if (t >= 1) continue;
      glow(ctx, e.x, e.y, 46 * u, e.col, 0.75 * (1 - t));
      if (!still) chips(ctx, e, t, u, low ? 4 : 8);
      if (e === big && !low) {
        // The charged hit: warm light over the bricks round it, then a double ring running out.
        const held = 1 - t * t;
        const wash = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, 70 * u);
        wash.addColorStop(0, css("#FFF0A0", 0.95 * (1 - t)));
        wash.addColorStop(0.3, css("#FFD23A", 0.62 * (1 - t)));
        wash.addColorStop(1, css("#FFB01E", 0));
        ctx.fillStyle = wash;
        ctx.fillRect(e.x - 70 * u, e.y - 70 * u, 140 * u, 140 * u);
        if (e.from) {
          // The way the ball came, left in gold.
          const n = Math.hypot(e.from.vx, e.from.vy) || 1;
          const L = 258 * u * (1 - 0.5 * t);
          const tx = e.x - (e.from.vx / n) * L;
          const ty = e.y - (e.from.vy / n) * L;
          const g = ctx.createLinearGradient(e.x, e.y, tx, ty);
          g.addColorStop(0, css("#FFE9A0", 0.95 * (1 - t)));
          g.addColorStop(0.35, css(GOLD, 0.8 * (1 - t)));
          g.addColorStop(1, css(GOLD, 0));
          ctx.fillStyle = g;
          const w = 6.5 * u;
          ctx.beginPath();
          ctx.moveTo(e.x - (e.from.vy / n) * w, e.y + (e.from.vx / n) * w);
          ctx.lineTo(e.x + (e.from.vy / n) * w, e.y - (e.from.vx / n) * w);
          ctx.lineTo(tx, ty);
          ctx.fill();
          glow(ctx, e.x, e.y, 16 * u, "#FFFFFF", 0.8 * (1 - t));
        }
        const out = lerp(34, 92, easeOut(t * 1.45)) * u;
        shock(ctx, e.x, e.y + 26 * u, out, CYAN, 2.8 * u, 0.95 * held);
        shock(ctx, e.x, e.y + 26 * u, out - 7 * u, "#9FF4FF", 1.2 * u, 0.7 * held);
        shock(ctx, e.x, e.y + 26 * u, lerp(14, 40, easeOut(t)) * u, "#B96CFF", 2.4 * u, 0.95 * held);
        shock(ctx, e.x, e.y + 22 * u, lerp(10, 30, easeOut(t)) * u, "#4AA8FF", 1.8 * u, 0.8 * held);
        glow(ctx, e.x, e.y + 26 * u, 92 * u, "#4A6CFF", 0.45 * (1 - t));
      } else shock(ctx, e.x, e.y, lerp(12, 36, easeOut(t)) * u, e.col, 1.8 * u, 0.7 * (1 - t));
    } else if (e.kind === "cracked") {
      const t = age / 14;
      if (t >= 1) continue;
      glow(ctx, e.x, e.y, 40 * u, WHITE, 0.8 * (1 - t), 0.5);
      if (!still) chips(ctx, e, t, u, 3);
    } else if (e.kind === "paddle") {
      const t = age / 18;
      if (t >= 1) continue;
      glow(ctx, e.x, e.y, (e.big ? 60 : 34) * u, e.col, 0.9 * (1 - t));
      shock(ctx, e.x, e.y, lerp(6, e.big ? 52 : 24, easeOut(t)) * u, e.col, 2 * u, 0.8 * (1 - t), 0.5);
    } else if (e.kind === "caught") {
      const t = age / 30;
      if (t >= 1) continue;
      shock(ctx, s.paddleX * v.k, v.pad, lerp(16, 74, easeOut(t)) * u, e.col, 2.6 * u, 1 - t, 0.5);
      glow(ctx, s.paddleX * v.k, v.pad, 90 * u, e.col, 0.7 * (1 - t), 0.5);
    } else if (e.kind === "lost") {
      const t = age / 40;
      if (t >= 1) continue;
      glow(ctx, e.x, v.H, 150 * u, RED, 1 - t, 0.6);
      shock(ctx, e.x, v.H, lerp(10, 120, easeOut(t)) * u, RED, 3 * u, 1 - t);
    }
  }
}

/* ================================ The finish ================================ */

/** The signed finishes from the moment the run ends (seconds). */
const FINISH_S = 2.6;
export const BREAKER_FINISH_MS = 2_600;

/** A gold or pink cube, its lit face and its dark one. */
function cube(ctx: Ctx, x: number, y: number, r: number, rot: number, pink: boolean): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const [face, lit, side] = pink ? ["#FF6A80", "#FFE1E4", "#D2264A"] : ["#FFD23A", "#FFFBE0", "#D2561A"];
  ctx.fillStyle = side!;
  ctx.fillRect(-r + 2, -r + 3, r * 2, r * 2);
  ctx.fillStyle = face!;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.fillStyle = lit!;
  ctx.beginPath();
  ctx.moveTo(-r, -r);
  ctx.lineTo(r, -r);
  ctx.lineTo(-r * 0.1, r * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
function winFinish(ctx: Ctx, s: BrkState, v: View, m: Memo, { t, rest }: EndClock): void {
  const { W, H, u, k } = v;
  const cx = m.last ? m.last.x * u : W / 2;
  const cy = m.last ? m.last.y * u : v.y(BRK_WALL_Y + 6 * BRK_ROW_PITCH);
  const px = s.paddleX * k;
  const near = smooth(1.05, 1.55, t);
  // Shock rings, one after another.
  for (const [born, to, col, w] of [[0, 135, GOLD, 4], [0.32, 330, "#FFE28A", 2], [0.55, 300, PINK, 3], [0.8, 420, GOLD, 2.4], [0.2, 90, "#FFF3C0", 3]] as const) {
    const a = (t - born) / 1.25;
    if (a <= 0 || a >= 1) continue;
    shock(ctx, cx, cy, lerp(24, to, easeOut(a)) * u * (1 + 0.12 * Math.sin(Math.PI * a)), col, w * u, 1 - smooth(0.55, 1, a));
  }
  // The burst.
  const burst = smooth(0, 0.12, t) * (1 - smooth(0.95, 1.4, t));
  if (burst > 0) {
    glow(ctx, cx, cy, 230 * u, "#FFB01E", 0.75 * burst);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 46; i++) {
      const a = hash(i, 1) * TAU;
      const L = (70 + 100 * hash(i, 2)) * u * easeOut(t / 0.4);
      const w = 0.018 + 0.03 * hash(i, 3);
      const g = ctx.createRadialGradient(cx, cy, 8 * u, cx, cy, L);
      g.addColorStop(0, css("#FFF8D0", burst));
      g.addColorStop(0.5, css(i % 5 ? "#FFD23A" : "#FF7AC8", 0.6 * burst));
      g.addColorStop(1, css("#FFB01E", 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a - w) * L, cy + Math.sin(a - w) * L);
      ctx.lineTo(cx + Math.cos(a + w) * L, cy + Math.sin(a + w) * L);
      ctx.fill();
    }
    ctx.restore();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      const d = 34 * u * easeOut(t / 0.35) * (0.7 + 0.4 * hash(i, 8));
      const r = (12 + 7 * hash(i, 9)) * u * burst;
      ctx.fillStyle = i % 4 === 0 ? "#FFB23A" : "#FFE23A";
      ctx.beginPath();
      for (let n = 0; n < 6; n++) ctx.lineTo(cx + Math.cos(a) * d + Math.cos((n / 6) * TAU + i) * r, cy + Math.sin(a) * d + Math.sin((n / 6) * TAU + i) * r);
      ctx.fill();
    }
    glow(ctx, cx, cy, 58 * u, "#FFFFFF", burst);
  }
  // The brick's cubes: thrown out, held a moment, then falling away on their trails.
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU + 0.35 * hash(i, 4);
    const far = (112 + 104 * hash(i, 5)) * u;
    const at = (q: number): [number, number] => {
      const f = Math.max(0, q - 0.75);
      return [cx + Math.cos(a) * far * easeOut(q / 0.7) * (1 + 0.55 * f), cy + Math.sin(a) * far * easeOut(q / 0.7) + 420 * f * f * u];
    };
    const [x, y] = at(t);
    if (y > H + 40 || x < -40 || x > W + 40) continue;
    const fade = (1 - smooth(1.9, 2.35, t)) * clamp(t / 0.06);
    if (fade <= 0) continue;
    const pink = i % 3 === 1;
    const [tx, ty] = t > 0.75 ? [cx, cy] : at(Math.max(0, t - 0.22));
    const L = Math.hypot(x - tx, y - ty) || 1;
    const w = (3 + 4 * hash(i, 6)) * u;
    const nx = (-(y - ty) / L) * w;
    const ny = ((x - tx) / L) * w;
    const g = ctx.createLinearGradient(tx, ty, x, y);
    g.addColorStop(0, css(pink ? "#E84AC8" : "#FFD23A", 0));
    g.addColorStop(1, css(pink ? "#E84AC8" : "#E8C06A", 0.8 * fade));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(x + nx, y + ny);
    ctx.lineTo(x - nx, y - ny);
    ctx.fill();
    ctx.save();
    ctx.globalAlpha = fade;
    cube(ctx, x, y, (7 + 8 * hash(i, 7)) * u, a + t * (i % 2 ? 2 : -2), pink);
    ctx.restore();
  }
  // The court lit gold: across from the brick, up, over and down the sides, then in to the paddle.
  const x0 = 13 * u;
  const x1 = W - 13 * u;
  const y0 = 45 * u;
  const y1 = v.pad - 18 * u;
  const span = smooth(0.15, 0.6, t);
  const up = smooth(0.45, 1, t);
  const over = smooth(0.95, 1.3, t);
  const down = smooth(0.5, 1.45, t);
  const home = smooth(1.45, 1.85, t);
  const pw = (brkPaddleWOf(s) * k) / 2;
  const line = (path: (c: Ctx) => void, a = 1) => neon(ctx, path, "#FFD85A", 3.4 * u, { a, bloom: 0.9, core: "#FFF6CF" });
  const L = (p: number, q: number) => lerp(p, q, span);
  if (span > 0) line((c) => {
    c.moveTo(L(cx, x0), cy);
    c.lineTo(L(cx, x1), cy);
    for (const x of [x0, x1]) {
      if (up > 0) {
        c.moveTo(x, cy);
        c.lineTo(x, lerp(cy, y0, up));
      }
      if (down > 0) {
        c.moveTo(x, cy);
        c.lineTo(x, lerp(cy, y1, down));
      }
      if (over > 0) {
        c.moveTo(x, y0);
        c.lineTo(lerp(x, W / 2, over), y0);
      }
      if (home > 0) {
        c.moveTo(x, y1);
        c.lineTo(lerp(x, px + (x < px ? -pw : pw), home), lerp(y1, v.pad + 6 * u, home));
      }
    }
  });
  const tip = (x: number, y: number, a: number) => a > 0 && starburst(ctx, x, y, 20 * u * a, a, "#FFE28A");
  for (const x of [x0, x1]) {
    if (span >= 1 && over <= 0) tip(x, lerp(cy, y0, up), 1 - smooth(0.9, 1.1, t));
    if (down > 0 && down < 1) tip(x, lerp(cy, y1, down), 1);
    if (over > 0 && over < 1) tip(lerp(x, W / 2, over), y0, 1);
    if (home > 0 && home < 1) tip(lerp(x, px + (x < px ? -pw : pw), home), lerp(y1, v.pad + 6 * u, home), 1);
  }
  if (over >= 1) glow(ctx, W / 2, y0, 12 * u, "#FFFFFF", 0.8);
  // The star left where the last brick was.
  if (near > 0) {
    const r = lerp(82, 40, smooth(0, 0.6, rest)) * u;
    glow(ctx, cx, cy, 120 * u, "#FFC23A", 0.55 * near);
    starburst(ctx, cx, cy, r * near, near, "#FFC93A");
  }
  glow(ctx, px, v.pad, 100 * u, GOLD, 0.6 + 0.4 * smooth(1.6, 1.9, t) * (1 - smooth(0, 0.5, rest)), 0.6);
  paddle(ctx, px, v.pad, brkPaddleWOf(s) * k, GOLD, u);
}

/** The wall as the clock or the last ball leaves it: `drop` px lower, waving by `wave` px. */
function looseWall(ctx: Ctx, s: BrkState, v: View, drop: number, wave: number, phase: number): { top: number[]; first: number } {
  const cols = brkCols(s);
  const top: number[] = new Array(cols).fill(Infinity);
  let first = Infinity;
  const all: Brick[] = [];
  s.bricks.forEach((left, i) => {
    if (left <= 0) return;
    const b = brickOf(s, i, v);
    const c = i % cols;
    b.y += drop + Math.sin((c / cols) * TAU * 1.05 + phase) * wave;
    top[c] = Math.min(top[c]!, b.y);
    first = Math.min(first, b.y);
    all.push(b);
  });
  for (const b of all) glow(ctx, b.x + b.w / 2, b.y + b.h / 2, b.w * 0.95, haloOf(b.col, b.m), 0.5, 0.72);
  for (const b of all) brick(ctx, b);
  return { top, first };
}
const lowestOf = (s: BrkState, v: View): number => {
  let low = -1;
  s.bricks.forEach((left, i) => {
    if (left > 0) low = Math.max(low, Math.trunc(i / brkCols(s)));
  });
  return low < 0 ? 0 : v.y(BRK_WALL_Y + low * BRK_ROW_PITCH) + BRK_BRICK_H * v.k;
};
/** Time out: what is left of the wall comes down to the paddle, its light streaming up behind it. */
function timeFinish(ctx: Ctx, s: BrkState, v: View, { t }: EndClock): void {
  const { u, k, W } = v;
  const p = smooth(0.1, s.bricks.filter((b) => b > 0).length <= 3 ? 2.65 : 2.15, t);
  const room = Math.max(0, v.pad - 74 * u - lowestOf(s, v));
  const drop = room * p * p * (1.6 - 0.6 * p);
  const wave = 19 * u * smooth(0, 0.6, t) * (1 - smooth(1.7, 2.45, t));
  const cols = brkCols(s);
  const row0 = brkWallXOf(s) * k;
  const first = Math.min(...s.bricks.map((left, i) => (left > 0 ? v.y(BRK_WALL_Y + Math.trunc(i / cols) * BRK_ROW_PITCH) : Infinity)));
  if (Number.isFinite(first)) {
    const y = first + drop;
    for (let i = 0; i < 9; i++) {
      const ly = y - (4 + i * 14 + (i > 4 ? (i - 4) * 3 : 0)) * u;
      if (ly > 0) neon(ctx, (c) => {
        c.moveTo(row0, ly);
        c.lineTo(W - row0, ly);
      }, PINK, 1.5 * u, { a: 0.72 * (1 - i / 9.5) * smooth(0, 0.35, t), core: null, bloom: 0.7 });
    }
    const L = Math.min(270 * u, drop * 0.95);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let c = 0; c < cols && L > 2; c++) {
      let at = -1;
      for (let i = c; i < s.bricks.length; i += cols) if (s.bricks[i]! > 0) { at = i; break; }
      if (at < 0) continue;
      const b = brickOf(s, at, v);
      const by = b.y + drop + Math.sin((c / cols) * TAU * 1.05 + t * 3.1) * wave;
      const g = ctx.createLinearGradient(0, by - L, 0, by);
      g.addColorStop(0, css("#A02A8A", 0));
      g.addColorStop(1, css("#C8408A", 0.62));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(b.x + b.w * 0.36, by - L);
      ctx.lineTo(b.x + b.w * 0.64, by - L);
      ctx.lineTo(b.x + b.w * 0.8, by);
      ctx.lineTo(b.x + b.w * 0.2, by);
      ctx.fill();
    }
    ctx.restore();
  }
  looseWall(ctx, s, v, drop, wave, t * 3.1);
  const lead = s.balls[0];
  if (lead) {
    const bx = (lead.x / 256) * k;
    const by = flightY(v, lead.y / 256, BRK_BALL_R);
    const sp = Math.hypot(lead.vx, lead.vy) || 1;
    // The ball drifts on, slower and slower, and stops over the paddle.
    const go = easeOut(t / 2.4) * 150 * u;
    const ex = clamp(bx + (lead.vx / sp) * go, 20 * u, W - 20 * u);
    const ey = clamp(by + (lead.vy / sp) * go, 60 * u, v.pad - 24 * u);
    tail(ctx, ex, ey, (-lead.vx / sp) * 88 * u, (-lead.vy / sp) * 88 * u, CYAN, 6 * u);
    ball(ctx, ex, ey, CYAN, u);
  }
  paddle(ctx, s.paddleX * k, v.pad, brkPaddleWOf(s) * k, CYAN, u);
}
/** One crack across the court, from where the last ball went out. */
function fork(i: number, x: number, y: number, W: number, H: number): [number, number][] {
  const n = 11;
  // Fan the cracks towards the visible court even on a drain beside a rail.
  const a = lerp(Math.atan2(-0.14 * H, -x), Math.atan2(-0.14 * H, W - x), (i + 0.5) / n);
  const L = (0.42 + 0.34 * hash(i, 71)) * H * (0.55 + 0.45 * Math.sin(-a));
  const out: [number, number][] = [[x, y]];
  let [px, py] = [x, y];
  for (let j = 1; j <= 7; j++) {
    const b = a + (hash(i, 73 + j) - 0.5) * (j > 2 ? 1.1 : 0.5);
    const l = (L / 7) * (0.7 + 0.6 * hash(i, 91 + j));
    px += Math.cos(b) * l;
    py += Math.sin(b) * l;
    out.push([px, Math.min(H - 6, py)]);
  }
  return out;
}
/** The last ball lost: it bursts through the foot of the court, the paddle breaks and the cracks run up. */
function drainFinish(ctx: Ctx, s: BrkState, v: View, m: Memo, { t, rest }: EndClock): void {
  const { W, H, u, k } = v;
  const x = clamp((m.ball?.x ?? s.paddleX + 60) * k, 30 * u, W - 30 * u);
  const y = H - 1;
  const wave = 15 * u * smooth(0, 0.6, t) * (1 - smooth(1.8, 2.5, t));
  looseWall(ctx, s, v, 0, wave, t * 3.4);
  const grow = smooth(0.35, s.bricks.filter((b) => b > 0).length <= 3 ? 2.25 : 1.7, t);
  if (grow > 0) {
    for (let i = 0; i < 11; i++) {
      const P = fork(i, x, y, W, H);
      const upto = grow * (P.length - 1);
      neon(ctx, (c) => {
        c.moveTo(P[0]![0], P[0]![1]);
        for (let j = 1; j < P.length && j - 1 < upto; j++) {
          const f = Math.min(1, upto - (j - 1));
          c.lineTo(lerp(P[j - 1]![0], P[j]![0], f), lerp(P[j - 1]![1], P[j]![1], f));
        }
      }, "#5ADFFF", 2.2 * u, { core: null, a: 1, bloom: 0.6 });
    }
  }
  const boom = clamp(t / 0.08) * (1 - smooth(0.9, 1.55, t));
  if (boom > 0) {
    glow(ctx, x, y, 170 * u, CYAN, 0.6 * boom);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 26; i++) {
      const a = -Math.PI + (i / 25) * Math.PI + (hash(i, 31) - 0.5) * 0.1;
      const L = (84 + 100 * hash(i, 32)) * u * easeOut(t / 0.6);
      const g = ctx.createRadialGradient(x, y, 6, x, y, L);
      g.addColorStop(0, css("#CFFBFF", 0.9 * boom));
      g.addColorStop(1, css("#2ABAFF", 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a - 0.03) * L, y + Math.sin(a - 0.03) * L);
      ctx.lineTo(x + Math.cos(a + 0.03) * L, y + Math.sin(a + 0.03) * L);
      ctx.fill();
    }
    ctx.restore();
    for (let i = 0; i < 13; i++) {
      const a = -Math.PI + 0.2 + (i / 12) * (Math.PI - 0.4);
      const L = (38 + 34 * hash(i, 41)) * u * easeOut(t / 0.4) * boom;
      const w = 0.15;
      ctx.fillStyle = ["#FF7A3A", "#FFD23A", "#FFF3B0", "#FF9A3A"][i % 4]!;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a - w) * L * 0.7, y + Math.sin(a - w) * L * 0.7);
      ctx.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L);
      ctx.lineTo(x + Math.cos(a + w) * L * 0.7, y + Math.sin(a + w) * L * 0.7);
      ctx.fill();
    }
    glow(ctx, x, y, 56 * u, "#FFFFFF", boom);
  }
  for (const [born, to] of [[0, 95], [0.25, 175]] as const) {
    const a = (t - born) / 1.2;
    if (a > 0 && a < 1) shock(ctx, x, y, lerp(8, to, easeOut(a)) * u, CYAN, 2.6 * u, 1 - smooth(0.5, 1, a));
  }
  // The court's edge closes in red from the foot up to what is left of the wall.
  const low = lowestOf(s, v) || 60 * u;
  const along = smooth(0.55, 1.05, t);
  const rise = smooth(1.05, 2.1, t);
  const x0 = 13 * u;
  const x1 = W - 13 * u;
  if (along > 0) neon(ctx, (c) => {
    for (const e of [x0, x1]) {
      c.moveTo(x, H - 4 * u);
      c.lineTo(lerp(x, e, along), H - 4 * u);
      if (rise > 0) {
        c.moveTo(e, H - 4 * u);
        c.lineTo(e, lerp(H - 4 * u, low + 3 * u, rise));
      }
    }
  }, "#FF5A9A", 3 * u, { bloom: 0.9, core: "#FFC8DC" });
  if (along > 0 && rise < 1) for (const e of [x0, x1]) starburst(ctx, rise > 0 ? e : lerp(x, e, along), rise > 0 ? lerp(H - 4 * u, low, rise) : H - 4 * u, 20 * u, 1, "#FF9AC8");
  // The paddle's halves: up, over, and down to the foot of the court.
  const f = clamp(t / 1.35);
  for (const d of [-1, 1] as const) {
    const px = s.paddleX * k + d * (brkPaddleWOf(s) * k * 0.05 + 96 * f * u);
    const ex = clamp(px, 34 * u, W - 34 * u);
    const lift = v.pad - 4 * 118 * u * f * (1 - f);
    const ey = lerp(lift, H - 18 * u, f ** 4);
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(lerp(0, d * (Math.PI * 2 + 0.5), easeOut(f)));
    // Plain blocks of the paddle's light, as signed: the stripes go out with it.
    const half = (brkPaddleWOf(s) * k) / 2 - 1.5 * u;
    ctx.fillStyle = "#58F2F6";
    ctx.beginPath();
    ctx.roundRect(-half / 2, -5 * u, half, 10 * u, 2.5 * u);
    ctx.fill();
    ctx.restore();
    glow(ctx, ex, ey, 40 * u, CYAN, 0.35 * (1 - 0.5 * clamp(rest)));
  }
}

function finish(ctx: Ctx, s: BrkState, v: View, m: Memo, end: EndClock): void {
  if (end.won) winFinish(ctx, s, v, m, end);
  else if (end.cause === "drain") drainFinish(ctx, s, v, m, end);
  else timeFinish(ctx, s, v, end);
}

/* ================================ The frame ================================ */

/** The memory of the canvas drawn last, for the strip under it (retroFoot.renderer.ts). */
let latest: { state: BrkState; memo: Memo } | null = null;

export function drawBreakerArc(ctx: Ctx, s: BrkState, size: FootSize): void {
  const v = viewOf(s, { width: size.width, height: size.height + (size.foot ?? 0) });
  const { W, H, k, u } = v;
  const ended = s.cleared || s.tick >= BRK_RUN_TICKS || Boolean(s.out);
  const end = endClock("breaker", ended, FINISH_S);
  if (size.strip) {
    court(ctx, v);
    if (end && latest?.state === s) finish(ctx, s, v, latest.memo, end);
    else if (!end) paddle(ctx, s.paddleX * k, v.pad, brkPaddleWOf(s) * k, (s.settle ?? 0) >= brkSettleOf(s) ? GOLD : CYAN, u);
    return;
  }
  sidePanel(size, () => {
    const wall = brk16Bricks(s);
    const gold = brkGoldDealt(s);
    return [["BRICKS", `${wall.broken}/${wall.dealt}`, "main"], s.lives === undefined ? null : ["LIVES", s.lives], gold ? ["GOLD", `${s.goldBroken ?? 0}/${gold}`] : null];
  });
  const key = `${W}x${H}:${pixelsPerUnit(ctx)}`;
  let m = memos.get(ctx);
  if (!m || cutSince(m) || s.tick < m.tick || m.size !== key || m.bricks.length !== s.bricks.length) {
    m = { tick: s.tick, size: key, bricks: s.bricks.slice(), rows: [], moments: [], turns: [], losses: s.losses, powerUps: s.powerUps, last: null, ball: null };
    memos.set(ctx, m);
  }
  if (s.tick !== m.tick || !m.turns.length) watch(s, v, m);
  latest = { state: s, memo: m };

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.clip();
  court(ctx, v);
  const life = m.moments.find((e) => e.kind === "lost");
  // A computer lists the lives in its side panel instead.
  if (hudInWorld()) hearts(ctx, s.lives ?? 0, s.lv16?.lives ?? 3, u, life ? (s.tick - life.tick) / 30 : 1);
  if (end) {
    finish(ctx, s, v, m, end);
    banked(ctx, W, H, end, (H + 52) * 0.717 - 52);
    ctx.restore();
    return;
  }

  // The ceiling the ball comes off.
  const roof = v.y(BRK_HUD_H + BRK_WALL);
  ctx.fillStyle = css(CYAN, 0.32);
  ctx.fillRect(BRK_WALL * k, roof - 1.2 * u, W - 2 * BRK_WALL * k, 1.2 * u);
  wall(ctx, s, v, m);
  moments(ctx, s, m, v);

  if (s.beam > 0 && s.beamTop !== undefined) {
    const x = (s.beamX ?? s.paddleX) * k;
    const y = v.y(s.beamTop);
    const a = s.beam / 12;
    neon(ctx, (c) => {
      c.moveTo(x, v.pad - 6 * u);
      c.lineTo(x, y);
    }, POWER[BRK16_LASER]!, 7 * u * (0.4 + 0.6 * a), { bloom: 1.4, a });
    glow(ctx, x, y, 60 * u, POWER[BRK16_LASER]!, a);
  }
  for (const c of s.capsules) capsule(ctx, (c.x / 256) * k, flightY(v, c.y / 256, BRK_CAPSULE_H / 2), c.kind, k, u);

  const x = s.paddleX * k;
  const full = (s.settle ?? 0) >= brkSettleOf(s);
  const y = v.pad;
  paddle(ctx, x, y, brkPaddleWOf(s) * k, full ? GOLD : CYAN, u);
  // The settle: gold runs out from the paddle's middle, and the whole of it turns gold once a landing ball will leave charged.
  if (!full && s.settle) {
    const w = (brkPaddleWOf(s) * k - 24 * u) * (s.settle / brkSettleOf(s));
    ctx.fillStyle = GOLD;
    ctx.fillRect(x - w / 2, y + 2.2 * u, w, 2.2 * u);
  }
  // Keep the charge readable even in the centre of the gold bloom.
  if (full && !ended) {
    ctx.save();
    ctx.translate(x, y + 5 * u);
    ctx.scale(u, u);
    ctx.fillStyle = "#4E280B";
    for (const side of [-1, 1]) {
      const d = side * 19;
      ctx.fillRect(d - 1, -4, 5, 3);
      ctx.fillRect(d - 3, -1, 6, 2);
      ctx.fillRect(d - 4, 1, 4, 3);
    }
    ctx.restore();
  }
  orbs(ctx, s, x, y, u);
  if (!ended && brk17Ready(s)) catcher(ctx, s, x, y, brkPaddleWOf(s) * k, full, u);
  if (!ended && s.hold) aimLine(ctx, s, v);

  if (!ended) s.balls.forEach((b, i) => {
    const bx = (b.x / 256) * k;
    const by = flightY(v, b.y / 256, BRK_BALL_R);
    const held = Boolean(s.hold) && b.vx === 0 && b.vy === 0;
    const charged = (b.c ?? 0) > 0 || held;
    const col = charged ? GOLD : CYAN;
    if (s.pause > 0 || held) {
      // Waiting on the paddle: its ring runs out as it goes to launch itself.
      const left = held ? s.hold! / BRK17_HOLD_TICKS : s.pause / 180;
      ctx.strokeStyle = css(WHITE, 0.75);
      ctx.lineWidth = 1.6 * u;
      ctx.beginPath();
      ctx.arc(bx, by, 13 * u, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(left));
      ctx.stroke();
    } else {
      const turn = m.turns[i];
      const sp = Math.hypot(b.vx, b.vy) || 1;
      const back = turn ? Math.hypot(bx - turn.x * k, by - v.y(turn.y)) : 999;
      const L = Math.min((charged ? 190 : 88) * u, back);
      // Along the drawn flight, whose slope the projection changes.
      const y2 = v.y(b.y / 256 - (b.vy / sp) * 10);
      const dx = (-b.vx / sp) * 10 * k;
      const dy = y2 - v.y(b.y / 256);
      const n = Math.hypot(dx, dy) || 1;
      tail(ctx, bx, by, (dx / n) * L, (dy / n) * L, col, (charged ? 8 : 6) * u * 0.93);
    }
    ball(ctx, bx, by, col, u);
  });
  ctx.restore();
}
