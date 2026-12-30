/**
 * Swallow the Sun's picture (Retro, Dec 2026; display only), after the mockup Joe chose (PR 986): a black hole with its
 * bright rim and tilted disc in the middle of the screen, worlds lit by the sun, light streaming off whatever is being
 * skimmed. The setting is its own (27 Dec 2026): a sky on fire in gold and orange, lit from wherever the sun lies, with the
 * hole the one dark thing in it. The worlds, the sun, the disc and the sky are pictures baked once from the mockup's own shader
 * (docs/design/new-games-dec27/swallow_art.cjs), so a frame is a few dozen drawImage calls.
 *
 * Drawn = collides: the black disc is the hole's radius and a world's edge is its radius. The rim, the disc of light and
 * the sun's corona are light, not bodies. A flare's beam is drawn FLARE_HALF each side of its line, as it burns.
 *
 * Reads the state and the round-end moment; writes nothing back.
 */
import { withArcadeFx, type ArcadeFxSpec } from "./arcadeFx.renderer";
import type { ArenaSceneView } from "./arenaScene.renderer";
import { reducedMotion } from "./art.renderer";
import { actionFoot, sceneBottom } from "./actionFoot.renderer";
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import { finishPlaqueAge } from "./finishPlaque.renderer";
import { hudInWorld } from "./hudPlacement";
import { additive, clamp, clamp01, dash, easeIn, easeInOut, easeOut, glow, hash, lerp, linear, rgba, span, TAU, type Ctx, type Rgb } from "./joulzArt.renderer";
import { dotRow, edgeFlush, hudShade, keptLayer, neonRing, paintDust, preloadSpaceArt, spaceImage, spaceLabel, sparks } from "./spaceArt.renderer";
import {
  CAUSE_SUN, DUST, flareAngle, FLARE_HALF, FLARE_LEN, SUN, swallowAt, swallowGameFor, SWALLOW_EDGE, SWALLOW_FLARES, SWALLOW_H, SWALLOW_LEVELS, SWALLOW_FEEL, SWALLOW_REV2, SWALLOW_RIM, SWALLOW_SKIMS, SWALLOW_W, SWALLOW_WORLDS, swallowRevOf, type SwallowKind, type SwallowRev, type SwallowState,
} from "./swallow";
import { SWALLOW_CELLS } from "./swallowArt.data";
import { arcadeCanvasRatio, arcadeReducedEffects } from "@/lib/fx/lowEnd";
import type { Level } from "@/lib/levels/levels";
import { roundEndNow } from "@/lib/roundEnd/moment";

export const SWALLOW_BG = "#1A0703";
export const SWALLOW_FINISH_MS = { win: 3600, loss: 2800 } as const;

/** The disc's lean and how flat it is seen (the mockup's). */
const TILT = -0.32;
const FLAT = 0.34;
/** How far each baked picture reaches, in radii of what it is of. */
const DISC_REACH = 3.35;
const RIM_REACH = 3;
const CORONA_REACH = 3;
const WORLD_REACH = 1.04;
const SUN_REACH = 1.02;

const GOLD: Rgb = [255, 201, 74];
const EMBER: Rgb = [255, 138, 42];
const HOT: Rgb = [255, 72, 48];
const SHADE: Rgb = [16, 4, 2];
/** The light that streams off each kind of world, and a plain colour for it before its picture has come. */
const STREAM: Readonly<Record<SwallowKind, Rgb>> = { 0: [255, 226, 170], 1: [255, 238, 214], 2: [150, 240, 220], 3: [255, 214, 150], 4: [255, 122, 76], 5: [255, 208, 96] };
const PLAIN: Readonly<Record<SwallowKind, string>> = { 0: "#C9A46A", 1: "#CFC3B4", 2: "#2E9A92", 3: "#CDA878", 4: "#A32A22", 5: "#FFB52E" };

/** The play area as the picture is laid out: `k` screen px to a view px, `w` × `h` view px showing (390 × 730 at the least). */
export function swallowFit(width: number, height: number): { k: number; w: number; h: number } {
  const k = Math.min(width / SWALLOW_W, height / SWALLOW_H);
  return { k, w: width / k, h: height / k };
}

/* ============================== The sky ============================== */

const skyLayer = keptLayer();
const NEAR_TILE = 260;
const NEAR_SLIDE = 0.16;
const NEAR_DUST = Array.from({ length: 40 }, (_, i) => {
  const lit = hash(32, i * 3 + 2);
  return { x: hash(32, i * 3) * NEAR_TILE, y: hash(32, i * 3 + 1) * NEAR_TILE, d: 0.7 + lit * lit * 1.1, colour: `rgba(255,226,160,${(0.2 + 0.7 * lit ** 3).toFixed(2)})` };
});

/** The baked sky covers 468 × 936 view px or more; the hole's place in the world slides it, slowly, behind everything. `h` is down to
 * the screen's foot; `k` the play canvas's scale, or 0 for a picture painted once. */
