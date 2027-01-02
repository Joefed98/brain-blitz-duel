/**
 * Hover's look for hoverRev 17 (docs/arcade-standard/hover.md "hoverRev 17"; the drawings in
 * docs/design/mockups-dec-2026/races/hover): today's violet space, pixel saucer, glowing bricks, lights and finishes
 * (hoverRace.renderer.ts, shared, not changed), over a course that uses the whole height. No words.
 *
 * Every wall, the saucer and the line are drawn on the sim's own rectangles (world px); light around them is light only.
 * The view: the whole height of the flight is always on screen, and the right edge is HK_AHEAD px ahead of the saucer on every
 * phone, so nobody sees further than another. Display only: it reads the state and never writes to it. The trail and the
 * camera's small give are the renderer's own memory of the last few frames.
 */
import type { Level } from "@/lib/levels/levels";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { reducedMotion } from "./art.renderer";
import { courseGhostsNow, drawGhostEdge, drawGhostFigure, drawGhostPath, drawGhostTag, nearestCourseGhosts, type CourseGhostView } from "./courseGhosts.renderer";
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import { afterburn, chequers, FINISH_S, HOVER_FINISH_MS, hoverRaceFill, launch, LAUNCH_GONE, lossFinish, paintGhost, saucer, SHOWN, space, strip, winFinish, type View } from "./hoverRace.renderer";
import {
  hkNear, hkWrap, hoverSkimGameFor, HK_AHEAD, HK_CHAIN_TICKS, HK_COURSE_START_X, HK_FLAT, HK_GAIN_MAX, HK_HIGH, HK_HOLD, HK_POP_BRUSH, HK_POP_CRASH, HK_POP_FLYING, HK_POP_POWER, HK_POP_ROLL,
  HK_POP_SCRAPE, HK_POP_SKIP, HK_SHIP_R, HK_START_TICKS, type HoverSkimState,
} from "./hoverSkim";
import type { HkSolid } from "./hoverSkimCourse";
import { banked, endClock } from "./retroEnd.renderer";
import { sidePanel, type FootSize } from "./retroFoot.renderer";
import { clamp, crackle, css, easeOut, glow, hash, lerp, mix, neon, pixelsPerUnit, puff, sheet, shock, smooth, spark, TAU, type Ctx } from "./retroGlow.renderer";

export { HOVER_FINISH_MS, hoverRaceFill as hoverSkimFill };

const px = (v: number) => v / 256;
const HUES = ["#FF4DFF", "#FF9A3C", "#3DFFE0"] as const;
const GOLD = "#FFD84A";
const RED = "#FF2E4E";
const GREEN = "#4BFF7A";
const ICE = "#8FE8FF";
const INK = "#05020F";
const R = px(HK_SHIP_R);
/** Room for the race's strip along the top, and under the floor (screen px). */
const HEAD = 24;
const FOOT = 5;
/** The most of the course shown behind the saucer (px); a wide screen is dark beyond. */
const BEHIND = 250;

/* ================================ The view ================================ */

/** What the last frames looked like: for the trail and the camera's give only. */
const seen = { tick: -1, seed: 0 as unknown, push: 0, trail: [] as { x: number; y: number; g: number; t: number }[] };
function remember(s: HoverSkimState): void {
  const gap = s.tick - seen.tick;
  if (seen.seed !== s.course || gap < 0 || gap > 20) {
    seen.trail.length = 0;
    seen.push = s.gain / HK_GAIN_MAX;
    seen.seed = s.course;
  }
  if (gap !== 0) {
    seen.push = lerp(s.gain / HK_GAIN_MAX, seen.push, Math.pow(0.93, clamp(gap, 0, 20)));
    if (s.hold > 0) seen.trail.length = 0;
    else seen.trail.push({ x: px(s.x), y: px(s.y), g: s.gain / HK_GAIN_MAX, t: s.tick });
    while (seen.trail.length && s.tick - seen.trail[0]!.t > 48) seen.trail.shift();
  }
  seen.tick = s.tick;
}
export function hoverSkimView({ width: W, height: H }: CanvasSize): View {
  const top = HEAD;
  const k = (H - top - FOOT) / HK_HIGH;
  const ahead = HK_AHEAD * k;
  const w = Math.min(W, ahead + BEHIND * k);
  const x0 = (W - w) / 2;
  return { W, H, k, x0, w, shipX: x0 + w - ahead, top, u: Math.min(W, H * 0.62) / 390 };
}

