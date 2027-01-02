/**
 * What Double Take draws over its two pictures (Dec 2026, signed): the rings on what was found, the cross on a wrong tap,
 * and the finishes, "Harbour sunrise" (the finds join into a constellation, then the light rises over both pictures) and
 * "Beyond the beam" (rain comes in at zero and the lamp picks out what was missed). In CSS px on the panel. Display only.
 */
import { step } from "@/components/puzzles/attention/looksEnd";
import type { PaintDiff, PaintSceneId } from "@/lib/duel/doubleTakePainted";
import { glow, SCENE_LIGHTS, softWedge, wedge, type Point } from "./doubleTakePictures";

type Ctx = CanvasRenderingContext2D;
export interface PanelFit {
  w: number;
  h: number;
  y0: number;
  s: number;
}
export const SPOT_FINISH_MS = { win: 3_800, loss: 3_600 } as const;

/** Canvas art's own colours: the signed ring gold, its dark edge, and the lamp's cyan. */
const RING = "#FFD873";
const EDGE = "rgba(32,16,44,0.85)";
const CYAN = "104,228,255";
const GOLD = "255,224,150";

export const placeOf = (d: Point, fit: PanelFit, mirrored: boolean): Point => ({ x: mirrored ? fit.w - d.x * fit.s : d.x * fit.s, y: (d.y - fit.y0) * fit.s });
export const ringR = (d: PaintDiff, fit: PanelFit): number => Math.max(16, d.r * fit.s + 4) * Math.max(1, Math.min(1.5, fit.w / 420));

const circle = (g: Ctx, x: number, y: number, r: number) => {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
};

/** A gold ring; `tick` 0 … 1 is its small tick (while the round is played). */
export function drawFound(g: Ctx, at: Point, r: number, pop = 1, tick = 1): void {
  if (pop <= 0) return;
  // Close quickly on the find, then settle the rim. The still frame has pop = 1.
  const remaining = 1 - pop;
  const k = 1 + remaining * remaining * (0.48 * remaining - 0.13);
  g.save();
  g.globalAlpha *= Math.min(1, pop * 1.5);
  g.strokeStyle = EDGE;
  // The finishes draw it finer than play does, as signed.
  g.lineWidth = tick > 0 ? 6 : 4.8;
  circle(g, at.x, at.y, r * k);
  g.stroke();
  g.strokeStyle = RING;
  g.lineWidth = tick > 0 ? 3.7 : 2.9;
  g.stroke();
  if (tick > 0) {
    // The brass catches the light above the picture, away from the check.
    g.beginPath();
    g.arc(at.x, at.y, r * k - 0.65, Math.PI * 1.08, Math.PI * 1.57);
    g.strokeStyle = "#FFF6CB";
    g.lineWidth = 1.2;
    g.stroke();
    const x = at.x + r * 0.71 * k;
    const y = at.y - r * 0.71 * k;
    g.globalAlpha *= tick;
    circle(g, x, y, 8.6);
    g.fillStyle = EDGE;
    g.fill();
    circle(g, x, y, 7);
    g.fillStyle = RING;
    g.fill();
    g.strokeStyle = "#2A1530";
    g.lineWidth = 2.2;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.beginPath();
    g.moveTo(x - 3.2, y + 0.2);
    g.lineTo(x - 0.8, y + 2.6);
    g.lineTo(x + 3.4, y - 2.4);
    g.stroke();
  }
  g.restore();
}

/** The cross on a wrong tap, `a` 0 … 1. */
export function drawWrong(g: Ctx, at: Point, a: number): void {
  if (a <= 0) return;
  g.save();
  g.globalAlpha = a;
  glow(g, at.x, at.y, 34, "255,40,80", 0.75);
  g.lineCap = "round";
  // Reuse the centre line for the enamel, its bevel and a reflected edge.
  g.beginPath();
  g.moveTo(at.x - 8.5, at.y - 8.5);
  g.lineTo(at.x + 8.5, at.y + 8.5);
  g.moveTo(at.x + 8.5, at.y - 8.5);
  g.lineTo(at.x - 8.5, at.y + 8.5);
  for (const [width, colour] of [[10, "#4A0A22"], [6, "#FF5468"], [1.8, "rgba(255,214,214,0.85)"]] as const) {
    g.strokeStyle = colour;
    g.lineWidth = width;
    g.stroke();
  }
  g.restore();
}