function paintSky(c: Ctx, k: number, w: number, h: number, x: number, y: number): void {
  const sky = spaceImage("swallow", "sky");
  const tall = Math.max(936, h + 60);
  const wide = Math.max(468, w + 40);
  const sx = -(wide - w) / 2 - clamp(x / SWALLOW_EDGE, -1, 1) * ((wide - w) / 2);
  const sy = -(tall - h) / 2 - clamp(y / SWALLOW_EDGE, -1, 1) * ((tall - h) / 2);
  // The sky and its far dust are one kept layer, laid down pixel for pixel: scaling the picture every frame was half the cost.
  const ratio = Math.min(3, k * arcadeCanvasRatio());
  const paint = (g: Ctx): void => {
    if (sky) g.drawImage(sky, 0, 0, wide, tall);
    else {
      g.fillStyle = linear(g, 0, 0, wide, tall, [[0, "#2A0A04"], [0.5, "#8A3206"], [1, "#3A0E04"]]);
      g.fillRect(0, 0, wide, tall);
    }
    paintDust(g, wide, tall, Math.round((wide * tall) / 900), 31, [255, 214, 140]);
  };
  const layer = k ? skyLayer("sky", wide, tall, ratio, paint) : null;
  if (layer) c.drawImage(layer, Math.round(sx * ratio) / ratio, Math.round(sy * ratio) / ratio, layer.width / ratio, layer.height / ratio);
  else {
    c.save();
    c.translate(sx, sy);
    paint(c);
    c.restore();
  }
  // The nearer dust slides faster.
  const ox = ((((-x * NEAR_SLIDE) % NEAR_TILE) + NEAR_TILE) % NEAR_TILE) - NEAR_TILE;
  const oy = ((((-y * NEAR_SLIDE) % NEAR_TILE) + NEAR_TILE) % NEAR_TILE) - NEAR_TILE;
  for (const star of NEAR_DUST) {
    c.fillStyle = star.colour;
    for (let py = oy + star.y; py < h; py += NEAR_TILE) for (let px = ox + star.x; px < w; px += NEAR_TILE) c.fillRect(px, py, star.d, star.d);
  }
}

/** swallowRev 2: motes that hang still in the world, so the way and the speed of the hole read at a glance: they slip by as fast as the
 * worlds do, and draw out into streaks as it picks up speed. `x`, `y` is the camera in world px, `vx`, `vy` the hole's way in view px a tick. */
const MOTE_TILE = 230;
const MOTES = Array.from({ length: 9 }, (_, i) => ({ x: hash(57, i * 3) * MOTE_TILE, y: hash(57, i * 3 + 1) * MOTE_TILE, lit: hash(57, i * 3 + 2) }));
function drawMotes(c: Ctx, w: number, h: number, x: number, y: number, vx: number, vy: number): void {
  const wrap = (v: number) => (((v % MOTE_TILE) + MOTE_TILE) % MOTE_TILE) - MOTE_TILE;
  const [ox, oy] = [wrap(w / 2 - x), wrap(h / 2 - y)];
  // As a shutter four ticks long would catch them.
  const [lx, ly] = [vx * 4, vy * 4];
  c.lineCap = "round";
  for (const far of [false, true]) {
    c.strokeStyle = far ? "rgba(255,214,150,0.38)" : "rgba(255,240,206,0.62)";
    c.lineWidth = far ? 1.1 : 1.7;
    c.beginPath();
    for (const m of MOTES) {
      if (m.lit < 0.6 !== far) continue;
      for (let py = oy + m.y; py < h + 20; py += MOTE_TILE)
        for (let px = ox + m.x; px < w + 20; px += MOTE_TILE) {
          c.moveTo(px, py);
          c.lineTo(px + lx + 0.01, py + ly);
        }
    }
    c.stroke();
  }
  c.lineCap = "butt";
}

/** The star lights the scene: gold off the sky all round where it lies, or in from the screen's edge on that side while it is away. */
function drawStarlight(c: Ctx, w: number, h: number, sx: number, sy: number, a: number): void {
  if (a <= 0) return;
  const cx = w / 2;
  const cy = h / 2;
  const far = Math.hypot(sx - cx, sy - cy);
  const reach = Math.hypot(w, h) * 0.56;
  const k = far > reach ? reach / far : 1;
  const x = cx + (sx - cx) * k;
  const y = cy + (sy - cy) * k;
  const near = 1 - clamp01((far - reach) / 1400) * 0.45;
  additive(c, true);
  glow(c, x, y, h * 0.95, [255, 106, 26], 0.5 * a * near);
  glow(c, x, y, h * 0.5, [255, 176, 108], 0.42 * a * near);
  additive(c, false);
}

/* ============================== Bodies ============================== */

function drawWorld(c: Ctx, kind: SwallowKind, hue: number, x: number, y: number, r: number, light: number, stretch = 0, towards = 0): void {
  const image = spaceImage("swallow", kind === SUN ? "sun" : "worlds");
  c.save();
  c.translate(x, y);
  if (stretch > 0) {
    // Going in: drawn out along the line to the hole.
    c.rotate(towards);
    c.scale(1 + stretch * 0.7, 1 - stretch * 0.42);
    c.rotate(-towards);
  }
  if (!image) {
    c.fillStyle = PLAIN[kind];
    c.beginPath();
    c.arc(0, 0, r, 0, TAU);
    c.fill();
  } else if (kind === SUN) {
    c.rotate(light);
    c.drawImage(image, -r * SUN_REACH, -r * SUN_REACH, r * 2 * SUN_REACH, r * 2 * SUN_REACH);
  } else {
    const cell = SWALLOW_CELLS[`world${kind}`]!;
    const n = hue % cell.frames;
    if (r > 3) c.rotate(light);
    const d = r * WORLD_REACH;
    c.drawImage(image, cell.x + (n % cell.per) * cell.size, cell.y + Math.floor(n / cell.per) * cell.size, cell.size, cell.size, -d, -d, d * 2, d * 2);
  }
  c.restore();
}

function drawCorona(c: Ctx, x: number, y: number, r: number, turn: number, a: number): void {
  additive(c, true);
  glow(c, x, y, r * 4.4, EMBER, 0.36 * a);
  const image = spaceImage("swallow", "corona");
  if (image) {
    const was = c.globalAlpha;
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    c.globalAlpha = was * a;
    const d = r * CORONA_REACH;
    c.drawImage(image, -d, -d, d * 2, d * 2);
    c.restore();
  }
  additive(c, false);
}

