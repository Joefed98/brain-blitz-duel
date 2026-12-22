/**
 * Landing Lights' art (Dec 2026, landingRev 1): the signed round-3 mockup's night airfield
 * (docs/mockups/new-games-dec-2026/landing.html) drawn on a canvas in world px (360 × 640).
 *
 * Display only: it reads the sim's state (lib/arcade/landing.ts) and never writes to it. The ground, runways, lamps and
 * fog are static and painted once into a device layer; planes, paths, rings, the rabbit strobes, the beacon and the
 * finish are drawn each frame from the state's tick. Every light is drawn as in the mockup: a soft bloom, a hard core and
 * a short wet streak below it. Plane bodies fit the sim's touch radius (LL_R, 18 px; the bounds rule): a propeller
 * plane's wings and nose, a jet's nose and tail and a helicopter's rotor all reach 18 px from the centre.
 */
import { fillAbove, fillBelow, fillSides } from "./arenaFills.renderer";
import type { ArenaSceneView } from "./arenaScene.renderer";
import { deviceLayer } from "./cache.renderer";
import { drawHudPill, HUD_PILL_FONT, HUD_PILL_GAP } from "./hudPill.renderer";
import { finishPlaqueAge, finishPlaqueLive } from "./finishPlaque.renderer";
import {
  landingLevelSpec,
  landingRunways,
  landingScoreParts,
  llLineEnd,
  LL_APPROACH,
  LL_FP,
  LL_FUEL_TICKS,
  LL_H,
  LL_HELI_C,
  LL_HELIPAD,
  LL_KIND_HELI,
  LL_KIND_JET,
  LL_R,
  LL_RUN_TICKS,
  LL_W,
  type LandingLevel,
  type LandingRunway,
  type LandingState,
} from "./landing";

/* ---- Colours (the mockup's) ---- */

/** Each runway colour with its shape, so colour is never the only cue. */
export const LL_COLOURS: readonly { name: string; hex: string; sym: "circle" | "tri" | "square" | "diamond" }[] = [
  { name: "Orange", hex: "#ff8a3d", sym: "circle" },
  { name: "Cyan", hex: "#3fdcff", sym: "tri" },
  { name: "Lime", hex: "#8cf060", sym: "square" },
  { name: "Violet", hex: "#c58bff", sym: "diamond" },
];
const HELI_HEX = "#f2f4ff";
const WARN = "#ff5a6e";
const EDGE = "#ffe2a8";
const TAXI_C = "#5cf08a";
const END = "#ff4a4a";
const SODIUM = "#ffb45e";

/** The scenery's scale: the mockup's k at this world's width (24 px runways at k = 1). */
const K = 1.23;
const RW_W = 24 * K;
const APRON = { x: 0.46 * LL_W, y: 0.6 * LL_H, w: 76 * K, h: 44 * K };
const TOWER = { x: APRON.x + APRON.w / 2 + 15 * K, y: APRON.y };

/** A plane body's scale, so its far points sit on the touch radius (prop wings/nose, jet nose/tail, rotor and boom). */
const PROP_SCALE = LL_R / 15.6;
const JET_SCALE = LL_R / 18;
const HELI_SCALE = LL_R / 18.2;

/**
 * How far each kind's drawn body reaches from its centre (px): the outline's farthest point at its scale (a
 * helicopter's rotor disc and tail boom). The bounds rule holds it within 2 px of the touch radius (landing-check).
 */
export function landingArtReach(kind: number): number {
  if (kind === LL_KIND_HELI) return Math.max(14, 18.2) * HELI_SCALE;
  const segs = kind === LL_KIND_JET ? JET : PLANE;
  const scale = kind === LL_KIND_JET ? JET_SCALE : PROP_SCALE;
  let far = 0;
  for (const s of segs) {
    const n = s.slice(1) as number[];
    for (let i = 0; i + 1 < n.length; i += 2) far = Math.max(far, Math.hypot(n[i]!, n[i + 1]!));
  }
  return far * scale;
}

export const llColourHex = (c: number): string => (c === LL_HELI_C ? HELI_HEX : (LL_COLOURS[c]?.hex ?? HELI_HEX));

