/**
 * Hover's look for hoverRev 16 (docs/arcade-standard/hover.md "hoverRev 16"; the signed December 2026 pictures): deep
 * violet space with square stars, today's pixel saucer, brick gates to rise and fall through, glass tubes to fly level
 * through, the race's own strip along the top and the boost line along the foot. No words: an arrow asks for the motion.
 *
 * Every wall, the saucer and the line are drawn on the sim's own rectangles (world px); light around them is light only.
 * The camera fills whatever box it is given: the zoom is HR_ZOOM_PCT, the saucer sits at HR_SHIP_SCREEN_X, and at most
 * 391 px of the course are ever shown across, so no phone sees further ahead than another. Display only: it reads the
 * state and never writes to it.
 */
import type { Level } from "@/lib/levels/levels";
import { HP_SPLIT, isHoverPitch, type HoverPitchState } from "./hoverPitch";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { reducedMotion } from "./art.renderer";
import { courseGhostsNow, drawGhostFigure, nearestCourseGhosts } from "./courseGhosts.renderer";
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import { banked, endClock } from "./retroEnd.renderer";
import { sidePanel, type FootSize } from "./retroFoot.renderer";
import {
  hoverRaceGameFor, hoverRaceSpeed, hrShieldAt, HR_BASE_SPEED, HR_BOOST_TICKS, HR_CHARGE_FULL, HR_FALL, HR_FLOOR, HR_LEVEL, HR_LIGHTS, HR_LIGHT_TICKS, HR_POP_BOOST,
  HR_POP_FLYING, HR_POP_NARROW, HR_POP_PICK, HR_POP_RIGHT, HR_POP_SHIELD, HR_POP_STORED, HR_POP_WRONG, HR_RISE, HR_SHIELD_R, HR_SHIP_R,
  HR_SHIP_SCREEN_X, HR_SHIP_X, HR_STALL_TICKS, HR_START_TICKS, HR_WORLD_W, HR_ZOOM_PCT, type HoverRaceState, type HrItem,
} from "./hoverRace";
import {
  bits, clamp, crackle, css, easeIn, easeOut, fbm, glow, hash, lerp, mix, neon, paintStars, pixelArt, pixelsPerUnit, puff,
  rgb, sheet, shock, smooth, spark, starburst, TAU, type Ctx, type Rgb,
} from "./retroGlow.renderer";

const px = (v: number) => v / 256;
const CYAN = "#3DFFE0";
const PINK = "#FF4DFF";
const ORANGE = "#FF9A3C";
const GOLD = "#FFD84A";
const FORK = "#8F6BFF";
const RED = "#FF2E4E";
const GREEN = "#4BFF7A";
const SHIELD = "#59D8FF";
const INK = "#05020F";
/** Each asked motion's colour; its arrow and its wall's make say the same without it. */
const ASK: Record<number, string> = { [HR_RISE]: PINK, [HR_FALL]: ORANGE, [HR_LEVEL]: CYAN };
const ZOOM = HR_ZOOM_PCT / 100;
const SHIP_X = px(HR_SHIP_X);
const SHIP_R = px(HR_SHIP_R);
/** The saucer is drawn 2 px bigger all round than the circle that collides, the most the bounds rule allows. */
const SHOWN = (SHIP_R + 2 / ZOOM) / SHIP_R;

/* ================================ The view ================================ */

interface View {
  W: number;
  H: number;
  /** Screen px a world px. */
  k: number;
  /** The course window's left edge (0 on a phone) and width, screen px. */
  x0: number;
  w: number;
  /** The saucer's place across, and the flight's top, screen px. */
  shipX: number;
  top: number;
  /** Bright marks are laid out for a 390 px wide screen. */
  u: number;
}
function viewOf(s: HoverRaceState, { width: W, height: H }: CanvasSize): View {
  if (isHoverPitch(s)) {
    // Keep both rails in view, and the same amount of course on every device.
    const k = Math.min(W / HR_WORLD_W, Math.max(1, H - 50) / HR_FLOOR);
    const w = k * HR_WORLD_W;
    const x0 = (W - w) / 2;
    return { W, H, k, x0, w, shipX: x0 + 86 * k, top: (H - HR_FLOOR * k) / 2 + 8, u: w / HR_WORLD_W };
  }
  const k = Math.min((W * ZOOM) / HR_WORLD_W, (H * ZOOM) / HR_FLOOR);
  const w = Math.min(W, (HR_WORLD_W + 1) * k);
  const flight = HR_FLOOR * k;
  const spare = H - flight;
  const top = spare >= 0 ? Math.round(spare * 0.32) : -clamp(px(s.y) * k - H / 2, 0, -spare);
  const x0 = (W - w) / 2;
  return { W, H, k, x0, w, shipX: x0 + (HR_SHIP_SCREEN_X * k) / ZOOM, top, u: Math.min(W, H * 0.62) / 390 };
}

/* ================================ Space ================================ */

/** Slow violet clouds under the stars, broad and soft. */
function paintSpace(c: Ctx, W: number, H: number): void {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#010208");
  g.addColorStop(0.42, "#050618");
  g.addColorStop(1, "#040720");
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  const w = 98;
  const h = Math.max(40, Math.min(220, Math.round((98 * H) / W)));
  const clouds = sheet(`hover-clouds:${h}`, w, h, 1, (x) => {
    const im = x.createImageData(w, h);
    const f = fbm(58, 5);
    const B = ([[0.1, 0.2, 0.46, 0.17, "#4A2A9A"], [0.78, 0.4, 0.62, 0.2, "#7A2F9E"], [0.3, 0.46, 0.7, 0.13, "#2C3A9C"], [0.1, 0.7, 0.5, 0.17, "#6A2A92"], [0.9, 0.8, 0.5, 0.17, "#3A2F9A"]] as const).map((b) => [...b.slice(0, 4), rgb(b[4])] as [number, number, number, number, Rgb]);
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const n = 0.35 + 1.25 * clamp(f((i / w) * 3.8, (j / h) * 10) - 0.2);
        let r = 0;
        let q = 0;
        let b = 0;
        for (const [u, v, su, sv, col] of B) {
          const a = Math.exp(-(((i / w - u) / su) ** 2 + ((j / h - v) / sv) ** 2) * 1.5) * n * 0.82;
          r += col[0] * a;
          q += col[1] * a;
          b += col[2] * a;
        }
        const k = (j * w + i) * 4;
        im.data[k] = r;
        im.data[k + 1] = q;
        im.data[k + 2] = b;
        im.data[k + 3] = 255;
      }
    }
    x.putImageData(im, 0, 0);
  });
  if (clouds) {
    c.save();
    c.globalCompositeOperation = "lighter";
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = "high";
    c.drawImage(clouds, 0, 0, W, H);
    c.restore();
  }
}
/** The sky: still clouds, and two depths of square stars that slide slowly back as the race goes on. */
function space(ctx: Ctx, W: number, H: number, flown: number, u: number): void {
  const ratio = pixelsPerUnit(ctx);
  const tile = Math.max(W, 390 * u);
  const [far, near] = [[27, 120, 0.03, 0.035], [71, 60, 0.12, 0.1]] as const;
  const dots = (c: Ctx, w: number, h: number, [seed, n, big]: typeof far | typeof near) => paintStars(c, w, h, n, seed, { big, q: 1.5 * u });
  // A slow phone has the far stars painted into the sky: a screen's worth of drawing less, twice over, every frame.
  const slow = arcadeReducedEffects();
  const sky = sheet(`hover-sky:${Math.round(W)}x${Math.round(H)}:${slow}`, W, H, Math.min(1, ratio), (c, w, h) => {
    paintSpace(c, w, h);
    if (slow) dots(c, w, h, far);
  });
  // Stretched to the canvas's own px once and kept, not every frame (the frame rate pass, 24 Dec 2026): a plain copy.
  const big = sky && ratio > 1 && Math.abs(W * ratio - Math.round(W * ratio)) < 1e-6 && Math.abs(H * ratio - Math.round(H * ratio)) < 1e-6
    ? sheet(`hover-sky-big:${Math.round(W)}x${Math.round(H)}:${slow}`, W, H, ratio, (c, w, h) => c.drawImage(sky, 0, 0, w, h))
    : sky;
  if (big) ctx.drawImage(big, 0, 0, W, H);
  else {
    ctx.fillStyle = "#050618";
    ctx.fillRect(0, 0, W, H);
  }
  for (const depth of slow ? [near] : [far, near]) {
    const rate = depth[3];
    const stars = sheet(`hover-stars:${depth[0]}:${Math.round(tile)}x${Math.round(H)}`, tile, H, ratio, (c, w, h) => dots(c, w, h, depth));
    if (!stars) continue;
    const at = Math.round(((flown * rate * u) % tile) * ratio) / ratio;
    ctx.drawImage(stars, -at, 0, tile, H);
    if (at > 0) ctx.drawImage(stars, tile - at, 0, tile, H);
  }
}

/** For the play screen's own fill beyond the arena (a rotated or desktop layout): the same sky. */
export function hoverRaceFill(ctx: Ctx, view: { left: number; top: number; right: number; bottom: number }): void {
  ctx.save();
  ctx.translate(view.left, view.top);
  space(ctx, view.right - view.left, view.bottom - view.top, 0, 1);
  ctx.restore();
}