/** One half of the disc of light: the far half goes behind the hole, the near half across its foot. */
function drawDisc(c: Ctx, x: number, y: number, r: number, spin: number, near: boolean, a: number): void {
  const image = spaceImage("swallow", "disc");
  const d = r * DISC_REACH;
  c.save();
  c.translate(x, y);
  c.rotate(TILT);
  c.beginPath();
  c.rect(-d, near ? 0 : -d, d * 2, d);
  c.clip();
  c.scale(1, FLAT);
  c.globalAlpha *= a;
  additive(c, true);
  if (image) {
    c.rotate(spin);
    c.drawImage(image, -d, -d, d * 2, d * 2);
  } else {
    c.strokeStyle = "rgba(255,206,120,0.85)";
    c.lineWidth = r * 0.7;
    c.beginPath();
    c.arc(0, 0, r * 1.8, 0, TAU);
    c.stroke();
  }
  c.restore();
}

/** The hole: its black disc is exactly `r`. `heat` 0 to 1 brightens it while it feeds. */
export function drawHole(c: Ctx, x: number, y: number, r: number, spin: number, heat = 0, a = 1): void {
  if (r <= 0.2) return;
  const was = c.globalAlpha;
  c.globalAlpha = was * a;
  // It drinks the light round it, so its disc and rim burn against the dark.
  glow(c, x, y, r * 5.2, SHADE, 0.86);
  additive(c, true);
  glow(c, x, y, r * (6.4 + heat), EMBER, 0.2 + heat * 0.2);
  additive(c, false);
  drawDisc(c, x, y, r, spin, false, 0.8 - heat * 0.12);
  c.fillStyle = "#000000";
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  additive(c, true);
  const rim = spaceImage("swallow", "rim");
  if (rim) {
    c.save();
    c.translate(x, y);
    c.rotate(TILT);
    const d = r * RIM_REACH;
    c.drawImage(rim, -d, -d, d * 2, d * 2);
    c.restore();
  } else neonRing(c, x, y, r * 1.08, Math.max(1, r * 0.09), [255, 206, 120], 1);
  additive(c, false);
  drawDisc(c, x, y, r, spin, true, 0.85 - heat * 0.22);
  c.globalAlpha = was;
}

/** Strands of a world's light winding into the hole: they leave its near face and turn as they fall. */
function drawStream(c: Ctx, x: number, y: number, r: number, hx: number, hy: number, hr: number, rgb: Rgb, t: number, a: number, low: boolean): void {
  const n = Math.round(clamp(r * 0.6, 5, low ? 7 : 13));
  const wide = clamp(r / 16, 0.45, 1.6);
  const to = Math.atan2(hy - y, hx - x);
  c.lineCap = "round";
  for (let q = 0; q < n; q++) {
    const side = (q / (n - 1)) * 2 - 1;
    const x0 = x + Math.cos(to + side * 0.75) * r * 0.94;
    const y0 = y + Math.sin(to + side * 0.75) * r * 0.94;
    const turn = 1.7 + hash(q, 3) * 0.7;
    const a0 = Math.atan2(y0 - hy, x0 - hx);
    const d0 = Math.hypot(x0 - hx, y0 - hy);
    c.beginPath();
    for (let i = 0; i <= 14; i++) {
      const p = i / 14;
      const d = lerp(d0, hr * 1.25, p ** 0.8);
      const at = a0 + turn * p * p;
      const px = hx + Math.cos(at) * d;
      const py = hy + Math.sin(at) * d * lerp(1, 0.72, p);
      if (i) c.lineTo(px, py);
      else c.moveTo(px, py);
    }
    const beat = 0.75 + 0.25 * Math.sin(t * 9 + q * 1.9);
    c.strokeStyle = rgba(rgb, 0.3 * a * beat);
    c.lineWidth = 3.6 * wide;
    c.stroke();
    c.strokeStyle = `rgba(255,244,220,${(0.34 * a * beat).toFixed(3)})`;
    c.lineWidth = 1.1 * wide;
    c.stroke();
  }
}

/**
 * A bigger world's rim, just inside its edge: what is still fresh burns bright, what has been peeled is dark. Fresh rim peels
 * at the full rate as you fly round it, so this is the way to go.
 */
function drawRim(c: Ctx, x: number, y: number, r: number, used: number, a: number): void {
  const wide = clamp(r * 0.07, 2, 4.5);
  const at = r - wide / 2;
  const part = TAU / SWALLOW_RIM;
  const gap = Math.min(0.05, 1.2 / r);
  c.lineCap = "butt";
  for (const fresh of [false, true]) {
    c.beginPath();
    let any = false;
    for (let i = 0; i < SWALLOW_RIM; i++) {
      if ((((used >> i) & 1) === 0) !== fresh) continue;
      const from = i * part + gap;
      c.moveTo(x + Math.cos(from) * at, y + Math.sin(from) * at);
      c.arc(x, y, at, from, (i + 1) * part - gap);
      any = true;
    }
    if (!any) continue;
    c.strokeStyle = fresh ? `rgba(255,232,150,${(0.95 * a).toFixed(2)})` : `rgba(28,8,4,${(0.86 * a).toFixed(2)})`;
    c.lineWidth = wide;
    c.stroke();
  }
}

/** A flare: a straight tongue of the sun, FLARE_HALF each side of its line, its end drawn where it stops burning. */
function drawFlare(c: Ctx, x: number, y: number, angle: number, from: number, z: number, t: number): void {
  const long = FLARE_LEN * z;
  const half = FLARE_HALF * z;
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  additive(c, true);
  c.fillStyle = linear(c, from, 0, from + long, 0, [[0, "rgba(255,226,130,0.95)"], [0.55, "rgba(255,150,50,0.75)"], [1, "rgba(255,80,40,0.55)"]]);
  c.beginPath();
  c.moveTo(from - 4, -half);
  c.lineTo(from + long - half, -half);
  c.arc(from + long - half, 0, half, -Math.PI / 2, Math.PI / 2);
  c.lineTo(from - 4, half);
  c.closePath();
  c.globalAlpha = 0.5;
  c.fill();
  c.globalAlpha = 1;
  for (let i = 0; i < 4; i++) {
    const off = (i - 1.5) * half * 0.42;
    c.strokeStyle = i % 3 ? "rgba(255,250,215,0.85)" : "rgba(255,190,90,0.7)";
    c.lineWidth = Math.max(0.8, half * 0.16);
    c.beginPath();
    for (let p = 0; p <= 10; p++) {
      const px = from + (long - half) * (p / 10);
      const py = off + Math.sin(p * 1.3 + i * 2 - t * 8) * half * 0.22;
      if (p) c.lineTo(px, py);
      else c.moveTo(px, py);
    }
    c.stroke();
  }
  additive(c, false);
  c.restore();
}