/* ================================ Bricks ================================ */

const TILE_W = 240;
const TILE_H = 120;
/** One stretch of today's brickwork: courses 12 deep, joints 40 apart, laid over and over from a block's own corner. */
function bricks(ratio: number, col: string) {
  return sheet(`hover17-bricks:${col}`, TILE_W + 12, TILE_H + 12, ratio, (c) => {
    for (let i = 0; i < 11; i++) {
      const t = i * 12;
      const m = mix(col, INK, i % 2 ? 0.46 : 0.32);
      c.fillStyle = css(mix(col, INK, 0.86));
      c.fillRect(0, t, TILE_W + 12, 12);
      const g = c.createLinearGradient(0, t, 0, t + 11);
      g.addColorStop(0, css(mix(m, "#FFFFFF", 0.08)));
      g.addColorStop(0.3, css(m));
      g.addColorStop(1, css(mix(m, INK, 0.34)));
      c.fillStyle = g;
      c.fillRect(0, t, TILE_W + 12, 10.6);
      c.fillStyle = "rgba(255,255,255,0.4)";
      c.fillRect(0, t + 1.4, TILE_W + 12, 1);
      c.fillStyle = css(INK, 0.55);
      for (let x = i % 2 ? 20 : 40; x < TILE_W + 12; x += 40) c.fillRect(x - 0.6, t + 3, 1.2, 7.4);
    }
  });
}
/** The bright lip of a lit face, a thin slice drawn out along it. */
function lip(ratio: number, col: string) {
  return sheet(`hover17-lip:${col}`, 8, 12, ratio, (c) => {
    c.fillStyle = "rgba(4,1,16,0.6)";
    c.fillRect(0, 7, 8, 2.6);
    const g = c.createLinearGradient(0, 0, 0, 8);
    g.addColorStop(0, css(mix(col, "#FFFFFF", 0.72)));
    g.addColorStop(0.45, css(mix(col, "#FFFFFF", 0.3)));
    g.addColorStop(1, css(mix(col, INK, 0.4)));
    c.fillStyle = g;
    c.fillRect(0, 0, 8, 7.4);
    c.fillStyle = "#FFF1FF";
    c.fillRect(0, 0, 8, 2.4);
  });
}
/** The light round a block, in nine parts so that a long one costs no more than a short one, and never adds up to white. */
const HALO = 60;
const MID = 8;
function halo(col: string) {
  return sheet(`hover17-halo:${col}`, HALO * 2 + MID, HALO * 2 + MID, 0.5, (c, w) => {
    const im = c.createImageData(Math.round(w / 2), Math.round(w / 2));
    const n = im.width;
    const [r, g, b] = mix(col, "#FFFFFF", 0.06);
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const out = (v: number) => Math.max(0, HALO - v, v - HALO - MID);
        const d = Math.hypot(out((i + 0.5) * 2), out((j + 0.5) * 2)) / HALO;
        const a = d >= 1 ? 0 : 0.62 * (1 - d) ** 2.4 + 0.3 * Math.exp(-((d * 5) ** 2));
        const k = (j * n + i) * 4;
        im.data[k] = r;
        im.data[k + 1] = g;
        im.data[k + 2] = b;
        im.data[k + 3] = Math.round(255 * a);
      }
    }
    c.putImageData(im, 0, 0);
  });
}
function block(ctx: Ctx, q: HkSolid, left: number, right: number, low: number, hot: number): void {
  const col = HUES[q.hue]!;
  const ratio = pixelsPerUnit(ctx);
  // Only what is on the screen is drawn; the joints stay where they are.
  const x0 = Math.max(q.x, left - 70);
  const x1 = Math.min(q.x + q.w, right + 70);
  const y0 = Math.max(q.y, -70);
  const y1 = Math.min(q.y + q.h, low + 70);
  if (x1 <= x0 || y1 <= y0) return;
  const light = arcadeReducedEffects() ? null : halo(col);
  if (light) {
    const f = light.width / (HALO * 2 + MID);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const xs = [[0, HALO, x0 - HALO, HALO], [HALO, MID, x0, x1 - x0], [HALO + MID, HALO, x1, HALO]] as const;
    const ys = [[0, HALO, y0 - HALO, HALO], [HALO, MID, y0, y1 - y0], [HALO + MID, HALO, y1, HALO]] as const;
    xs.forEach(([sx, sw, dx, dw], i) => ys.forEach(([sy, sh, dy, dh], j) => {
      if (i === 1 && j === 1) return;
      const face = j === 0 ? q.lit & 1 : j === 2 ? q.lit & 2 : 0;
      ctx.globalAlpha = i === 1 && j !== 1 && !face ? 0.35 : 0.9;
      ctx.drawImage(light, sx * f, sy * f, sw * f, sh * f, dx, dy, dw, dh);
    }));
    ctx.restore();
  }
  const wall = bricks(ratio, col);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, x1 - x0, y1 - y0);
  ctx.clip();
  // Hung from its underside when that is the lit face, so the courses always start at the lip.
  const up = q.lit === 2;
  const from = up ? q.y + q.h : q.y;
  if (wall) {
    const i0 = Math.floor((x0 - q.x) / TILE_W);
    for (let x = q.x + i0 * TILE_W; x < x1; x += TILE_W) {
      if (up) for (let y = from - TILE_H; y + TILE_H > y0; y -= TILE_H) ctx.drawImage(wall, x, y - 12, TILE_W + 12, TILE_H + 12);
      else for (let y = from + Math.floor((y0 - from) / TILE_H) * TILE_H; y < y1; y += TILE_H) ctx.drawImage(wall, x, y, TILE_W + 12, TILE_H + 12);
    }
  } else {
    ctx.fillStyle = css(mix(col, INK, 0.4));
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  }
  // Darker away from the light.
  const g = ctx.createLinearGradient(0, from, 0, from + (up ? -330 : 330));
  g.addColorStop(0, css(INK, 0));
  g.addColorStop(1, css(INK, q.lit === 3 ? 0.1 : 0.46));
  ctx.fillStyle = g;
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  // A lit near side and a shaded far one.
  const a = q.x;
  const b = q.x + q.w;
  ctx.fillStyle = "rgba(255,255,255,0.4)";
  ctx.fillRect(a + 1.6, y0, 1, y1 - y0);
  ctx.fillStyle = "rgba(255,255,255,0.3)";
  ctx.fillRect(a + 4, y0, 4, y1 - y0);
  ctx.fillStyle = "rgba(10,0,38,0.36)";
  ctx.fillRect(b - 9, y0, 9, y1 - y0);
  ctx.fillStyle = css(mix(col, "#FFFFFF", 0.25), 0.95);
  ctx.fillRect(a, y0, 1.5, y1 - y0);
  ctx.fillRect(b - 1.5, y0, 1.5, y1 - y0);
  const edge = lip(ratio, col);
  for (const [bit, y, s] of [[1, q.y, 1], [2, q.y + q.h, -1]] as const) {
    if (!(q.lit & bit) || y < y0 - 1 || y > y1 + 1) continue;
    ctx.save();
    ctx.translate(0, y);
    ctx.scale(1, s);
    if (edge) ctx.drawImage(edge, x0, 0, x1 - x0, 12);
    if (hot) {
      ctx.fillStyle = `rgba(255,255,255,${0.6 * hot})`;
      ctx.fillRect(x0, 0, x1 - x0, 7.4);
    }
    ctx.restore();
  }
  ctx.restore();
  // The lamps of a narrow opening.
  if (q.w <= 60 && !arcadeReducedEffects()) for (const [bit, y] of [[1, q.y], [2, q.y + q.h]] as const) if (q.lit & bit && y > -20 && y < low + 20) {
    glow(ctx, q.x + q.w / 2, y, 44, "#FFFFFF", 0.42, 0.42);
    glow(ctx, q.x + q.w / 2, y, 70, col, 0.55, 0.62);
  }
}