/* ================================ Gates ================================ */

/** Wall sheets run this far from the opening (world px): past the edge of any phone's play area. */
const REACH = 800;
type Make = "brick" | "tube";
const across = (c: Ctx, w: number, stops: readonly (readonly [number, string | Rgb])[]): CanvasGradient => {
  const g = c.createLinearGradient(-w, 0, w, 0);
  for (const [p, q] of stops) g.addColorStop(p, typeof q === "string" && q.startsWith("rgba") ? q : css(q));
  return g;
};
const steel = (col: string, k = 0.14) =>
  ([[0, "#151935"], [0.12, "#6E7AB4"], [0.28, "#EEF2FF"], [0.4, "#A2AEDC"], [0.68, "#454F82"], [0.92, "#1B2046"], [1, "#4C5890"]] as const).map(([p, q]) => [p, mix(q, col, k)] as const);

/** Rising and falling: brick courses 12 deep, a lit left side and a shaded right, and a bright lip at the opening. `y` runs away from the opening. */
function paintBrick(c: Ctx, half: number, s: 1 | -1, col: string, hot: number): void {
  const w = half * 2;
  const q: string | Rgb = hot ? mix(col, "#FFFFFF", 0.14) : col;
  c.save();
  c.beginPath();
  c.rect(-half, s < 0 ? -REACH : 0, w, REACH);
  c.clip();
  for (let i = 0; i * 12 < REACH + 12; i++) {
    const t = s < 0 ? -8 - (i + 1) * 12 : 8 + i * 12;
    const far = Math.min(1, (i * 12) / 330) * (hot ? 0.12 : 0.3);
    const m = mix(mix(q, INK, i % 2 ? 0.36 : 0.2), INK, far);
    c.fillStyle = css(mix(col, INK, 0.86));
    c.fillRect(-half, t, w, 12);
    const g = c.createLinearGradient(0, t, 0, t + 11);
    g.addColorStop(0, css(mix(m, "#FFFFFF", 0.08)));
    g.addColorStop(0.3, css(m));
    g.addColorStop(1, css(mix(m, INK, 0.34)));
    c.fillStyle = g;
    c.fillRect(-half, t, w, 10.6);
    c.fillStyle = css("#FFFFFF", 0.62 - far);
    c.fillRect(-half + 2, t + 1.4, w - 4, 1);
    c.fillStyle = css(INK, 0.55);
    if (half <= 20) c.fillRect(-0.5, t + 3, 1.2, 7.4);
    else for (let x = -half + (i % 2 ? 20 : 40); x < half; x += 40) c.fillRect(x - 0.6, t + 3, 1.2, 7.4);
  }
  c.fillStyle = across(c, half, [[0, "rgba(255,255,255,0.3)"], [0.18, "rgba(255,255,255,0.1)"], [0.5, "rgba(0,0,0,0)"], [0.8, "rgba(6,2,24,0.3)"], [1, "rgba(6,2,24,0.72)"]]);
  c.fillRect(-half, -REACH, w, REACH * 2);
  c.fillStyle = "rgba(255,255,255,0.34)";
  c.fillRect(-half + 4, -REACH, 4, REACH * 2);
  c.fillStyle = "rgba(255,255,255,0.4)";
  c.fillRect(-half + 1.6, -REACH, 1, REACH * 2);
  c.fillStyle = "rgba(10,0,38,0.34)";
  c.fillRect(half - 8, -REACH, 6, REACH * 2);
  c.fillStyle = "rgba(4,1,16,0.6)";
  c.fillRect(half - 1.6, -REACH, 1.6, REACH * 2);
  c.restore();
  edges(c, half, s, col);
  c.scale(1, s);
  c.fillStyle = "rgba(4,1,16,0.6)";
  c.fillRect(-half, 7, w, 2.4);
  const g = c.createLinearGradient(0, 0, 0, 8);
  g.addColorStop(0, css(mix(q, "#FFFFFF", 0.72)));
  g.addColorStop(0.45, css(mix(q, "#FFFFFF", 0.3)));
  g.addColorStop(1, css(mix(q, INK, 0.4)));
  c.fillStyle = g;
  c.fillRect(-half - 1, 0, w + 2, 7.4);
  c.fillStyle = "#FFF1FF";
  c.fillRect(-half - 1, 0, w + 2, 2.4);
}
/** Level: thick dark glass with the light inside it, steel joints, and a docking cap with a gold face. */
function paintTube(c: Ctx, half: number, s: 1 | -1, col: string, hot: number): void {
  const lit: string | Rgb = hot ? mix(col, GOLD, 0.12) : col;
  const cap = half + 1.5;
  // Keep a full-width glass jacket against the collision edges. Only its
  // luminous inner tube has the narrow bore of the signed level gate.
  const T = half;
  const bore = T * 0.52;
  c.scale(1, s);
  c.fillStyle = across(c, T, [[0, mix(col, INK, 0.5)], [0.13, mix(col, INK, 0.74)], [0.5, mix(col, INK, 0.7 - 0.12 * hot)], [0.87, mix(col, INK, 0.8)], [1, mix(col, INK, 0.62)]]);
  c.fillRect(-T, 0, T * 2, REACH);
  // The light inside: strongest by the opening, never leaving the glass.
  c.save();
  c.globalCompositeOperation = "lighter";
  c.fillStyle = across(c, bore, [[0, css(lit, 0)], [0.2, css(lit, 0.12)], [0.42, css(lit, 0.62)], [0.52, css(lit, 0.74)], [0.62, css(lit, 0.62)], [0.84, css(lit, 0.12)], [1, css(lit, 0)]]);
  c.globalAlpha = 0.34 + 0.2 * hot;
  c.fillRect(-T, 0, T * 2, REACH);
  const v = c.createLinearGradient(0, 0, 0, 300);
  v.addColorStop(0, css(lit, 0.3));
  v.addColorStop(1, css(lit, 0));
  c.fillStyle = v;
  c.fillRect(-bore, 0, bore * 2, 300);
  c.restore();
  c.fillStyle = "rgba(255,255,255,0.66)";
  c.fillRect(-bore, 0, 2.2, REACH);
  c.fillStyle = "rgba(255,255,255,0.16)";
  c.fillRect(-bore + 3.5, 0, 2.8, REACH);
  c.fillStyle = css(mix(col, "#FFFFFF", 0.4), 0.3);
  c.fillRect(bore - 2, 0, 2, REACH);
  c.save();
  c.scale(1, s);
  edges(c, half, s, col);
  c.restore();
  for (let q = 128; q < REACH; q += 104) {
    c.fillStyle = "rgba(3,2,12,0.55)";
    c.fillRect(-T, q - 2, T * 2, 14);
    c.fillStyle = across(c, T + 1.5, steel(col));
    c.beginPath();
    c.roundRect(-T - 1.5, q, T * 2 + 3, 9, 1.6);
    c.fill();
    c.fillStyle = "rgba(4,3,18,0.5)";
    c.fillRect(-T - 1.5, q + 4, T * 2 + 3, 1.2);
  }
  const sh = c.createLinearGradient(0, 31, 0, 46);
  sh.addColorStop(0, "rgba(3,2,12,0.85)");
  sh.addColorStop(1, "rgba(3,2,12,0)");
  c.fillStyle = sh;
  c.fillRect(-T, 30, T * 2, 16);
  const body = () => {
    c.beginPath();
    c.moveTo(-cap, 5);
    c.lineTo(cap, 5);
    c.lineTo(cap, 22);
    c.lineTo(T - 6, 32);
    c.lineTo(-T + 6, 32);
    c.lineTo(-cap, 22);
    c.closePath();
  };
  c.fillStyle = across(c, cap, steel(col, 0.2));
  body();
  c.fill();
  const d = c.createLinearGradient(0, 5, 0, 32);
  d.addColorStop(0, "rgba(255,255,255,0.22)");
  d.addColorStop(0.35, "rgba(255,255,255,0)");
  d.addColorStop(1, "rgba(5,4,20,0.62)");
  c.fillStyle = d;
  body();
  c.fill();
  c.strokeStyle = "#0B0D22";
  c.lineWidth = 1;
  body();
  c.stroke();
  c.fillStyle = "#070616";
  c.beginPath();
  c.roundRect(-cap + 5, 10, cap * 2 - 10, 9, 2.6);
  c.fill();
  neon(c, (p) => {
    p.moveTo(-cap + 10, 14.5);
    p.lineTo(cap - 10, 14.5);
  }, lit, 3.2, { bloom: 0.6 + hot });
  const g = c.createLinearGradient(0, 0, 0, 6.5);
  g.addColorStop(0, "#FFFDE8");
  g.addColorStop(0.3, "#FFE27A");
  g.addColorStop(0.7, "#F2A41E");
  g.addColorStop(1, "#8A4E0A");
  c.fillStyle = g;
  c.beginPath();
  c.roundRect(-cap, 0, cap * 2, 6.5, 1.6);
  c.fill();
}
/** Light along a wall's two sides. */
function edges(c: Ctx, half: number, s: 1 | -1, col: string): void {
  neon(c, (p) => {
    for (const d of [-half, half]) {
      p.moveTo(d, s * 9);
      p.lineTo(d, s * REACH);
    }
  }, col, 1.5, { core: null, a: 0.85, cap: "butt" });
}
const PAD = 8;
/** The light a wall throws on the sky either side of it, strongest at the opening. */
const HALO = 96;
function haloSheet(half: number, col: string): ReturnType<typeof sheet> {
  const w = half + HALO;
  return sheet(`hover-halo:${half}:${col}`, w * 2, REACH + HALO, 0.25, (c) => {
    c.translate(w, HALO);
    // A soft edge's own shape: how much of a wall `a` wide a blur of `b` leaves at `x`.
    const step = (v: number) => 1 / (1 + Math.exp(-1.7 * v));
    const soft = (x: number, a: number, b: number) => step((x + a) / b) - step((x - a) / b);
    const g = c.createLinearGradient(-w, 0, w, 0);
    for (let i = 0; i <= 24; i++) {
      const x = -w + (i / 24) * w * 2;
      const e = smooth(w, w * 0.8, Math.abs(x));
      g.addColorStop(i / 24, css(col, clamp((0.78 * soft(x, half + 9, 40) + 0.5 * soft(x, half + 4, 13)) * e, 0, 1)));
    }
    c.fillStyle = g;
    c.fillRect(-w, -HALO, w * 2, REACH + HALO);
    c.globalCompositeOperation = "destination-in";
    const v = c.createLinearGradient(0, -HALO, 0, REACH);
    const at = (y: number) => (y + HALO) / (REACH + HALO);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(at(-40), "rgba(0,0,0,0.14)");
    v.addColorStop(at(0), "rgba(0,0,0,0.75)");
    v.addColorStop(at(26), "rgba(0,0,0,1)");
    v.addColorStop(at(170), "rgba(0,0,0,0.76)");
    v.addColorStop(at(540), "rgba(0,0,0,0.5)");
    v.addColorStop(1, "rgba(0,0,0,0.5)");
    c.fillStyle = v;
    c.fillRect(-w, -HALO, w * 2, REACH + HALO);
  });
}
/** One wall from its opening at `y` away to `end`: `s` -1 the wall above, 1 the wall below. */
function wall(ctx: Ctx, make: Make, x: number, half: number, y: number, end: number, s: 1 | -1, col: string, hot: number, k = 1): void {
  const len = Math.min(REACH, Math.abs(end - y));
  if (len <= 0) return;
  const ratio = pixelsPerUnit(ctx);
  const halo = arcadeReducedEffects() ? null : haloSheet(half, col);
  if (halo) {
    const was = ctx.globalAlpha;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, s);
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = was * Math.min(1, 0.72 + 0.28 * hot) * k;
    const w = half + HALO;
    const lay = () => ctx.drawImage(halo, 0, 0, halo.width, (halo.height * (len + HALO)) / (REACH + HALO), -w, -HALO, w * 2, len + HALO);
    lay();
    if (hot) {
      ctx.globalAlpha = was * 0.6 * hot * k;
      lay();
    }
    ctx.restore();
  }
  const W = half * 2 + PAD * 2;
  const body = sheet(`hover-wall:${make}:${half}:${s}:${col}:${hot}`, W, REACH + PAD, ratio, (c) => {
    c.translate(half + PAD, s < 0 ? REACH : PAD);
    (make === "brick" ? paintBrick : paintTube)(c, half, s, col, hot);
  });
  if (body) {
    const f = body.height / (REACH + PAD);
    const h = len + PAD;
    if (s < 0) ctx.drawImage(body, 0, body.height - h * f, body.width, h * f, x - half - PAD, y - len, W, h);
    else ctx.drawImage(body, 0, 0, body.width, h * f, x - half - PAD, y - PAD, W, h);
  } else {
    ctx.fillStyle = col;
    ctx.fillRect(x - half, s < 0 ? y - len : y, half * 2, len);
  }
  // The lamp at the opening.
  glow(ctx, x, y, Math.max(46, half * 1.3), "#FFFFFF", (0.4 + 0.25 * hot) * k, make === "brick" ? 0.42 : 0.3);
  glow(ctx, x, y, Math.max(84, half * 1.6), col, (0.62 + 0.3 * hot) * k, 0.62);
}