/* ============================== The stick ============================== */

let stick: { x: number; y: number } | null = null;
/** Where the thumb went down (view px), or null when it is up. The stage says; only the picture reads it. */
export function setSwallowStick(at: { x: number; y: number } | null): void {
  stick = at;
}

/* ============================== The frame ============================== */

export function drawSwallow(c: Ctx, s: SwallowState, size: CanvasSize): void {
  const { k, w, h } = swallowFit(size.width, size.height);
  const low = arcadeReducedEffects();
  const shared = roundEndNow("swallow");
  const won = s.ended === 1;
  const still = shared?.still ?? reducedMotion();
  const ms = SWALLOW_FINISH_MS[won ? "win" : "loss"];
  const age = !s.ended ? -1 : still || (shared && shared.phase !== "finish") ? ms : shared ? performance.now() - shared.startedAt : finishPlaqueAge(c, s.tick, "swallow");
  const end = s.ended ? clamp01(age / ms) : 0;
  // What moves on its own goes by the tick, and on through the finish; it stands still under reduced motion.
  const t = still ? 0 : s.tick / 60 + (s.ended ? Math.max(0, age) / 1000 : 0);
  // The middle of the picture: the hole itself on rev 1; on rev 2 the camera that trails it, so the hole swings out with the thumb.
  const mx = w / 2;
  const my = h / 2;
  const hx = (s.cx ?? s.x) / 256;
  const hy = (s.cy ?? s.y) / 256;
  c.save();
  c.scale(k, k);
  c.fillStyle = SWALLOW_BG;
  c.fillRect(0, 0, w, h);
  const kick = !s.ended && !still ? jolt(s) : null;
  const foot = sceneBottom(c, size.width, size.height) / k;
  const z = s.zoom / 4096;
  const X = (x: number) => mx + (x / 256 - hx) * z;
  const Y = (y: number) => my + (y / 256 - hy) * z;
  const cx = X(s.x);
  const cy = Y(s.y);
  const R = (s.r / 256) * z;
  const lv = SWALLOW_LEVELS[s.plan.level];
  const gone = s.ended === 2 || s.ended === 3;
  /** Everything but the counters. Painted again, cut to size, on the strip under the play canvas, so nothing ends at a line. */
  const world = (c: Ctx, under: boolean) => {
    paintSky(c, k, w, foot, hx, hy);
    // Its light goes in with it: after the win the sky is dark but for what winds round the hole.
    const out = won ? easeInOut(span(end, 0.05, 0.45)) : 0;
    drawStarlight(c, w, foot, X(0), Y(0), 1 - out);
    if (out > 0) {
      c.fillStyle = `rgba(18,4,2,${(0.72 * out).toFixed(3)})`;
      c.fillRect(0, 0, w, foot);
    }
    c.save();
    if (kick) c.translate(kick.x, kick.y);

    if (s.cx !== undefined && !gone) drawMotes(c, w, foot, hx * z, hy * z, still || s.ended ? 0 : (s.vx / 256) * z, still || s.ended ? 0 : (s.vy / 256) * z);

    // The edge of the world, where the hole can go no further.
    const edge = SWALLOW_EDGE * z;
    const from = Math.hypot(hx, hy) * z;
    if (edge - from < Math.max(w, h)) {
      dash(c, [3, 9]);
      c.strokeStyle = "rgba(255,236,190,0.6)";
      c.lineWidth = 1.4;
      c.beginPath();
      c.arc(X(0), Y(0), edge + R, 0, TAU);
      c.stroke();
      dash(c, []);
    }

    // Everything on the screen, the biggest first.
    const seen: { i: number; x: number; y: number; r: number }[] = [];
    s.plan.bodies.forEach((b, i) => {
      const m = s.size[i]!;
      if (!m) return;
      const at = swallowAt(s, i);
      const r = (Math.sqrt(m) / 256) * z;
      const x = X(at.x);
      const y = Y(at.y);
      const reach = b.kind === SUN ? r * 4.5 + (lv.flares ? FLARE_LEN * z : 0) : r + 4;
      if (x < -reach || y < -reach || x > w + reach || y > foot + reach || (under && y < h - reach)) return;
      seen.push({ i, x, y, r });
    });
    seen.sort((a, b) => b.r - a.r);
    const finishing = won ? easeInOut(span(end, 0, 0.42)) : 0;
    const grown = won ? lerp(R, 74, finishing) : R;
    const spin = t * (0.9 + finishing * 1.6);
    const feeding = s.skimming >= 0 && !s.ended;

    for (const q of seen) {
      const b = s.plan.bodies[q.i]!;
      const to = Math.atan2(cy - q.y, cx - q.x);
      if (won) {
        // The sun gone, what is left falls in after it.
        const pull = easeIn(span(end, 0.05 + hash(q.i, 1) * 0.1, 0.55 + hash(q.i, 2) * 0.3));
        if (pull >= 0.99) continue;
        const d = Math.hypot(q.x - cx, q.y - cy) * (1 - pull);
        const a = to + Math.PI + pull * 2.2;
        q.x = cx + Math.cos(a) * d;
        q.y = cy + Math.sin(a) * d;
        q.r *= 1 - pull * 0.8;
      }
      if (b.kind === SUN) {
        drawCorona(c, q.x, q.y, q.r, t * 0.05, 1);
        if (lv.flares && !s.ended) {
          const a = (flareAngle(s.plan, s.tick) / 65536) * TAU;
          for (let f = 0; f < SWALLOW_FLARES; f++) drawFlare(c, q.x, q.y, a + (f * TAU) / 2, q.r, z, t);
        }
      }
      if (b.kind !== SUN && b.kind !== DUST) glow(c, q.x, q.y, q.r * 1.5 + 5, SHADE, 0.75);
      const inside = (s.mark[q.i]! & 1) === 1;
      const light = b.kind === SUN ? t * 0.06 : b.kind === DUST ? 0 : Math.atan2(Y(0) - q.y, X(0) - q.x);
      drawWorld(c, b.kind, b.hue, q.x, q.y, q.r, light, inside && !s.ended ? clamp01(1 - (Math.hypot(q.x - cx, q.y - cy) - R * 0.6) / Math.max(1, R + q.r)) : 0, to);
      if (lv.rings && !s.ended && b.kind !== DUST && q.r >= R) neonRing(c, q.x, q.y, q.r + 1.5, 1.3, HOT, 0.9);
      // The rim shows once the hole is near enough to use it, and for as long as any of it is used.
      if (!s.ended && b.kind !== DUST && q.r >= R) {
        const near = 1 - clamp01((Math.hypot(q.x - cx, q.y - cy) - q.r - R * 2.2) / (R * 1.6));
        if (near > 0.02) drawRim(c, q.x, q.y, q.r, s.rim[q.i]!, near);
      }
    }

    // Light off what is being skimmed, and off what is small enough to go in.
    if (!s.ended) {
      additive(c, true);
      for (const q of seen) {
        const b = s.plan.bodies[q.i]!;
        if (b.kind === DUST) continue;
        const gap = Math.hypot(q.x - cx, q.y - cy) - q.r - R;
        if (q.i === s.skimming) {
          drawStream(c, q.x, q.y, q.r, cx, cy, R, STREAM[b.kind], t, s.full ? 1.6 : 0.5, low);
          glow(c, q.x + (cx - q.x) * (q.r / Math.max(1, q.r + R + gap)), q.y + (cy - q.y) * (q.r / Math.max(1, q.r + R + gap)), Math.max(12, R * 0.9), STREAM[b.kind], s.full ? 0.9 : 0.25);
        } else if (q.r < R && gap < R * 1.5 && !low) drawStream(c, q.x, q.y, q.r, cx, cy, R, STREAM[b.kind], t, 0.45 * (1 - clamp01(gap / (R * 1.5))), true);
      }
      additive(c, false);
    }

    if (won) drawWin(c, cx, cy, grown, end, t, low);
    // Torn: it flickers for as long as nothing can tear it again.
    const blink = !still && !s.ended && s.inv > 0 && Math.floor(s.inv / 5) % 2 === 1 ? 0.45 : 1;
    if (gone) drawLoss(c, s, cx, cy, R, end, spin, X(0), Y(0), (Math.sqrt(s.size[0]!) / 256) * z);
    else drawHole(c, cx, cy, grown, spin, feeding ? (s.full ? 1 : 0.35) : finishing, blink);

    if (!s.ended && !under && s.cx !== undefined) {
      drawHeading(c, s, cx, cy, R);
      drawNudge(c, s, X, Y, z, cx, cy, R, still);
    }
    if (!s.ended && !under) drawMoments(c, s, X, Y, z, cx, cy, R, still);
    c.restore();
  };
  world(c, false);
  actionFoot(c, size.width, size.height, (g) => {
    g.scale(k, k);
    world(g, true);
  });

  if (!s.ended) {
    const torn = [...s.events].reverse().find((e) => e.k === "tear" || e.k === "burn");
    if (torn && s.tick - torn.t < 26) edgeFlush(c, w, h, HOT, 0.75 * (1 - (s.tick - torn.t) / 26));
    drawWay(c, s, w, h, mx, my, X(0), Y(0), z);
    drawStick(c, s, h);
  }
  if (hudInWorld()) drawHud(c, s, w);
  c.restore();
}