/* ================================ The saucer ================================ */

/** One engine's flame, in the saucer's own squares, as long as the engine is up. */
function flame(ctx: Ctx, dx: number, on: number, tick: number): void {
  if (on < 0.06) return;
  const n = Math.max(2, Math.round((8 + 2.2 * Math.sin(tick * 1.7 + dx)) * on));
  ctx.globalCompositeOperation = "lighter";
  for (let j = 0; j < n; j++) {
    const t = j / n;
    const m = 3.4 * (1 - t) + 1;
    ctx.fillStyle = `rgba(255,${Math.round(240 - 130 * t)},${Math.round(190 + 30 * t)},${(0.95 * (1 - t) * Math.min(1, 0.4 + on)).toFixed(3)})`;
    ctx.fillRect(dx - m, 8 + j * 3, m * 2, 3.1);
  }
  ctx.globalCompositeOperation = "source-over";
  glow(ctx, dx, 15, 24, "#FF86DA", 0.75 * on);
}
/** How much it is squashed against the face it has just left, and stretched after (never past the art's 2 px). */
function give(age: number): number {
  if (age < 0 || age > 14 || reducedMotion()) return 0;
  return age < 3 ? 0.34 * (1 - age / 6) : 0.17 * Math.cos((age - 3) * 0.75) * (1 - (age - 3) / 11);
}
function ship(ctx: Ctx, s: HoverSkimState): void {
  const x = px(s.x);
  const y = px(s.y);
  const a = (hkWrap(s.a) / 65_536) * TAU;
  const age = s.tick - s.popAt;
  const g = s.gain / HK_GAIN_MAX;
  if (s.hold > 0) {
    const all = HK_HOLD[Math.min(HK_HOLD.length - 1, s.crashes - 1)]!;
    const t = 1 - s.hold / all;
    const dead = t < 0.55;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    saucer(ctx, { x: 0, y: 0, dead, beam: dead ? 0 : 0.7, z: SHOWN });
    ctx.restore();
    if (dead) crackle(ctx, x - 14, y - 8, x + 12, y - 1, 5 + (s.tick >> 2), ICE, 1.2, 1 - t);
    return;
  }
  if (s.gain > 14_000) afterburn(ctx, x - 8, y, 18 + 130 * g);
  // Turning over: the ring it draws in the air.
  const spin = Math.abs(s.w) / 256 / 1_300;
  if (spin > 0.35 && !reducedMotion()) {
    const k = clamp((spin - 0.35) * 2);
    for (const o of [0, Math.PI]) neon(ctx, (c) => c.arc(x, y, R + 7, a + o - Math.sign(s.w) * 1.5, a + o, s.w < 0), GOLD, 2, { a: 0.75 * k, core: null });
  }
  const safe = s.safe > 0 && !reducedMotion() && Math.floor(s.tick / 5) % 2 === 1;
  const was = ctx.globalAlpha;
  if (s.safe > 0) ctx.globalAlpha = was * (safe ? 0.5 : 0.92);
  ctx.save();
  ctx.translate(x, y);
  const hit = s.pop === HK_POP_SKIP || s.pop === HK_POP_POWER || s.pop === HK_POP_BRUSH;
  const q = hit ? give(age) : 0;
  if (q) {
    // Squashed from the side it touched.
    const by = s.popSide * R;
    ctx.translate(0, by);
    ctx.scale(Math.min(1.12, 1 + q * 0.35), Math.min(1.08, 1 - q));
    ctx.translate(0, -by);
  }
  ctx.rotate(a);
  const waiting = s.tick <= HK_START_TICKS && !s.act;
  flame(ctx, -7, s.left / 256, s.tick);
  flame(ctx, 7, s.right / 256, s.tick);
  saucer(ctx, { x: 0, y: 0, beam: waiting ? 0.5 : 0, up: 0.1, z: SHOWN });
  ctx.restore();
  ctx.globalAlpha = was;
}
/** A live rival's ship, engines and roll as they are, washed and ringed in their own colour; never over the player's. */
function rival(ctx: Ctx, g: CourseGhostView, x: number, y: number, k: number): void {
  const named = { ...g, name: "" };
  drawGhostFigure(ctx, named, { x: x - 40, y: y - 40, w: 80, h: 80 }, (c) => ship(c, g.run as HoverSkimState), Infinity, k);
  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = g.colour;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, R + 1, 0, TAU);
  ctx.stroke();
  ctx.restore();
  drawGhostTag(ctx, g, { x: x - 15, y: y - 16, w: 30, h: 32 }, Infinity, k);
}
/** Where it would touch next: a patch of light on the face under it, blue while it is flat enough to skip, orange while it is not. */
function landing(ctx: Ctx, s: HoverSkimState): void {
  if (s.hold > 0 || s.tick <= HK_START_TICKS) return;
  const y = px(s.y);
  // Where it will be by the time it is down.
  const x = px(s.x);
  let at = Infinity;
  let face: HkSolid | null = null;
  for (const q of hkNear(s.course, s.x)) if (q.lit & 1 && x > q.x - 6 && x < q.x + q.w + 6 && q.y >= y && q.y < at) {
    at = q.y;
    face = q;
  }
  const d = at - y - R;
  if (!face || d > 150) return;
  const near = 1 - d / 150;
  const flat = Math.abs(hkWrap(s.a)) <= HK_FLAT;
  const w = lerp(34, 15, near);
  const a0 = Math.max(face.x, x - w);
  const a1 = Math.min(face.x + face.w, x + w);
  ctx.fillStyle = css(flat ? ICE : "#FF7A3A", 0.35 + 0.65 * near);
  ctx.fillRect(a0, at, a1 - a0, 3.2);
  glow(ctx, x, at, w * 1.7, flat ? ICE : "#FF7A3A", 0.75 * near, 0.4);
}