const UP = ["000010000", "000111000", "001111100", "011111110", "111111111", "000111000", "000111000", "000111000"];
const DOWN = [...UP].reverse();
const FLAT = Array.from({ length: 9 }, (_, j) => UP.map((r) => r[j]).reverse().join(""));
/** The one mark in an opening: up (rising), down (falling) or on (level). */
function arrow(ctx: Ctx, x: number, y: number, ask: number, col: string, a = 1, q = 2.6): void {
  glow(ctx, x, y, 17 * q, col, 0.85 * a);
  bits(ctx, x, y, q, ask === HR_RISE ? UP : ask === HR_FALL ? DOWN : FLAT, col, { a });
}

/** How long a passed gate stays lit (ticks): about as long as it is on screen. */
const LIT_TICKS = 54;
/** The widest gap the gold ring grows with, so it stays the signed size and on the screen. */
const RING = 150;
function drawItem(ctx: Ctx, s: HoverRaceState, it: HrItem, i: number, y0: number, y1: number, right: number, left: number): void {
  const x = px(it.x - s.distance);
  const w = px(it.w);
  if (x > right + HALO || x + w < left - HALO) return;
  const half = w / 2;
  const cx = x + half;
  const top = px(it.top);
  const bottom = px(it.top + it.h);
  if (it.top2 === undefined) {
    const col = ASK[it.ask] ?? PINK;
    const make: Make = it.ask === HR_LEVEL ? "tube" : "brick";
    const age = s.tick - s.popAt;
    const good = i === s.next - 1 && (s.pop === HR_POP_RIGHT || s.pop === HR_POP_STORED) && age < LIT_TICKS;
    const hot = good ? 1 : 0;
    const gone = i < s.next && !good;
    wall(ctx, make, cx, half, top, y0, -1, col, hot, gone ? 0.6 : 1);
    wall(ctx, make, cx, half, bottom, y1, 1, col, hot, gone ? 0.6 : 1);
    if (isHoverPitch(s) && !gone) {
      const halfBand = px(s.centre);
      const centre = (top + bottom) / 2;
      const lit = s.verdict === 0 && s.next === i && !s.spoiled;
      for (const d of [-1, 1]) {
        const y = centre + halfBand * d;
        const tint = lit ? CYAN : GOLD;
        const corners = sheet(`hover-band:${d}:${tint}`, 58, 32, pixelsPerUnit(ctx), (c) => {
          neon(c, (p) => {
            for (const side of [-1, 1]) {
              p.moveTo(29 + side * 10, 16);
              p.lineTo(29 + side * 19, 16);
              p.lineTo(29 + side * 19, 16 - d * 6);
            }
          }, tint, 2);
        });
        if (corners) {
          const was = ctx.globalAlpha;
          ctx.globalAlpha = was * (good ? 0.4 : 0.95);
          ctx.drawImage(corners, cx - 29, y - 16, 58, 32);
          ctx.globalAlpha = was;
          continue;
        }
        neon(ctx, (c) => {
          for (const side of [-1, 1]) {
            c.moveTo(cx + side * 10, y);
            c.lineTo(cx + side * 19, y);
            c.lineTo(cx + side * 19, y - d * 6);
          }
        }, lit ? CYAN : GOLD, 2, { a: good ? 0.4 : 0.95 });
      }
    }
    if (it.ask) {
      // The arrow slips to the foot of the opening as the saucer comes, out of its way, and turns gold for a right pass.
      const near = smooth(120, 46, cx - SHIP_X);
      const y = isHoverPitch(s) ? (top + bottom) / 2 : lerp((top + bottom) / 2, lerp(bottom, top, 0.165), near);
      arrow(ctx, cx, y, it.ask, good ? GOLD : col, gone ? 0.3 : isHoverPitch(s) ? 1 - near * 0.8 : 1);
    }
    if (good) {
      const t = reducedMotion() ? 0.5 : age / LIT_TICKS;
      const gap = bottom - top;
      shock(ctx, cx, (top + bottom) / 2, Math.min(gap, RING) * lerp(0.42, 0.72, easeOut(t * 1.6)), GOLD, 2.6, 0.95 * (1 - easeIn((t - 0.25) / 0.75)));
    }
    return;
  }
  // A fork: two lanes with a wall between. The narrow one gives most, so it carries three gold arrows to the wide one's one.
  const top2 = px(it.top2);
  const bottom2 = px(it.top2 + it.h2!);
  const mid = (bottom + top2) / 2;
  const past = i < s.next;
  const k = past ? 0.6 : 1;
  wall(ctx, "brick", cx, half, top, y0, -1, FORK, 0, k);
  wall(ctx, "brick", cx, half, bottom, mid, 1, FORK, 0, k);
  wall(ctx, "brick", cx, half, top2, mid, -1, FORK, 0, k);
  wall(ctx, "brick", cx, half, bottom2, y1, 1, FORK, 0, k);
  const lane = (a: number, b: number, thin: boolean) => {
    const y = (a + b) / 2;
    const fade = past ? 0.3 : 1;
    if (thin) for (const o of [0, 1, 2]) arrow(ctx, x + 20 + o * 22, y, HR_LEVEL, GOLD, fade, 2);
    else arrow(ctx, x + 24, y, HR_LEVEL, "#D9CCFF", fade, 2.2);
  };
  lane(top, bottom, it.narrow === 0);
  lane(top2, bottom2, it.narrow === 1);
  if (it.shield && !s.picked) {
    const p = hrShieldAt(it);
    bubble(ctx, px(p.x - s.distance), px(p.y), px(HR_SHIELD_R), s.tick);
  }
}
/** A spare shield: a bubble of the saucer's own shield light, exactly its pick-up circle. */
function bubble(ctx: Ctx, x: number, y: number, r: number, tick: number): void {
  const pulse = reducedMotion() ? 0 : Math.sin(tick / 9);
  glow(ctx, x, y, r * 3.4, SHIELD, 0.6 + 0.12 * pulse);
  ctx.fillStyle = "rgba(89,216,255,0.2)";
  ctx.beginPath();
  ctx.arc(x, y, r - 1, 0, TAU);
  ctx.fill();
  neon(ctx, (c) => c.arc(x, y, r - 1, 0, TAU), SHIELD, 1.6, { a: 0.95 });
  bits(ctx, x, y, 1.3, ["0111110", "1111111", "1111111", "1111111", "0111110", "0011100", "0001000"], SHIELD);
}