/** Rev 2: which way the thumb is pushing and how hard, as a bright point off the hole's rim, so the steering is read where you look. */
function drawHeading(c: Ctx, s: SwallowState, cx: number, cy: number, R: number): void {
  const push = Math.min(1, Math.hypot(s.ax, s.ay) / SWALLOW_FEEL[2].stick);
  if (push < 0.12) return;
  const from = R * 1.35 + 7;
  c.save();
  c.translate(cx, cy);
  c.rotate(Math.atan2(s.ay, s.ax));
  c.globalAlpha = 0.35 + 0.6 * push;
  c.fillStyle = "#FFF6DC";
  c.strokeStyle = "rgba(30,8,2,0.8)";
  c.lineWidth = 2;
  c.lineJoin = "round";
  c.beginPath();
  c.moveTo(from + 5 + 12 * push, 0);
  c.lineTo(from, -5.5);
  c.lineTo(from + 2.5, 0);
  c.lineTo(from, 5.5);
  c.closePath();
  c.stroke();
  c.fill();
  c.restore();
}

/** How long without a world eaten or peeled before the nudge (ticks). */
const NUDGE_AFTER = 270;
/** Rev 2: stuck for a while, a soft trail of dots shows the nearest world that is small enough to eat. */
function drawNudge(c: Ctx, s: SwallowState, X: (v: number) => number, Y: (v: number) => number, z: number, cx: number, cy: number, R: number, still: boolean): void {
  const idle = s.tick - (s.fedAt ?? s.tick);
  if (idle < NUDGE_AFTER) return;
  let best = Infinity;
  let to: { x: number; y: number; r: number } | null = null;
  s.plan.bodies.forEach((b, i) => {
    const m = s.size[i]!;
    if (!m || b.kind === DUST || m >= s.mass * 0.94) return;
    const at = swallowAt(s, i);
    const r = (Math.sqrt(m) / 256) * z;
    const d = Math.hypot(X(at.x) - cx, Y(at.y) - cy) - r;
    if (d >= best) return;
    best = d;
    to = { x: X(at.x), y: Y(at.y), r };
  });
  const near = to as { x: number; y: number; r: number } | null;
  if (!near) return;
  const a = Math.atan2(near.y - cy, near.x - cx);
  const fade = Math.min(1, (idle - NUDGE_AFTER) / 30);
  const first = R * 1.35 + 30;
  for (let i = 0; i < 4; i++) {
    const at = first + i * 13;
    if (at > best) break;
    const beat = still ? 0.8 : 0.35 + 0.65 * Math.max(0, Math.sin(s.tick * 0.12 - i * 0.9));
    c.fillStyle = `rgba(255,240,184,${(0.9 * fade * beat).toFixed(3)})`;
    c.beginPath();
    c.arc(cx + Math.cos(a) * at, cy + Math.sin(a) * at, 3.6 - i * 0.45, 0, TAU);
    c.fill();
  }
  additive(c, true);
  neonRing(c, near.x, near.y, near.r + 4, 1.6, [150, 240, 220], 0.75 * fade);
  additive(c, false);
}