/** A fixed scatter (0 … 1) for the i-th thing. */
const at01 = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

export interface EndPanel {
  scene: PaintSceneId;
  fit: PanelFit;
  mirrored: boolean;
  /** Every difference counted in this picture. */
  all: readonly PaintDiff[];
  missed: readonly PaintDiff[];
}

const dim = (g: Ctx, fit: PanelFit, rgb: string, a: number) => {
  g.fillStyle = `rgba(${rgb},${a})`;
  g.fillRect(0, 0, fit.w, fit.h);
};

/** Village lamps, the market's bulbs or the camp's fireflies, waking from the light outward. */
function drawSmallLights(g: Ctx, p: EndPanel, a: number): void {
  const { fit, scene } = p;
  const n = scene === "camp" ? 22 : 24;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const d =
      scene === "harbour"
        ? { x: 224 + u * 172, y: 142 + (i % 2) * 5 - u * 9 + at01(i, 1) * 4 }
        : scene === "market"
          ? { x: -10 + ((Math.floor(i / 2) + 0.5) / 12) * 420, y: 0 }
          : { x: 30 + at01(i, 2) * 340, y: 70 + at01(i, 3) * 120 };
    if (scene === "market") {
      if (i % 2) continue;
      const v = (Math.floor(i / 2) + 0.5) / 12;
      d.y = (1 - v) * (1 - v) * 28 + 2 * (1 - v) * v * 70 + v * v * 26 + 4;
    }
    const on = Math.max(0, Math.min(1, a * 1.8 - u * 0.8));
    const c = placeOf(d, fit, p.mirrored);
    glow(g, c.x, c.y, scene === "market" ? 15 : 9, GOLD, 0.85 * on);
    circle(g, c.x, c.y, 1.6);
    g.fillStyle = `rgba(255,246,206,${on})`;
    g.fill();
  }
}