/* ================================ What has just happened ================================ */

/** The place in the chain, 0 to 1. */
const heat = (s: HoverSkimState) => clamp((Math.min(5, s.chain) - 1) / 4);
function happened(ctx: Ctx, s: HoverSkimState): void {
  const age = s.tick - s.popAt;
  const x = px(s.popX);
  const y = px(s.popY);
  const still = reducedMotion();
  if (s.pop === HK_POP_SKIP || s.pop === HK_POP_POWER || s.pop === HK_POP_BRUSH) {
    const life = 36;
    if (age >= life) return;
    // A stone on water: rings that open flat along the face, a splash of light thrown forward, a flash where it struck.
    const power = s.pop === HK_POP_POWER;
    const big = power ? 1.7 : s.pop === HK_POP_BRUSH ? 0.45 : 1 + 0.35 * heat(s);
    const col = power ? GOLD : css(mix(ICE, "#FFF3C0", heat(s)));
    const n = s.popSide;
    const f = y + n * R;
    const t = age / life;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineWidth = 3;
    for (let i = 0; i < (power ? 4 : 3); i++) {
      const q = age - i * 5;
      if (q < 0) continue;
      const open = still ? 0.5 : easeOut(q / (life - i * 5));
      ctx.beginPath();
      ctx.ellipse(x, f - n * 2, (14 + open * 88) * big, (3 + open * 12) * big, 0, 0, TAU);
      ctx.globalAlpha = (1 - clamp(q / (life - i * 5))) * 0.95;
      ctx.strokeStyle = col;
      ctx.stroke();
    }
    ctx.restore();
    if (age < 7) glow(ctx, x, f, 58 * big, "#FFFFFF", 1 - age / 7, 0.55);
    glow(ctx, x, f, 84 * big, col, 0.85 * (1 - t), 0.5);
    if (!still && s.pop !== HK_POP_BRUSH) {
      const m = arcadeReducedEffects() ? 6 : Math.round(12 * big);
      for (let i = 0; i < m; i++) {
        const v = 70 + 190 * hash(i, s.popAt & 255);
        const up = 60 + 170 * hash(i, 7 + (s.popAt & 255));
        const b = age / 60;
        spark(ctx, x + (i % 4 ? v : -v * 0.6) * b * 1.5, f - n * Math.max(0, up * b * 1.6 - 260 * b * b), (3 + 3 * hash(i, 3)) * (1 - t), col, 1 - t);
      }
    }
  } else if (s.pop === HK_POP_ROLL) {
    if (age >= 34) return;
    // Round it comes: the ring bursts off it and it is thrown on.
    const sx = px(s.x);
    const sy = px(s.y);
    const t = age / 34;
    shock(ctx, sx - age * 1.2, sy, lerp(16, 74, easeOut(t)), GOLD, 4 * (1 - t) + 1, 1 - t);
    if (age > 5) shock(ctx, sx - age * 1.2, sy, lerp(12, 48, easeOut((age - 5) / 29)), "#FFFFFF", 2.4, 0.8 * (1 - t));
    glow(ctx, sx, sy, 90, GOLD, 0.85 * (1 - t));
    if (!still) for (let i = 0; i < 8; i++) {
      const yy = sy + (hash(i, s.popAt & 255) - 0.5) * 54;
      const L = (60 + 90 * hash(i, 5)) * (1 - t);
      ctx.fillStyle = `rgba(255,232,150,${(0.75 * (1 - t)).toFixed(3)})`;
      ctx.fillRect(sx - 18 - age * (2 + 3 * hash(i, 9)) - L, yy, L, 1.8);
    }
  } else if (s.pop === HK_POP_SCRAPE) {
    if (age >= 34) return;
    const t = age / 34;
    const f = y + s.popSide * R;
    glow(ctx, x, f, 70, "#FF5A4A", 0.85 * (1 - t), 0.6);
    for (const q of [1, 2, 3]) puff(ctx, x + q * 13 + age * 0.8, f - s.popSide * (q * 4 + age * 0.4), 6 + q * 2 + age * 0.15, 0.65 * (1 - t), 0.35, q);
    if (!still) for (let i = 0; i < 9; i++) spark(ctx, x + (i * 13 - 20) * t * 1.6, f - s.popSide * (12 + 30 * hash(i, 2)) * Math.sin(t * 3), 4 * (1 - t), "#FF8A4A", 1 - t);
  } else if (s.pop === HK_POP_CRASH) {
    if (age >= 60) return;
    const p = clamp(age / 30);
    const t = age / 60;
    glow(ctx, x, y, 96, RED, 0.85 * (1 - p));
    if (age < 5) glow(ctx, x, y, 60, "#FFFFFF", 1 - age / 5);
    for (const [dx, dy, r, w, q] of [[-9, -10, 9, 0.9, 1], [-18, -28, 13, 0.5, 2], [-24, -50, 16, 0, 3], [8, -20, 11, 0.6, 4]] as const) puff(ctx, x + dx, y + dy * (0.4 + t), r * (0.6 + 0.8 * t), 0.8 * (1 - t), w, q);
    for (const [q, d, z] of [[1.95, 66, 7], [2.5, 56, 6], [1.35, 60, 6], [0.6, 48, 6], [3.6, 54, 6], [4.4, 44, 5], [5.3, 50, 5]] as const) spark(ctx, x + Math.cos(q) * d * easeOut(p), y + Math.sin(q) * d * easeOut(p) + 20 * p * p, z * (1 - p), GOLD, 1 - p);
  } else if (s.pop === HK_POP_FLYING && age < 26) shock(ctx, px(s.x), px(s.y), lerp(18, 80, easeOut(age / 26)), GREEN, 2.6, 1 - age / 26);
}
/** The way it has come: one thin light, brighter the faster it goes. */
function trail(ctx: Ctx, tick: number): void {
  const p = seen.trail;
  if (p.length < 2) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 1; i < p.length; i++) {
    const t = 1 - (tick - p[i]!.t) / 48;
    ctx.strokeStyle = css(mix("#FF86DA", GOLD, p[i]!.g * 0.7), 0.6 * t * (0.3 + 0.7 * p[i]!.g));
    ctx.lineWidth = 5 * t + 1;
    ctx.beginPath();
    ctx.moveTo(p[i - 1]!.x - 6, p[i - 1]!.y);
    ctx.lineTo(p[i]!.x - 6, p[i]!.y);
    ctx.stroke();
  }
  ctx.restore();
}
/** Air rushing past: streaks that lengthen with the momentum. */
function rush(ctx: Ctx, s: HoverSkimState, left: number, right: number): void {
  const g = seen.push;
  if (g < 0.22 || reducedMotion() || arcadeReducedEffects()) return;
  const w = right - left + 200;
  for (let i = 0; i < 13; i++) {
    const x = right + 60 - ((px(s.x) * (0.5 + 0.7 * hash(i, 4)) + hash(i, 1) * w) % w);
    const L = 40 + 190 * g * hash(i, 6);
    ctx.fillStyle = `rgba(214,226,255,${(0.26 * (g - 0.22) * (0.4 + 0.6 * hash(i, 8))).toFixed(3)})`;
    ctx.fillRect(x, 20 + hash(i, 2) * (HK_HIGH - 60), L, 1.8);
  }
}