/** A short knock when a world tears the hole (never under reduced motion). */
function jolt(s: SwallowState): { x: number; y: number } | null {
  const e = [...s.events].reverse().find((q) => q.k === "tear" || q.k === "burn");
  const age = e ? s.tick - e.t : 99;
  if (age > 14) return null;
  const k = (1 - age / 14) * 5;
  return { x: (hash(age, 1) - 0.5) * k * 2, y: (hash(age, 2) - 0.5) * k * 2 };
}

function drawMoments(c: Ctx, s: SwallowState, X: (v: number) => number, Y: (v: number) => number, z: number, cx: number, cy: number, R: number, still: boolean): void {
  // Hanging beside the first world: say how a skim is flown.
  if (s.skims === 0 && s.skimming >= 0 && !s.full && s.plan.bodies[s.skimming]?.kind !== DUST) spaceLabel(c, "Fly round it", cx, cy + Math.max(44, R * 1.9) + 14, 16, "#FFF0C8");
  for (const e of s.events) {
    const age = s.tick - e.t;
    if (age < 0) continue;
    if (e.k === "eat" && age < 22 && s.plan.bodies[e.n]?.kind !== DUST) {
      additive(c, true);
      neonRing(c, cx, cy, R * (1.05 + easeOut(age / 22) * 0.9), 1.6, STREAM[s.plan.bodies[e.n]!.kind], 0.7 * (1 - age / 22));
      additive(c, false);
    } else if (e.k === "skim" && age < 70) {
      if (age < 26) {
        additive(c, true);
        neonRing(c, cx, cy, R * 1.1 + easeOut(age / 26) * 70, 2.2, GOLD, 1 - age / 26);
        additive(c, false);
      }
      const n = s.events.filter((q) => q.k === "skim" && q.t > e.t).length;
      spaceLabel(c, "Skimmed", cx, cy - Math.max(44, R * 1.9) - 14 - (still ? 0 : easeOut(age / 70) * 16) - n * 20, 16, "#FFE3A0", Math.min(1, (70 - age) / 18));
    } else if ((e.k === "tear" || e.k === "burn") && age < 30) {
      additive(c, true);
      glow(c, X(e.x), Y(e.y), Math.max(40, (e.r / 256) * z * 3), HOT, 0.8 * (1 - age / 30));
      sparks(c, X(e.x), Y(e.y), 26, 130, (age + 1) / 31, e.t, ["#FFD27A", "#FF8A3A", "#FFFFFF"], 1.8);
      additive(c, false);
    }
  }
}

/** Which way the sun lies, on the screen's edge while it is out of sight. */
function drawWay(c: Ctx, s: SwallowState, w: number, h: number, cx: number, cy: number, sx: number, sy: number, z: number): void {
  const r = (Math.sqrt(s.size[0]!) / 256) * z;
  if (sx > -r && sy > -r && sx < w + r && sy < h + r) return;
  const a = Math.atan2(sy - cy, sx - cx);
  const reach = Math.min((w / 2 - 18) / Math.max(0.001, Math.abs(Math.cos(a))), (h / 2 - 40) / Math.max(0.001, Math.abs(Math.sin(a))));
  const x = cx + Math.cos(a) * reach;
  const y = cy + Math.sin(a) * reach;
  additive(c, true);
  glow(c, x, y, 24, EMBER, 0.55);
  additive(c, false);
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.fillStyle = "#FFF0B8";
  c.strokeStyle = "rgba(30,8,2,0.9)";
  c.lineWidth = 3;
  c.lineJoin = "round";
  c.beginPath();
  c.moveTo(8, 0);
  c.lineTo(-4, -7);
  c.lineTo(-1, 0);
  c.lineTo(-4, 7);
  c.closePath();
  c.stroke();
  c.fill();
  c.restore();
}

function drawStick(c: Ctx, s: SwallowState, h: number): void {
  if (stick) {
    c.strokeStyle = "rgba(255,240,206,0.5)";
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(stick.x, stick.y, SWALLOW_FEEL[swallowRevOf(s.rev)].stick, 0, TAU);
    c.stroke();
    c.fillStyle = "rgba(255,240,206,0.36)";
    c.beginPath();
    c.arc(stick.x + s.ax, stick.y + s.ay, 15, 0, TAU);
    c.fill();
  }
  if (s.tick < 260 && !(s.acted && s.tick > 90)) spaceLabel(c, s.cx !== undefined ? "Drag to steer" : "Hold and lean to move", SWALLOW_W / 2, h - 74, 16, "#FFE3A0", Math.min(1, (260 - s.tick) / 30));
}