function rgba(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a))})`;
}

/** A small seeded generator for the scenery's fixed scatter (display only; never the sim's). */
function scatter(seed: number): () => number {
  let x = seed >>> 0 || 1;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return (x >>> 0) / 4294967296;
  };
}

/* ---- Shapes ---- */

type Seg = readonly (string | number)[];
/** The mockup's plane and jet outlines (SVG M/L/C/Z, absolute), traced with path calls (no Path2D, so Node renders work). */
function parsePath(d: string): Seg[] {
  const out: Seg[] = [];
  const re = /([MLCZ])([^MLCZ]*)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(d))) out.push([m[1]!, ...(m[2]!.trim() ? m[2]!.trim().split(/[\s,]+/).map(Number) : [])]);
  return out;
}
const PLANE = parsePath(
  "M15 0C15 -1.5 13.6 -2.3 11 -2.3L4 -2.3L-3 -12.5L-6.8 -12.5L-3.4 -2.3L-10 -2.3L-13 -6.6L-15.6 -6.6L-14 0L-15.6 6.6L-13 6.6L-10 2.3L-3.4 2.3L-6.8 12.5L-3 12.5L4 2.3L11 2.3C13.6 2.3 15 1.5 15 0Z",
);
const JET = parsePath(
  "M18 0C18 -1.3 16.4 -1.9 13.5 -1.9L5 -1.9L-6.5 -11.5L-9.6 -11.5L-3.4 -1.9L-11.5 -1.9L-15.5 -6.2L-17.6 -6.2L-15.6 0L-17.6 6.2L-15.5 6.2L-11.5 1.9L-3.4 1.9L-9.6 11.5L-6.5 11.5L5 1.9L13.5 1.9C16.4 1.9 18 1.3 18 0Z",
);
function trace(ctx: CanvasRenderingContext2D, segs: readonly Seg[]): void {
  ctx.beginPath();
  for (const s of segs) {
    const n = s as (string | number)[];
    if (n[0] === "M") ctx.moveTo(n[1] as number, n[2] as number);
    else if (n[0] === "L") ctx.lineTo(n[1] as number, n[2] as number);
    else if (n[0] === "C") ctx.bezierCurveTo(n[1] as number, n[2] as number, n[3] as number, n[4] as number, n[5] as number, n[6] as number);
    else ctx.closePath();
  }
}

/** A runway's symbol, upright, centred on (0, 0). */
function symbolPath(ctx: CanvasRenderingContext2D, sym: string, r: number): void {
  ctx.beginPath();
  if (sym === "circle") ctx.arc(0, 0, r, 0, Math.PI * 2);
  else if (sym === "tri") {
    ctx.moveTo(0, -r * 1.1);
    ctx.lineTo(r * 1.05, r * 0.8);
    ctx.lineTo(-r * 1.05, r * 0.8);
    ctx.closePath();
  } else if (sym === "square") ctx.rect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7);
  else if (sym === "diamond") {
    ctx.moveTo(0, -r * 1.15);
    ctx.lineTo(r * 1.15, 0);
    ctx.lineTo(0, r * 1.15);
    ctx.lineTo(-r * 1.15, 0);
    ctx.closePath();
  } else {
    // The helipad's "H" as a shape (helicopters' colour).
    ctx.rect(-r * 0.8, -r, r * 0.45, r * 2);
    ctx.rect(r * 0.35, -r, r * 0.45, r * 2);
    ctx.rect(-r * 0.4, -r * 0.22, r * 0.8, r * 0.44);
  }
}
const symOf = (c: number): string => (c === LL_HELI_C ? "heli" : (LL_COLOURS[c]?.sym ?? "circle"));

/** A soft round glow (the mockup's blurred circles), as a radial gradient. */
function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, hex: string, a: number): void {
  if (a <= 0.01 || r <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(hex, a));
  g.addColorStop(0.45, rgba(hex, a * 0.45));
  g.addColorStop(1, rgba(hex, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Lights as in the mockup: [x, y, r, colour, strength]; a wet streak below, a bloom, a hard core, a white centre. */
type Light = readonly [number, number, number, string, number];
function lights(ctx: CanvasRenderingContext2D, list: readonly Light[], wet = 0.55): void {
  if (wet > 0)
    for (const [x, y, r, c, st] of list) {
      if (st <= 0.02) continue;
      const g = ctx.createLinearGradient(x, y, x, y + r * 8);
      g.addColorStop(0, rgba(c, 0.32 * st * wet));
      g.addColorStop(1, rgba(c, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x, y + r * 4.2, r * 0.9, r * 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  for (const [x, y, r, c, st] of list) if (st > 0.02) glow(ctx, x, y, r * 3.4, c, 0.6 * st);
  for (const [x, y, r, c, st] of list) {
    if (st <= 0.02) continue;
    ctx.fillStyle = rgba(c, Math.min(1, 0.5 + st));
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rgba("#ffffff", 0.85 * st);
    ctx.beginPath();
    ctx.arc(x, y, r * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A point in a runway's own frame (along, across), in world px. */
const rwPt = (r: LandingRunway, al: number, ac: number): [number, number] => [r.x + al * r.dx - ac * r.dy, r.y + al * r.dy + ac * r.dx];

/* ---- The static ground ---- */

function paintGround(ctx: CanvasRenderingContext2D, level: LandingLevel, opts: { lit: boolean; parked: number }): void {
  const W = LL_W;
  const H = LL_H;
  const heli = landingLevelSpec(level).heliEvery > 0;
  const bg = ctx.createRadialGradient(W * 0.52, H * 0.44, 0, W * 0.52, H * 0.44, Math.hypot(W, H) * 0.8);
  bg.addColorStop(0, "#0d1a26");
  bg.addColorStop(0.6, "#08111b");
  bg.addColorStop(1, "#03060b");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  // Grass: big soft dark-teal patches, then a fine grain (the mockup's turbulence, fixed scatter).
  const rnd = scatter(9);
  for (let i = 0; i < 46; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const r = 30 + rnd() * 70;
    glow(ctx, x, y, r, "#163a33", 0.28 + rnd() * 0.22);
  }
  ctx.fillStyle = "rgba(190,215,255,0.05)";
  for (let i = 0; i < 900; i++) ctx.fillRect(Math.floor(rnd() * W), Math.floor(rnd() * H), 1, 1);
  // The perimeter road with sodium lamps.
  ctx.strokeStyle = "#121b26";
  ctx.lineWidth = 6;
  roundRect(ctx, 9, 9, W - 18, H - 18, 18);
  ctx.stroke();
  const lamps: Light[] = [];
  const a = W - 18;
  const b = H - 18;
  const per = 2 * (a + b);
  for (let d = 20; d < per; d += 58) {
    let x: number;
    let y: number;
    if (d < a) [x, y] = [9 + d, 9];
    else if (d < a + b) [x, y] = [W - 9, 9 + d - a];
    else if (d < 2 * a + b) [x, y] = [W - 9 - (d - a - b), H - 9];
    else [x, y] = [9, H - 9 - (d - 2 * a - b)];
    glow(ctx, x, y, 16, SODIUM, 0.32);
    lamps.push([x, y, 1.1, SODIUM, 0.7]);
  }
  // Taxiways: dark asphalt from each runway to the apron, green centre lights.
  const taxiLights: Light[] = [];
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const r of landingRunways(level)) {
    const [mx, my] = rwPt(r, r.len * 0.7, 0);
    const cx = (mx + APRON.x) / 2;
    const cy = my;
    for (const [w, col] of [
      [13 * K, "#0a0f16"],
      [10 * K, "#1a2230"],
    ] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.quadraticCurveTo(cx, cy, APRON.x, APRON.y);
      ctx.stroke();
    }
    for (let i = 1; i < 9; i++) {
      const f = i / 9;
      const x = (1 - f) * (1 - f) * mx + 2 * (1 - f) * f * cx + f * f * APRON.x;
      const y = (1 - f) * (1 - f) * my + 2 * (1 - f) * f * cy + f * f * APRON.y;
      taxiLights.push([x, y, 0.9, TAXI_C, 0.75]);
    }
  }
  if (heli) {
    ctx.strokeStyle = "#1a2230";
    ctx.lineWidth = 8 * K;
    ctx.beginPath();
    ctx.moveTo(LL_HELIPAD.x, LL_HELIPAD.y);
    ctx.lineTo(APRON.x, APRON.y);
    ctx.stroke();
  }
  // The apron: concrete under two sodium floods, a puddle, parked planes, the terminal with lit windows.
  const { x: ax, y: ay, w: aw, h: ah } = APRON;
  ctx.fillStyle = "#1b2431";
  roundRect(ctx, ax - aw / 2, ay - ah / 2, aw, ah, 6);
  ctx.fill();
  ctx.strokeStyle = "#2a3648";
  ctx.lineWidth = 1;
  ctx.stroke();
  glow(ctx, ax - aw * 0.28, ay - ah * 0.1, aw * 0.5, SODIUM, 0.36);
  glow(ctx, ax + aw * 0.3, ay + ah * 0.15, aw * 0.46, SODIUM, 0.3);
  ctx.fillStyle = "rgba(11,17,25,0.8)";
  ctx.beginPath();
  ctx.ellipse(ax + aw * 0.12, ay + ah * 0.28, 11 * K, 4 * K, 0, 0, Math.PI * 2);
  ctx.fill();
  glow(ctx, ax + aw * 0.1, ay + ah * 0.28, 7 * K, "#ffcf8a", 0.4);
  for (let i = 0; i < opts.parked; i++) {
    const px = ax - aw / 2 + 11 * K + (i % 4) * 17 * K;
    const py = ay - ah / 2 + 12 * K + Math.floor(i / 4) * 19 * K;
    for (const [dx, dy, fill, al] of [
      [2, 3, "#000000", 0.45],
      [0, 0, opts.lit ? "#f4ecdc" : "#8a95aa", 0.92],
    ] as const) {
      ctx.save();
      ctx.translate(px + dx, py + dy);
      ctx.rotate(-Math.PI / 2);
      ctx.scale(0.44 * K, 0.44 * K);
      ctx.globalAlpha = al;
      ctx.fillStyle = fill;
      trace(ctx, PLANE);
      ctx.fill();
      ctx.restore();
    }
  }
  const tbx = ax - aw / 2;
  const tby = ay + ah / 2 + 5 * K;
  const tbw = aw * 0.72;
  const tbh = 12 * K;
  ctx.fillStyle = "#141b26";
  roundRect(ctx, tbx, tby, tbw, tbh, 2);
  ctx.fill();
  ctx.strokeStyle = "#273246";
  ctx.stroke();
  for (let x = tbx + 4; x < tbx + tbw - 3; x += 4.5) {
    ctx.fillStyle = rgba("#ffcf7a", Math.floor(x * 7) % 5 ? 0.75 : 0.15);
    ctx.fillRect(x, tby + 3, 2.6, tbh - 6);
  }
  ctx.fillStyle = "rgba(255,207,122,0.12)";
  ctx.fillRect(tbx, tby + tbh, tbw, 6);
  // The tower (its turning beacon is drawn each frame).
  const { x: tx, y: ty } = TOWER;
  glow(ctx, tx + 2, ty + 3, 13 * K, "#000000", 0.5);
  ctx.fillStyle = "#1d2a3c";
  ctx.strokeStyle = "#3a5374";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(tx, ty, 9.5 * K, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#0e1622";
  ctx.strokeStyle = "rgba(127,182,216,0.5)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(tx, ty, 6 * K, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  lamps.push([tx, ty, 2.6 * K, "#c8fff0", 1]);
  if (heli) {
    const { x: hx, y: hy } = LL_HELIPAD;
    ctx.fillStyle = "#18222f";
    ctx.strokeStyle = "rgba(233,238,255,0.7)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hx, hy, 20 * K, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,224,107,0.6)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(hx, hy, 16 * K, 0, Math.PI * 2);
    ctx.stroke();
    ctx.save();
    ctx.translate(hx, hy);
    ctx.fillStyle = rgba(HELI_HEX, 0.92);
    symbolPath(ctx, "heli", 8 * K);
    ctx.fill();
    ctx.restore();
    for (let i = 0; i < 8; i++) {
      const an = (i * Math.PI) / 4;
      lamps.push([hx + Math.cos(an) * 24 * K, hy + Math.sin(an) * 24 * K, 1.3, "#ffe06b", 0.9]);
    }
  }
  lights(ctx, [...lamps, ...taxiLights], 0.45);
  for (const r of landingRunways(level)) paintRunway(ctx, r, opts.lit);
  paintAtmos(ctx, opts.lit);
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** A runway: the colour spill, shoulder, wet asphalt, rubber marks, piano keys, centre line, its symbol and its lights. */
export function paintRunway(ctx: CanvasRenderingContext2D, r: LandingRunway, lit: boolean): void {
  const col = LL_COLOURS[r.c]!;
  const L = r.len;
  const W = RW_W;
  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.rotate((r.ang * Math.PI) / 180);
  // The colour spill on the ground.
  // The colour spill on the ground: a soft oval glow under the runway and its approach (fading at every edge).
  const sa = 0.07 + (lit ? 0.1 : 0);
  const half = (L + 70 * K) / 2;
  ctx.save();
  ctx.translate(half - 64 * K, 0);
  ctx.scale(1, (W * 1.4) / half);
  const spill = ctx.createRadialGradient(0, 0, 0, 0, 0, half);
  spill.addColorStop(0, rgba(col.hex, sa * 1.8));
  spill.addColorStop(0.6, rgba(col.hex, sa * 1.1));
  spill.addColorStop(1, rgba(col.hex, 0));
  ctx.fillStyle = spill;
  ctx.fillRect(-half, -half, half * 2, half * 2);
  ctx.restore();
  ctx.fillStyle = "#0a0e15";
  roundRect(ctx, -3, -W / 2 - 3, L + 6, W + 6, 4);
  ctx.fill();
  const as = ctx.createLinearGradient(0, -W / 2, 0, W / 2);
  as.addColorStop(0, "#1b2330");
  as.addColorStop(0.42, "#242e3d");
  as.addColorStop(0.5, "#2c3849");
  as.addColorStop(0.58, "#222b39");
  as.addColorStop(1, "#151b26");
  ctx.fillStyle = as;
  roundRect(ctx, 0, -W / 2, L, W, 3);
  ctx.fill();
  ctx.strokeStyle = "#334055";
  ctx.lineWidth = 0.8;
  ctx.stroke();
  const rnd = scatter(r.c * 17 + 3);
  ctx.fillStyle = "rgba(7,9,13,0.35)";
  for (let i = 0; i < 7; i++) ctx.fillRect(14 * K + rnd() * L * 0.3, (rnd() - 0.5) * W * 0.5, 16 + rnd() * 26, 1.6 + rnd() * 2);
  ctx.fillStyle = "rgba(232,237,246,0.55)";
  for (let i = 0; i < 4; i++) for (const sy of [-1, 1]) ctx.fillRect(7, sy * (2.4 + i * 2.6) - (sy < 0 ? 1.6 : 0), 9 * K, 1.6);
  ctx.fillStyle = "rgba(232,237,246,0.38)";
  for (let x = 34 * K; x < L - 12; x += 17) ctx.fillRect(x, -0.9, 8, 1.8);
  ctx.fillStyle = "rgba(207,224,255,0.06)";
  ctx.fillRect(L * 0.08, -W * 0.14, L * 0.86, W * 0.12);
  // The runway's symbol near the threshold, upright on screen.
  ctx.translate(22 * K, 0);
  ctx.rotate((-r.ang * Math.PI) / 180);
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  symbolPath(ctx, col.sym, 7 * K);
  ctx.fill();
  ctx.translate(-0.8, -0.8);
  ctx.fillStyle = col.hex;
  symbolPath(ctx, col.sym, 7 * K);
  ctx.fill();
  ctx.restore();
  // Lights in world space, so the wet streaks fall straight down the screen.
  const ls: Light[] = [];
  const litv = lit ? 1 : 0;
  for (let x = 6; x <= L - 4; x += 13)
    for (const sy of [-1, 1]) {
      const [px, py] = rwPt(r, x, sy * (W / 2 + 3));
      ls.push([px, py, 1.25 + litv * 0.3, EDGE, 0.55 + 0.45 * litv]);
    }
  for (let i = -3; i <= 3; i++) {
    const [px, py] = rwPt(r, 1, i * (W / 7.4));
    ls.push([px, py, 1.4, col.hex, 0.95]);
  }
  for (const sy of [-1, -0.33, 0.33, 1]) {
    const [px, py] = rwPt(r, L - 2, sy * W * 0.36);
    ls.push([px, py, 1.3, END, 0.9]);
  }
  const AL = 60 * K;
  for (let d = 8 * K; d <= AL; d += 7 * K) {
    const [px, py] = rwPt(r, -d, 0);
    ls.push([px, py, 1.15, col.hex, lit ? 0.95 : 0.6]);
  }
  for (let i = -3; i <= 3; i++)
    if (i) {
      const [px, py] = rwPt(r, -32 * K, i * 4.2 * K);
      ls.push([px, py, 1.1, col.hex, lit ? 0.9 : 0.55]);
    }
  lights(ctx, ls);
}

/** Fog banks, the moonlit sheen and the vignette (static: the mockup's fog drifts 14 px, held still here). */
function paintAtmos(ctx: CanvasRenderingContext2D, dawn: boolean): void {
  const W = LL_W;
  const H = LL_H;
  const rnd = scatter(31);
  for (let i = 0; i < 6; i++) {
    const x = (rnd() * 1.3 - 0.15) * W;
    const y = (0.1 + rnd() * 0.85) * H;
    const rx = (0.5 + rnd() * 0.5) * W;
    const ry = 40 + rnd() * 60;
    const a = (dawn ? 0.04 : 0.1) + rnd() * 0.07;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, `rgba(143,176,220,${0.5 * a})`);
    g.addColorStop(1, "rgba(169,196,230,0)");
    ctx.fillStyle = g;
    ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
    ctx.restore();
  }
  const sh = ctx.createLinearGradient(0, 0, W, H);
  sh.addColorStop(0.2, "rgba(188,212,255,0)");
  sh.addColorStop(0.45, "rgba(188,212,255,0.07)");
  sh.addColorStop(0.7, "rgba(188,212,255,0)");
  ctx.fillStyle = sh;
  ctx.fillRect(0, 0, W, H);
  const vg = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.hypot(W, H) * 0.51);
  vg.addColorStop(0.55, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(0,0,0,0.62)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
}

/* ---- Moving things ---- */

/** The tower's turning beacon: alternate green and white sweeps. */
function drawBeacon(ctx: CanvasRenderingContext2D, t: number): void {
  const { x: tx, y: ty } = TOWER;
  const ba = t * 0.9 + 0.6;
  for (const [off, col] of [
    [0, "#d8fff0"],
    [Math.PI, "#7dffb0"],
  ] as const) {
    const an = ba + off;
    const L = 150;
    const g = ctx.createRadialGradient(tx, ty, 0, tx, ty, L);
    g.addColorStop(0, rgba(col, 0.12));
    g.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx + Math.cos(an - 0.16) * L, ty + Math.sin(an - 0.16) * L);
    ctx.lineTo(tx + Math.cos(an + 0.16) * L, ty + Math.sin(an + 0.16) * L);
    ctx.closePath();
    ctx.fill();
  }
}

/** The approach lights' "rabbit": a white strobe running in toward each threshold twice a second; a runway with a plane
 *  cleared to it lights its approach brighter. */
function drawRabbits(ctx: CanvasRenderingContext2D, runways: readonly LandingRunway[], t: number, busy: ReadonlySet<number>): void {
  const ls: Light[] = [];
  const AL = 60 * K;
  for (const r of runways) {
    const ph = (((t * 2) % 1) + 1) % 1;
    const [rx, ry] = rwPt(r, -(AL - ph * (AL - 8 * K)), 0);
    ls.push([rx, ry, 2.2, "#ffffff", 1]);
    if (busy.has(r.c))
      for (let d = 8 * K; d <= AL; d += 7 * K) {
        const [px, py] = rwPt(r, -d, 0);
        ls.push([px, py, 1.15, LL_COLOURS[r.c]!.hex, 0.5]);
      }
  }
  lights(ctx, ls);
}

export interface LandingPlaneLook {
  c: number;
  kind: number;
  x: number;
  y: number;
  /** Heading (radians; 0 east). */
  a: number;
  /** On the ground (the shadow sits close). */
  ground?: boolean;
  /** Touched (the loss). */
  hit?: boolean;
  scale?: number;
  alpha?: number;
}

/** A plane: shadow below (it is in the air), landing-light cone ahead, lit body, symbol disc, nav lights, tail strobe. */
/**
 * The night field carried out to the screen's edges (the arena scene; display only, painted once per size): the ground's
 * edge colour with dim grass and a fine grain, so a tall phone shows no black band below the airfield.
 */
export function landingScene(ctx: CanvasRenderingContext2D, view: ArenaSceneView): void {
  const rects = [fillAbove(view), fillBelow(view), ...fillSides(view)].filter((r): r is NonNullable<typeof r> => r !== null);
  if (!rects.length) return;
  ctx.save();
  ctx.beginPath();
  for (const r of rects) ctx.rect(r.x, r.y, r.w, r.h);
  ctx.clip();
  ctx.fillStyle = "#03060b";
  ctx.fillRect(view.left, view.top, view.right - view.left, view.bottom - view.top);
  const rnd = scatter(23);
  const w = view.right - view.left;
  const h = view.bottom - view.top;
  for (let i = 0; i < 40; i++) glow(ctx, view.left + rnd() * w, view.top + rnd() * h, 30 + rnd() * 60, "#163a33", 0.12 + rnd() * 0.1);
  ctx.fillStyle = "rgba(190,215,255,0.035)";
  for (let i = 0; i < 700; i++) ctx.fillRect(Math.floor(view.left + rnd() * w), Math.floor(view.top + rnd() * h), 1, 1);
  ctx.restore();
}

export function drawLandingPlane(ctx: CanvasRenderingContext2D, pl: LandingPlaneLook, t: number): void {
  const hex = llColourHex(pl.c);
  const air = pl.ground ? 0.35 : 1;
  const ca = Math.cos(pl.a);
  const sa = Math.sin(pl.a);
  const m = pl.scale ?? 1;
  ctx.save();
  if (pl.alpha !== undefined) ctx.globalAlpha *= pl.alpha;
  ctx.translate(pl.x, pl.y);
  if (pl.kind !== LL_KIND_HELI) {
    // The landing lights: a cone ahead and a pool where it meets the ground (light, not body).
    ctx.save();
    ctx.rotate(pl.a);
    ctx.scale(1.2 * m, 1.2 * m);
    ctx.globalCompositeOperation = "screen";
    const cg = ctx.createLinearGradient(12, 0, 72, 0);
    cg.addColorStop(0, `rgba(255,246,220,${pl.hit ? 0.15 : 0.44})`);
    cg.addColorStop(0.55, `rgba(255,240,200,${pl.hit ? 0.04 : 0.11})`);
    cg.addColorStop(1, "rgba(255,240,200,0)");
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(12, -2.4);
    ctx.lineTo(66, -17);
    ctx.quadraticCurveTo(72, 0, 66, 17);
    ctx.lineTo(12, 2.4);
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.translate(50, 0);
    ctx.scale(15 / 11, 1);
    glow(ctx, 0, 0, 11, "#fff3d6", 0.3);
    ctx.restore();
    ctx.restore();
  }
  glow(ctx, 0, 0, LL_R * 1.6 * m, pl.hit ? WARN : hex, pl.hit ? 0.45 : 0.2);
  if (pl.kind === LL_KIND_HELI) {
    const k = HELI_SCALE * m;
    ctx.save();
    ctx.translate(7 * air, 11 * air);
    ctx.fillStyle = "rgba(0,0,0,0.42)";
    ctx.beginPath();
    ctx.ellipse(0, 0, 11 * k, 7 * k, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.rotate(pl.a);
    ctx.scale(k, k);
    ctx.fillStyle = "#cdd5ea";
    roundRect(ctx, -18.2, -1.6, 12, 3.2, 1.5);
    ctx.fill();
    ctx.fillStyle = HELI_HEX;
    ctx.strokeStyle = "#0a0f1a";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 5.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(159,216,255,0.8)";
    ctx.beginPath();
    ctx.ellipse(2.6, -1.2, 3.6, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(242,244,255,0.08)";
    ctx.strokeStyle = "rgba(242,244,255,0.4)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const sp = t * 9;
    ctx.strokeStyle = HELI_HEX;
    ctx.lineWidth = 1.8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-13 * Math.cos(sp), -13 * Math.sin(sp));
    ctx.lineTo(13 * Math.cos(sp), 13 * Math.sin(sp));
    ctx.moveTo(13 * Math.sin(sp), -13 * Math.cos(sp));
    ctx.lineTo(-13 * Math.sin(sp), 13 * Math.cos(sp));
    ctx.stroke();
    ctx.restore();
    lights(ctx, [[-17 * k * ca, -17 * k * sa, 1.3, END, 1]], 0);
    ctx.restore();
    return;
  }
  const jet = pl.kind === LL_KIND_JET;
  const k = (jet ? JET_SCALE : PROP_SCALE) * m;
  if (jet) {
    // The jet's exhaust trails, in its colour.
    ctx.strokeStyle = rgba(hex, 0.32);
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (const o of [-6, 6]) {
      ctx.moveTo((-19 * ca - o * sa) * k, (-19 * sa + o * ca) * k);
      ctx.lineTo((-44 * ca - o * sa) * k, (-44 * sa + o * ca) * k);
    }
    ctx.stroke();
  }
  const shape = jet ? JET : PLANE;
  ctx.save();
  ctx.translate(7 * air * k, 11 * air * k);
  ctx.rotate(pl.a);
  ctx.scale(k, k);
  ctx.fillStyle = "rgba(0,0,0,0.42)";
  trace(ctx, shape);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.rotate(pl.a);
  ctx.scale(k, k);
  trace(ctx, shape);
  ctx.fillStyle = pl.hit ? "#ff8a96" : hex;
  ctx.fill();
  const hl = ctx.createLinearGradient(0, -13, 0, 13);
  hl.addColorStop(0, "rgba(255,255,255,0.55)");
  hl.addColorStop(0.5, "rgba(255,255,255,0.08)");
  hl.addColorStop(1, "rgba(0,0,0,0.25)");
  ctx.fillStyle = hl;
  ctx.fill();
  ctx.strokeStyle = pl.hit ? "#ffffff" : "#05080f";
  ctx.lineWidth = pl.hit ? 1.6 : 1.1;
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.beginPath();
  ctx.moveTo(-12, -1.2);
  ctx.lineTo(13, -1.2);
  ctx.bezierCurveTo(14.4, -1, 14.4, 1, 13, 1.2);
  ctx.lineTo(-12, 1.2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(10,15,26,0.75)";
  ctx.beginPath();
  ctx.moveTo(9, -1.3);
  ctx.lineTo(12.6, -0.7);
  ctx.lineTo(12.6, 0.7);
  ctx.lineTo(9, 1.3);
  ctx.closePath();
  ctx.fill();
  ctx.translate(-1.5, 0);
  ctx.rotate(-pl.a);
  ctx.fillStyle = "rgba(10,15,26,0.85)";
  ctx.beginPath();
  ctx.arc(0, 0, 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  symbolPath(ctx, symOf(pl.c), 2.7);
  ctx.fill();
  ctx.restore();
  // Nav lights: red on the left wingtip, green on the right, a white strobe at the tail.
  const wt = (lx: number, ly: number): [number, number] => [(lx * ca - ly * sa) * k, (lx * sa + ly * ca) * k];
  const strobe = (t * 1.25 + ((pl.x * 7) % 7) / 7) % 1 < 0.18 ? 1 : 0.25;
  const span = jet ? 11 : 12.6;
  lights(
    ctx,
    [
      [...wt(-5, -span), 1.3, "#ff4040", 1],
      [...wt(-5, span), 1.3, "#40ff7a", 1],
      [...wt(jet ? -16 : -14.5, 0), 1.2, "#ffffff", strobe],
    ],
    0,
  );
  ctx.restore();
}

/** Low fuel: an amber ring that drains (red under a quarter), with a small tag above the plane. */
function drawFuel(ctx: CanvasRenderingContext2D, x: number, y: number, f: number): void {
  const r = 28;
  const col = f < 0.25 ? "#ff5a4a" : "#ffb547";
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(0,0,0,0.55)";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  if (f > 0) {
    ctx.strokeStyle = col;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f);
    ctx.stroke();
  }
  const ty = y < 120 ? y + r + 18 : y - r - 12;
  const tx = Math.max(36, Math.min(LL_W - 36, x));
  ctx.fillStyle = "rgba(10,6,4,0.86)";
  roundRect(ctx, tx - 30, ty - 10, 60, 18, 9);
  ctx.fill();
  ctx.strokeStyle = col;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = col;
  ctx.font = `800 11px ${HUD_PILL_FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("Low fuel", tx, ty - 0.5);
  ctx.restore();
}