/** "Harbour sunrise". `s` seconds in; everything has come to rest by the end. */
export function drawWin(g: Ctx, p: EndPanel, s: number): void {
  const { fit } = p;
  const { lamp, sun, horizon } = SCENE_LIGHTS[p.scene];
  const finds = [...p.all].sort((a, b) => a.x - b.x || a.y - b.y).map((d) => ({ d, at: placeOf(d, fit, p.mirrored) }));
  if (p.mirrored) finds.reverse();
  const n = finds.length;
  const rise = step(s, 1, 0.9);
  const rest = step(s, 2.5, 0.9);
  const k = fit.w / 390;
  const flip = p.mirrored ? -1 : 1;

  dim(g, fit, "15,22,44", 0.39 * step(s, 0.2, 0.9));
  g.save();
  g.globalCompositeOperation = "screen";
  // The light comes up behind the scene and fans out over the sky.
  const o = placeOf(sun, fit, p.mirrored);
  // Full at the peak; at rest the fan is half as strong and the sun has drawn its glow in.
  const rays = rise * (1 - 0.6 * rest);
  const dawn = p.scene === "harbour" ? 1 : 0.72;
  g.save();
  g.beginPath();
  g.rect(0, 0, fit.w, o.y + 1);
  g.clip();
  const reach = Math.hypot(fit.w, fit.h) * (0.3 + 0.7 * rise + 0.28 * Math.sin(Math.PI * rise));
  for (let i = 0; i < 13; i++) {
    const angle = Math.PI + (Math.PI * (i + 0.5)) / 13;
    wedge(g, o, angle, 0.062, reach, "255,222,150", 0.4 * dawn * rays, 1);
  }
  g.restore();
  glow(g, o.x, o.y, (210 - 70 * rest) * k, "255,214,126", 0.72 * rise * (1 - 0.18 * rest));
  glow(g, o.x, o.y, (96 - 22 * rest) * k, "255,226,142", 0.66 * rise * (1 - 0.12 * rest));
  glow(g, o.x, o.y, 19 * k, "255,250,225", 0.95 * rise * (1 - 0.1 * rest));
  if (p.scene === "harbour") {
    // The lamp's beam opens over the bay, and the sun lays its path on the water.
    const l = placeOf(lamp, fit, p.mirrored);
    softWedge(g, l, flip > 0 ? -0.09 : Math.PI + 0.09, 0.105, fit.w * 1.05, "236,230,236", 0.82 * rise * (1 - 0.18 * rest), [1, 0.62, 0.4, 0.3], 4);
    glow(g, l.x, l.y, 30 * k, "255,246,226", 0.5 * rise);
    for (let i = 0; i < 26; i++) {
      const y = horizon + 6 + i * 6.4;
      const c = placeOf({ x: sun.x + (at01(i, 5) - 0.5) * (12 + i * 1.5), y }, fit, p.mirrored);
      g.fillStyle = `rgba(255,232,150,${0.62 * step(s, 1.3 + i * 0.025, 0.4)})`;
      g.fillRect(c.x - 11 * k, c.y, (14 + at01(i, 6) * 14) * k, 1.6);
    }
  } else {
    const lights: Point[] = p.scene === "market" ? [{ x: 330, y: 92 }, { x: 24, y: 66 }, { x: 92, y: 140 }, { x: 300, y: 128 }] : [{ x: 112, y: 114 }, { x: 152, y: 176 }];
    for (const v of lights) {
      const c = placeOf(v, fit, p.mirrored);
      glow(g, c.x, c.y, 52 * k, "255,186,104", 0.42 * rays);
    }
  }
  drawSmallLights(g, p, step(s, 1.2, 1));
  g.restore();

  // The finds join up, and each throws its light down to its own numbered lamp.
  const each = 0.95 / Math.max(1, n - 1);
  const pitch = Math.min(46 * k, (fit.w - 44) / Math.max(1, n - 1));
  const medal = Math.min(13 * k, pitch * 0.36);
  const lamps = finds.map((_, i) => ({ x: fit.w / 2 + (i - (n - 1) / 2) * pitch, y: fit.h - 25 * k }));
  g.save();
  finds.forEach((f, i) => {
    const to = lamps[i]!;
    const fall = step(s, 0.5 + i * each * 0.7, 0.5);
    const a = 0.5 * fall * (1 - rest);
    if (a <= 0) return;
    const angle = Math.atan2(to.y - f.at.y, to.x - f.at.x);
    const length = Math.hypot(to.x - f.at.x, to.y - f.at.y);
    const px = -Math.sin(angle);
    const py = Math.cos(angle);
    const fill = g.createLinearGradient(f.at.x, f.at.y, to.x, to.y);
    fill.addColorStop(0, `rgba(${GOLD},${a})`);
    fill.addColorStop(1, `rgba(${GOLD},${a * 0.3})`);
    g.fillStyle = fill;
    const e = length * fall;
    const ex = f.at.x + Math.cos(angle) * e;
    const ey = f.at.y + Math.sin(angle) * e;
    const wide = (2 + 11 * fall) * Math.min(1, pitch / 46 + 0.25);
    g.beginPath();
    g.moveTo(f.at.x + px * 2, f.at.y + py * 2);
    g.lineTo(ex + px * wide, ey + py * wide);
    g.lineTo(ex - px * wide, ey - py * wide);
    g.lineTo(f.at.x - px * 2, f.at.y - py * 2);
    g.closePath();
    g.fill();
  });
  g.restore();
  g.save();
  g.lineCap = "round";
  g.strokeStyle = `rgba(255,238,200,${0.92 - 0.2 * rest})`;
  g.lineWidth = 2;
  g.shadowColor = `rgba(${GOLD},0.8)`;
  g.shadowBlur = 5;
  for (let i = 1; i < n; i++) {
    const a = finds[i - 1]!.at;
    const b = finds[i]!.at;
    const t = Math.max(0, Math.min(1, (s - 0.1 - (i - 1) * each) / each));
    if (t <= 0) break;
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.lineTo(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
    g.stroke();
  }
  g.restore();
  const first = finds[0];
  if (first) glow(g, first.at.x + 6, first.at.y - 6, 32 * k, "255,226,150", 0.5 * step(s, 0, 0.3));
  finds.forEach((f) => drawFound(g, f.at, ringR(f.d, fit), 1, 0));
  g.textAlign = "center";
  g.textBaseline = "middle";
  lamps.forEach((l, i) => {
    const on = step(s, 0.75 + i * each * 0.7, 0.3);
    if (on <= 0) return;
    g.save();
    g.globalAlpha = on;
    glow(g, l.x, l.y, medal * 2.1, GOLD, 0.5);
    circle(g, l.x, l.y, medal);
    g.fillStyle = "rgba(46,42,34,0.68)";
    g.fill();
    g.strokeStyle = RING;
    g.lineWidth = 2.2;
    g.stroke();
    g.fillStyle = "#FFFFFF";
    g.font = `800 ${Math.max(12, Math.round(14 * k))}px Archivo, sans-serif`;
    g.fillText(String(i + 1), l.x, l.y + 0.8);
    g.restore();
  });
}

/** "Beyond the beam". The lamp finds each missed difference in turn and stays on the last. */
export function drawLoss(g: Ctx, p: EndPanel, s: number, found: readonly PaintDiff[]): void {
  const { fit } = p;
  const { lamp } = SCENE_LIGHTS[p.scene];
  const k = fit.w / 390;
  const rest = step(s, 2.5, 0.9);
  dim(g, fit, "17,22,51", (p.missed.length === 1 ? 0.16 : 0.27) * step(s, 0, 0.8));

  // One bolt over the hills, no flicker.
  const flash = step(s, 1.45, 0.08) * (1 - step(s, 1.95, 0.55));
  if (flash > 0) {
    const top = (p.mirrored ? 0.2 : 0.8) * fit.w;
    const lean = p.mirrored ? 1 : -1;
    g.save();
    g.globalCompositeOperation = "lighter";
    glow(g, top, 10, 128 * k, "196,186,255", 0.75 * flash);
    g.restore();
    const reach = fit.h * 0.33;
    g.save();
    g.globalAlpha = flash;
    g.strokeStyle = "#FFFFFF";
    g.lineWidth = 2;
    g.lineJoin = "miter";
    g.shadowColor = "rgba(210,205,255,0.95)";
    g.shadowBlur = 9;
    g.beginPath();
    for (const [i, [x, y]] of ([[0, -0.02], [21, 0.26], [6, 0.21], [42, 0.64], [29, 0.57], [63, 1]] as const).entries()) {
      const px = top + lean * x * k;
      if (i) g.lineTo(px, y * reach);
      else g.moveTo(px, y * reach);
    }
    g.stroke();
    g.restore();
  }

  // The lamp swings out and stops on each in turn.
  const l = placeOf(lamp, fit, p.mirrored);
  const targets = [...p.missed].sort((a, b) => a.x - b.x || a.y - b.y).map((d) => ({ d, at: placeOf(d, fit, p.mirrored) }));
  if (p.mirrored) targets.reverse();
  const n = targets.length;
  const begin = 0.7;
  const gap = n > 1 ? Math.min(0.45, 1.5 / (n - 1)) : 0;
  const when = (i: number) => begin + 0.75 + i * gap;
  const on = step(s, begin, 0.5);
  const spots = [{ x: p.mirrored ? -40 : fit.w + 40, y: l.y - 20 }, ...targets.map((t) => t.at)];
  let aim = spots[0]!;
  spots.slice(1).forEach((to, i) => {
    const t = i === 0 ? step(s, begin, 0.75) : step(s, when(i - 1), gap);
    aim = { x: aim.x + (to.x - aim.x) * t, y: aim.y + (to.y - aim.y) * t };
  });
  const angle = Math.atan2(aim.y - l.y, aim.x - l.x);
  const length = Math.max(90 * k, Math.hypot(aim.x - l.x, aim.y - l.y) + 34 * k);
  // Laid over the picture, not added to it, so it stays the signed pale blue and never burns white.
  const beam = on * (1 - 0.12 * rest) * Math.min(1, 0.6 + (0.4 * length) / (300 * k));
  softWedge(g, l, angle, Math.min(0.26, Math.atan((44 * k) / length)), length, "186,214,240", 0.68 * beam, [1, 0.66, 0.46, 0], 1);
  softWedge(g, l, angle, Math.min(0.14, Math.atan((23 * k) / length)), length, "232,238,244", 0.3 * beam, [1, 0.6, 0.4, 0], 1);
  // The lamp's own light, over the beam's root.
  const halo = on * (1 - 0.35 * rest);
  glow(g, l.x, l.y, 72 * k, "250,238,212", (p.scene === "harbour" ? 0.8 : 0.55) * halo);
  glow(g, l.x, l.y, 22 * k, "255,250,236", (p.scene === "harbour" ? 0.75 : 0.35) * halo);

  found.forEach((d) => drawFound(g, placeOf(d, fit, p.mirrored), ringR(d, fit), 1, 0));
  targets.forEach(({ d, at }, i) => {
    const lit = step(s, when(i) - 0.15, 0.3);
    if (lit <= 0) return;
    const r = ringR(d, fit);
    const since = Math.max(0, s - when(i));
    // A pool of the lamp's light on what was missed.
    circle(g, at.x, at.y, r);
    g.fillStyle = `rgba(164,214,232,${0.3 * lit})`;
    g.fill();
    glow(g, at.x, at.y, r * 2.4, "150,214,234", 0.5 * lit);
    // Rings spread out over the water, then lie close.
    for (let j = 0; j < 3; j++) {
      const spread = step(since, j * 0.08, 0.45) * (1 - 0.72 * step(since, 0.9, 0.7));
      circle(g, at.x, at.y, r + (8 + j * 17 * spread + j * 3) * Math.min(1, 0.35 + spread));
      g.strokeStyle = `rgba(${CYAN},${lit * (0.62 - j * 0.12)})`;
      g.lineWidth = 1.6;
      g.stroke();
    }
    const dash = (Math.PI * 2 * r) / 14;
    g.lineCap = "round";
    g.setLineDash([dash * 0.56, dash * 0.44]);
    for (const [width, colour] of [[5.4, `rgba(14,34,62,${0.8 * lit})`], [3, `rgba(${CYAN},${lit})`]] as const) {
      g.lineWidth = width;
      g.strokeStyle = colour;
      circle(g, at.x, at.y, r);
      g.stroke();
    }
    g.setLineDash([]);
  });

  // Rain in pairs of strokes, thinning as it passes.
  const rain = step(s, 0.1, 0.6);
  const drops = Math.round(64 * (fit.w * fit.h) / (390 * 378));
  g.lineCap = "round";
  g.lineWidth = 1;
  for (let i = 0; i < drops; i++) {
    const a = rain * (0.3 + 0.35 * at01(i, 9)) * (i % 3 ? 1 : 1 - 0.8 * rest);
    const x = at01(i, 7) * (fit.w + 40);
    const y = ((at01(i, 8) + s * (0.9 + at01(i, 10) * 0.3)) % 1) * (fit.h + 40) - 20;
    const run = 12 + at01(i, 11) * 6;
    g.strokeStyle = `rgba(214,226,255,${a})`;
    g.beginPath();
    for (const dx of i % 2 ? [0, 7] : [0]) {
      g.moveTo(x + dx, y);
      g.lineTo(x + dx - run * 0.38, y + run);
    }
    g.stroke();
  }
}