function drawHud(c: Ctx, s: SwallowState, w: number): void {
  hudShade(c, w);
  dotRow(c, w - 14, 20, Math.min(s.eaten, SWALLOW_WORLDS), SWALLOW_WORLDS, [255, 224, 130]);
  // The skims: a small ringed world for each of the six that count.
  for (let i = 0; i < SWALLOW_SKIMS; i++) {
    const x = 18 + i * 17;
    const on = i < s.skims;
    if (on) {
      additive(c, true);
      glow(c, x, 20, 13, EMBER, 0.6);
      additive(c, false);
    }
    c.fillStyle = on ? "#FFC94A" : "rgba(40,14,6,0.6)";
    c.beginPath();
    c.arc(x, 20, 3, 0, TAU);
    c.fill();
    c.strokeStyle = on ? "#FFE3A0" : "rgba(255,226,180,0.6)";
    c.lineWidth = 1.2;
    c.beginPath();
    if (typeof c.ellipse === "function") c.ellipse(x, 20, 6.6, 2.4, TILT, 0, TAU);
    c.stroke();
  }
}

/* ============================== The finishes ============================== */

/** The sun is in: two white-gold jets break out along the hole's axis and the light of a whole system winds round it. */
function drawWin(c: Ctx, x: number, y: number, r: number, end: number, t: number, low: boolean): void {
  additive(c, true);
  // What is left of its light, close in.
  const lit = easeOut(span(end, 0.1, 0.5));
  glow(c, x - 60, y + 20, 330, [255, 60, 20], 0.42 * lit);
  glow(c, x + 110, y + 40, 300, EMBER, 0.42 * lit);
  const jets = easeOut(span(end, 0.3, 0.55));
  if (jets > 0) {
    const long = 760 * jets;
    for (const side of [-1, 1]) {
      c.save();
      c.translate(x, y);
      c.rotate(TILT + (side > 0 ? 0 : Math.PI));
      // Many thin sheets, each narrower, so its sides fade out softly.
      const sheets = low ? 5 : 11;
      for (let q = 0; q < sheets; q++) {
        const p = q / (sheets - 1);
        const wide = r * lerp(1.02, 0.16, p);
        const a = (p > 0.55 ? 0.3 : 0.055 + p * 0.12) * (low ? 1.9 : 1);
        c.fillStyle = linear(c, 0, r * 0.6, 0, r * 0.6 + long, [[0, `rgba(${p > 0.55 ? "255,255,255" : "255,214,130"},${a.toFixed(3)})`], [0.5, `rgba(255,196,96,${(a * 0.6).toFixed(3)})`], [1, "rgba(255,140,40,0)"]]);
        c.beginPath();
        c.moveTo(-wide * 0.35, r * 0.5);
        c.lineTo(wide * 0.35, r * 0.5);
        c.lineTo(wide * (0.6 + 0.12 * Math.sin(t * 7 + q)), r * 0.6 + long);
        c.lineTo(-wide * (0.6 + 0.12 * Math.cos(t * 6 + q)), r * 0.6 + long);
        c.closePath();
        c.fill();
      }
      c.restore();
    }
  }
  const round = easeOut(span(end, 0.08, 0.6));
  c.lineCap = "round";
  for (let q = 0; q < (low ? 26 : 60); q++) {
    const rr = 100 + hash(q, 11) * 210;
    const a0 = hash(q, 12) * TAU + t * (0.5 + 60 / rr);
    const long = (0.5 + hash(q, 13) * 1.5) * round;
    c.strokeStyle = ["rgba(255,176,64,", "rgba(255,106,48,", "rgba(255,224,160,"][q % 3] + ((0.1 + hash(q, 14) * 0.25) * round).toFixed(3) + ")";
    c.lineWidth = 0.6 + hash(q, 15) * 2.6;
    c.beginPath();
    for (let i = 0; i <= 12; i++) {
      const p = i / 12;
      const d = rr * (1 - 0.28 * p) * lerp(1.5, 1, round);
      const px = x + Math.cos(a0 + long * p) * d;
      const py = y + Math.sin(a0 + long * p) * d * 0.62;
      if (i) c.lineTo(px, py);
      else c.moveTo(px, py);
    }
    c.stroke();
  }
  const flash = span(end, 0, 0.05) * (1 - span(end, 0.05, 0.3));
  glow(c, x, y, 420, [255, 220, 150], flash);
  additive(c, false);
}

/** Lost: burned on the sun, torn apart, faded away or out of time. The hole closes to a point and its light flies off. */
function drawLoss(c: Ctx, s: SwallowState, x: number, y: number, r: number, end: number, spin: number, sx: number, sy: number, sr: number): void {
  const burned = s.ended === 2 && s.cause === CAUSE_SUN;
  const shut = easeIn(span(end, burned ? 0.35 : 0.15, 0.8));
  const left = Math.max(0, r * (1 - shut));
  if (left > 0.3) drawHole(c, x, y, left, spin * (1 + shut * 2), 1 - shut, 1);
  additive(c, true);
  if (burned) {
    // Where it touched, the light bursts back along both sides of the sun's face.
    const a = Math.atan2(y - sy, x - sx);
    const bx = sx + Math.cos(a) * sr;
    const by = sy + Math.sin(a) * sr;
    const k = easeOut(span(end, 0, 0.45));
    const fade = 1 - span(end, 0.72, 1) * 0.55;
    glow(c, bx, by, 170, [255, 122, 58], 0.85 * k * fade);
    c.lineCap = "round";
    for (let q = 0; q < 80; q++) {
      const side = q % 2 ? 1 : -1;
      const a0 = a + side * (1.05 + hash(q, 21));
      const long = (60 + hash(q, 22) * 260) * k;
      const bend = (hash(q, 23) - 0.5) * 1.5;
      c.strokeStyle = ["rgba(255,210,122,", "rgba(255,138,58,", "rgba(255,70,40,", "rgba(255,244,214,"][q % 4] + ((0.18 + hash(q, 24) * 0.4) * fade).toFixed(3) + ")";
      c.lineWidth = 0.7 + hash(q, 25) * 2.2;
      c.beginPath();
      for (let i = 0; i <= 8; i++) {
        const p = i / 8;
        const px = bx + Math.cos(a0 + bend * p) * long * p;
        const py = by + Math.sin(a0 + bend * p) * long * p;
        if (i) c.lineTo(px, py);
        else c.moveTo(px, py);
      }
      c.stroke();
    }
    sparks(c, bx, by, 50, 230, clamp(0.12 + end * 0.6, 0.01, 0.7), 5, ["#FFE0B0"], 1.7, a + 1, a + 5.2);
  } else {
    sparks(c, x, y, 60, 210, clamp(end * 1.1, 0.01, 0.62), 9, ["#FFD27A", "#FF8A3A", "#FFFFFF", "#FF5A3A"], 1.8);
    glow(c, x, y, 150, EMBER, 0.6 * (1 - end * 0.5));
    neonRing(c, x, y, r + easeOut(span(end, 0.6, 1)) * 120, 2, [255, 160, 90], span(end, 0.6, 0.66) * (1 - span(end, 0.7, 1) * 0.6));
  }
  additive(c, false);
}