/** A current: a band of moving air, its arrows drifting the way it pulls. */
function currents(ctx: Ctx, s: HoverRaceState, y0: number, y1: number, right: number, left: number): void {
  for (const c of s.course.currents) {
    const x = px(c.x - s.distance);
    const w = px(c.w);
    if (x > right || x + w < left) continue;
    const up = c.pull < 0;
    const col = up ? GREEN : ORANGE;
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, css(col, 0));
    g.addColorStop(0.08, css(col, 0.13));
    g.addColorStop(0.92, css(col, 0.13));
    g.addColorStop(1, css(col, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x, y0, w, y1 - y0);
    const d = up ? -1 : 1;
    const drift = reducedMotion() ? 0 : (((s.tick * 1.6 * d) % 96) + 96) % 96;
    for (let ax = x + 42, i = 0; ax < x + w - 20; ax += 84, i++) {
      if (ax < left - 20 || ax > right + 20) continue;
      for (let ay = drift - 96 + (i % 2) * 48; ay < HR_FLOOR + 40; ay += 96) {
        ctx.fillStyle = css(col, 0.2);
        for (let t = 1; t < 6; t++) ctx.fillRect(ax - 1.5, ay - d * (6 + t * 7), 3, 4);
        bits(ctx, ax, ay, 2, up ? CHEV_UP : CHEV_DOWN, col, { a: 0.55, edge: null });
      }
    }
  }
}
const CHEV_UP = ["000010000", "000111000", "001101100", "011000110", "110000011"];
const CHEV_DOWN = [...CHEV_UP].reverse();

/* ================================ The saucer ================================ */

/** Today's pixel saucer, block for block (hover.renderer.ts, 2 px blocks inside the sim's disc), each block edged with light. */
function blockAt(dx: number, dy: number): string | null {
  const R = SHIP_R;
  if (dx * dx + dy * dy > R * R) return null;
  const dome = dy + R * 0.12;
  const rr = dx * dx + dome * dome;
  if (dome < 0 && rr <= (R * 0.66) ** 2) return dx < -R * 0.08 && dx > -R * 0.5 && dome < -R * 0.22 && dome > -R * 0.52 ? "#E9FBFF" : rr > (R * 0.5) ** 2 ? "#2E8FC4" : "#5CD0FF";
  const ey = (dy - R * 0.18) / (R * 0.52);
  if ((dx / R) ** 2 + ey * ey > 1) return null;
  return ey > 0.4 ? (Math.floor((dx + R) / 4) % 3 === 0 ? "#FFFFFF" : "#B8901C") : ey < -0.45 ? "#FFF1B0" : ey > 0.1 ? "#E2B32E" : "#FFD84A";
}
function paintSaucer(c: Ctx, dead: boolean): void {
  const at = (i: number, j: number) => blockAt((i + 0.5) * 2, (j + 0.5) * 2);
  const e = dead ? 0.4 : 1;
  for (let j = -7; j < 7; j++) {
    for (let i = -7; i < 7; i++) {
      const hex = at(i, j);
      if (!hex) continue;
      const q = dead ? mix(mix(hex, "#4A4258", 0.45), "#0A0718", hex === "#FFFFFF" ? 0.75 : 0.42) : rgb(hex);
      c.fillStyle = css(mix(q, "#3A1A08", clamp((i + 1) / 7) * 0.24));
      c.fillRect(i * 2, j * 2, 2.05, 2.05);
      if (!at(i, j - 1)) {
        c.fillStyle = `rgba(255,255,255,${0.8 * e})`;
        c.fillRect(i * 2, j * 2, 2.05, 0.55);
      }
      if (!at(i - 1, j)) {
        c.fillStyle = `rgba(255,255,255,${0.5 * e})`;
        c.fillRect(i * 2, j * 2, 0.45, 2);
      }
      if (!at(i, j + 1)) {
        c.fillStyle = "rgba(70,34,4,0.55)";
        c.fillRect(i * 2, j * 2 + 1.45, 2.05, 0.6);
      }
    }
  }
}
interface Craft {
  x: number;
  y: number;
  /** Radians, nose up below 0. */
  tilt?: number;
  shields?: number;
  dead?: boolean;
  /** The engine's light, 0 to 1, and how hard it climbs. */
  beam?: number;
  up?: number;
  ring?: boolean;
  /** Size, 1 as it flies (a finish only). */
  z?: number;
}
function saucer(ctx: Ctx, { x, y, tilt = 0, shields = 0, dead = false, beam = 1, up = 0, ring = true, z = 1 }: Craft): void {
  ctx.save();
  ctx.translate(x, y);
  if (z !== 1) ctx.scale(z, z);
  if (!dead) glow(ctx, 0, 0, 42, "#FFC24A", 0.55);
  if (beam > 0.02) {
    // The engine's light, in the saucer's own squares.
    const n = Math.round(7 + 9 * up);
    ctx.globalCompositeOperation = "lighter";
    const was = ctx.globalAlpha;
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const m = 1 + Math.round(t * 2.2);
      const ey = 10 + k * 2;
      const ex = -Math.sin(tilt) * k * 1.8;
      for (let i = -m; i < m; i++) {
        const e = 1 - Math.abs(i + 0.5) / (m + 0.6);
        ctx.fillStyle = css(e > 0.6 ? mix("#FFFFFF", "#FFC8E6", t) : mix("#FFE9A8", "#FF5FB4", t));
        ctx.globalAlpha = was * beam * (1 - t) ** 1.25 * (e > 0.6 ? 0.95 : 0.55);
        ctx.fillRect(ex + i * 2, ey, 2.05, 2.05);
      }
    }
    ctx.globalAlpha = was;
    ctx.globalCompositeOperation = "source-over";
    glow(ctx, 0, 16, 29, "#FF86DA", 0.55 * beam);
  }
  if (ring && !dead) {
    ctx.strokeStyle = "rgba(255,223,118,0.85)";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(0, 0, SHIP_R, 0, TAU);
    ctx.stroke();
  }
  const art = sheet(`hover-ufo:${dead}`, 30, 30, pixelsPerUnit(ctx), (c) => {
    c.translate(15, 15);
    paintSaucer(c, dead);
  });
  if (art) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.transform(1, Math.tan(tilt * 0.62), 0, 1, 0, 0);
    ctx.drawImage(art, -15, -15, 30, 30);
    ctx.restore();
  } else paintSaucer(ctx, dead);
  if (!dead) glow(ctx, -2, -5, 10, "#8FE8FF", 0.5);
  for (let i = 0; i < shields; i++) {
    const r = 18 + i * 3.1;
    for (const [m, a, w] of [[0, 0.95 - i * 0.16, 0.95], [Math.PI, 0.5 - i * 0.1, 0.6]] as const) neon(ctx, (c) => c.ellipse(0, 0, r, r * 0.86, tilt, m - w, m + w), SHIELD, 1.25, { a, core: m ? null : "#FFFFFF" });
  }
  ctx.restore();
}
/** The saucer as it flies, with whatever has just happened to it. */
function flying(ctx: Ctx, s: HoverRaceState): void {
  const y = px(s.y);
  const age = s.tick - s.popAt;
  const pitch = isHoverPitch(s);
  const tilt = pitch ? clamp(s.vy / 1220, -1, 1) * 0.4 : clamp(s.vy / 2304, -1, 1) * 0.3;
  if (s.boost > 0) afterburn(ctx, SHIP_X - 8, y, 120 * Math.min(1, s.boost / 30));
  else if (s.launch > 0) afterburn(ctx, SHIP_X - 8, y, 70 * Math.min(1, s.launch / 30));
  if (s.stall > 0) {
    const t = 1 - s.stall / HR_STALL_TICKS;
    for (const [dx, dy, r, w, q] of [[-9, -16, 9, 0.9, 1], [-18, -34, 13, 0.5, 2], [-24, -56, 16, 0, 3]] as const) puff(ctx, SHIP_X + dx, y + dy * (0.5 + t), r * (0.6 + 0.6 * t), 0.75 * (1 - t * 0.6), w, q);
    glow(ctx, SHIP_X, y, 80, RED, 0.7 * (1 - t));
    saucer(ctx, { x: SHIP_X, y, tilt: 0.3 * (1 - t), dead: true, beam: 0, z: SHOWN });
    crackle(ctx, SHIP_X - 14, y - 8, SHIP_X + 12, y - 1, 5 + (s.tick >> 2), "#8FE8FF", 1.2, 1 - t);
    if (age < 20) for (const [q, d, z] of [[1.95, 40, 6], [2.5, 34, 5], [1.35, 38, 5.5], [0.6, 30, 5], [3.6, 34, 5]] as const) spark(ctx, SHIP_X + Math.cos(q) * d * easeOut(age / 20), y + Math.sin(q) * d * easeOut(age / 20), z * (1 - age / 24), GOLD, 1 - age / 20);
    return;
  }
  const blink = s.ghost && !reducedMotion() && Math.floor(s.tick / 4) % 2 === 1;
  const was = ctx.globalAlpha;
  if (s.ghost) ctx.globalAlpha = was * (blink ? 0.5 : 0.92);
  const waiting = !pitch && s.tick <= HR_START_TICKS;
  if (pitch) {
    // A thin glass rim is the actual hit circle. Shield arcs outside it
    // are expendable equipment and do not make the ship larger.
    saucer(ctx, { x: SHIP_X, y, tilt, shields: s.shields, up: s.pressed ? 0.95 : 0, beam: s.pressed ? 1 : 0.2, ring: false });
    ctx.strokeStyle = css(s.ghost ? RED : s.pressed ? CYAN : GOLD, 0.9);
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(SHIP_X, y, SHIP_R, 0, TAU);
    ctx.stroke();
    if (s.ghost && age < 18) shock(ctx, SHIP_X, y, lerp(14, 39, easeOut(age / 18)), s.used && s.pop === HR_POP_SHIELD ? SHIELD : RED, 2, 1 - age / 18);
    if (s.hold) {
      const bottom = y > HR_FLOOR / 2;
      arrow(ctx, SHIP_X + 38, bottom ? HR_FLOOR - 44 : 44, bottom ? HR_RISE : HR_FALL, CYAN, 0.9, 2);
    }
  } else saucer(ctx, { x: SHIP_X, y, tilt, shields: s.shields, up: waiting ? 0.15 : clamp(-s.vy / 1664), beam: waiting ? 0.8 : 1, z: SHOWN });
  ctx.globalAlpha = was;
  if (s.pop === HR_POP_SHIELD && age < 26) shock(ctx, SHIP_X, y, lerp(18, 58, easeOut(age / 26)), SHIELD, 3, 1 - age / 26);
  if (s.pop === HR_POP_PICK && age < 26) shock(ctx, SHIP_X, y, lerp(52, 20, easeOut(age / 26)), SHIELD, 2.4, 1 - age / 26);
  if (s.pop === HR_POP_NARROW && age < 30) shock(ctx, SHIP_X, y, lerp(20, 74, easeOut(age / 30)), GOLD, 2.6, 1 - age / 30);
  if (s.pop === HR_POP_FLYING && age < 26) shock(ctx, SHIP_X, y, lerp(18, 80, easeOut(age / 26)), GREEN, 2.6, 1 - age / 26);
  if (s.pop === HR_POP_BOOST && age < 26) shock(ctx, SHIP_X, y, lerp(18, 90, easeOut(age / 26)), GOLD, 3.2, 1 - age / 26);
  if (s.pop === HR_POP_WRONG && age < 30) for (const [o, q] of [[-10, 1], [-22, 2]] as const) puff(ctx, SHIP_X + o - age * 1.6, y + 10 - age * 0.3, 7 + age * 0.25, 0.7 * (1 - age / 30), 0.3, q);
  if (s.jumped && !s.started && waiting) for (const q of [1, 2, 3]) puff(ctx, SHIP_X - 6 * q, y + 14 + q * 3, 6 + q * 2, 0.55, 0, q);
}
function afterburn(ctx: Ctx, x: number, y: number, L: number): void {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const [h, col, a, l] of [[19, "#FF5A2A", 0.42, 1], [13, "#FFB52E", 0.7, 0.86], [6.5, "#FFF7D0", 1, 0.62]] as const) {
    const g = ctx.createLinearGradient(x, 0, x - L * l, 0);
    g.addColorStop(0, css(col, a));
    g.addColorStop(0.5, css(col, a * 0.45));
    g.addColorStop(1, css(col, 0));
    ctx.fillStyle = g;
    // Stepped back in the saucer's own squares.
    const n = Math.max(1, Math.round((L * l) / 6));
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const hh = Math.max(2, Math.round((h * (1 - t * t)) / 2) * 2);
      ctx.fillRect(x - (i + 1) * 6, y - hh / 2, 6, hh);
    }
  }
  ctx.restore();
  glow(ctx, x - 10, y, 44, "#FFB52E", 0.65);
}