/** An arrival on its way: a glowing tab at the edge in the plane's colour (2 s ahead). */
function drawTab(ctx: CanvasRenderingContext2D, c: number, ex: number, ey: number): void {
  const side = ey < 0 ? 0 : ex > LL_W ? 1 : ey > LL_H ? 2 : 3;
  const inward = [Math.PI / 2, Math.PI, -Math.PI / 2, 0][side]!;
  const cx = Math.max(26, Math.min(LL_W - 26, ex));
  const cy = Math.max(26, Math.min(LL_H - 26, ey));
  const bx = side === 1 ? LL_W - 2 : side === 3 ? 2 : cx;
  const by = side === 0 ? 2 : side === 2 ? LL_H - 2 : cy;
  const hex = llColourHex(c);
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(inward);
  ctx.scale(K, K);
  glow(ctx, 6, 0, 26, hex, 0.35);
  ctx.fillStyle = "rgba(6,10,16,0.85)";
  ctx.beginPath();
  ctx.arc(0, 0, 15, -Math.PI / 2, Math.PI / 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = hex;
  ctx.lineWidth = 2.6;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.arc(0, 0, 15, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(4, -5);
  ctx.lineTo(10, 0);
  ctx.lineTo(4, 5);
  ctx.stroke();
  ctx.restore();
}

function drawWarn(ctx: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, hit: boolean): void {
  ctx.save();
  for (const [x, y] of [
    [ax, ay],
    [bx, by],
  ] as const) {
    ctx.strokeStyle = rgba(WARN, 0.3);
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(x, y, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = rgba(WARN, 0.95);
    ctx.lineWidth = hit ? 3.2 : 2.6;
    ctx.setLineDash(hit ? [] : [7, 5]);
    ctx.beginPath();
    ctx.arc(x, y, 34, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = rgba(WARN, 0.85);
  ctx.lineWidth = 1.6;
  ctx.setLineDash([2, 4]);
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.stroke();
  ctx.restore();
}

/** A float ("+1", "+2 Priority", "Too close"): rises and fades over a second. */
function drawFloat(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, hex: string, size: number, age: number, glowHex?: string): void {
  if (age < 0 || age > 1) return;
  const a = age < 0.75 ? 1 : 1 - (age - 0.75) / 0.25;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.font = `900 ${size}px ${HUD_PILL_FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const half = ctx.measureText(text).width / 2;
  const cx = Math.max(half + 8, Math.min(LL_W - half - 8, x));
  const cy = Math.max(52, y - age * 14);
  if (glowHex) glow(ctx, cx, cy, half + 14, glowHex, 0.35);
  ctx.fillStyle = "rgba(0,0,0,0.6)";
  ctx.fillText(text, cx, cy + 2);
  ctx.fillStyle = hex;
  ctx.fillText(text, cx, cy);
  ctx.restore();
}

/** A plane after touchdown rolling down its runway: a light trail behind, tyre smoke at the touchdown point. */
function drawRolling(ctx: CanvasRenderingContext2D, r: LandingRunway, c: number, kind: number, roll: number, t: number): void {
  const hex = LL_COLOURS[r.c]!.hex;
  const [x, y] = rwPt(r, r.len * roll, 0);
  const fade = roll > 0.85 ? 1 - (roll - 0.85) / 0.15 : 1;
  ctx.save();
  ctx.globalAlpha *= fade;
  ctx.lineCap = "round";
  ctx.strokeStyle = rgba(hex, 0.2);
  ctx.lineWidth = 14 * K;
  ctx.beginPath();
  ctx.moveTo(r.x, r.y);
  ctx.lineTo(x, y);
  ctx.stroke();
  const tr = ctx.createLinearGradient(r.x, r.y, x, y);
  tr.addColorStop(0, rgba(hex, 0));
  tr.addColorStop(1, "rgba(255,243,224,0.95)");
  ctx.strokeStyle = tr;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(r.x, r.y);
  ctx.lineTo(x, y);
  ctx.stroke();
  if (roll < 0.5) {
    const puff = 1 - roll * 2;
    for (const o of [-5, 5]) {
      const [px, py] = rwPt(r, 12 * K - roll * 20, o);
      glow(ctx, px, py, (5 + roll * 16) * K * 1.6, "#c9d3e2", 0.35 * puff);
    }
  }
  drawLandingPlane(ctx, { c, kind, x, y, a: (r.ang * Math.PI) / 180, ground: true, scale: 1 - 0.14 * Math.min(1, roll * 3) }, t);
  ctx.restore();
}

/** A helicopter settling on the pad. */
function drawSettling(ctx: CanvasRenderingContext2D, age: number, t: number): void {
  const fade = age > 0.85 ? 1 - (age - 0.85) / 0.15 : 1;
  drawLandingPlane(ctx, { c: LL_HELI_C, kind: LL_KIND_HELI, x: LL_HELIPAD.x, y: LL_HELIPAD.y, a: -Math.PI / 2, ground: true, scale: 1 - 0.12 * Math.min(1, age * 2), alpha: fade }, t);
}

/* ---- The start hint and the ghost thumb ---- */

function drawThumb(ctx: CanvasRenderingContext2D, x: number, y: number, a: number): void {
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.translate(x, y);
  ctx.rotate((-16 * Math.PI) / 180);
  const fill = ctx.createLinearGradient(0, -22, 0, 60);
  fill.addColorStop(0, "rgba(255,232,220,0.3)");
  fill.addColorStop(1, "rgba(255,232,220,0)");
  const edge = ctx.createLinearGradient(0, -22, 0, 60);
  edge.addColorStop(0, "rgba(255,255,255,0.75)");
  edge.addColorStop(1, "rgba(255,255,255,0)");
  ctx.beginPath();
  ctx.moveTo(-19, 2);
  ctx.bezierCurveTo(-20, -16, -10, -22, 0, -22);
  ctx.bezierCurveTo(10, -22, 20, -16, 19, 2);
  ctx.lineTo(21, 60);
  ctx.lineTo(-21, 60);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-9, -9);
  ctx.bezierCurveTo(-9, -16, 9, -16, 9, -9);
  ctx.lineTo(9, 1);
  ctx.bezierCurveTo(9, 4, -9, 4, -9, 1);
  ctx.closePath();
  ctx.fillStyle = "rgba(255,255,255,0.1)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}

function drawReticle(ctx: CanvasRenderingContext2D, x: number, y: number, hex: string): void {
  ctx.save();
  ctx.fillStyle = rgba(hex, 0.14);
  ctx.beginPath();
  ctx.arc(x, y, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 11, 0, Math.PI * 2);
  ctx.moveTo(x - 17, y);
  ctx.lineTo(x - 12, y);
  ctx.moveTo(x + 12, y);
  ctx.lineTo(x + 17, y);
  ctx.moveTo(x, y - 17);
  ctx.lineTo(x, y - 12);
  ctx.moveTo(x, y + 12);
  ctx.lineTo(x, y + 17);
  ctx.stroke();
  ctx.fillStyle = hex;
  ctx.beginPath();
  ctx.arc(x, y, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHint(ctx: CanvasRenderingContext2D, y: number): void {
  const lines: readonly [string, number, number, string][] = [
    ["Drag a plane to its runway", 17, 800, "#ffd2b0"],
    ["Same colour, same shape. Keep them apart.", 13, 600, "#b5c6dd"],
    ["The line leads your thumb, so the plane stays in view.", 12, 600, "#8f9bbf"],
  ];
  ctx.save();
  let w = 0;
  const sized = lines.map(([text, size, weight, col]) => {
    let s = size;
    ctx.font = `${weight} ${s}px ${HUD_PILL_FONT}`;
    // Shrinks to fit (Joe's rule: never cut), not under 10 px.
    while (s > 10 && ctx.measureText(text).width > LL_W - 48) {
      s -= 0.5;
      ctx.font = `${weight} ${s}px ${HUD_PILL_FONT}`;
    }
    w = Math.max(w, ctx.measureText(text).width);
    return [text, s, weight, col] as const;
  });
  const bw = w + 28;
  const bh = 16 + 21 + 17 + 16;
  const bx = (LL_W - bw) / 2;
  const bg = ctx.createLinearGradient(0, y, 0, y + bh);
  bg.addColorStop(0, "rgba(14,10,20,0.9)");
  bg.addColorStop(1, "rgba(4,6,12,0.9)");
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  roundRect(ctx, bx, y + 6, bw, bh, 16);
  ctx.fill();
  ctx.fillStyle = bg;
  roundRect(ctx, bx, y, bw, bh, 16);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,138,61,0.55)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let ly = y + 8 + 10.5;
  const heights = [21, 17, 16];
  sized.forEach(([text, s, weight, col], i) => {
    ctx.font = `${weight} ${s}px ${HUD_PILL_FONT}`;
    ctx.fillStyle = col;
    ctx.fillText(text, LL_W / 2, ly);
    ly += heights[i]! / 2 + (heights[i + 1] ?? 0) / 2;
  });
  ctx.restore();
}

/* ---- The HUD pills and the finish plaque ---- */

const LEVEL_NAMES: Record<LandingLevel, string> = { easy: "Easy", normal: "Normal", hard: "Hard", expert: "Expert" };

/** landingRev 2: which way in to each runway, as plain arrows in its colour between its approach point and its threshold. */
function drawApproach(ctx: CanvasRenderingContext2D, runways: readonly LandingRunway[]): void {
  for (const r of runways) {
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.rotate((r.ang * Math.PI) / 180);
    ctx.strokeStyle = rgba(llColourHex(r.c), 0.85);
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const x of [-LL_APPROACH + 8, -LL_APPROACH + 22]) {
      ctx.beginPath();
      ctx.moveTo(x - 5, -8);
      ctx.lineTo(x + 4, 0);
      ctx.lineTo(x - 5, 8);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawPills(ctx: CanvasRenderingContext2D, s: LandingState): void {
  const goal = landingLevelSpec(s.level).goal;
  const y = 10;
  const x0 = 10;
  const w0 = drawHudPill(ctx, x0, y, LEVEL_NAMES[s.level] ?? "Normal", "", { h: 30 });
  drawHudPill(ctx, x0 + w0 + HUD_PILL_GAP, y, "Goal", `${s.pts} / ${goal}`, { h: 30, gold: s.pts >= goal });
  drawHudPill(ctx, LL_W - 10, y, "Close calls", String(s.close), { h: 30, align: "right", alert: s.close > 0 });
}

/** The mockup's in-world finish plaque: a mark, a title and line, the score in gold. */
function drawPlaque(ctx: CanvasRenderingContext2D, win: boolean, title: string, sub: string, score: number, cy: number, age: number): void {
  if (age < 0) return;
  const a = Math.min(1, age / 0.25);
  const sc = 0.92 + 0.08 * a;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.font = `800 17px ${HUD_PILL_FONT}`;
  const tw = ctx.measureText(title).width;
  ctx.font = `600 13px ${HUD_PILL_FONT}`;
  const sw = ctx.measureText(sub).width;
  ctx.font = `900 28px ${HUD_PILL_FONT}`;
  const nw = ctx.measureText(String(score)).width;
  const w = 10 + 30 + 10 + Math.max(tw, sw) + 12 + nw + 14;
  const h = 52;
  ctx.translate(LL_W / 2, cy);
  ctx.scale(sc, sc);
  const x = -w / 2;
  const y = -h / 2;
  const accent = win ? "#ffc94d" : "#ff5a6e";
  glow(ctx, 0, 0, w * 0.62, win ? "#ffc94d" : "#000000", win ? 0.22 : 0.4);
  ctx.fillStyle = "rgba(6,8,15,0.82)";
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = rgba(accent, 0.85);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = win ? "#2fd27a" : "#ff3b5c";
  ctx.beginPath();
  ctx.arc(x + 10 + 15, 0, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  if (win) {
    ctx.moveTo(x + 18, 0);
    ctx.lineTo(x + 23, 5);
    ctx.lineTo(x + 32, -5);
  } else {
    ctx.moveTo(x + 20, -5);
    ctx.lineTo(x + 30, 5);
    ctx.moveTo(x + 30, -5);
    ctx.lineTo(x + 20, 5);
  }
  ctx.stroke();
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 17px ${HUD_PILL_FONT}`;
  ctx.fillText(title, x + 50, -8);
  ctx.fillStyle = "rgba(235,238,248,0.72)";
  ctx.font = `600 13px ${HUD_PILL_FONT}`;
  ctx.fillText(sub, x + 50, 11);
  ctx.fillStyle = "#f2c75c";
  ctx.font = `900 28px ${HUD_PILL_FONT}`;
  ctx.textAlign = "right";
  ctx.fillText(String(score), x + w - 14, 1);
  ctx.restore();
}

/* ---- The frame ---- */

export interface LandingDrawOptions {
  /** ms since the run ended, for the finish's own motion (default: the canvas's own finish clock). */
  endMs?: number;
  /** Draw the HUD pills (default true; the reveal's board leaves them off). */
  hud?: boolean;
}

/** The finish clock per canvas: ms since this run ended (display only). */
function endAge(ctx: CanvasRenderingContext2D, s: LandingState, opts: LandingDrawOptions): number {
  if (opts.endMs !== undefined) return opts.endMs;
  return finishPlaqueAge(ctx, s.crash ? s.crash.tick : s.tick);
}

/** Draws one frame of the run in world px (the stage scales the context to the world). */
export function drawLanding(ctx: CanvasRenderingContext2D, s: LandingState, opts: LandingDrawOptions = {}): void {
  const t = s.tick / 60;
  const over = s.crash !== null || s.tick >= LL_RUN_TICKS;
  const won = over && s.crash === null;
  const runways = landingRunways(s.level);
  deviceLayer(ctx, `landing:${s.level}:${won ? 1 : 0}`, (c) => paintGround(c, s.level, { lit: won, parked: won ? 7 : 2 }));
  drawBeacon(ctx, t);
  const busy = new Set<number>();
  for (const p of s.planes) if (p.ok && p.c !== LL_HELI_C) busy.add(p.c);
  drawRabbits(ctx, runways, t, busy);
  if (s.rec && !over) drawApproach(ctx, runways);
  // Landings rolling out (1.5 s) and helicopters settling.
  for (const l of s.landings) {
    const age = (s.tick - l.tick) / 90;
    if (age < 0 || age > 1) continue;
    if (l.c === LL_HELI_C) drawSettling(ctx, age, t);
    else {
      const r = runways.find((q) => q.c === l.c);
      if (r) drawRolling(ctx, r, l.c, l.kind, Math.min(1, 0.05 + age * 0.95), t);
    }
  }
  const end = over ? endAge(ctx, s, opts) : 0;
  if (won) {
    // Dawn coming up behind the fog, and each runway's lights sweeping.
    const sky = ctx.createLinearGradient(0, 0, 0, LL_H);
    sky.addColorStop(0, "rgba(255,178,122,0.34)");
    sky.addColorStop(0.22, "rgba(255,143,106,0.08)");
    sky.addColorStop(0.4, "rgba(255,143,106,0)");
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, LL_W, LL_H);
    ctx.restore();
    const ph = ((end / 1000) * 0.8) % 1;
    for (const r of runways) {
      ctx.save();
      ctx.translate(r.x, r.y);
      ctx.rotate((r.ang * Math.PI) / 180);
      const sx = r.len * (0.1 + ph * 0.8);
      const g = ctx.createLinearGradient(sx - r.len * 0.12, 0, sx + r.len * 0.12, 0);
      g.addColorStop(0, "rgba(255,246,220,0)");
      g.addColorStop(0.5, "rgba(255,246,220,0.4)");
      g.addColorStop(1, "rgba(255,246,220,0)");
      ctx.fillStyle = g;
      ctx.fillRect(sx - r.len * 0.12, -RW_W / 2 - 6, r.len * 0.24, RW_W + 12);
      ctx.restore();
    }
  }
  // Arrivals due in the next 2 s: a tab at the edge.
  if (!over)
    for (let i = s.next; i < s.arrivals.length; i++) {
      const a = s.arrivals[i]!;
      const due = a[0] - s.tick;
      if (due > 120) break;
      if (due > 0) drawTab(ctx, a[5], a[1], a[2]);
    }
  const hint = !s.acted && !over;
  if (hint)
    for (const p of s.planes) {
      ctx.save();
      ctx.strokeStyle = "rgba(255,255,255,0.5)";
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(p.x / LL_FP, p.y / LL_FP, 30, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  // Paths ahead of each plane (dotted, in its colour); a cleared path ends in two rings; the held line ends in the reticle.
  for (const p of s.planes) {
    if (p.path.length < 2) continue;
    const hex = llColourHex(p.c);
    const hit = s.crash !== null && (s.crash.a === p.id || s.crash.b === p.id);
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(p.x / LL_FP, p.y / LL_FP);
    for (let i = 0; i < p.path.length; i += 2) ctx.lineTo(p.path[i]! / LL_FP, p.path[i + 1]! / LL_FP);
    ctx.strokeStyle = rgba(hex, 0.16);
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.setLineDash([0.1, 8.5]);
    ctx.strokeStyle = rgba(hex, hit ? 0.5 : 0.98);
    ctx.lineWidth = 3.8;
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${hit ? 0.2 : 0.7})`;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
    const ex = p.path[p.path.length - 2]! / LL_FP;
    const ey = p.path[p.path.length - 1]! / LL_FP;
    if (p.ok && !(s.held && s.sel === p.id)) {
      ctx.save();
      ctx.strokeStyle = rgba(hex, 0.95);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ex, ey, 5.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = rgba(hex, 0.4);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(ex, ey, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
  if (s.held && s.sel >= 0 && !over) {
    const p = s.planes.find((q) => q.id === s.sel);
    if (p) {
      const e = llLineEnd(s.sx, s.sy, s.fx, s.fy);
      drawReticle(ctx, e.x, e.y, llColourHex(p.c));
    }
  }
  // Close calls in the air: the red rings.
  const byId = new Map(s.planes.map((p) => [p.id, p]));
  if (!s.crash)
    for (const w of s.warns) {
      const a = byId.get(w.a);
      const b = byId.get(w.b);
      if (a && b) drawWarn(ctx, a.x / LL_FP, a.y / LL_FP, b.x / LL_FP, b.y / LL_FP, false);
    }
  // Diverted planes leaving with no landing (1.5 s).
  for (const d of s.diverts) {
    const age = (s.tick - d.tick) / 90;
    if (age < 0 || age > 1) continue;
    const dt = s.tick - d.tick;
    drawLandingPlane(ctx, { c: d.c, kind: d.kind, x: (d.x + d.vx * dt) / LL_FP, y: (d.y + d.vy * dt) / LL_FP, a: Math.atan2(d.vy, d.vx), alpha: 1 - age }, t);
  }
  for (const p of s.planes) {
    const hit = s.crash !== null && (s.crash.a === p.id || s.crash.b === p.id);
    drawLandingPlane(ctx, { c: p.c, kind: p.kind, x: p.x / LL_FP, y: p.y / LL_FP, a: Math.atan2(p.vy, p.vx), hit }, t);
  }
  for (const p of s.planes) if (p.fuel >= 0) drawFuel(ctx, p.x / LL_FP, p.y / LL_FP, p.fuel / LL_FUEL_TICKS);
  // Floats: a landing's "+1" or "+2 Priority", a new close ring's "Too close", a diversion's "Diverted".
  for (const l of s.landings) {
    const age = (s.tick - l.tick) / 60;
    if (age < 0 || age > 1) continue;
    const r = runways.find((q) => q.c === l.c);
    const x = l.c === LL_HELI_C ? LL_HELIPAD.x + 20 : r ? r.x + r.dx * r.len * 0.32 : LL_W / 2;
    const y = l.c === LL_HELI_C ? LL_HELIPAD.y - 34 : r ? r.y + r.dy * r.len * 0.32 - 30 : LL_H / 2;
    if (l.fuel) drawFloat(ctx, "+2 Priority", x, y, "#ffd08a", 22, age, "#ffa03c");
    else drawFloat(ctx, "+1", x, y, "#ffd2b0", 24, age, "#ff8c3c");
  }
  if (!s.crash)
    for (const w of s.warns) {
      const age = (s.tick - w.since) / 60;
      const a = byId.get(w.a);
      const b = byId.get(w.b);
      if (a && b) drawFloat(ctx, "Too close", (a.x + b.x) / 2 / LL_FP, Math.min(a.y, b.y) / LL_FP - 40, "#ffc2ca", 19, Math.min(age, 0.6));
    }
  for (const d of s.diverts) {
    const age = (s.tick - d.tick) / 60;
    drawFloat(ctx, "Diverted", d.x / LL_FP, d.y / LL_FP - 34, "#ffb547", 18, age);
  }
  if (s.crash) drawCrash(ctx, s, byId, end);
  if (over && s.crash) {
    const lv = ctx.createRadialGradient(LL_W / 2, LL_H / 2, 0, LL_W / 2, LL_H / 2, Math.hypot(LL_W, LL_H) * 0.53);
    lv.addColorStop(0.3, "rgba(255,31,61,0.04)");
    lv.addColorStop(1, "rgba(255,31,61,0.4)");
    ctx.fillStyle = lv;
    ctx.fillRect(0, 0, LL_W, LL_H);
  }
  if (hint) {
    // The start picture's ghost thumb under the first plane in the field, its line's end 42 px above it.
    const p = s.planes.find((q) => q.inside);
    if (p) drawThumb(ctx, p.x / LL_FP + 3, p.y / LL_FP + 42 + 22, 0.8);
    drawHint(ctx, LL_H * 0.69);
  }
  if (opts.hud !== false) drawPills(ctx, s);
  if (over && finishPlaqueLive()) {
    const parts = landingScoreParts(s);
    const landed = s.landings.length;
    const secs = Math.floor((s.crash ? s.crash.tick : s.tick) / 60);
    if (won) drawPlaque(ctx, true, "Clear skies", `75 s, ${landed} landed`, parts.score, LL_H * 0.17, end / 1000);
    else drawPlaque(ctx, false, "Planes touched", `At ${secs} s, ${landed} landed`, parts.score, LL_H * 0.17, end / 1000 - 0.5);
  }
}

/** Contact: the flash, the fire's glow, smoke drifting off and the crash crews' lights racing in from the apron. */
function drawCrash(ctx: CanvasRenderingContext2D, s: LandingState, byId: ReadonlyMap<number, { x: number; y: number }>, endMs: number): void {
  const c = s.crash!;
  const x = c.x / LL_FP;
  const y = c.y / LL_FP;
  const age = endMs / 1000;
  const rnd = scatter(3);
  for (let i = 0; i < 6; i++) glow(ctx, x + 10 + i * 9 + age * 6, y - 14 - i * 12 - age * 8, (14 + i * 5) * 1.6, "#3a3f4a", 0.4 - i * 0.05);
  glow(ctx, x, y, 90, "#ff5a2e", 0.4);
  glow(ctx, x, y, 60, WARN, 0.35);
  ctx.save();
  ctx.fillStyle = `rgba(255,242,232,${0.92 * Math.max(0.35, 1 - age * 0.5)})`;
  ctx.beginPath();
  for (let i = 0; i < 20; i++) {
    const an = (i * Math.PI) / 10;
    const r = i % 2 ? 9 : 24 + rnd() * 10;
    if (i) ctx.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r);
    else ctx.moveTo(x + Math.cos(an) * r, y + Math.sin(an) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  const a = byId.get(c.a);
  const b = byId.get(c.b);
  if (a && b) drawWarn(ctx, a.x / LL_FP, a.y / LL_FP, b.x / LL_FP, b.y / LL_FP, true);
  const crews: Light[] = [];
  const go = Math.min(1, age / 1.2);
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const f = (0.35 + i * 0.16) * go;
    const cx = APRON.x + (x - APRON.x) * f + (i - 1) * 12;
    const cy = APRON.y + (y - APRON.y) * f + (i - 1) * 6;
    ctx.fillStyle = "#d9dde6";
    roundRect(ctx, cx - 5, cy - 3, 10, 6, 1.5);
    ctx.fill();
    const blink = Math.floor(age * 4 + i) % 2 === 0;
    crews.push([cx - 3, cy, 1.6, (i % 2 ? !blink : blink) ? "#3f7bff" : "#ff3b3b", 1], [cx + 3, cy, 1.6, (i % 2 ? !blink : blink) ? "#ff3b3b" : "#3f7bff", 1]);
  }
  ctx.restore();
  lights(ctx, crews, 0.7);
  drawFloat(ctx, "Contact", x, y - 56, "#ffd0d6", 20, Math.min(0.5, age));
}

/* ---- The reveal's board: the run's traffic map ---- */

export interface LandingTrack {
  c: number;
  /** The plane's flown track (px), sampled. */
  pts: number[];
  fuel: boolean;
  landed: boolean;
}

/**
 * The answer reveal's board (option B): the whole run's traffic over the night airfield, every flown track faint in its
 * colour, the low-fuel landings ringed with a fuel drop, close calls numbered where they began, and the landings counted
 * at each runway. Drawn in world px.
 */
export function drawLandingTraffic(
  ctx: CanvasRenderingContext2D,
  level: LandingLevel,
  tracks: readonly LandingTrack[],
  closes: readonly { x: number; y: number }[],
  crash: { x: number; y: number } | null,
): void {
  paintGround(ctx, level, { lit: false, parked: 8 });
  ctx.fillStyle = "rgba(4,7,12,0.38)";
  ctx.fillRect(0, 0, LL_W, LL_H);
  const counts = new Map<number, number>();
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const pass of [0, 1])
    for (const tr of tracks) {
      if (tr.pts.length < 4) continue;
      const hex = llColourHex(tr.c);
      ctx.beginPath();
      ctx.moveTo(tr.pts[0]!, tr.pts[1]!);
      for (let i = 2; i < tr.pts.length; i += 2) ctx.lineTo(tr.pts[i]!, tr.pts[i + 1]!);
      if (pass === 0) {
        ctx.strokeStyle = rgba(hex, 0.18);
        ctx.lineWidth = tr.fuel ? 6 : 4.5;
      } else {
        ctx.strokeStyle = rgba(hex, tr.fuel ? 0.95 : tr.landed ? 0.5 : 0.28);
        ctx.lineWidth = tr.fuel ? 2.6 : 1.6;
      }
      ctx.stroke();
    }
  ctx.restore();
  for (const tr of tracks) if (tr.landed) counts.set(tr.c, (counts.get(tr.c) ?? 0) + 1);
  for (const tr of tracks) {
    if (!tr.fuel || !tr.landed || tr.pts.length < 4) continue;
    const i = Math.min(tr.pts.length - 2, 2 * Math.floor((tr.pts.length / 2) * 0.3));
    const x = tr.pts[i]!;
    const y = tr.pts[i + 1]!;
    ctx.fillStyle = "rgba(10,6,4,0.85)";
    ctx.strokeStyle = "#ffb547";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffb547";
    ctx.beginPath();
    ctx.moveTo(x, y - 7);
    ctx.bezierCurveTo(x + 5, y - 1, x + 5, y + 5, x, y + 5);
    ctx.bezierCurveTo(x - 5, y + 5, x - 5, y - 1, x, y - 7);
    ctx.fill();
  }
  closes.forEach((p, i) => {
    ctx.fillStyle = "rgba(255,90,110,0.18)";
    ctx.strokeStyle = WARN;
    ctx.lineWidth = 2.2;
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = "#ffd0d6";
    ctx.font = `900 15px ${HUD_PILL_FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(i + 1), p.x, p.y + 0.5);
  });
  if (crash) {
    glow(ctx, crash.x, crash.y, 50, "#ff5a2e", 0.5);
    drawWarn(ctx, crash.x - 10, crash.y, crash.x + 10, crash.y, true);
  }
  for (const r of landingRunways(level)) {
    const hex = LL_COLOURS[r.c]!.hex;
    const hz = r.dx !== 0;
    const bx = hz ? r.x + r.dx * r.len * 0.62 : Math.min(r.x + 50, LL_W - 38);
    const by = hz ? r.y - 36 : r.y + (r.dy * r.len) / 2;
    const text = `${counts.get(r.c) ?? 0} down`;
    ctx.font = `800 15px ${HUD_PILL_FONT}`;
    const w = Math.max(68, ctx.measureText(text).width + 22);
    ctx.fillStyle = "rgba(4,6,12,0.86)";
    roundRect(ctx, bx - w / 2, by - 14, w, 28, 14);
    ctx.fill();
    ctx.strokeStyle = hex;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = hex;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, bx, by + 0.5);
  }
  if (landingLevelSpec(level).heliEvery > 0) {
    const n = counts.get(LL_HELI_C) ?? 0;
    const text = `${n} down`;
    ctx.font = `800 15px ${HUD_PILL_FONT}`;
    const w = Math.max(68, ctx.measureText(text).width + 22);
    const bx = LL_HELIPAD.x + 14;
    const by = LL_HELIPAD.y - 46;
    ctx.fillStyle = "rgba(4,6,12,0.86)";
    roundRect(ctx, bx - w / 2, by - 14, w, 28, 14);
    ctx.fill();
    ctx.strokeStyle = HELI_HEX;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = HELI_HEX;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, bx, by + 0.5);
  }
}