/* ================================ The frame ================================ */

export function drawHoverSkim(ctx: Ctx, s: HoverSkimState, size: FootSize): void {
  const H = size.height + (size.foot ?? 0);
  const v = hoverSkimView({ width: size.width, height: H });
  const { W, k } = v;
  const end = endClock("hover", s.ended !== 0, FINISH_S);
  const finishAge = end?.t ?? 0;
  const lead = end?.won ? 0.14 : s.x / 256 >= 0.9 * s.course.len ? -0.2 : 0;
  const t = finishAge > 0 && finishAge < FINISH_S ? finishAge + lead * Math.sin(Math.PI * finishAge / FINISH_S) : finishAge;
  remember(s);
  sidePanel(size, () => [["SPEED", `${s.hold > 0 ? 0 : Math.round((100 * s.vx) / s.base)}%`, "main"], ["CHAIN", s.tick - s.chainAt <= HK_CHAIN_TICKS ? s.chain : 0]]);
  // The camera: it gives a little as the momentum comes, and knocks with a skip or a crash.
  const age = s.tick - s.popAt;
  let jolt = 0;
  if (!reducedMotion() && !end) {
    if ((s.pop === HK_POP_SKIP || s.pop === HK_POP_POWER) && age < 9) jolt = s.popSide * (s.pop === HK_POP_POWER ? 5 : 3) * (1 - age / 9);
    else if (s.pop === HK_POP_CRASH && age < 18) jolt = 7 * Math.cos(age * 1.9) * (1 - age / 18);
    else if (s.pop === HK_POP_SCRAPE && age < 10) jolt = 2.5 * Math.cos(age * 2.4) * (1 - age / 10);
  }
  const push = reducedMotion() ? 0 : seen.push * 12 * v.u;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.clip();
  space(ctx, W, H, px(s.x), v.u);
  launch(ctx, { tick: s.tick, y: s.y, jumped: 0, distance: s.x - HK_COURSE_START_X, course: { items: [] } }, v);

  const x = px(s.x);
  const left = x - (v.shipX + push - v.x0) / k;
  const right = left + v.w / k;
  const low = HK_HIGH + FOOT / k;
  const fade = end ? 1 - smooth(0, 0.45, t) : 1;
  ctx.save();
  if (v.w < W - 1) {
    ctx.beginPath();
    ctx.rect(v.x0, 0, v.w, H);
    ctx.clip();
  }
  ctx.translate(v.shipX + push, v.top + jolt);
  ctx.scale(k, k);
  ctx.translate(-x, 0);
  if (fade > 0.01) {
    ctx.globalAlpha = fade;
    if (!end) rush(ctx, s, left, right);
    const hit = s.pop === HK_POP_SKIP || s.pop === HK_POP_POWER;
    for (const q of s.course.solids) {
      if (q.x + q.w < left - 70) continue;
      if (q.x > right + 70) break;
      const face = s.popSide > 0 ? q.y : q.y + q.h;
      const hot = hit && age < 16 && Math.abs(px(s.popY) + s.popSide * R - face) < 1 && px(s.popX) > q.x - 12 && px(s.popX) < q.x + q.w + 12 ? 1 - age / 16 : 0;
      block(ctx, q, left, right, low, hot);
    }
    // The very bottom is not for touching.
    neon(ctx, (c) => {
      c.moveTo(left - 10, HK_HIGH - 1);
      c.lineTo(right + 10, HK_HIGH - 1);
    }, RED, 2.4, { a: fade * clamp((s.tick - HK_START_TICKS) / LAUNCH_GONE), cap: "butt" });
    ctx.globalAlpha = 1;
  }
  if (!end && s.course.len < right + 20) {
    glow(ctx, s.course.len, HK_HIGH / 2, 330, "#FFFFFF", 0.14);
    chequers(ctx, s.course.len, 2, HK_HIGH - 2, 14);
  }
  if (!end) {
    const ghosts = courseGhostsNow();
    for (const g of ghosts.length ? nearestCourseGhosts(ghosts, s.x, s.y) : []) {
      const gx = px(g.gx);
      const gy = px(g.gy);
      // A live race: the line they took crosses the screen long after they have.
      if (g.past) drawGhostPath(ctx, g, (g.past as HoverSkimState[]).filter((r) => r.hold === 0).map((r) => ({ x: px(r.x), y: px(r.y) })).filter((p) => p.x > left - 60 && p.x < right + 60), 5);
      if (gx < left - R || gx > right + R) {
        if (g.run) drawGhostEdge(ctx, g, { x: gx < left ? left : right, y: clamp(gy, 24, HK_HIGH - 24) }, gx < left ? -1 : 1, 0, k);
        continue;
      }
      if (g.run) rival(ctx, g, gx, gy, k);
      else drawGhostFigure(ctx, g, { x: gx - 14, y: gy - 14, w: 28, h: 28 }, (c) => paintGhost(c, gx, gy), Infinity, k);
    }
    landing(ctx, s);
    trail(ctx, s.tick);
    happened(ctx, s);
    ship(ctx, s);
  }
  ctx.restore();
  if (v.w < W - 1 && !end) {
    // A wide screen: nothing is shown beyond the stretch every phone sees.
    for (const [a, w] of [[0, v.x0], [v.x0 + v.w, v.x0]] as const) {
      ctx.fillStyle = "rgba(2,2,12,0.62)";
      ctx.fillRect(a, 0, w, H);
    }
    ctx.fillStyle = css("#8F6BFF", 0.5);
    ctx.fillRect(v.x0 - 1, 0, 1, H);
    ctx.fillRect(v.x0 + v.w, 0, 1, H);
  }
  if (end) {
    if (end.won) winFinish(ctx, { y: s.y, shields: 0 }, v, t, end.rest);
    else lossFinish(ctx, { y: s.y, vy: clamp(s.vy >> 8, -2_304, 2_304) }, v, t, end.rest);
  }
  // In a live race the header's own line has everybody on it.
  if (!size.strip && !courseGhostsNow()[0]?.run) strip(ctx, W, s.x / 256 / s.course.len, v.u);
  if (end) banked(ctx, W, H, end, H * 0.163);
  ctx.restore();
}
export function hoverSkimArtGame(level?: Level | null, best?: number | null): ArcadeGame<HoverSkimState, ArcadeInputEvent | null> {
  return { ...hoverSkimGameFor(level, best), draw: drawHoverSkim };
}