/* ================================ The start ================================ */

function truss(c: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, col: string): void {
  const v = x0 === x1;
  const L = v ? y1 - y0 : x1 - x0;
  c.save();
  c.translate(x0, y0);
  if (v) c.rotate(Math.PI / 2);
  const g = c.createLinearGradient(0, -w / 2, 0, w / 2);
  g.addColorStop(0, "#5C6AB0");
  g.addColorStop(0.22, "#2A3266");
  g.addColorStop(0.8, "#141838");
  g.addColorStop(1, "#3B4685");
  for (const [colour, lw, o] of [["#3C4886", 3, 3], ["#8C9BE0", 0.9, 2]] as const) {
    c.strokeStyle = colour;
    c.lineWidth = lw;
    c.beginPath();
    for (let i = 0; i + w <= L; i += w) {
      c.moveTo(i, -w / 2 + o);
      c.lineTo(i + w / 2, w / 2 - o - (o === 2 ? 2 : 0));
      c.lineTo(i + w, -w / 2 + o);
    }
    c.stroke();
  }
  for (const s of [-1, 1]) {
    c.fillStyle = g;
    c.fillRect(0, (s * w) / 2 - 3.5, L, 7);
    c.fillStyle = "rgba(210,222,255,0.75)";
    c.fillRect(0, (s * w) / 2 - 3.5, L, 1.2);
  }
  c.restore();
  neon(c, (p) => {
    p.moveTo(x0, y0);
    p.lineTo(v ? x0 : x1, v ? y1 : y0);
  }, col, 2.4);
}
function paintDeck(c: Ctx, W: number, H: number, dy: number, shipX: number): void {
  glow(c, W / 2, dy, W * 0.8, "#FF3B5C", 0.32, 0.4);
  const d = c.createLinearGradient(0, dy, 0, H);
  d.addColorStop(0, "#232A5C");
  d.addColorStop(0.12, "#12163A");
  d.addColorStop(1, "#060716");
  c.fillStyle = d;
  c.fillRect(0, dy, W, H - dy);
  c.save();
  c.beginPath();
  c.rect(0, dy, W, H - dy);
  c.clip();
  c.lineWidth = 1;
  c.strokeStyle = css("#5A6AE0", 0.34);
  c.beginPath();
  for (let i = -9; i <= 9; i++) {
    c.moveTo(W / 2 + i * 26, dy);
    c.lineTo(W / 2 + i * 92, H);
  }
  c.stroke();
  for (let k = 0; k < 9; k++) {
    const yy = dy + (H - dy) * (k / 9) ** 1.7;
    c.strokeStyle = css("#5A6AE0", 0.12 + 0.3 * (k / 9));
    c.beginPath();
    c.moveTo(0, yy);
    c.lineTo(W, yy);
    c.stroke();
  }
  // The start line, chequered, running away under the saucer's nose.
  for (let j = 0; j < 14; j++) {
    for (let i = 0; i < 3; i++) {
      const t0 = (j / 14) ** 1.6;
      const t1 = ((j + 1) / 14) ** 1.6;
      const X = (u: number, t: number) => lerp(W * 0.44, W * 0.4, t) + u * lerp(10, 34, t);
      c.fillStyle = (i + j) % 2 ? "#171238" : "#EAF0FF";
      c.globalAlpha = 0.95 - t0 * 0.45;
      c.beginPath();
      c.moveTo(X(i, t0), lerp(dy, H, t0));
      c.lineTo(X(i + 1, t0), lerp(dy, H, t0));
      c.lineTo(X(i + 1, t1), lerp(dy, H, t1));
      c.lineTo(X(i, t1), lerp(dy, H, t1));
      c.fill();
    }
  }
  c.restore();
  neon(c, (p) => {
    p.moveTo(0, dy);
    p.lineTo(W, dy);
  }, PINK, 3);
  glow(c, shipX, dy + 10, 90, "#FFC24A", 0.7, 0.3);
}
/** One lamp of the start: today's bulb in stepped edges. */
function lamp(ctx: Ctx, x: number, y: number, r: number, col: string, on: boolean): void {
  const d = r * 2 + 16;
  const art = pixelArt(`hover-lamp:${col}:${on}`, 84, 84, 2.5, (k) => {
    const R = 42;
    const b = 34;
    k.translate(R, R);
    k.fillStyle = "#0A0C20";
    k.beginPath();
    k.arc(0, 0, b + 7, 0, TAU);
    k.fill();
    const m = k.createLinearGradient(0, -R, 0, R);
    m.addColorStop(0, "#C6D2FF");
    m.addColorStop(0.4, "#4A568E");
    m.addColorStop(1, "#1C2248");
    k.strokeStyle = m;
    k.lineWidth = 4;
    k.beginPath();
    k.arc(0, 0, b + 5, 0, TAU);
    k.stroke();
    const g = k.createRadialGradient(-b * 0.3, -b * 0.35, b * 0.05, 0, 0, b);
    if (on) {
      g.addColorStop(0, "#FFFFFF");
      g.addColorStop(0.24, css(mix(col, "#FFFFFF", 0.55)));
      g.addColorStop(0.6, col);
      g.addColorStop(1, css(mix(col, "#12040A", 0.5)));
    } else {
      g.addColorStop(0, css(mix(col, "#0A0A1C", 0.6)));
      g.addColorStop(1, css(mix(col, "#0A0A1C", 0.86)));
    }
    k.fillStyle = g;
    k.beginPath();
    k.arc(0, 0, b, 0, TAU);
    k.fill();
    k.fillStyle = `rgba(255,255,255,${on ? 0.7 : 0.2})`;
    k.fillRect(-b * 0.6, -b * 0.62, b * 0.6, 5);
  });
  if (art) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(art, x - d / 2, y - d / 2, d, d);
    ctx.restore();
  }
  if (on) glow(ctx, x, y, r * 3.6, col, 0.85);
}
/** The gantry and the launch deck; they fall away in the race's first moments. */
const LAUNCH_GONE = 46;
function launch(ctx: Ctx, s: HoverRaceState, v: View): void {
  const race = s.tick - HR_START_TICKS;
  if (race >= LAUNCH_GONE) return;
  const { W, H } = v;
  const away = clamp(race / LAUNCH_GONE);
  const y = H * 0.17;
  const r = (H > 700 ? 34 : 30) * Math.min(1.4, W / 390);
  const dy = v.top + (px(s.course.items.length ? (HR_FLOOR * 256) >> 1 : s.y) + 41) * v.k;
  const ratio = pixelsPerUnit(ctx);
  const size = `${Math.round(W)}x${Math.round(H)}:${Math.round(dy)}`;
  ctx.save();
  const was = ctx.globalAlpha;
  ctx.globalAlpha = was * (1 - easeIn(away));
  const deck = sheet(`hover-deck:${size}`, W, H - dy + 200, Math.min(ratio, 2), (c) => {
    c.translate(0, 200 - dy);
    paintDeck(c, W, H, dy, v.shipX);
  });
  if (deck) ctx.drawImage(deck, 0, dy - 200 + easeIn(away) * H * 0.4, W, H - dy + 200);
  ctx.translate(-px(s.distance) * v.k, 0);
  const box = (c: Ctx) => c.roundRect(W / 2 - 3 * r - 40, y - r + 4, 6 * r + 80, 2 * r + 34, 22);
  const frame = s.jumped ? RED : PINK;
  const gantry = sheet(`hover-gantry:${size}:${frame}`, W, dy + 20, Math.min(ratio, 2), (c) => {
    for (const x of [26, W - 26]) truss(c, x, y - 10, x, dy - 2, 26, CYAN);
    truss(c, 0, y - 24, W, y - 24, 30, CYAN);
    truss(c, 0, y + 24 + r, W, y + 24 + r, 0.1, frame);
    c.fillStyle = "#0B0D26";
    c.beginPath();
    box(c);
    c.fill();
    neon(c, box, frame, 2.6);
  });
  if (gantry) ctx.drawImage(gantry, 0, 0, W, dy + 20);
  const go = race > 0;
  const lit = Math.min(HR_LIGHTS, Math.floor(s.tick / HR_LIGHT_TICKS) + 1);
  for (let i = 0; i < HR_LIGHTS; i++) lamp(ctx, W / 2 + (i - 1) * (2 * r + 24 * (r / 34)), y + 21, r, go ? GREEN : RED, go || i < lit);
  const light = go ? GREEN : RED;
  const k = go ? 1 : lit / HR_LIGHTS;
  glow(ctx, W / 2, y + 120, W * 0.8, light, 0.34 * k, 0.9);
  glow(ctx, W / 2, dy + 26, W * 0.7, light, 0.4 * k, 0.22);
  ctx.restore();
}