/* ============================== Round the play area ============================== */

/** The sky on past the play area (a phone's foot, a computer's sides), at the start's place. */
export function swallowScene(c: CanvasRenderingContext2D, view: ArenaSceneView): void {
  c.save();
  c.translate(view.left, view.top);
  paintSky(c, 0, view.right - view.left, view.bottom - view.top, 0, 0);
  drawStarlight(c, view.right - view.left, view.bottom - view.top, (view.right - view.left) / 2, 0, 0.6);
  c.restore();
}

/** The scene repaints when the sky's picture arrives. */
export const swallowSceneKey = (): number => (spaceImage("swallow", "sky") ? 1 : 0);

/* ============================== The game ============================== */

export const SWALLOW_FX: ArcadeFxSpec<SwallowState> = {
  game: "swallow",
  world: "retro",
  width: SWALLOW_W,
  height: SWALLOW_H,
  shake: false,
  textInset: 40,
  // The game draws its own moments (its finish and labels too), so the shared layer only marks a mistake.
  events: [],
  edgeGlow: false,
  misses: [{ count: (s) => s.bumps }],
};

export function swallowArtGame(level?: Level | null, rev: SwallowRev = SWALLOW_REV2): ArcadeGame<SwallowState, ArcadeInputEvent | null> {
  preloadSpaceArt("swallow");
  return { ...swallowGameFor(level, rev), draw: drawSwallow };
}
export function swallowPlayGame(level?: Level | null, rev: SwallowRev = SWALLOW_REV2): ArcadeGame<SwallowState, ArcadeInputEvent | null> {
  const g = swallowArtGame(level, rev);
  return { ...g, draw: withArcadeFx(SWALLOW_FX, g.draw) };
}

/* ============================== The reveal's run picture ============================== */

export const SWALLOW_RUN_COLOURS = { path: "#FFC94A", skim: "#FFF3D0", missed: "#9A7C62", torn: "#FF4A3A" } as const;
export interface SwallowRunPictureData {
  path: readonly (readonly [number, number, number])[];
  marks: readonly { x: number; y: number; r: number; kind: number; eaten: boolean; skimmed: boolean }[];
  tears: readonly { x: number; y: number }[];
  sun: boolean;
}
/** The whole system from above: the way flown, as wide as the hole was; worlds eaten lit, those left dim; where it was torn. */
export function drawSwallowRunPicture(c: Ctx, d: SwallowRunPictureData, size: { width: number; height: number }): void {
  const { width: w, height: h } = size;
  c.save();
  c.fillStyle = SWALLOW_BG;
  c.fillRect(0, 0, w, h);
  c.globalAlpha = 0.7;
  paintSky(c, 0, w, h, 0, 0);
  c.globalAlpha = 1;
  const k = Math.min(w, h) / 2 / 1010;
  c.translate(w / 2, h / 2);
  for (const m of d.marks) {
    const r = Math.max(2.4, m.r * k);
    const kind = m.kind as SwallowKind;
    c.globalAlpha = m.eaten ? 1 : 0.42;
    if (kind === SUN) drawCorona(c, 0, 0, r, 0, d.sun ? 0.5 : 1);
    drawWorld(c, kind, Math.round(Math.abs(m.x)), m.x * k, m.y * k, r, Math.atan2(-m.y, -m.x));
    c.globalAlpha = 1;
    if (m.skimmed) neonRing(c, m.x * k, m.y * k, r + 3, 1.3, [255, 243, 208], 0.95);
  }
  c.lineCap = "round";
  c.lineJoin = "round";
  for (let i = 1; i < d.path.length; i++) {
    const a = d.path[i - 1]!;
    const b = d.path[i]!;
    c.strokeStyle = "rgba(255,201,74,0.75)";
    c.lineWidth = Math.max(1.4, b[2] * k * 0.7);
    c.beginPath();
    c.moveTo(a[0] * k, a[1] * k);
    c.lineTo(b[0] * k, b[1] * k);
    c.stroke();
  }
  for (const e of d.tears) {
    c.strokeStyle = SWALLOW_RUN_COLOURS.torn;
    c.lineWidth = 2;
    const x = e.x * k;
    const y = e.y * k;
    c.beginPath();
    c.moveTo(x - 4, y - 4);
    c.lineTo(x + 4, y + 4);
    c.moveTo(x + 4, y - 4);
    c.lineTo(x - 4, y + 4);
    c.stroke();
  }
  const last = d.path[d.path.length - 1];
  if (last) drawHole(c, last[0] * k, last[1] * k, Math.max(4, last[2] * k), 0);
  c.restore();
}