/* ================================ The line, the strip, the boost ================================ */

const CHEQ = 12;
/** The line, two squares across, centred where the saucer's centre crosses it. */
function chequers(ctx: Ctx, x: number, y0: number, y1: number, q = CHEQ): void {
  for (let j = 0; y0 + j * q < y1; j++) {
    const h = Math.min(q, y1 - y0 - j * q);
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = (i + j) % 2 ? "#241838" : "#FFFFFF";
      ctx.fillRect(x + (i - 1) * q, y0 + j * q, q, h + 0.3);
    }
  }
}
/** The race so far along the top of the play area: the header's strip (every race game's; the finals' rule 7). */
function strip(ctx: Ctx, W: number, p: number, u: number): void {
  const x0 = 16 * u;
  const x1 = W - 16 * u;
  const y = 14 * u;
  const x = lerp(x0, x1, clamp(p));
  ctx.fillStyle = "rgba(4,6,28,0.7)";
  ctx.beginPath();
  ctx.roundRect(x0 - 5 * u, y - 5 * u, x1 - x0 + 10 * u, 10 * u, 5 * u);
  ctx.fill();
  ctx.strokeStyle = "rgba(170,190,255,0.42)";
  ctx.lineWidth = 1;
  ctx.stroke();
  if (p > 0.004) neon(ctx, (c) => {
    c.moveTo(x0, y);
    c.lineTo(x, y);
  }, CYAN, 3 * u);
  const q = 4 * u;
  for (let j = 0; j < 4; j++) {
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = (i + j) % 2 ? "#10122E" : "#FFFFFF";
      ctx.fillRect(x1 - 12 * u + i * q, y - 8 * u + j * q, q + 0.2, q + 0.2);
    }
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(0.75 * u, 0.75 * u);
  glow(ctx, 0, 0, 26, GOLD, 0.9);
  const art = sheet("hover-ufo:false", 30, 30, pixelsPerUnit(ctx), (c) => {
    c.translate(15, 15);
    paintSaucer(c, false);
  });
  if (art) ctx.drawImage(art, -15, -15, 30, 30);
  ctx.restore();
}
/** The boost line: a quarter for each right motion, full and running with light when one is stored, draining as it burns. */
function boostLine(ctx: Ctx, v: View, value: number, o: { add?: number; from?: number | null; ready?: number; live?: boolean } = {}): void {
  const { W, H, u } = v;
  const L = Math.min(W * 0.5, 240 * u);
  const x0 = (W - L) / 2;
  const y = H - 26 * u;
  const X = (t: number) => x0 + L * t;
  ctx.fillStyle = "rgba(4,6,28,0.78)";
  ctx.beginPath();
  ctx.roundRect(x0 - 4 * u, y - 6 * u, L + 8 * u, 12 * u, 6 * u);
  ctx.fill();
  ctx.strokeStyle = "rgba(190,205,255,0.6)";
  ctx.lineWidth = 1;
  ctx.stroke();
  const add = o.add ?? 0;
  if (o.from !== undefined && o.from !== null) glow(ctx, o.from, y, 60 * u, GOLD, add ? 1 : 0, 0.6);
  if (value > 0.01) neon(ctx, (c) => {
    c.moveTo(X(0) + 2, y);
    c.lineTo(Math.max(X(0) + 3, X(value) - 2), y);
  }, GOLD, 5 * u);
  if (add > 0) {
    neon(ctx, (c) => {
      c.moveTo(X(value - 0.25), y);
      c.lineTo(X(value) - 2, y);
    }, "#FFF3C0", 7.4 * u, { bloom: 1.6 * add, a: add });
    glow(ctx, X(value), y, 48 * u, "#FFFFFF", add);
    glow(ctx, X(value - 0.125), y, 66 * u, GOLD, 0.9 * add, 0.5);
  }
  if (o.ready !== undefined) {
    // Stored: light runs along the line the way to swipe.
    glow(ctx, W / 2, y, L * 0.66, GOLD, 0.6, 0.36);
    for (let i = 0; i < 3; i++) {
      const t = reducedMotion() ? 0.3 + i * 0.2 : (o.ready + i / 3) % 1;
      bits(ctx, X(0.04 + 0.92 * t), y, 1.5 * u, ["1000", "1100", "1110", "1111", "1110", "1100", "1000"], "#FFFFFF", { a: Math.sin(Math.PI * t), edge: "#7A4A06", lit: 0.2 });
    }
  }
  if (o.live) glow(ctx, X(value), y, 34 * u, "#FFFFFF", 0.9);
}

/* ================================ The finish ================================ */

/** The signed finishes were drawn over 2.7 s; these are seconds into that. */
const FINISH_S = 2.7;
export const HOVER_FINISH_MS = 2_700;

/** Light falling past the saucer: thin streaks, each stepping in and drawing out. */
function rain(ctx: Ctx, W: number, H: number, t: number, a: number): void {
  if (a <= 0.01) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 44; i++) {
    const x = hash(i, 3) * W;
    const speed = 90 + 190 * hash(i, 5);
    const L = Math.min(H * 0.18, 6 + (30 + 90 * hash(i, 7)) * clamp(t / 1.6));
    const y = ((hash(i, 11) * (H + 160) + t * speed) % (H + 160)) - 80;
    const col = ["#59C8FF", "#FFC24A", "#FF9A7A", "#7ADFFF"][i % 4]!;
    const g = ctx.createLinearGradient(0, y - L, 0, y);
    g.addColorStop(0, css(col, 0));
    g.addColorStop(1, css(col, 0.75 * a));
    ctx.fillStyle = g;
    ctx.fillRect(x, y - L, i % 3 ? 1.6 : 2.4, L);
  }
  ctx.restore();
}
/** The fan of light the saucer climbs on, from its engine to the foot of the screen. */
function fan(ctx: Ctx, x: number, y: number, H: number, z: number, a: number): void {
  if (a <= 0.01 || y > H) return;
  const D = H + 10 - y;
  const spread = D * 0.42;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const ray = (a0: number, a1: number, b0: number, b1: number, top: string, bot: string, k0: number, k1: number) => {
    const g = ctx.createLinearGradient(0, y, 0, y + D);
    g.addColorStop(0, css(top, k0 * a));
    g.addColorStop(Math.min(0.5, 90 / D), css(mix(top, bot, 0.35), lerp(k0, k1, 0.45) * a));
    g.addColorStop(1, css(bot, k1 * a));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x + a0 * 16 * z, y);
    ctx.lineTo(x + a1 * 16 * z, y);
    ctx.lineTo(x + b1 * spread, y + D);
    ctx.lineTo(x + b0 * spread, y + D);
    ctx.fill();
  };
  ray(-1, 1, -1, 1, "#FFE24A", "#7A6A52", 0.85, 0.3);
  for (const s of [-1, 1]) {
    ray(s * 0.18, s * 0.42, s * 0.2, s * 0.46, "#E0603A", "#6A1E44", 0.34, 0.26);
    ray(s * 0.42, s * 0.56, s * 0.46, s * 0.54, "#FFD24A", "#FF8A3A", 0.85, 0.3);
    ray(s * 0.7, s * 0.8, s * 0.72, s * 0.78, "#FFE86A", "#FF9A4A", 0.7, 0.2);
  }
  const w = 6.4 * z;
  const g = ctx.createLinearGradient(0, y, 0, y + D);
  g.addColorStop(0, css("#FFFFFF", a));
  g.addColorStop(0.3, css("#FFFFFF", 0.95 * a));
  g.addColorStop(0.55, css("#E8A8E0", 0.72 * a));
  g.addColorStop(1, css("#A88AD8", 0.42 * a));
  ctx.fillStyle = g;
  ctx.fillRect(x - w, y, w * 2, D);
  ctx.restore();
  glow(ctx, x, y, 74 * z, "#FFF07A", 0.8 * a);
}

function winFinish(ctx: Ctx, s: HoverRaceState, v: View, t: number, rest: number): void {
  const { W, H, u } = v;
  const y0 = v.top + px(s.y) * v.k;
  const go = easeOut(t / 0.55);
  const lineX = lerp(v.shipX, W * 0.246, go);
  const x = lerp(v.shipX, W * 0.547, go);
  const sat = Math.min(y0, H * 0.49);
  const settle = lerp(y0, clamp(sat, H * 0.3, H * 0.52), smooth(0.1, 0.9, t));
  const climb = easeIn((t - 1.05) / 1.3) * 0.75 + clamp((t - 1.05) / 1.3) * 0.25;
  const y = lerp(settle, -40 * u, climb);
  const z = lerp(SHOWN, 2, smooth(0.3, 0.85, t)) * lerp(1, 0.84, smooth(1.6, 2.3, t));
  chequers(ctx, lineX, 36 * u, H - 54 * u, 12 * u);
  const lit = smooth(0.18, 0.6, t);
  // After the climb the light fades back to a glow and leaves the star.
  const dim = lerp(1, 0.13, smooth(2.0, FINISH_S, t + rest));
  const foot = y + 9 * v.k * z;
  fan(ctx, x, Math.max(-6, foot), H, v.k * z, lit * dim);
  rain(ctx, W, H, t + Math.min(rest, 1), smooth(0.4, 1, t) * lerp(1, 0.4, smooth(0, 1, rest)));
  for (let i = 0; i < 4; i++) {
    const age = t + rest - 0.3 - i * 0.55;
    if (age <= 0 || age > 1.15) continue;
    const born = i < 2 ? settle : lerp(settle, -40 * u, clamp(((0.3 + i * 0.55 - 1.05) / 1.3) ** 2));
    shock(ctx, x, born + 30 * u, lerp(26, 166, easeOut(age / 1.15)) * u, GOLD, 2.4 * u, 0.85 * (1 - smooth(0.35, 1.15, age)) * (1 - smooth(2.1, 2.6, t)), 0.27);
  }
  if (y > -36 * u) {
    glow(ctx, x, y, 90 * u, GOLD, 0.7 * lit);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(v.k, v.k);
    saucer(ctx, { x: 0, y: 0, z, tilt: -0.12 * (1 - go), shields: s.shields, beam: 1 - lit, ring: false });
    ctx.restore();
  }
  const star = smooth(2.05, 2.5, t);
  if (star > 0) {
    glow(ctx, x, 51 * u, 74 * u, GOLD, 0.5 * star);
    starburst(ctx, x, 51 * u, 57 * u * star, star, GOLD);
  }
}
function lossFinish(ctx: Ctx, s: HoverRaceState, v: View, t: number, rest: number): void {
  const { W, H, u } = v;
  const y0 = v.top + px(s.y) * v.k;
  const lineX = lerp(W + 40 * u, W * 0.838, easeOut(t / 0.45));
  const a = 36 * u;
  const b = H - 54 * u;
  const mid = (a + b) / 2;
  const shut = smooth(0.35, 1.3, t);
  const upper = lerp(a, mid, shut);
  const lower = lerp(b, mid, shut);
  const q = 12 * u;
  // The line's own squares, shut out from the top and the bottom.
  ctx.save();
  ctx.beginPath();
  ctx.rect(lineX - q, upper, q * 2, Math.max(0, lower - upper));
  ctx.clip();
  chequers(ctx, lineX, a, b, q);
  ctx.restore();
  const wide = 28 * u;
  for (const [p, e] of [[a, upper], [lower, b]] as const) {
    if (e - p < 1) continue;
    ctx.fillStyle = "rgba(92,24,96,0.62)";
    ctx.fillRect(lineX - wide, p, wide * 2, e - p);
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(lineX - wide, a, wide * 2, upper - a);
  ctx.rect(lineX - wide, lower, wide * 2, b - lower);
  ctx.clip();
  for (let i = 0, y = a + 16 * u; i < 33; i++, y += (b - a) / 33.4) {
    ctx.fillStyle = "rgba(255,77,190,0.3)";
    ctx.fillRect(lineX - wide, y - 1.5 * u, wide * 2, 5 * u);
    ctx.fillStyle = "#FF7AC8";
    ctx.fillRect(lineX - wide, y, wide * 2, 2 * u);
  }
  ctx.restore();
  const bar = (y: number) => neon(ctx, (c) => {
    c.moveTo(lineX - 31 * u, y);
    c.lineTo(lineX + 31 * u, y);
  }, RED, 4.6 * u, { core: "#FFE0E4", bloom: 1.3 });
  bar(upper);
  if (lower - upper > 2) bar(lower);
  const flash = smooth(0.35, 1.25, t) * (1 - smooth(0.1, 0.8, rest));
  if (flash > 0) {
    glow(ctx, lineX, mid, 110 * u, "#FF3F86", 0.5 * flash);
    starburst(ctx, lineX, mid, 97 * u * flash, flash, "#FF4F9C");
  }
  // Out of power: it tips, drifts down and leaves its last light behind.
  const x0 = v.shipX;
  const end = Math.max(y0, H * 0.856);
  // From low down its last power lifts it first, so the fall is always seen.
  const peak = Math.min(y0, H * 0.47);
  const at = (q0: number): [number, number] => {
    const f = smooth(0.4, 2.0, q0);
    return [x0 + (W * 0.482 - x0) * Math.min(1, f * 1.6), lerp(lerp(y0, peak, smooth(0, 0.5, q0)), end, f * f)];
  };
  const [x, y] = at(t);
  const beam = smooth(0.75, 1.3, t);
  if (beam > 0 && y - peak > 4) {
    const g = ctx.createLinearGradient(0, peak, 0, y);
    g.addColorStop(0, css("#4AA8FF", 0.95 * beam));
    g.addColorStop(1, css("#2A5AA8", 0.35 * beam));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - 6 * u, peak);
    ctx.lineTo(x + 6 * u, peak);
    ctx.lineTo(x + 12 * u, y);
    ctx.lineTo(x - 12 * u, y);
    ctx.fill();
  }
  for (let i = 0; i < 9; i++) {
    const born = 0.42 + i * 0.13;
    const age = t + rest - born;
    if (age <= 0) continue;
    const [rx, ry] = at(born + 0.1);
    neon(ctx, (c) => c.ellipse(rx, ry + 14 * u, (9 + i * 3.4) * u, (4.5 + i * 1.1) * u, 0, 0, TAU), "#4AC8FF", 1.8 * u, { a: 0.62 * (1 - smooth(0.4, 1.3, age)), core: null, bloom: 0.6 });
  }
  const off = smooth(0.35, 0.8, t);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(v.k, v.k);
  if (off > 0.5) glow(ctx, 0, 0, 34, "#FFC24A", 0.3);
  saucer(ctx, { x: 0, y: 0, z: lerp(SHOWN, 1.5, off), tilt: lerp(clamp(s.vy / 2304, -1, 1) * 0.3, 0.55, smooth(0.5, 1.4, t)), beam: 1 - off, ring: false });
  ctx.restore();
}

/* ================================ The frame ================================ */

/** Keep the race clock in the margin. The split stays with the gate just
 * cleared and fades before it could cover the next opening. */
function pitchSplit(ctx: Ctx, s: HoverPitchState, v: View): void {
  const { k, x0, top, shipX } = v;
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "800 14px Archivo, system-ui, sans-serif";
  ctx.fillStyle = "rgba(4,6,28,0.86)";
  const x = x0 + 33;
  const y = 16;
  ctx.beginPath();
  ctx.roundRect(x - 28, y - 12, 56, 24, 12);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.fillText(`${(s.tick / 60).toFixed(1)} s`, x, y);
  const age = s.tick - s.splitAt;
  if (s.splitAt >= 0 && age < 44) {
    const ay = top + px(s.y) * k;
    const py = ay + (ay < 92 ? 1 : -1) * (reducedMotion() ? 46 : 36 + 16 * easeOut(age / 44));
    const px0 = shipX - 32 * k;
    ctx.globalAlpha = 1 - smooth(26, 44, age);
    ctx.fillStyle = "rgba(4,6,28,0.86)";
    ctx.beginPath();
    ctx.roundRect(px0 - 29, py - 12, 58, 24, 12);
    ctx.fill();
    ctx.fillStyle = s.lastCost ? s.lastCost === 1 ? "#FFFFFF" : ORANGE : GOLD;
    ctx.fillText(s.lastCost ? `+${(s.lastCost * HP_SPLIT / 60).toFixed(1)} s` : "Fast", px0, py);
  }
  ctx.restore();
}

/** In live pitch races the arena's static layer already owns the sky.
 * Keep a few close stars in flight. The replay and intro have no such
 * layer, so they paint their own full background. */
function pitchForeground(ctx: Ctx, v: View, distance: number): void {
  const { W, H, k } = v;
  ctx.clearRect(0, 0, W, H);
  if (reducedMotion() || arcadeReducedEffects()) return;
  ctx.fillStyle = "rgba(206,230,255,0.74)";
  const drift = Math.round(distance * k * 0.11);
  for (let i = 1; i <= 32; i++) {
    const x = W - ((i * 317 + i * i * 53 + drift) % W);
    const y = (i * 727 + i * i * 41) % H;
    const n = i % 6 ? 1 : 2;
    ctx.fillRect(x, y, n, n);
  }
}

export function drawHoverRace(ctx: Ctx, s: HoverRaceState, size: FootSize & { skyBehind?: boolean }): void {
  const v = viewOf(s, { width: size.width, height: size.height + (size.foot ?? 0) });
  const { W, H, k } = v;
  const end = endClock("hover", s.ended !== 0, FINISH_S);
  const t = end?.t ?? 0;
  if (isHoverPitch(s)) sidePanel(size, () => [["FAST EXITS", s.clean, "main"], ["SHIELDS", s.shields]]);
  else sidePanel(size, () => [["SPEED", `${Math.round((100 * (s.stall > 0 ? 0 : hoverRaceSpeed(s))) / HR_BASE_SPEED)}%`, "main"], ["SHIELDS", s.shields]]);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.clip();
  if (size.skyBehind && isHoverPitch(s)) pitchForeground(ctx, v, px(s.distance));
  else space(ctx, W, H, px(s.distance), v.u);

  if (!isHoverPitch(s)) launch(ctx, s, v);
  // The course, in world px.
  const left = SHIP_X - (v.shipX - v.x0) / k;
  const right = left + v.w / k;
  // End gates at the actual rails. Below the lower rail only the
  // stationary backdrop continues through the bottom safety margin.
  const y0 = isHoverPitch(s) ? 0 : -v.top / k - 4;
  const y1 = isHoverPitch(s) ? HR_FLOOR : (H - v.top) / k + 4;
  const race = isHoverPitch(s) ? s.tick : s.tick - HR_START_TICKS;
  const fade = end ? 1 - smooth(0, 0.45, t) : 1;
  ctx.save();
  if (v.w < W - 1) {
    ctx.beginPath();
    ctx.rect(v.x0, 0, v.w, H);
    ctx.clip();
  }
  ctx.translate(v.shipX, v.top);
  ctx.scale(k, k);
  ctx.translate(-SHIP_X, 0);
  if (fade > 0.01) {
    ctx.globalAlpha = fade;
    currents(ctx, s, y0, y1, right, left);
    if (isHoverPitch(s)) {
      ctx.fillStyle = "rgba(147,186,255,0.26)";
      ctx.fillRect(left, 0, right - left, 1);
      ctx.fillRect(left, HR_FLOOR - 1, right - left, 1);
    }
    // The flight's own ceiling and floor, lit only as the saucer nears them.
    for (const y of [0, HR_FLOOR]) {
      const near = clamp(1 - (Math.abs(px(s.y) - y) - SHIP_R) / 110) * clamp(race / LAUNCH_GONE);
      if (near < 0.02) continue;
      neon(ctx, (c) => {
        c.moveTo(left, y);
        c.lineTo(right, y);
      }, FORK, 1.6, { a: fade * 0.9 * near, core: near > 0.4 ? "#FFFFFF" : null });
    }
    s.course.items.forEach((it, i) => drawItem(ctx, s, it, i, y0, y1, right, left));
    ctx.globalAlpha = 1;
  }
  const line = px(s.course.len - s.distance) + SHIP_X;
  if (!end && line < right + 20) {
    glow(ctx, line, HR_FLOOR / 2, 330, "#FFFFFF", 0.14);
    chequers(ctx, line, 2, HR_FLOOR - 2);
  }
  if (!end) {
    const ghosts = courseGhostsNow();
    for (const g of ghosts.length ? nearestCourseGhosts(ghosts, s.distance, s.y) : []) {
      const gx = SHIP_X + px(g.gx - s.distance);
      const gy = px(g.gy);
      drawGhostFigure(ctx, g, { x: gx - SHIP_R, y: gy - SHIP_R, w: SHIP_R * 2, h: SHIP_R * 2 }, (c) => paintGhost(c, gx, gy), HR_WORLD_W);
    }
    flying(ctx, s);
  }
  ctx.restore();

  if (v.w < W - 1) {
    // A screen wider than any phone: the course keeps a phone's view, and the sky either side stands back from it.
    for (const [x, w] of [[0, v.x0], [v.x0 + v.w, v.x0]] as const) {
      ctx.fillStyle = "rgba(2,2,12,0.62)";
      ctx.fillRect(x, 0, w, H);
    }
    ctx.fillStyle = css(FORK, 0.5);
    ctx.fillRect(v.x0 - 1, 0, 1, H);
    ctx.fillRect(v.x0 + v.w, 0, 1, H);
  }

  if (end) (end.won ? winFinish : lossFinish)(ctx, s, v, t, end.rest);

  if (!size.strip) {
    if (isHoverPitch(s) && !end) {
      ctx.save();
      ctx.translate(v.x0 + 64, 16 - 14 * v.u);
      strip(ctx, v.w - 64, s.distance / s.course.len, v.u);
      ctx.restore();
    } else strip(ctx, W, s.distance / s.course.len, v.u);
  }
  const age = s.tick - s.popAt;
  const got = (s.pop === HR_POP_RIGHT || s.pop === HR_POP_STORED) && age < 40;
  const share = s.boost > 0 ? s.boost / HR_BOOST_TICKS : s.stored ? 1 : s.charge / HR_CHARGE_FULL;
  const drain = end?.won ? 1 - smooth(0, 0.5, t) : 1;
  // A win leaves the line its signed stub of gold.
  if (isHoverPitch(s)) {
    if (!end && !size.strip) pitchSplit(ctx, s, v);
  } else boostLine(ctx, v, end?.won ? Math.max(0.035, share * drain) : share * drain, {
    ...(got && !end && share > 0 ? { add: 1 - easeIn(age / 40), from: v.shipX - (age * HR_BASE_SPEED * k) / 256 } : {}),
    ...(s.stored && s.boost <= 0 && !s.ended ? { ready: (s.tick % 54) / 54 } : {}),
    live: s.boost > 0 && !end,
  });
  if (end) banked(ctx, W, H, end, H * 0.163);
  ctx.restore();
}
function paintGhost(c: Ctx, x: number, y: number): void {
  c.save();
  c.translate(x, y);
  paintSaucer(c, false);
  c.restore();
}

export function hoverRaceArtGame(level?: Level | null): ArcadeGame<HoverRaceState, ArcadeInputEvent | null> {
  return { ...hoverRaceGameFor(level), draw: drawHoverRace };
}
