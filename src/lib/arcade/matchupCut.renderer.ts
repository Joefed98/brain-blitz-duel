/**
 * Gemstone's signed look, "Amethyst cut" (December 2026; docs/build-dec-2026/arcade-finals.md, Gemstone): a violet
 * velvet table, a gold-rimmed refill tray above a gold-framed board of deep faceted gems, and the goals and chests in one
 * row beneath. Render only, for matchupRev 16; older revisions keep matchup.renderer.ts's own painters.
 *
 * One layout (`cutLayout`) serves the drawing, the pointer, the keyboard cursor and the finishes, measured from the
 * signed pictures at 375 × 667 and 390 × 844 and scaled by the canvas's width.
 */
import { cutSince } from "./demoFeed";
import type { CanvasSize } from "./engine";
import { artHash, reducedMotion } from "./art.renderer";
import { artCanvas, artContext, deviceLayer, type ArtCanvas } from "./cache.renderer";
import { hudInWorld } from "./hudPlacement";
import { steadyLayer } from "./steadyLayer.renderer";
import { pearlCutPoints } from "./matchupPearl.renderer";
import { strategyFx } from "./strategyFx";
import { strategyArtVersion, strategyImage } from "./strategyArt";
import {
  matchupBusy, matchupGoalsOf, matchupHintSwap, matchupIsJackpot, matchupKindOfColour, matchupPending, matchupShowHint,
  matchupStepTiming, matchupTreasuresOf,
  MATCHUP_BOMB, MATCHUP_CROSS, MATCHUP_JACKPOT, MATCHUP_KIND7, MATCHUP_KIND8, MATCHUP_QUEUE_LEN, MATCHUP_ROWS,
  MATCHUP_SIZE, MATCHUP_STAR, MATCHUP_STONE, MATCHUP_TREASURE,
  type MatchupAnimStep, type MatchupState,
} from "./matchup";

type Ctx = CanvasRenderingContext2D;
type Pt = readonly [number, number];
const TAU = Math.PI * 2;
const COLS = MATCHUP_SIZE;
const FONT = "Archivo, ui-sans-serif, system-ui, sans-serif";

/* ================================ Layout ================================ */

export interface CutLayout {
  /** The canvas's width against the signed 390. */
  u: number;
  W: number;
  H: number;
  tray: { x: number; y: number; w: number; h: number };
  frame: { x: number; y: number; w: number; h: number };
  /** The board's first cell and the cell's size. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** A gem's radius on the board. */
  r: number;
  /** The goals' band under the board. */
  goals: { y: number; h: number };
}

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const clamp = (v: number, lo = 0, hi = 1): number => Math.max(lo, Math.min(hi, v));

export function cutLayout({ width, height }: CanvasSize): CutLayout {
  const u = Math.min(width / 390, height / 560);
  const H = height / u;
  // 0 at the 667 px phone's arena, 1 at the 844 px phone's.
  const t = clamp((H - 599) / 177, -0.4, 1.35);
  const W = 390 * u;
  const left = (width - W) / 2;
  const trayH = lerp(83, 106.5, t) * u;
  const trayY = 11 * u;
  const goalsH = lerp(62, 75, t) * u;
  const frameY = trayY + trayH + 2 * u;
  const frameH = height - goalsH - frameY;
  const x = left + 10 * u;
  const y = frameY + 6 * u;
  const w = (W - 20 * u) / COLS;
  const h = (frameH - 14 * u) / MATCHUP_ROWS;
  return {
    u, W, H: height,
    tray: { x: left + 8.5 * u, y: trayY, w: W - 17 * u, h: trayH },
    frame: { x: left + 4.5 * u, y: frameY, w: W - 9 * u, h: frameH },
    x, y, w, h,
    r: Math.min(w, h * 1.02) * 0.455,
    goals: { y: height - goalsH, h: goalsH },
  };
}

const at = (g: CutLayout, index: number): { x: number; y: number } => ({
  x: g.x + ((index % COLS) + 0.5) * g.w,
  y: g.y + (Math.floor(index / COLS) + 0.5) * g.h,
});

/* ================================ Colour ================================ */

type Rgb = readonly [number, number, number];
const rgb = (hex: string): Rgb => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (a: string, b: string, t: number): string => {
  const p = rgb(a), q = rgb(b);
  return `#${p.map((v, i) => Math.round(v + ((q[i] ?? 0) - v) * t).toString(16).padStart(2, "0")).join("")}`;
};
const fade = (hex: string, alpha: number): string => `rgba(${rgb(hex).join(",")},${alpha})`;

interface Stone { lit: string; main: string; face: string; low: string; deep: string; edge: string; glow: string }
/** Each cut's own stone, sampled from the signed picture: its lit crown, its body, its table, its two shaded planes and its rim. */
const STONES: readonly Stone[] = [
  { lit: "#FFF08A", main: "#FBD030", face: "#F5B512", low: "#9A6310", deep: "#824710", edge: "#FFF3B0", glow: "#C98A14" },
  { lit: "#FF8791", main: "#F4303F", face: "#EA1527", low: "#BC0E22", deep: "#8E0A1C", edge: "#FFB4B4", glow: "#C01526" },
  { lit: "#6CC4F4", main: "#1F8CFA", face: "#30A1FC", low: "#1B5DBE", deep: "#1448A0", edge: "#A9F1FF", glow: "#1E63D8" },
  { lit: "#8CF7B0", main: "#22D662", face: "#08D960", low: "#0B923A", deep: "#0A5C30", edge: "#B8FFD0", glow: "#12A85A" },
  { lit: "#EFB6FF", main: "#D07AFA", face: "#C873F8", low: "#9340C9", deep: "#6E2FA8", edge: "#F4DBFF", glow: "#8E3BE0" },
  { lit: "#FFB0FF", main: "#FA58F6", face: "#EE34DE", low: "#A8188D", deep: "#710C59", edge: "#FFC4FB", glow: "#C21FBC" },
  { lit: "#A6FEFF", main: "#34F2F6", face: "#0CE4E9", low: "#1EA3B1", deep: "#157F90", edge: "#CFFFFF", glow: "#12B9C4" },
  { lit: "#FFFFFF", main: "#F3EDDF", face: "#EDE5D4", low: "#B9AC96", deep: "#8D7F6B", edge: "#FFFFFF", glow: "#A79A86" },
];
const colourOf = (kind: number): number => (kind >= 0 && kind < 6 ? kind : kind === MATCHUP_KIND7 ? 6 : kind === MATCHUP_KIND8 ? 7 : -1);

/* ================================ Cuts ================================ */

const ring = (n: number, turn: number, r: (k: number) => number): Pt[] =>
  Array.from({ length: n }, (_, k) => {
    const a = turn + (k / n) * TAU;
    return [Math.cos(a) * r(k), Math.sin(a) * r(k)] as const;
  });
/** The heart's cut: its notch, the left side down to the point, and back up the right. */
const heart = (): Pt[] => {
  const left: Pt[] = [[-0.2, -0.78], [-0.49, -0.86], [-0.76, -0.73], [-0.94, -0.4], [-0.85, -0.05], [-0.66, 0.2], [-0.36, 0.54]];
  return [[0, -0.55], ...left.map(([x, y]) => [-x, y] as const), [0, 0.89], ...[...left].reverse()];
};
const octagon = (s: number, c: number): Pt[] => [[-s + c, -s], [s - c, -s], [s, -s + c], [s, s - c], [s - c, s], [-s + c, s], [-s, s - c], [-s, -s + c]];

interface Cut { outer: readonly Pt[]; table: readonly Pt[] }
const scaled = (pts: readonly Pt[], k: number, dy = 0, about = 0): Pt[] => pts.map(([x, y]) => [x * k, about + (y - about) * k + dy] as const);
const CUTS: readonly Cut[] = (() => {
  const gold = ring(10, -Math.PI / 2, () => 1.01);
  const square = octagon(0.89, 0.3);
  const tri: Pt[] = [[0, -1.01], [0.99, 0.83], [-0.99, 0.83]];
  const diamond: Pt[] = [[0, -1.02], [0.99, 0], [0, 1.02], [-0.99, 0]];
  const star = ring(10, -Math.PI / 2, (k) => (k % 2 ? 0.475 : 1.02));
  const hex = ring(6, -Math.PI / 2, () => 1.01);
  const love = heart();
  const pearl = pearlCutPoints(0, 0, 1) as Pt[];
  return [
    { outer: gold, table: scaled(gold, 0.49) },
    { outer: square, table: scaled(square, 0.505, -0.06) },
    { outer: tri, table: [[0, -0.6], [0.56, 0.41], [-0.56, 0.41]] },
    { outer: diamond, table: scaled(diamond, 0.51, -0.07) },
    { outer: star, table: scaled(star, 0.62, -0.03) },
    { outer: hex, table: scaled(hex, 0.515, -0.07) },
    { outer: love, table: scaled(love, 0.5, -0.08) },
    { outer: pearl, table: scaled(pearl, 0.56, 0.04) },
  ];
})();

function trace(c: Ctx, pts: readonly Pt[]): void {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
}
const between = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** A four-point sparkle. */
function sparkle(c: Ctx, x: number, y: number, r: number, alpha = 1): void {
  c.save();
  c.globalAlpha *= alpha;
  const halo = c.createRadialGradient(x, y, 0, x, y, r * 1.5);
  halo.addColorStop(0, "rgba(255,255,255,.6)");
  halo.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = halo;
  c.beginPath();
  c.arc(x, y, r * 1.5, 0, TAU);
  c.fill();
  c.fillStyle = "#FFFFFF";
  trace(c, ring(8, -Math.PI / 2, (k) => (k % 2 ? 0.24 : 1)).map(([a, b]) => [x + a * r, y + b * r] as const));
  c.fill();
  c.restore();
}

/** The gem's own light on the velvet under it, and its shadow. Unit space (the gem's radius is 1). */
function underGem(c: Ctx, glow: string, wide = 0.62): void {
  c.save();
  c.translate(0, 0.93);
  c.scale(1, 0.26);
  const pool = c.createRadialGradient(0, 0, 0, 0, 0, wide * 1.35);
  pool.addColorStop(0, fade(glow, 0.68));
  pool.addColorStop(0.48, fade(glow, 0.24));
  pool.addColorStop(1, fade(glow, 0));
  c.fillStyle = pool;
  c.beginPath();
  c.arc(0, 0, wide * 1.35, 0, TAU);
  c.fill();
  c.restore();
}

/** One faceted gem in unit space. */
function paintStone(c: Ctx, colour: number, px: number): void {
  const cut = CUTS[colour], s = STONES[colour];
  if (!cut || !s) return;
  const { outer, table } = cut;
  const n = outer.length;
  const thin = Math.max(0.026, 0.7 / px);
  underGem(c, s.glow, colour === 2 ? 0.4 : 0.6);
  c.save();
  c.shadowColor = "rgba(8,2,20,.85)";
  c.shadowBlur = 0.2 * px;
  c.shadowOffsetX = 0.05 * px;
  c.shadowOffsetY = 0.1 * px;
  c.fillStyle = s.low;
  trace(c, outer);
  c.fill();
  c.restore();
  c.save();
  trace(c, outer);
  c.clip();
  c.lineJoin = "round";
  // The crown and pavilion: one plane to each side, lit from the upper left. Each plane carries one wedge at its trailing
  // corner: a shade deeper on a lit plane, a pale glint on a shaded one.
  for (let k = 0; k < n; k++) {
    const a = outer[k]!, b = outer[(k + 1) % n]!, ia = table[k]!, ib = table[(k + 1) % n]!;
    let nx = b[1] - a[1], ny = a[0] - b[0];
    const len = Math.hypot(nx, ny) || 1;
    nx /= len;
    ny /= len;
    const lit = -(nx * 0.7 + ny * 0.8);
    const shaded = lit < -0.28;
    const tone = shaded ? mix(s.low, s.deep, clamp((-lit - 0.32) / 0.6)) : mix(s.main, s.lit, clamp(0.04 + 0.62 * lit));
    const mo = between(a, b, 0.5), mi = between(ia, ib, 0.5);
    const plane = c.createLinearGradient(mo[0], mo[1], mi[0], mi[1]);
    plane.addColorStop(0, shaded ? mix(tone, s.deep, 0.3) : mix(tone, s.lit, 0.14));
    plane.addColorStop(1, shaded ? mix(tone, s.main, 0.14) : mix(tone, s.main, 0.2));
    c.fillStyle = plane;
    trace(c, [a, b, ib, ia]);
    c.fill();
    if (shaded) {
      c.fillStyle = fade(s.deep, 0.66);
      trace(c, [a, ia, between(ia, ib, 0.32)]);
      c.fill();
      c.fillStyle = "rgba(255,240,246,.36)";
      trace(c, [between(a, b, 0.7), between(ia, ib, 0.62), between(ia, ib, 0.985)]);
      c.fill();
    } else {
      c.fillStyle = fade(s.deep, lit > 0.45 ? 0.2 : 0.42);
      trace(c, [b, ib, between(ib, ia, 0.45)]);
      c.fill();
    }
  }
  // The spokes, clearer where the planes are dark.
  c.lineWidth = thin;
  for (let k = 0; k < n; k++) {
    const a = outer[k]!, ia = table[k]!;
    c.strokeStyle = fade(s.edge, a[0] * 0.7 + a[1] * 0.8 > 0.3 ? 0.8 : 0.42);
    c.beginPath();
    c.moveTo(a[0], a[1]);
    c.lineTo(ia[0], ia[1]);
    c.stroke();
  }
  // The table: brighter at its upper left, with a fan of planes through it.
  const face = c.createLinearGradient(-0.4, -0.55, 0.3, 0.45);
  face.addColorStop(0, mix(s.face, s.lit, 0.42));
  face.addColorStop(0.55, s.face);
  face.addColorStop(1, mix(s.face, s.main, 0.25));
  c.fillStyle = face;
  trace(c, table);
  c.fill();
  c.save();
  trace(c, table);
  c.clip();
  const heartY = table.reduce((t, p) => t + p[1], 0) / table.length;
  for (let k = 0; k < 10; k++) {
    const a0 = (k / 10) * TAU, a1 = ((k + 1) / 10) * TAU;
    c.fillStyle = k % 2 ? "rgba(255,255,255,.07)" : fade(s.low, 0.1);
    trace(c, [[0, heartY], [Math.cos(a0), heartY + Math.sin(a0)], [Math.cos(a1), heartY + Math.sin(a1)]]);
    c.fill();
  }
  c.restore();
  c.strokeStyle = fade(s.edge, 0.7);
  c.lineWidth = thin;
  trace(c, table);
  c.stroke();
  // A soft bloom over the crown.
  const bloom = c.createRadialGradient(-0.34, -0.42, 0, -0.34, -0.42, 0.62);
  bloom.addColorStop(0, "rgba(255,255,255,.28)");
  bloom.addColorStop(0.45, "rgba(255,255,255,.1)");
  bloom.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = bloom;
  c.fillRect(-1.1, -1.1, 2.2, 2.2);
  // The rim, clipped to its inner half so nothing leaves the cut's outline.
  const bright = colour === 2 || colour === 4;
  const rim = c.createLinearGradient(-0.4, -1, 0.4, 1);
  rim.addColorStop(0, fade(s.edge, 1));
  rim.addColorStop(0.55, fade(s.edge, 0.82));
  rim.addColorStop(1, fade(s.edge, 0.72));
  c.strokeStyle = bright ? fade(s.edge, 0.9) : rim;
  c.lineWidth = bright ? 0.115 : 0.09;
  trace(c, outer);
  c.stroke();
  // The window's light along the upper left of the wide cuts.
  const pane = colour === 1 ? [[-0.72, -0.56], [-0.5, -0.78]] : colour === 0 ? [[-0.46, -0.75], [-0.05, -0.89]] : colour === 6 ? [[-0.7, -0.62], [-0.42, -0.76]] : null;
  if (pane) {
    c.strokeStyle = "rgba(255,255,255,.72)";
    c.lineWidth = 0.075;
    c.beginPath();
    c.moveTo(pane[0]![0]!, pane[0]![1]!);
    c.lineTo(pane[1]![0]!, pane[1]![1]!);
    c.stroke();
  }
  c.restore();
  const [gx, gy] = colour === 2 ? [-0.27, -0.3] : colour === 4 ? [-0.26, -0.28] : [-0.28, -0.32];
  sparkle(c, gx, gy, 0.23);
}

/** The dead stone: rough granite, split down its face. */
function paintGranite(c: Ctx, px: number): void {
  const outer: Pt[] = [[0.18, -1.03], [0.93, -0.61], [1.02, 0.1], [0.74, 0.8], [0.14, 1.04], [-0.44, 1.0], [-0.92, 0.62], [-1.0, -0.18], [-0.58, -0.92]];
  const inner: Pt[] = [[0.1, -0.62], [0.52, -0.4], [0.6, 0.2], [0.5, 0.42], [0.1, 0.66], [-0.36, 0.52], [-0.6, 0.4], [-0.62, -0.1], [-0.4, -0.56]];
  c.save();
  c.shadowColor = "rgba(6,2,16,.75)";
  c.shadowBlur = 0.18 * px;
  c.shadowOffsetX = 0.06 * px;
  c.shadowOffsetY = 0.12 * px;
  c.fillStyle = "#46424C";
  trace(c, outer);
  c.fill();
  c.restore();
  c.save();
  trace(c, outer);
  c.clip();
  for (let k = 0; k < outer.length; k++) {
    const a = outer[k]!, b = outer[(k + 1) % outer.length]!, ia = inner[k]!, ib = inner[(k + 1) % outer.length]!;
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    const lit = clamp(0.5 - (mx * 0.35 + my * 0.75) * 0.55 + (((k * 13) % 5) - 2) * 0.05);
    c.fillStyle = mix("#26233A", "#A39EAE", lit);
    trace(c, [a, b, ib, ia]);
    c.fill();
  }
  const face = c.createLinearGradient(-0.4, -0.5, 0.4, 0.6);
  face.addColorStop(0, "#8F8A9B");
  face.addColorStop(1, "#6E697C");
  c.fillStyle = face;
  trace(c, inner);
  c.fill();
  // The one pale chip at its crown.
  c.fillStyle = "rgba(196,188,178,.75)";
  trace(c, [[-0.44, -0.8], [-0.12, -0.94], [0.02, -0.56], [-0.24, -0.42]]);
  c.fill();
  // Grain.
  for (let k = 0; k < 900; k++) {
    const h = artHash(k, 4021);
    const x = ((h % 1009) / 1009) * 2 - 1, y = (((h >>> 10) % 1013) / 1013) * 2 - 1;
    c.fillStyle = (h >>> 21) % 2 ? "rgba(255,255,255,.17)" : "rgba(0,0,0,.24)";
    const d = 0.02 + ((h >>> 23) % 3) * 0.01;
    c.fillRect(x, y, d, d);
  }
  c.restore();
  const split: Pt[] = [[-0.1, -0.98], [0.17, -0.42], [-0.13, -0.05], [0.2, 0.34], [0.16, 0.6], [0.1, 0.99]];
  const branch: Pt[] = [[-0.13, -0.05], [-0.54, 0.12], [-0.9, 0.0]];
  c.lineJoin = "miter";
  c.lineCap = "round";
  for (const [style, width, dx] of [["rgba(190,186,196,.45)", 0.05, -0.05], ["#1D1928", 0.125, 0]] as const) {
    c.strokeStyle = style;
    for (const line of [split, branch]) {
      c.lineWidth = line === branch ? width * 0.6 : width;
      c.beginPath();
      line.forEach(([x, y], i) => (i ? c.lineTo(x + dx, y) : c.moveTo(x + dx, y)));
      c.stroke();
    }
  }
}

function paintBomb(c: Ctx, px: number): void {
  const warm = c.createRadialGradient(0, 0.1, 0.3, 0, 0.1, 1.35);
  warm.addColorStop(0, "rgba(255,104,40,.36)");
  warm.addColorStop(1, "rgba(255,90,30,0)");
  c.fillStyle = warm;
  c.fillRect(-1.4, -1.4, 2.8, 2.8);
  const outer = ring(6, -Math.PI / 2, () => 0.9).map(([x, y]) => [x, y + 0.06] as const);
  const table = scaled(outer, 0.62, 0, 0.06);
  c.save();
  c.shadowColor = "rgba(0,0,0,.6)";
  c.shadowBlur = 0.2 * px;
  c.shadowOffsetY = 0.08 * px;
  c.fillStyle = "#14131C";
  trace(c, outer);
  c.fill();
  c.restore();
  const tones = ["#3A3A4C", "#1C1B28", "#0B0A12", "#0D0C15", "#23222F", "#4A4A5E"];
  for (let k = 0; k < 6; k++) {
    c.fillStyle = tones[k] ?? "#14131C";
    trace(c, [outer[k]!, outer[(k + 1) % 6]!, table[(k + 1) % 6]!, table[k]!]);
    c.fill();
  }
  const face = c.createLinearGradient(-0.4, -0.5, 0.3, 0.6);
  face.addColorStop(0, "#3C3D50");
  face.addColorStop(0.6, "#1B1B28");
  face.addColorStop(1, "#101019");
  c.fillStyle = face;
  trace(c, table);
  c.fill();
  const rim = c.createLinearGradient(-0.8, -0.8, 0.8, 0.9);
  rim.addColorStop(0, "#B07A48");
  rim.addColorStop(0.5, "#F0C48A");
  rim.addColorStop(1, "#8F5A2E");
  c.strokeStyle = rim;
  c.lineWidth = 0.065;
  trace(c, outer);
  c.stroke();
  c.lineCap = "round";
  c.strokeStyle = "rgba(255,255,255,.75)";
  c.lineWidth = 0.055;
  c.beginPath();
  c.moveTo(-0.6, -0.14);
  c.quadraticCurveTo(-0.52, -0.44, 0.02, -0.55);
  c.stroke();
  // The lit fuse.
  c.strokeStyle = "#D98234";
  c.lineWidth = 0.09;
  c.beginPath();
  c.moveTo(0.12, -0.44);
  c.quadraticCurveTo(0.18, -0.7, 0.44, -0.66);
  c.stroke();
  const fire = c.createRadialGradient(0.52, -0.68, 0, 0.52, -0.68, 0.55);
  fire.addColorStop(0, "rgba(255,232,180,1)");
  fire.addColorStop(0.22, "rgba(255,150,50,.95)");
  fire.addColorStop(0.6, "rgba(240,86,20,.5)");
  fire.addColorStop(1, "rgba(220,60,10,0)");
  c.fillStyle = fire;
  c.beginPath();
  c.arc(0.52, -0.68, 0.55, 0, TAU);
  c.fill();
  sparkle(c, 0.5, -0.66, 0.2);
  sparkle(c, -0.22, -0.28, 0.1, 0.95);
}

/** The Cross: a white cut whose four corners are the pale-blue shadow of a cross. */
function paintCross(c: Ctx, px: number): void {
  const glow = c.createRadialGradient(0, 0, 0.7, 0, 0, 1.38);
  glow.addColorStop(0, "rgba(232,250,255,.85)");
  glow.addColorStop(0.45, "rgba(214,240,255,.4)");
  glow.addColorStop(1, "rgba(200,230,255,0)");
  c.fillStyle = glow;
  c.fillRect(-1.4, -1.4, 2.8, 2.8);
  c.save();
  c.shadowColor = "rgba(20,10,60,.5)";
  c.shadowBlur = 0.14 * px;
  c.shadowOffsetY = 0.06 * px;
  c.fillStyle = "#FFFFFF";
  trace(c, octagon(0.92, 0.27));
  c.fill();
  c.restore();
  const corner: Pt[] = [[-0.7, -0.58], [-0.55, -0.72], [-0.4, -0.6], [-0.44, -0.4], [-0.6, -0.36]];
  ([["#DDF3FF", 1, 1], ["#B9E1FF", -1, 1], ["#B4D8FF", 1, -1], ["#A7CDFB", -1, -1]] as const).forEach(([tone, sx, sy]) => {
    c.fillStyle = tone;
    trace(c, corner.map(([x, y]) => [x * sx, y * sy] as const));
    c.fill();
  });
  c.strokeStyle = "rgba(196,226,250,.9)";
  c.lineWidth = 0.05;
  trace(c, octagon(0.9, 0.26));
  c.stroke();
}

function paintStarBlast(c: Ctx, px: number): void {
  const glow = c.createRadialGradient(0, 0, 0.2, 0, 0, 1.38);
  glow.addColorStop(0, "rgba(255,214,110,.75)");
  glow.addColorStop(0.55, "rgba(255,190,70,.34)");
  glow.addColorStop(1, "rgba(255,180,60,0)");
  c.fillStyle = glow;
  c.fillRect(-1.4, -1.4, 2.8, 2.8);
  const outer = ring(10, -Math.PI / 2, (k) => (k % 2 ? 0.475 : 1.02));
  const table = scaled(outer, 0.52);
  c.save();
  c.shadowColor = "rgba(255,170,40,.9)";
  c.shadowBlur = 0.2 * px;
  c.fillStyle = "#F7BE3F";
  trace(c, outer);
  c.fill();
  c.restore();
  for (let k = 0; k < 10; k++) {
    c.fillStyle = k % 2 ? "#FFD873" : "#EFA62C";
    trace(c, [outer[k]!, outer[(k + 1) % 10]!, table[(k + 1) % 10]!, table[k]!]);
    c.fill();
  }
  const face = c.createRadialGradient(0, 0, 0, 0, 0, 0.5);
  face.addColorStop(0, "#FFF7E6");
  face.addColorStop(1, "#D89A45");
  c.fillStyle = face;
  trace(c, table);
  c.fill();
  c.strokeStyle = "#A86418";
  c.lineWidth = 0.035;
  c.stroke();
  c.strokeStyle = "#FFF1B8";
  c.lineWidth = 0.09;
  c.lineJoin = "round";
  trace(c, scaled(outer, 0.965));
  c.stroke();
  sparkle(c, 0, -0.04, 0.28);
}

/** The Jackpot: a crown on crimson in a wheel of every colour, its own colour's segment at the top. */
function paintJackpot(c: Ctx, colour: number, px: number): void {
  const glow = c.createRadialGradient(0, 0, 0.75, 0, 0, 1.38);
  glow.addColorStop(0, "rgba(255,132,44,.8)");
  glow.addColorStop(0.5, "rgba(255,110,40,.34)");
  glow.addColorStop(1, "rgba(255,100,40,0)");
  c.fillStyle = glow;
  c.fillRect(-1.4, -1.4, 2.8, 2.8);
  c.save();
  c.shadowColor = "rgba(0,0,0,.55)";
  c.shadowBlur = 0.12 * px;
  c.shadowOffsetY = 0.05 * px;
  c.fillStyle = "#F6B845";
  c.beginPath();
  c.arc(0, 0, 1, 0, TAU);
  c.fill();
  c.restore();
  const wheel = ["#EE4B4B", "#4B8BF5", "#35C46B", "#A24FE0", "#D45BC4", "#E0B02A"];
  const first = Math.max(0, colour);
  for (let k = 0; k < 6; k++) {
    const a0 = -Math.PI / 2 - Math.PI / 6 + (k / 6) * TAU;
    c.fillStyle = k === 0 ? (STONES[first]?.main ?? "#E0B02A") : (wheel[(k + first) % 6] ?? "#E0B02A");
    c.beginPath();
    c.arc(0, 0, 0.9, a0, a0 + TAU / 6);
    c.arc(0, 0, 0.68, a0 + TAU / 6, a0, true);
    c.closePath();
    c.fill();
  }
  c.strokeStyle = "#FFE3A0";
  c.lineWidth = 0.05;
  for (const r of [0.96, 0.7]) {
    c.beginPath();
    c.arc(0, 0, r, 0, TAU);
    c.stroke();
  }
  const well = c.createRadialGradient(-0.15, -0.2, 0.05, 0, 0, 0.68);
  well.addColorStop(0, "#C2183C");
  well.addColorStop(1, "#6D0A22");
  c.fillStyle = well;
  c.beginPath();
  c.arc(0, 0, 0.67, 0, TAU);
  c.fill();
  const gold = c.createLinearGradient(0, -0.36, 0, 0.36);
  gold.addColorStop(0, "#FFF0B0");
  gold.addColorStop(1, "#F2B22E");
  c.fillStyle = gold;
  trace(c, [[-0.42, -0.22], [-0.2, -0.02], [0, -0.38], [0.2, -0.02], [0.42, -0.22], [0.3, 0.2], [-0.3, 0.2]]);
  c.fill();
  c.fillRect(-0.3, 0.26, 0.6, 0.09);
  c.fillStyle = "#8A1030";
  trace(c, [[0, -0.08], [0.11, 0.05], [0, 0.18], [-0.11, 0.05]]);
  c.fill();
  for (let k = 0; k < 4; k++) {
    const a = -Math.PI / 2 - 0.1 + (k / 4) * TAU;
    sparkle(c, Math.cos(a) * 1.0, Math.sin(a) * 1.0, 0.08, 0.9);
  }
  sparkle(c, -0.18, -0.58, 0.14);
}

/** The chest: the game's rendered chest in the signed picture's warmer cherry, or its grey ghost while still missing. */
const CHEST = "matchup-chest" as const;
function paintChest(c: Ctx, px: number, state: "wood" | "home" | "missing"): void {
  if (state !== "missing") {
    const warm = c.createRadialGradient(0, 0.05, 0.4, 0, 0.05, state === "home" ? 1.4 : 1.25);
    warm.addColorStop(0, state === "home" ? "rgba(255,140,40,.85)" : "rgba(255,110,40,.28)");
    warm.addColorStop(1, "rgba(255,120,30,0)");
    c.fillStyle = warm;
    c.fillRect(-1.4, -1.4, 2.8, 2.8);
  }
  const image = strategyImage(CHEST);
  if (!image) return paintChestFallback(c, state);
  const size = Math.max(8, Math.round(px * 2.4));
  const layer = artCanvas(size, size);
  const d = layer && (artContext(layer) as Ctx | null);
  if (!layer || !d) return paintChestFallback(c, state);
  d.imageSmoothingQuality = "high";
  d.drawImage(image as CanvasImageSource, 0, 0, size, size);
  d.globalCompositeOperation = "source-atop";
  if (state === "missing") {
    d.globalCompositeOperation = "saturation";
    d.fillStyle = "#808080";
    d.fillRect(0, 0, size, size);
    d.globalCompositeOperation = "multiply";
    d.fillStyle = "#A39A9C";
    d.fillRect(0, 0, size, size);
  } else {
    d.globalCompositeOperation = "color-dodge";
    d.fillStyle = state === "home" ? "#40281A" : "#3A2016";
    d.fillRect(0, 0, size, size);
    d.globalCompositeOperation = "soft-light";
    d.fillStyle = state === "home" ? "#F0954A" : "#E0703C";
    d.fillRect(0, 0, size, size);
    if (state === "wood") {
      // The signed cherry sits a little pinker than the render's.
      d.globalCompositeOperation = "screen";
      d.fillStyle = "#0C0A1C";
      d.fillRect(0, 0, size, size);
      // The brass, deepened and gilded as signed: two straps over the lid and down the front, and the lock plate.
      d.globalCompositeOperation = "source-over";
      const n = size / 2;
      const brass = d.createLinearGradient(0, 0.1 * size, 0, 0.92 * size);
      brass.addColorStop(0, "#7A4408");
      brass.addColorStop(0.16, "#D79A2C");
      brass.addColorStop(0.3, "#F6CC3E");
      brass.addColorStop(0.44, "#C67E12");
      brass.addColorStop(0.5, "#4E2406");
      brass.addColorStop(0.53, "#F09A1C");
      brass.addColorStop(0.7, "#C2700E");
      brass.addColorStop(1, "#7E4608");
      d.lineJoin = "round";
      for (const [x0, wide, path] of [
        [0, 0.075, [[-0.5, -0.87], [-0.65, -0.76], [-0.75, -0.55], [-0.79, -0.3], [-0.78, 0.0], [-0.73, 0.6]]],
        [0, 0.105, [[0.62, -0.77], [0.46, -0.68], [0.34, -0.5], [0.28, -0.3], [0.255, 0.04], [0.22, 0.84]]],
      ] as const) {
        for (const [style, extra] of [["rgba(70,26,6,.75)", 0.07], [null, 0]] as const) {
          d.strokeStyle = style ?? brass;
          d.lineWidth = (wide + extra) * n;
          d.beginPath();
          path.forEach(([px0, py0], i) => (i ? d.lineTo((1 + x0 + px0) * n, (1 + py0) * n) : d.moveTo((1 + x0 + px0) * n, (1 + py0) * n)));
          d.stroke();
        }
      }
      d.fillStyle = "#A8780E";
      d.beginPath();
      d.moveTo(0.58 * n, 0.8 * n);
      d.lineTo(0.78 * n, 0.84 * n);
      d.lineTo(0.78 * n, 1.14 * n);
      d.lineTo(0.58 * n, 1.08 * n);
      d.fill();
    }
  }
  // The blends above also paint the clear pixels: keep only the chest's own.
  d.globalCompositeOperation = "destination-in";
  d.drawImage(image as CanvasImageSource, 0, 0, size, size);
  c.save();
  c.shadowColor = "rgba(8,2,16,.7)";
  c.shadowBlur = 0.16 * px;
  c.shadowOffsetX = 0.05 * px;
  c.shadowOffsetY = 0.1 * px;
  c.drawImage(layer as CanvasImageSource, -1, -1, 2, 2);
  c.restore();
  if (state === "home") {
    c.strokeStyle = "rgba(255,226,120,.95)";
    c.lineWidth = 0.09;
    c.beginPath();
    c.moveTo(-0.78, -0.02);
    c.lineTo(0.42, 0.16);
    c.stroke();
  }
  if (state === "wood") sparkle(c, -0.34, -0.36, 0.1, 0.8);
}
function paintChestFallback(c: Ctx, state: "wood" | "home" | "missing"): void {
  c.fillStyle = state === "missing" ? "#4A434C" : "#C2562C";
  c.beginPath();
  c.roundRect(-0.9, -0.75, 1.8, 1.5, 0.3);
  c.fill();
  c.fillStyle = state === "missing" ? "#6A626C" : "#F2B22E";
  c.fillRect(-0.6, -0.75, 0.16, 1.5);
  c.fillRect(0.42, -0.75, 0.16, 1.5);
}

/* ================================ Sprites ================================ */

type SpriteKind = number | "home" | "missing" | "ice" | "cracked";
const sprites = new Map<string, ArtCanvas>();
let spritesAt = -1;
/** Room round a sprite for its shadow and light, in gem radii. */
const REACH = 1.4;

function paintUnit(c: Ctx, kind: SpriteKind, px: number): void {
  if (kind === "home" || kind === "missing") return paintChest(c, px, kind);
  if (typeof kind === "string") return;
  if (kind === MATCHUP_TREASURE) return paintChest(c, px, "wood");
  if (kind === MATCHUP_STONE) return paintGranite(c, px);
  if (kind === MATCHUP_BOMB) return paintBomb(c, px);
  if (kind === MATCHUP_CROSS) return paintCross(c, px);
  if (kind === MATCHUP_STAR) return paintStarBlast(c, px);
  if (matchupIsJackpot(kind)) return paintJackpot(c, kind - MATCHUP_JACKPOT, px);
  paintStone(c, colourOf(kind), px);
}

const scaleOf = (ctx: Ctx): number => {
  const t = typeof ctx.getTransform === "function" ? ctx.getTransform() : null;
  return t ? Math.max(0.25, Math.min(4, Math.hypot(t.a, t.b))) : 1;
};

/** One piece centred on (x, y): painted once at the canvas's own scale, then copied. */
export function drawCutGem(ctx: Ctx, kind: SpriteKind, x: number, y: number, r: number): void {
  if (!(r > 0.2)) return;
  const version = strategyArtVersion();
  if (version !== spritesAt) {
    sprites.clear();
    spritesAt = version;
  }
  // Half-pixel steps: a gem that grows or shrinks for a moment reuses the board's own sprite.
  const px = Math.max(4, Math.round(r * scaleOf(ctx) * 2) / 2);
  const key = `${kind}|${px}`;
  let sprite = sprites.get(key);
  if (!sprite) {
    const size = Math.ceil(px * REACH * 2);
    const layer = artCanvas(size, size);
    const c = layer && (artContext(layer) as Ctx | null);
    if (!layer || !c) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(r, r);
      paintUnit(ctx, kind, r);
      ctx.restore();
      return;
    }
    c.translate(size / 2, size / 2);
    c.scale(px, px);
    paintUnit(c, kind, px);
    if (sprites.size > 160) sprites.clear();
    sprites.set(key, (sprite = layer));
  }
  const half = (sprite.width / 2 / px) * r;
  ctx.drawImage(sprite as CanvasImageSource, x - half, y - half, half * 2, half * 2);
}

/** Draws a piece at a moving size from the settled size's sprite (no new sprite for each frame). */
function drawScaled(ctx: Ctx, kind: SpriteKind, x: number, y: number, r: number, k: number): void {
  if (k <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  // The sprite's key must stay the settled one's: undo the scale for the lookup.
  const px = Math.max(4, Math.round(r * (scaleOf(ctx) / k) * 2) / 2);
  const sprite = sprites.get(`${kind}|${px}`);
  if (sprite) {
    const half = (sprite.width / 2 / px) * r;
    ctx.drawImage(sprite as CanvasImageSource, -half, -half, half * 2, half * 2);
    ctx.restore();
    return;
  }
  ctx.restore();
  drawCutGem(ctx, kind, x, y, r);
}

/* ================================ The table ================================ */

let nap: ArtCanvas | null = null;
/** The velvet's nap: a small tile of fine light and dark threads. */
function napPattern(ctx: Ctx): CanvasPattern | null {
  if (!nap) {
    nap = artCanvas(128, 128);
    const c = nap && (artContext(nap) as Ctx | null);
    if (!c) return null;
    for (let k = 0; k < 5200; k++) {
      const h = artHash(k, 77);
      c.fillStyle = (h >>> 16) % 2 ? "rgba(214,180,255,.03)" : "rgba(10,0,30,.055)";
      c.fillRect((h % 1021) % 128, ((h >>> 11) % 1019) % 128, 1, 1);
    }
  }
  return nap ? ctx.createPattern(nap as CanvasImageSource, "repeat") : null;
}

/** The velvet over any rectangle, its light measured from `top` (behind the header) to `foot` (the screen's end). */
export function paintVelvet(ctx: Ctx, x: number, y: number, w: number, h: number, top: number, foot: number, left: number, right: number): void {
  // A phone sees the one table through a window of its own height: the light keeps its size, and a short phone's foot is
  // where the lower pool of light lies. A computer's table fits the same pools to the screen.
  const phone = (right - left) / 390 <= (foot - top) / 667, unit = phone ? (right - left) / 390 : (foot - top) / 844;
  const tall = 880 * unit, down = ctx.createLinearGradient(0, top, 0, top + tall);
  for (const [at, tone] of [[0, "#46276A"], [54, "#442566"], [130, "#442467"], [214, "#432064"], [254, "#401D61"], [294, "#391A59"], [334, "#30164E"], [374, "#271243"], [414, "#22103C"], [454, "#1F0F39"], [494, "#23103C"], [534, "#291341"], [574, "#301647"], [634, "#35174C"], [694, "#301747"], [734, "#2A1541"], [774, "#24133C"], [814, "#1E1135"], [844, "#190F31"], [880, "#170E2D"]] as const)
    down.addColorStop(at / 880, tone);
  ctx.fillStyle = down;
  ctx.fillRect(x, y, w, h);
  if (phone) {
    // The lamp hangs at the head's left: the right side falls away from it.
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.translate(right, top - 30 * unit);
    ctx.scale(0.62 * unit, unit);
    const away = ctx.createRadialGradient(0, 0, 0, 0, 0, 410);
    away.addColorStop(0, "rgba(14,4,30,.6)");
    away.addColorStop(0.4, "rgba(14,4,30,.39)");
    away.addColorStop(0.75, "rgba(14,4,30,.17)");
    away.addColorStop(1, "rgba(14,4,30,0)");
    ctx.fillStyle = away;
    ctx.fillRect(-700, 0, 1400, 420);
    ctx.restore();
  }
  const cloth = napPattern(ctx);
  if (cloth) {
    ctx.fillStyle = cloth;
    ctx.fillRect(x, y, w, h);
  }
}

const gold = (ctx: Ctx, x0: number, y0: number, x1: number, y1: number): CanvasGradient => {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  ([[0, "#8E5A35"], [0.12, "#E9B87E"], [0.24, "#B57847"], [0.4, "#8A5534"], [0.55, "#C98E58"], [0.7, "#8E5A38"], [0.86, "#F0C48C"], [1, "#8C5632"]] as const)
    .forEach(([p, tone]) => g.addColorStop(p, tone));
  return g;
};

function paintTray(ctx: Ctx, g: CutLayout): void {
  const { x, y, w, h } = g.tray;
  const u = g.u;
  ctx.save();
  ctx.shadowColor = "rgba(10,2,24,.7)";
  ctx.shadowBlur = 9 * u;
  ctx.shadowOffsetY = 3 * u;
  ctx.fillStyle = "#1C102F";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10 * u);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10 * u);
  ctx.clip();
  // Seven chutes: each a recess darkest at its lip and walls.
  for (let col = 0; col < COLS; col++) {
    const cx = g.x + col * g.w;
    const well = ctx.createLinearGradient(0, y, 0, y + h);
    well.addColorStop(0, "#1A0F2B");
    well.addColorStop(0.3, "#2B1B42");
    well.addColorStop(1, "#3A2656");
    ctx.fillStyle = well;
    ctx.fillRect(cx, y, g.w, h);
    const walls = ctx.createLinearGradient(cx, 0, cx + g.w, 0);
    walls.addColorStop(0, "rgba(10,3,22,.8)");
    walls.addColorStop(0.13, "rgba(10,3,22,.12)");
    walls.addColorStop(0.85, "rgba(10,3,22,.1)");
    walls.addColorStop(1, "rgba(10,3,22,.72)");
    ctx.fillStyle = walls;
    ctx.fillRect(cx, y, g.w, h);
    if (col) {
      ctx.fillStyle = "rgba(8,2,20,.85)";
      ctx.fillRect(cx - 1 * u, y, 2 * u, h);
      ctx.fillStyle = "rgba(120,88,160,.3)";
      ctx.fillRect(cx + 1 * u, y, 0.8 * u, h);
    }
  }
  const cloth = napPattern(ctx);
  if (cloth) {
    ctx.fillStyle = cloth;
    ctx.fillRect(x, y, w, h);
  }
  ctx.restore();
  ctx.lineWidth = 2 * u;
  ctx.strokeStyle = gold(ctx, x, y, x + w, y + h);
  ctx.beginPath();
  ctx.roundRect(x + u, y + u, w - 2 * u, h - 2 * u, 9.5 * u);
  ctx.stroke();
  ctx.lineWidth = 2 * u;
  ctx.strokeStyle = "rgba(14,6,28,.9)";
  ctx.beginPath();
  ctx.roundRect(x + 2.9 * u, y + 2.9 * u, w - 5.8 * u, h - 5.8 * u, 8 * u);
  ctx.stroke();
  ctx.lineWidth = 0.9 * u;
  ctx.strokeStyle = "rgba(140,112,184,.8)";
  ctx.beginPath();
  ctx.roundRect(x + 3.9 * u, y + 3.9 * u, w - 7.8 * u, h - 7.8 * u, 7.4 * u);
  ctx.stroke();
}

function paintBoard(ctx: Ctx, g: CutLayout): void {
  const f = g.frame, u = g.u;
  ctx.save();
  ctx.shadowColor = "rgba(8,2,20,.8)";
  ctx.shadowBlur = 10 * u;
  ctx.shadowOffsetY = 5 * u;
  ctx.fillStyle = "#170D22";
  ctx.beginPath();
  ctx.roundRect(f.x, f.y, f.w, f.h + 5.4 * u, 7 * u);
  ctx.fill();
  ctx.restore();
  const span = g.w * COLS, tall = g.h * MATCHUP_ROWS;
  for (let row = 0; row < MATCHUP_ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const x = g.x + col * g.w, y = g.y + row * g.h;
      const cell = ctx.createLinearGradient(0, y, 0, y + g.h);
      cell.addColorStop(0, "#251837");
      cell.addColorStop(0.2, "#3E285A");
      cell.addColorStop(0.6, "#4D386A");
      cell.addColorStop(0.8, "#402F5D");
      cell.addColorStop(0.96, "#342049");
      cell.addColorStop(1, "#685081");
      ctx.fillStyle = cell;
      ctx.fillRect(x, y, g.w, g.h);
      const side = ctx.createLinearGradient(x, 0, x + g.w, 0);
      side.addColorStop(0, "rgba(18,8,36,.34)");
      side.addColorStop(0.12, "rgba(18,8,36,0)");
      side.addColorStop(0.88, "rgba(18,8,36,0)");
      side.addColorStop(1, "rgba(18,8,36,.2)");
      ctx.fillStyle = side;
      ctx.fillRect(x, y, g.w, g.h);
    }
  }
  const dusk = ctx.createLinearGradient(0, g.y, 0, g.y + tall);
  dusk.addColorStop(0, "rgba(20,8,40,0)");
  dusk.addColorStop(1, "rgba(20,8,40,.08)");
  ctx.fillStyle = dusk;
  ctx.fillRect(g.x, g.y, span, tall);
  const cloth = napPattern(ctx);
  if (cloth) {
    ctx.fillStyle = cloth;
    ctx.fillRect(g.x, g.y, span, tall);
  }
  // The seams: a dark groove with its lit lip.
  for (let row = 1; row < MATCHUP_ROWS; row++) {
    ctx.fillStyle = "rgba(24,12,42,.75)";
    ctx.fillRect(g.x, g.y + row * g.h, span, 0.9 * u);
    ctx.fillStyle = "rgba(146,114,186,.42)";
    ctx.fillRect(g.x, g.y + row * g.h - 1 * u, span, 0.9 * u);
  }
  for (let col = 1; col < COLS; col++) {
    ctx.fillStyle = "rgba(24,12,42,.6)";
    ctx.fillRect(g.x + col * g.w, g.y, 0.9 * u, tall);
    ctx.fillStyle = "rgba(130,98,170,.26)";
    ctx.fillRect(g.x + col * g.w - 0.9 * u, g.y, 0.9 * u, tall);
  }
  // The frame: a dark band between two gold lines, all lit from the head's left (its far corner catches the light again).
  const bevel = (stops: readonly (readonly [number, string])[]): CanvasGradient => {
    // Across the frame's own diagonal, so the two dim corners fall half way whatever its shape.
    const k = (f.w * f.h) / (f.w * f.w + f.h * f.h), dx = f.h * k, dy = f.w * k, cx = f.x + f.w / 2, cy = f.y + f.h / 2;
    const line = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
    for (const [p, tone] of stops) line.addColorStop(p, tone);
    return line;
  };
  ctx.strokeStyle = "rgba(16,7,30,.85)";
  ctx.lineWidth = 1.2 * u;
  ctx.strokeRect(g.x + 0.6 * u, g.y + 0.4 * u, span - 1.2 * u, tall - 0.8 * u);
  ctx.strokeStyle = bevel([[0, "#7A4E98"], [0.24, "#6A4488"], [0.42, "#2C1D4C"], [0.58, "#271A44"], [0.8, "#4A3A70"], [1, "#5C4884"]]);
  ctx.lineWidth = 3.6 * u;
  ctx.beginPath();
  ctx.roundRect(f.x + 3 * u, f.y + 3.2 * u, f.w - 6 * u, f.h - 6.6 * u, 4 * u);
  ctx.stroke();
  ctx.lineWidth = 1.8 * u;
  ctx.strokeStyle = bevel([[0, "#FFD29C"], [0.22, "#EDB886"], [0.38, "#A5745A"], [0.5, "#7E5448"], [0.62, "#8A5E50"], [0.82, "#D9A878"], [1, "#F0C88A"]]);
  ctx.beginPath();
  ctx.roundRect(f.x + 0.9 * u, f.y + 0.9 * u, f.w - 1.8 * u, f.h - 1.8 * u, 6 * u);
  ctx.stroke();
  ctx.strokeStyle = bevel([[0, "#7E4C2A"], [0.25, "#94602F"], [0.45, "#CE9A52"], [0.56, "#C08A48"], [0.78, "#8C5A36"], [1, "#7A4C34"]]);
  ctx.lineWidth = 1.4 * u;
  ctx.strokeRect(g.x - 0.5 * u, g.y - 0.7 * u, span + 1 * u, tall + 1.4 * u);
  for (const [sx, sy] of [[f.x + 4.2 * u, f.y + 5 * u], [f.x + f.w - 4.2 * u, f.y + 5 * u], [f.x + 4.2 * u, f.y + f.h - 6 * u], [f.x + f.w - 4.2 * u, f.y + f.h - 6 * u]] as const) {
    const s = 5.4 * u;
    const facet = (tone: string, pts: readonly Pt[]): void => {
      ctx.fillStyle = tone;
      trace(ctx, pts.map(([a, b]) => [sx + a * s, sy + b * s] as const));
      ctx.fill();
    };
    facet("#8A5632", [[0, -1], [1, 0], [0, 1], [-1, 0]]);
    facet("#EFC892", [[0, -1], [-1, 0], [0, 0]]);
    facet("#C99462", [[0, -1], [1, 0], [0, 0]]);
    facet("#6E4124", [[0, 1], [-1, 0], [0, 0]]);
    facet("#D8A264", [[0, -0.5], [0.5, 0], [0, 0.5], [-0.5, 0]]);
    facet("#8A552E", [[0.5, 0], [0, 0.5], [-0.5, 0]]);
    facet("#F6DDA8", [[0.12, 0.08], [0.34, 0.3], [0.06, 0.42]]);
  }
}

/** The room a goal takes, from the frame's left edge to the divider: seven colours at the signed picture's pitch. */
function goalSpots(g: CutLayout, count: number): { x: number; r: number }[] {
  const from = g.frame.x + 4.4 * g.u, room = 246.4 * g.u;
  const pitch = Math.min(44 * g.u, room / count);
  const start = from + (room - pitch * count) / 2;
  return Array.from({ length: count }, (_, i) => ({ x: start + (i + 0.5) * pitch, r: Math.min(14.6 * g.u, pitch * 0.45) }));
}
const goalY = (g: CutLayout): number => g.goals.y + g.goals.h * lerp(0.445, 0.405, clamp((g.H / g.u - 599) / 177));
const countY = (g: CutLayout): number => g.goals.y + g.goals.h * lerp(0.9, 0.785, clamp((g.H / g.u - 599) / 177));
function chestSpots(g: CutLayout, count: number): { x: number; y: number; r: number }[] {
  const right = g.frame.x + g.frame.w;
  const cols = Math.max(1, Math.ceil(count / 2));
  const pitch = Math.min(37.2, 111.6 / cols) * g.u;
  const rows = [g.goals.y + g.goals.h * 0.335, g.goals.y + g.goals.h * lerp(0.82, 0.76, clamp((g.H / g.u - 599) / 177))];
  return Array.from({ length: count }, (_, i) => ({
    x: right - 28.4 * g.u - (cols - 1 - (i % cols)) * pitch,
    y: rows[Math.floor(i / cols)] ?? rows[1]!,
    r: Math.min(14 * g.u, g.goals.h * 0.215),
  }));
}

function paintDivider(ctx: Ctx, g: CutLayout): void {
  const x = g.frame.x + 252.4 * g.u, y = g.goals.y + g.goals.h * 0.56, u = g.u;
  const line = ctx.createLinearGradient(0, y - 18 * u, 0, y + 18 * u);
  line.addColorStop(0, "rgba(214,160,104,0)");
  line.addColorStop(0.5, "rgba(226,172,116,.85)");
  line.addColorStop(1, "rgba(214,160,104,0)");
  ctx.fillStyle = line;
  ctx.fillRect(x - 0.6 * u, y - 18 * u, 1.2 * u, 36 * u);
  ctx.fillStyle = "#8A5836";
  const s = 3.8 * u;
  trace(ctx, [[x, y - s], [x + s, y], [x, y + s], [x - s, y]]);
  ctx.fill();
  ctx.fillStyle = "#E0AC78";
  trace(ctx, [[x, y - s * 0.62], [x + s * 0.62, y], [x, y + s * 0.62], [x - s * 0.62, y]]);
  ctx.fill();
}

function drawTable(ctx: Ctx, size: CanvasSize, g: CutLayout, goals: boolean): void {
  deviceLayer(ctx, `matchup-cut:${size.width}x${size.height}:${goals ? 1 : 0}`, (c) => {
    if (goals) paintVelvet(c, 0, 0, size.width, size.height, -52 * g.u, size.height + 16 * g.u, 0, size.width);
    // On a computer the table runs on past the column: the same light as the screen's, with no edge of its own.
    else paintVelvet(c, 0, 0, size.width, size.height, 0, size.height * 0.928, -size.width, size.width * 2);
    paintTray(c, g);
    paintBoard(c, g);
    if (goals) paintDivider(c, g);
  });
}

/* ================================ Ice ================================ */

function paintIce(c: Ctx, w: number, h: number, cracked: boolean): void {
  const m = w * 0.02, r = w * 0.13;
  c.save();
  c.beginPath();
  c.roundRect(m, m, w - m * 2, h - m * 2, r);
  c.clip();
  // The pane: nearly clear, with two slanting reflections.
  const pane = c.createLinearGradient(0, 0, w, h);
  pane.addColorStop(0, "rgba(206,238,255,.2)");
  pane.addColorStop(0.5, "rgba(150,196,236,.05)");
  pane.addColorStop(1, "rgba(120,190,240,.12)");
  c.fillStyle = pane;
  c.fillRect(0, 0, w, h);
  c.fillStyle = "rgba(255,255,255,.08)";
  trace(c, [[w * 0.58, 0], [w * 0.8, 0], [w * 0.2, h], [-w * 0.02, h]]);
  c.fill();
  trace(c, [[w * 0.88, 0], [w * 0.95, 0], [w * 0.36, h], [w * 0.29, h]]);
  c.fill();
  // The frozen edge: cyan glass with a white core.
  const edge = c.createLinearGradient(0, 0, w, h);
  edge.addColorStop(0, "#C9F7FF");
  edge.addColorStop(0.3, "#7FDDF8");
  edge.addColorStop(0.55, "#B4F0FF");
  edge.addColorStop(0.8, "#6CCDF2");
  edge.addColorStop(1, "#A9ECFF");
  c.strokeStyle = edge;
  c.lineWidth = w * 0.15;
  c.beginPath();
  c.roundRect(m, m, w - m * 2, h - m * 2, r);
  c.stroke();
  c.strokeStyle = "rgba(255,255,255,.85)";
  c.lineWidth = w * 0.028;
  c.beginPath();
  c.moveTo(w * 0.055, h * 0.3);
  c.lineTo(w * 0.055, h * 0.13);
  c.quadraticCurveTo(w * 0.06, h * 0.05, w * 0.18, h * 0.045);
  c.lineTo(w * 0.4, h * 0.045);
  c.moveTo(w * 0.945, h * 0.55);
  c.lineTo(w * 0.945, h * 0.88);
  c.quadraticCurveTo(w * 0.93, h * 0.95, w * 0.8, h * 0.955);
  c.lineTo(w * 0.52, h * 0.955);
  c.stroke();
  c.strokeStyle = "rgba(70,130,190,.5)";
  c.lineWidth = w * 0.014;
  c.beginPath();
  c.roundRect(w * 0.095, w * 0.095, w * 0.81, h - w * 0.19, r * 0.7);
  c.stroke();
  c.restore();
  if (!cracked) {
    sparkle(c, w * 0.14, h * 0.145, w * 0.07);
    return;
  }
  const flaws: Pt[][] = [
    [[0.39, 0.02], [0.35, 0.15], [0.23, 0.11], [0.22, 0.2], [0.13, 0.19], [0.15, 0.27], [0.03, 0.31]],
    [[0.7, 0.02], [0.74, 0.15], [0.84, 0.17], [0.95, 0.31]],
    [[0.06, 0.62], [0.16, 0.74], [0.12, 0.82], [0.28, 0.96]],
    [[0.95, 0.67], [0.79, 0.75], [0.77, 0.84], [0.67, 0.84], [0.54, 0.97]],
  ];
  c.lineJoin = "miter";
  c.lineCap = "round";
  for (const [tone, width] of [["#16294A", 0.085], ["#FFFFFF", 0.042]] as const) {
    c.strokeStyle = tone;
    c.lineWidth = w * width;
    for (const line of flaws) {
      c.beginPath();
      line.forEach(([x, y], i) => (i ? c.lineTo(x * w, y * h) : c.moveTo(x * w, y * h)));
      c.stroke();
    }
  }
}
const iceSprites = new Map<string, ArtCanvas>();
function drawIceCell(ctx: Ctx, g: CutLayout, index: number, cracked: boolean): void {
  const k = scaleOf(ctx);
  const pw = Math.max(4, Math.round(g.w * k)), ph = Math.max(4, Math.round(g.h * k));
  const x = g.x + (index % COLS) * g.w, y = g.y + Math.floor(index / COLS) * g.h;
  const key = `${pw}x${ph}:${cracked ? 1 : 0}`;
  let sprite = iceSprites.get(key);
  if (!sprite) {
    const layer = artCanvas(pw, ph);
    const c = layer && (artContext(layer) as Ctx | null);
    if (!layer || !c) {
      ctx.save();
      ctx.translate(x, y);
      paintIce(ctx, g.w, g.h, cracked);
      ctx.restore();
      return;
    }
    paintIce(c, pw, ph, cracked);
    if (iceSprites.size > 12) iceSprites.clear();
    iceSprites.set(key, (sprite = layer));
  }
  ctx.drawImage(sprite as CanvasImageSource, x, y, g.w, g.h);
}
function drawIce(ctx: Ctx, g: CutLayout, state: MatchupState): void {
  (state.ice ?? []).forEach((v, index) => {
    if (v) drawIceCell(ctx, g, index, Boolean(state.ice2) && v === 1);
  });
}

/* ================================ Refill tray ================================ */

/** Whether the board is showing a swap's own clear (the tray then keeps what the player saw before it). */
const resolving = (state: MatchupState): boolean => matchupBusy(state) && state.lastAnimation.length > 0;

function chevron(ctx: Ctx, x: number, y: number, u: number, tone: string): void {
  ctx.strokeStyle = tone;
  ctx.lineWidth = 1.7 * u;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(x - 7 * u, y - 2 * u);
  ctx.lineTo(x, y + 2 * u);
  ctx.lineTo(x + 7 * u, y - 2 * u);
  ctx.stroke();
}

/** Each column's next gems over it, the lowest next to fall; a gem that earned refill credit lights its chute. */
function drawTray(ctx: Ctx, g: CutLayout, state: MatchupState, busy: boolean): void {
  const shown = state.preview ?? 0;
  const heads = busy ? (state.prevHeads ?? state.heads) : state.heads;
  const credited = new Set(busy ? (state.lastRefills ?? []) : []);
  const lanes = new Set([...credited].map((v) => Math.floor(v / 10)));
  // Lowest first: two gems at the signed picture's places, three (the levels which show three) in the same tray.
  const spots = shown > 2
    ? [{ y: 0.7, r: 0.3 }, { y: 0.425, r: 0.262 }, { y: 0.17, r: 0.228 }]
    : [{ y: 0.638, r: 0.378 }, { y: 0.258, r: 0.322 }];
  const { y, h } = g.tray;
  for (let col = 0; col < COLS; col++) {
    const x = g.x + (col + 0.5) * g.w;
    const lit = lanes.has(col);
    if (lit) {
      const beam = ctx.createLinearGradient(0, y + h * 0.3, 0, g.frame.y);
      beam.addColorStop(0, "rgba(70,170,210,0)");
      beam.addColorStop(0.45, "rgba(70,170,210,.38)");
      beam.addColorStop(1, "rgba(80,190,226,.72)");
      ctx.fillStyle = beam;
      ctx.fillRect(x - g.w * 0.43, y + h * 0.3, g.w * 0.86, g.frame.y - y - h * 0.3);
    }
    chevron(ctx, x, y + h * 0.9, g.u, lit ? "#7FF2F0" : "#D8A463");
    for (let place = Math.min(shown, spots.length) - 1; place >= 0; place--) {
      const kind = state.queues[col]?.[((heads[col] ?? 0) + place) % MATCHUP_QUEUE_LEN];
      const spot = spots[place];
      if (kind === undefined || !spot) continue;
      const r = Math.min(g.w * spot.r, h * spot.r * 0.55 * (shown > 2 ? 0.94 : 0.92));
      if (credited.has(col * 10 + place)) {
        const halo = ctx.createRadialGradient(x, y + h * spot.y, r * 0.5, x, y + h * spot.y, r * 1.5);
        halo.addColorStop(0, "rgba(130,250,250,.55)");
        halo.addColorStop(1, "rgba(130,250,250,0)");
        ctx.fillStyle = halo;
        ctx.fillRect(x - r * 1.5, y + h * spot.y - r * 1.5, r * 3, r * 3);
      }
      drawCutGem(ctx, kind, x, y + h * spot.y, r);
    }
  }
}

/** The credited cells of a step: one joined pane of cyan light, a mint badge on each. */
function drawCredit(ctx: Ctx, g: CutLayout, cells: readonly number[], alpha: number): void {
  if (!cells.length || alpha <= 0) return;
  const set = new Set(cells);
  const u = g.u;
  ctx.save();
  ctx.globalAlpha = alpha;
  for (const index of cells) {
    const col = index % COLS, row = Math.floor(index / COLS);
    const x = g.x + col * g.w, y = g.y + row * g.h;
    const right = col < COLS - 1 && set.has(index + 1), left = col > 0 && set.has(index - 1);
    const up = set.has(index - COLS), down = set.has(index + COLS);
    const pane = ctx.createLinearGradient(0, y, 0, y + g.h);
    pane.addColorStop(0, "rgba(84,178,226,.9)");
    pane.addColorStop(1, "rgba(44,120,190,.9)");
    ctx.fillStyle = pane;
    const e = 1.2 * u, q = 6 * u;
    ctx.beginPath();
    ctx.roundRect(x + (left ? 0 : e), y + (up ? 0 : e), g.w - (left ? 0 : e) - (right ? 0 : e), g.h - (up ? 0 : e) - (down ? 0 : e),
      [left || up ? 0 : q, right || up ? 0 : q, right || down ? 0 : q, left || down ? 0 : q]);
    ctx.fill();
  }
  ctx.strokeStyle = "#A9FAFB";
  ctx.lineWidth = 2 * u;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (const index of cells) {
    const col = index % COLS, row = Math.floor(index / COLS);
    const x0 = g.x + col * g.w + 1.2 * u, y0 = g.y + row * g.h + 1.2 * u, x1 = x0 + g.w - 2.4 * u, y1 = y0 + g.h - 2.4 * u;
    if (!set.has(index - COLS)) { ctx.moveTo(x0, y0); ctx.lineTo(x1, y0); }
    if (!set.has(index + COLS)) { ctx.moveTo(x0, y1); ctx.lineTo(x1, y1); }
    if (!(col > 0 && set.has(index - 1))) { ctx.moveTo(x0, y0); ctx.lineTo(x0, y1); }
    if (!(col < COLS - 1 && set.has(index + 1))) { ctx.moveTo(x1, y0); ctx.lineTo(x1, y1); }
  }
  ctx.stroke();
  ctx.restore();
}
function drawBadges(ctx: Ctx, g: CutLayout, cells: readonly number[], alpha: number): void {
  if (!cells.length || alpha <= 0) return;
  const u = g.u;
  ctx.save();
  ctx.globalAlpha = alpha;
  for (const index of cells) {
    const c = at(g, index);
    const x = c.x + g.w * 0.3, y = c.y + g.h * 0.35, r = 8.4 * u;
    ctx.fillStyle = "#0F4A52";
    ctx.beginPath();
    ctx.arc(x, y, r + 0.8 * u, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#D8FFF6";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    const mint = ctx.createLinearGradient(0, y - r, 0, y + r);
    mint.addColorStop(0, "#7CF3DE");
    mint.addColorStop(1, "#2FC6B4");
    ctx.fillStyle = mint;
    ctx.beginPath();
    ctx.arc(x, y, r - 1.3 * u, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "#0A2E3C";
    ctx.lineWidth = 2.6 * u;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x - 3.8 * u, y + 0.2 * u);
    ctx.lineTo(x - 1 * u, y + 3 * u);
    ctx.lineTo(x + 4 * u, y - 3 * u);
    ctx.stroke();
  }
  ctx.restore();
}

/* ================================ Goals and chests ================================ */

function drawGoals(ctx: Ctx, g: CutLayout, state: MatchupState, homeShown: number, ended = false): void {
  const count = matchupGoalsOf(state);
  const spots = goalSpots(g, count);
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  spots.forEach((spot, i) => {
    const left = state.goalLeft?.[i] ?? 0;
    ctx.globalAlpha = left || ended ? 1 : 0.4;
    drawCutGem(ctx, matchupKindOfColour(i), spot.x, goalY(g), spot.r);
    const need = state.goalNeed?.[i];
    if (need && !ended) {
      const r = spot.r + 2 * g.u;
      ctx.save();
      ctx.globalAlpha = 1;
      ctx.lineWidth = 2 * g.u;
      ctx.strokeStyle = "#604478";
      ctx.beginPath();
      ctx.arc(spot.x, goalY(g), r, 0, Math.PI * 2);
      ctx.stroke();
      if (left < need) {
        ctx.strokeStyle = left ? "#FFE1A0" : "#69F6BF";
        ctx.beginPath();
        ctx.arc(spot.x, goalY(g), r, -Math.PI / 2, Math.PI * (1.5 - 2 * left / need));
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.font = `800 ${Math.min(18 * g.u, g.goals.h * 0.26)}px ${FONT}`;
    ctx.fillStyle = left || ended ? "#FFFFFF" : "#6D5A8C";
    ctx.shadowColor = "rgba(8,2,20,.7)";
    ctx.shadowOffsetY = 1.2 * g.u * scaleOf(ctx);
    ctx.fillText(String(left), spot.x, countY(g));
    ctx.shadowColor = "transparent";
    ctx.shadowOffsetY = 0;
  });
  ctx.restore();
  chestSpots(g, matchupTreasuresOf(state)).forEach((spot, i) => drawCutGem(ctx, i < homeShown ? "home" : "missing", spot.x, spot.y, spot.r));
}

/* ================================ Motion ================================ */

interface Spark { tick: number; from: number; colour: number }
interface Crack { tick: number; cell: number; shatter: boolean }
interface Homing { tick: number; col: number; slot: number }
interface Memory { tick: number; cells: number[]; ice: number[]; treasures: number; sparks: Spark[]; cracks: Crack[]; homing: Homing[]; lastCol: number; refused: number }
const memories = new WeakMap<object, Memory>();

/** What the last few ticks changed, kept per canvas and reset when the run rewinds; the sim is only read. */
function remember(ctx: Ctx, state: MatchupState): Memory {
  let m = memories.get(ctx);
  if (!m || cutSince(m) || state.tick < m.tick) {
    m = { tick: state.tick, cells: state.cells.slice(), ice: (state.ice ?? []).slice(), treasures: state.treasures ?? 0, sparks: [], cracks: [], homing: [], lastCol: -1, refused: -1 };
    memories.set(ctx, m);
    return m;
  }
  if (state.tick === m.tick) return m;
  const goals = matchupGoalsOf(state);
  for (const cell of state.lastCleared) {
    const colour = colourOf(m.cells[cell] ?? -1);
    if (colour >= 0 && colour < goals && state.cells[cell] !== m.cells[cell] && m.sparks.length < 18) m.sparks.push({ tick: state.tick, from: cell, colour });
  }
  (state.ice ?? []).forEach((v, cell) => {
    if (v < (m!.ice[cell] ?? 0)) m!.cracks.push({ tick: state.tick, cell, shatter: !v });
  });
  const home = state.treasures ?? 0;
  if (home > m.treasures) {
    // The columns the chests left by: those whose count of chests fell.
    const inCol = (cells: readonly number[], col: number): number => cells.reduce((t, k, i) => t + (i % COLS === col && k === MATCHUP_TREASURE ? 1 : 0), 0);
    let slot = m.treasures;
    for (let col = 0; col < COLS && slot < home; col++) {
      if (inCol(m.cells, col) > inCol(state.cells, col)) m.homing.push({ tick: state.tick, col, slot: slot++ });
    }
    while (slot < home) m.homing.push({ tick: state.tick, col: 3, slot: slot++ });
    m.lastCol = m.homing[m.homing.length - 1]?.col ?? m.lastCol;
  }
  m.cells = state.cells.slice();
  m.ice = (state.ice ?? []).slice();
  m.treasures = home;
  m.tick = state.tick;
  return m;
}

const SPARK_TICKS = 26, CRACK_TICKS = 22, HOMING_TICKS = 34;
function drawMotes(ctx: Ctx, g: CutLayout, state: MatchupState, m: Memory): void {
  const fx = strategyFx("match");
  m.sparks = m.sparks.filter((s) => state.tick - s.tick < SPARK_TICKS);
  m.cracks = m.cracks.filter((c) => state.tick - c.tick < CRACK_TICKS);
  m.homing = m.homing.filter((h) => state.tick - h.tick < HOMING_TICKS);
  if (hudInWorld() && fx !== "reduced") {
    const goals = goalSpots(g, matchupGoalsOf(state));
    for (const s of m.sparks) {
      const u = (state.tick - s.tick) / SPARK_TICKS;
      const a = at(g, s.from), b = { x: goals[s.colour]?.x ?? 0, y: goalY(g) };
      const e = u * u * (3 - 2 * u);
      const x = lerp(a.x, b.x, e), y = lerp(a.y, b.y, e) - Math.sin(e * Math.PI) * 28 * g.u;
      ctx.globalAlpha = u < 0.85 ? 1 : (1 - u) / 0.15;
      ctx.fillStyle = STONES[s.colour]?.main ?? "#FFFFFF";
      trace(ctx, ring(4, u * 5, () => 3.6 * g.u).map(([px, py]) => [x + px, y + py] as const));
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.9)";
      ctx.fillRect(x - 0.9 * g.u, y - 0.9 * g.u, 1.8 * g.u, 1.8 * g.u);
    }
    ctx.globalAlpha = 1;
    const chests = chestSpots(g, matchupTreasuresOf(state));
    for (const h of m.homing) {
      const to = chests[h.slot];
      if (!to) continue;
      const u = (state.tick - h.tick) / HOMING_TICKS;
      const x0 = g.x + (h.col + 0.5) * g.w, y0 = g.y + g.h * (MATCHUP_ROWS - 0.5);
      const e = u * u * (3 - 2 * u);
      const x = lerp(x0, to.x, e), y = lerp(y0, to.y, e) - Math.sin(e * Math.PI) * 26 * g.u;
      goldTrail(ctx, x0, y0, to.x, to.y, 26 * g.u, e, g.u);
      drawScaled(ctx, MATCHUP_TREASURE, x, y, g.r, lerp(1, to.r / g.r, e));
    }
  }
  const crackFx = strategyFx("wrong");
  for (const c of m.cracks) {
    const u = (state.tick - c.tick) / CRACK_TICKS;
    const o = at(g, c.cell);
    ctx.globalAlpha = 1 - u;
    ctx.fillStyle = "rgba(230,250,255,.5)";
    if (u < 0.35) ctx.fillRect(o.x - g.w / 2 + 2, o.y - g.h / 2 + 2, g.w - 4, g.h - 4);
    if (!c.shatter || crackFx === "reduced") continue;
    for (let k = 0; k < 9; k++) {
      const h = artHash(c.cell * 13 + k, 61);
      const a = (k / 9) * TAU + (h % 100) / 90;
      const d = u * g.w * (0.3 + ((h >>> 8) % 30) / 70);
      const x = o.x + Math.cos(a) * (g.w * 0.26 + d), y = o.y + Math.sin(a) * (g.h * 0.28 + d) + u * u * g.h * 0.35;
      const s = (3 + ((h >>> 14) % 4)) * g.u;
      ctx.fillStyle = k % 3 ? "rgba(196,240,255,.95)" : "#FFFFFF";
      trace(ctx, ring(3, a + u * 6, (i) => (i ? s * 0.7 : s * 1.3)).map(([px, py]) => [x + px, y + py] as const));
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

/** A comet of gold dust along an arc, drawn up to `head` (0 to 1). */
function goldTrail(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, lift: number, head: number, u: number): void {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let k = 0; k < 26; k++) {
    const p = head - k * 0.018;
    if (p < 0) break;
    const h = artHash(k, 907);
    const x = lerp(x0, x1, p) + ((h % 7) - 3) * 0.5 * u, y = lerp(y0, y1, p) - Math.sin(p * Math.PI) * lift + (((h >>> 5) % 7) - 3) * 0.5 * u;
    const r = (5.4 * (1 - k / 26) + 0.8) * u;
    const dot = ctx.createRadialGradient(x, y, 0, x, y, r);
    dot.addColorStop(0, `rgba(255,226,130,${0.75 * (1 - k / 26)})`);
    dot.addColorStop(1, "rgba(255,160,40,0)");
    ctx.fillStyle = dot;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.restore();
}

const kindAt = (step: MatchupAnimStep, index: number): number => step.created.find((c) => c.index === index)?.kind ?? step.before[index] ?? 0;

/** A cleared gem: a flash, then its own facets thrown clear. */
function shatter(ctx: Ctx, g: CutLayout, kind: number, index: number, p: number, shards: number, still: boolean): void {
  const c = at(g, index);
  if (still) {
    ctx.globalAlpha = 1 - p;
    drawCutGem(ctx, kind, c.x, c.y, g.r);
    ctx.globalAlpha = 1;
    return;
  }
  const colour = STONES[colourOf(kind)];
  ctx.globalAlpha = clamp(1 - p * 2.4);
  drawScaled(ctx, kind, c.x, c.y, g.r, 1 + p * 0.22);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const flash = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, g.r * (0.7 + p));
  flash.addColorStop(0, `rgba(255,255,255,${0.7 * (1 - p)})`);
  flash.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = flash;
  ctx.globalAlpha = 1;
  ctx.fillRect(c.x - g.r * 1.7, c.y - g.r * 1.7, g.r * 3.4, g.r * 3.4);
  ctx.restore();
  const ease = 1 - (1 - p) * (1 - p);
  for (let k = 0; k < shards; k++) {
    const h = artHash(index * 31 + k, 5);
    const a = (k / shards) * TAU + (h % 100) / 80;
    const d = ease * g.r * (0.75 + ((h >>> 8) % 50) / 80);
    const s = g.r * (0.16 + ((h >>> 4) % 4) * 0.035);
    const x = c.x + Math.cos(a) * d, y = c.y + Math.sin(a) * d + ease * ease * g.r * 0.35;
    ctx.globalAlpha = 1 - p * p;
    ctx.fillStyle = (k % 3 ? (k % 2 ? colour?.main : colour?.low) : colour?.lit) ?? "#D9D3E2";
    trace(ctx, ring(3, a + p * 5, (i) => (i ? s * 0.8 : s * 1.5)).map(([px, py]) => [x + px, y + py] as const));
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** The specials going off: a ring for the Bomb, beams for the Cross and the Star, both and a mark on every match for the Jackpot. */
function drawBlasts(ctx: Ctx, g: CutLayout, step: MatchupAnimStep, p: number): void {
  const board = { x: g.x, y: g.y, w: g.w * COLS, h: g.h * MATCHUP_ROWS };
  for (const index of step.detonated) {
    const kind = step.before[index] ?? -1;
    const c = at(g, index);
    ctx.save();
    ctx.beginPath();
    ctx.rect(board.x, board.y, board.w, board.h);
    ctx.clip();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 1 - p * 0.85;
    const beam = (dx: number, dy: number, tone: string): void => {
      const reach = Math.max(board.w, board.h) * 1.3 * (0.35 + 0.65 * p);
      for (const [w, a] of [[g.w * 0.34 * (1 - p * 0.5), 0.35], [g.w * 0.12, 0.95]] as const) {
        ctx.strokeStyle = a > 0.5 ? "#FFFFFF" : tone;
        ctx.globalAlpha = a * (1 - p * 0.85);
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(c.x - dx * reach, c.y - dy * reach);
        ctx.lineTo(c.x + dx * reach, c.y + dy * reach);
        ctx.stroke();
      }
    };
    if (kind === MATCHUP_STAR) {
      beam(g.w, g.h, "#FFC24A");
      beam(-g.w, g.h, "#FFC24A");
    } else if (kind === MATCHUP_CROSS || matchupIsJackpot(kind)) {
      beam(1, 0, "#A9DCFF");
      beam(0, 1, "#A9DCFF");
    }
    if (matchupIsJackpot(kind)) {
      const target = matchupKindOfColour(kind - MATCHUP_JACKPOT);
      step.before.forEach((k, i) => {
        if (k !== target) return;
        const o = at(g, i);
        const halo = ctx.createRadialGradient(o.x, o.y, g.r * 0.4, o.x, o.y, g.r * (1.1 + p * 0.5));
        halo.addColorStop(0, "rgba(255,190,90,.8)");
        halo.addColorStop(1, "rgba(255,150,40,0)");
        ctx.globalAlpha = 1 - p * 0.7;
        ctx.fillStyle = halo;
        ctx.fillRect(o.x - g.r * 1.7, o.y - g.r * 1.7, g.r * 3.4, g.r * 3.4);
      });
    }
    if (kind === MATCHUP_BOMB) {
      const r = g.w * (0.4 + p * 1.5);
      const blast = ctx.createRadialGradient(c.x, c.y, r * 0.3, c.x, c.y, r);
      blast.addColorStop(0, "rgba(255,120,30,.15)");
      blast.addColorStop(0.75, "rgba(255,150,60,.75)");
      blast.addColorStop(0.9, "rgba(255,232,190,.9)");
      blast.addColorStop(1, "rgba(255,140,40,0)");
      ctx.globalAlpha = 1 - p * 0.8;
      ctx.fillStyle = blast;
      ctx.fillRect(c.x - r, c.y - r, r * 2, r * 2);
    }
    ctx.restore();
  }
}

/** Fallen under gravity: the shorter drops land first, each with one small settling bounce. */
function fall(p: number, share: number, distance: number): number {
  const land = 0.8 * Math.sqrt(share);
  if (p < land) return (p / land) ** 2;
  const after = (p - land) / Math.max(0.001, 1 - land);
  // A single, short rebound even when the gem has crossed the entire grid.
  const lift = Math.min(0.045, 2 / Math.max(1, distance));
  return 1 - Math.sin(Math.min(1, after * 1.6) * Math.PI) * lift * (1 - after);
}

function drawPieces(ctx: Ctx, g: CutLayout, cells: readonly number[], skip?: ReadonlySet<number>): void {
  for (let index = 0; index < cells.length; index++) {
    const kind = cells[index] ?? -1;
    if (kind < 0 || skip?.has(index)) continue;
    const c = at(g, index);
    drawCutGem(ctx, kind, c.x, c.y, kind === MATCHUP_TREASURE ? g.r * 1.02 : g.r);
  }
}

function drawAnimated(ctx: Ctx, g: CutLayout, state: MatchupState, elapsed: number): void {
  const still = reducedMotion();
  let left = elapsed;
  for (const step of state.lastAnimation) {
    const { clear, drop } = matchupStepTiming(step, state);
    if (left >= clear + drop) {
      left -= clear + drop;
      continue;
    }
    const cleared = new Set(step.cleared);
    const refills = step.refills ?? [];
    if (left < clear) {
      const p = left / clear;
      drawCredit(ctx, g, refills, clamp((1 - p) * 2.4));
      const shown = step.before.map((_, i) => (cleared.has(i) ? -1 : kindAt(step, i)));
      steadyLayer(ctx, "cut-rest", `${strategyArtVersion()}|${shown.join()}`, (c) => drawPieces(c, g, shown));
      let budget = 40;
      for (const index of step.cleared) {
        const shards = Math.min(6, budget);
        budget -= shards;
        shatter(ctx, g, kindAt(step, index), index, p, shards, still);
      }
      drawBadges(ctx, g, refills, clamp((1 - p) * 2.4));
      if (!still) drawBlasts(ctx, g, step, p);
      return;
    }
    const p = Math.min(1, (left - clear) / drop);
    const moving = new Set(step.moves.map((m) => m.fromRow * COLS + m.fromCol));
    const rest = step.before.map((_, i) => (cleared.has(i) || moving.has(i) ? -1 : kindAt(step, i)));
    steadyLayer(ctx, "cut-rest", `${strategyArtVersion()}|${rest.join()}`, (c) => drawPieces(c, g, rest));
    ctx.save();
    ctx.beginPath();
    ctx.rect(g.x, g.y - 2 * g.u, g.w * COLS, g.h * MATCHUP_ROWS + 4 * g.u);
    ctx.clip();
    const longest = step.moves.reduce((t, m) => Math.max(t, m.toRow - m.fromRow), 1);
    for (const m of step.moves) {
      const rows = Math.max(1, m.toRow - m.fromRow);
      const q = still ? p : fall(p, rows / longest, rows * g.h);
      const row = m.fromRow + (m.toRow - m.fromRow) * q;
      drawCutGem(ctx, m.kind, g.x + (m.toCol + 0.5) * g.w, g.y + (row + 0.5) * g.h, g.r);
    }
    ctx.restore();
    return;
  }
  drawPieces(ctx, g, state.cells);
}

function drawHint(ctx: Ctx, g: CutLayout, state: MatchupState): void {
  const hint = matchupHintSwap(state);
  if (!hint) return;
  const pulse = reducedMotion() ? 0.7 : 0.55 + 0.3 * Math.sin(state.tick / 10);
  for (const [row, col] of [[hint.row1, hint.col1], [hint.row2, hint.col2]] as const) drawCellRim(ctx, g, row, col, pulse, false);
}

function drawCellRim(ctx: Ctx, g: CutLayout, row: number, col: number, alpha: number, strong: boolean): void {
  const x = g.x + col * g.w + 2 * g.u, y = g.y + row * g.h + 2 * g.u, w = g.w - 4 * g.u, h = g.h - 4 * g.u;
  ctx.save();
  ctx.globalAlpha = alpha;
  if (strong) {
    const wash = ctx.createRadialGradient(x + w / 2, y + h / 2, w * 0.2, x + w / 2, y + h / 2, w * 0.8);
    wash.addColorStop(0, "rgba(255,226,150,0)");
    wash.addColorStop(1, "rgba(255,206,110,.42)");
    ctx.fillStyle = wash;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 6 * g.u);
    ctx.fill();
    ctx.shadowColor = "rgba(255,196,90,.95)";
    ctx.shadowBlur = 9 * g.u * scaleOf(ctx);
  }
  ctx.strokeStyle = gold(ctx, x, y, x + w, y + h);
  ctx.lineWidth = (strong ? 2.6 : 1.8) * g.u;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6 * g.u);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(255,244,214,.8)";
  ctx.lineWidth = 0.8 * g.u;
  ctx.stroke();
  ctx.restore();
}

/* ================================ Frames ================================ */

export interface CutOptions {
  /** Milliseconds into the last swap's clear and fall. */
  animationMs?: number | null;
  /** Another board (a swap in progress draws the one before it), and the cells to leave out. */
  cells?: readonly number[];
  skip?: ReadonlySet<number>;
  /** Drawn over the board, under the goals. */
  over?: (g: CutLayout) => void;
}

/** Everything the tray over the board and the goals under it show. */
function railsKey(state: MatchupState, goals: boolean, home: number): string {
  const busy = resolving(state), shown = state.preview ?? 0, heads = busy ? (state.prevHeads ?? state.heads) : state.heads;
  const next: (number | undefined)[] = [];
  for (let col = 0; col < COLS; col++) for (let place = 0; place < shown; place++) next.push(state.queues[col]?.[((heads[col] ?? 0) + place) % MATCHUP_QUEUE_LEN]);
  const text = typeof document === "undefined" ? "" : (document.fonts?.status ?? "");
  return [strategyArtVersion(), text, shown, next.join(), busy ? state.lastRefills?.join() : "", goals ? `${state.goalLeft?.join()}/${home}/${matchupTreasuresOf(state)}/${matchupGoalsOf(state)}` : ""].join("|");
}

export function drawCutScene(ctx: Ctx, state: MatchupState, size: CanvasSize, options: CutOptions = {}): void {
  const g = cutLayout(size);
  const goals = hudInWorld();
  const m = remember(ctx, state);
  ctx.save();
  drawTable(ctx, size, g, goals);
  const animating = options.animationMs != null && state.lastAnimation.length > 0;
  // A chest on its way down to the row still counts as missing there until it lands.
  const landing = strategyFx("match") === "reduced" ? 0 : m.homing.filter((h) => state.tick - h.tick < HOMING_TICKS - 1).length;
  const home = (state.treasures ?? 0) - landing;
  // Everything that is not moving is one kept picture (steadyLayer): the tray and the goals, and between moves the board too.
  const cells = options.cells ?? state.cells;
  steadyLayer(ctx, "cut", animating ? railsKey(state, goals, home) : `${railsKey(state, goals, home)}|${cells.join()}|${[...(options.skip ?? [])].join()}|${state.ice?.join()}|${Boolean(state.ice2)}`, (c) => {
    drawTray(c, g, state, resolving(state));
    if (goals) drawGoals(c, g, state, home);
    if (animating) return;
    drawPieces(c, g, cells, options.skip);
    drawIce(c, g, state);
  });
  if (animating) {
    drawAnimated(ctx, g, state, options.animationMs ?? 0);
    drawIce(ctx, g, state);
  }
  if (!animating && !options.cells && !matchupPending(state) && matchupShowHint(state)) drawHint(ctx, g, state);
  options.over?.(g);
  if (!options.cells) drawMotes(ctx, g, state, m);
  ctx.restore();
}

/** The picked gem's cell. */
export function drawCutSelection(ctx: Ctx, size: CanvasSize, row: number, col: number): void {
  drawCellRim(ctx, cutLayout(size), row, col, 1, true);
}

/** Two gems trading places, `p` of the way across (a refused swap runs out and back). */
export function drawCutSwap(ctx: Ctx, state: MatchupState, size: CanvasSize, cells: readonly number[], a: number, b: number, p: number): void {
  drawCutScene(ctx, state, size, {
    cells,
    skip: new Set([a, b]),
    over: (g) => {
      const from = at(g, a), to = at(g, b);
      drawCutGem(ctx, cells[b] ?? 0, lerp(to.x, from.x, p), lerp(to.y, from.y, p), g.r);
      // The gem under the finger lifts over its neighbour. Keep its shadow
      // close to the board, deepest where the two centres cross.
      if (!reducedMotion()) {
        const lift = Math.sin(p * Math.PI);
        ctx.save();
        ctx.fillStyle = `rgba(9,6,22,${0.55 * lift})`;
        ctx.beginPath();
        ctx.ellipse(lerp(from.x, to.x, p), lerp(from.y, to.y, p) + g.r * 0.34, g.r * 0.85, g.r * 0.68, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      drawScaled(ctx, cells[a] ?? 0, lerp(from.x, to.x, p), lerp(from.y, to.y, p), g.r, 1 + 0.08 * Math.sin(p * Math.PI));
    },
  });
}

/** The column the last chest came home by, for the finish (-1 when this canvas never saw one). */
export const cutLastChestColumn = (ctx: Ctx): number => memories.get(ctx)?.lastCol ?? -1;

/* ================================ The finishes ================================ */

/** The two finishes' lengths (ms). The signed clips put the box up at 4.3 s: their clock is run a little quicker to fit. */
export const CUT_FINISH_MS = { win: 4000, loss: 4000 } as const;
const CUT_CLIP_MS = 4250;

const span = (ms: number, from: number, to: number): number => clamp((ms - from) / (to - from));
const ease = (p: number): number => p * p * (3 - 2 * p);

/** The chest thrown open, front on: the gems heaped to its lip and the light standing in it. Centred on (x, y), radius r. */
function drawOpenChest(ctx: Ctx, x: number, y: number, r: number, open: number): void {
  if (open <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  const light = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2);
  light.addColorStop(0, `rgba(255,226,160,${0.5 * open})`);
  light.addColorStop(0.45, `rgba(255,206,130,${0.26 * open})`);
  light.addColorStop(1, "rgba(255,190,90,0)");
  ctx.fillStyle = light;
  ctx.fillRect(-r * 2, -r * 2, r * 4, r * 4);
  ctx.globalAlpha = open;
  // The lid stands open behind the heap.
  const lid = ctx.createLinearGradient(0, -r * 0.86, 0, -r * 0.1);
  lid.addColorStop(0, "#E8BE74");
  lid.addColorStop(0.3, "#A9743A");
  lid.addColorStop(1, "#5C3017");
  ctx.fillStyle = lid;
  ctx.beginPath();
  ctx.moveTo(-r * 0.9, r * 0.02);
  ctx.lineTo(-r * 0.9, -r * 0.56);
  ctx.quadraticCurveTo(0, -r * 0.98, r * 0.9, -r * 0.56);
  ctx.lineTo(r * 0.9, r * 0.02);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#F3D08A";
  ctx.lineWidth = r * 0.06;
  ctx.stroke();
  // The hollow under the heap, then the heap itself.
  ctx.fillStyle = "rgba(36,16,20,.7)";
  ctx.fillRect(-r * 0.8, -r * 0.4, r * 1.6, r * 0.5);
  ([[3, 0, -0.6, 0.32], [1, -0.34, -0.46, 0.34], [5, 0.34, -0.48, 0.32], [0, -0.66, -0.34, 0.31], [0, 0.66, -0.34, 0.33], [2, 0.02, -0.24, 0.26]] as const)
    .forEach(([colour, gx, gy, size]) => drawCutGem(ctx, matchupKindOfColour(colour), gx * r, gy * r, size * r));
  // The light at the lip, and the box.
  const lip = ctx.createLinearGradient(0, -r * 0.22, 0, r * 0.24);
  lip.addColorStop(0, "rgba(255,252,240,0)");
  lip.addColorStop(0.45, "rgba(255,250,236,.92)");
  lip.addColorStop(1, "#FFE6AE");
  ctx.fillStyle = lip;
  ctx.fillRect(-r * 0.9, -r * 0.22, r * 1.8, r * 0.46);
  const wood = ctx.createLinearGradient(0, r * 0.2, 0, r * 0.86);
  wood.addColorStop(0, "#F6CB82");
  wood.addColorStop(0.3, "#D6964C");
  wood.addColorStop(1, "#A8682E");
  ctx.fillStyle = wood;
  ctx.fillRect(-r * 0.9, r * 0.22, r * 1.8, r * 0.64);
  const strap = ctx.createLinearGradient(0, r * 0.2, 0, r * 0.86);
  strap.addColorStop(0, "#FFE9AE");
  strap.addColorStop(1, "#CF9444");
  ctx.fillStyle = strap;
  for (const sx of [-0.74, 0.58]) ctx.fillRect(sx * r, r * 0.22, r * 0.16, r * 0.64);
  ctx.fillRect(-r * 0.15, r * 0.24, r * 0.3, r * 0.3);
  ctx.fillStyle = "rgba(120,70,24,.6)";
  ctx.fillRect(-r * 0.07, r * 0.32, r * 0.14, r * 0.14);
  sparkle(ctx, r * 0.68, -r * 0.62, r * 0.27);
  ctx.restore();
}

/** The gold light standing over the last chest, `top` its tip. */
function goldBeam(ctx: Ctx, x: number, top: number, foot: number, u: number, alpha: number): void {
  if (alpha <= 0 || foot - top < 2) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = "lighter";
  const wide = ctx.createLinearGradient(x - 19 * u, 0, x + 19 * u, 0);
  wide.addColorStop(0, "rgba(255,190,60,0)");
  wide.addColorStop(0.5, "rgba(255,196,80,.42)");
  wide.addColorStop(1, "rgba(255,190,60,0)");
  ctx.fillStyle = wide;
  ctx.fillRect(x - 19 * u, top, 38 * u, foot - top);
  ctx.globalCompositeOperation = "source-over";
  const core = ctx.createLinearGradient(x - 5 * u, 0, x + 5 * u, 0);
  core.addColorStop(0, "rgba(255,206,96,.75)");
  core.addColorStop(0.5, "#FFF6D0");
  core.addColorStop(1, "rgba(255,206,96,.75)");
  ctx.fillStyle = core;
  ctx.fillRect(x - 4.4 * u, top, 8.8 * u, foot - top);
  sparkle(ctx, x, top, 8 * u);
  ctx.restore();
}

/** The arc the gold runs along from the chest to one chest of the row. */
function goldArc(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, head: number, alpha: number, u: number): void {
  if (alpha <= 0 || head <= 0) return;
  // Up out of the chest, over its neighbour, down to the row.
  const top = Math.min(y0, y1), ax = lerp(x0, x1, 0.25), ay = top - 46 * u, bx = lerp(x0, x1, 0.68), by = top - 30 * u;
  const point = (t: number): Pt => {
    const q = 1 - t, a = q * q * q, b = 3 * q * q * t, c = 3 * q * t * t, d = t * t * t;
    return [a * x0 + b * ax + c * bx + d * x1, a * y0 + b * ay + c * by + d * y1];
  };
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = "round";
  const steps = 22;
  for (const [tone, width] of [["rgba(255,184,70,.4)", 6], ["#FFD983", 2.4]] as const) {
    ctx.strokeStyle = tone;
    ctx.lineWidth = width * u;
    ctx.beginPath();
    for (let k = 0; k <= steps; k++) {
      const [x, y] = point((k / steps) * head);
      if (k) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.stroke();
  }
  const [hx, hy] = point(head);
  sparkle(ctx, hx, hy, 7 * u);
  ctx.restore();
}

/** A chest of the row lit up by the gold reaching it. */
function litChest(ctx: Ctx, spot: { x: number; y: number; r: number }, amount: number): void {
  if (amount <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, amount);
  const { x, y, r } = spot;
  const halo = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 1.75);
  halo.addColorStop(0, "rgba(236,204,120,.62)");
  halo.addColorStop(0.6, "rgba(214,176,92,.42)");
  halo.addColorStop(1, "rgba(200,160,80,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(x - r * 1.75, y - r * 1.75, r * 3.5, r * 3.5);
  drawCutGem(ctx, "home", x, y, r);
  ctx.save();
  ctx.globalAlpha *= 0.5;
  const gilt = ctx.createRadialGradient(x, y, 0, x, y, r * 1.15);
  gilt.addColorStop(0, "#FFF0A0");
  gilt.addColorStop(0.7, "#F6D870");
  gilt.addColorStop(1, "rgba(220,180,90,0)");
  ctx.fillStyle = gilt;
  ctx.fillRect(x - r * 1.2, y - r * 1.2, r * 2.4, r * 2.4);
  ctx.restore();
  // The burst as the gold lands, gone again a moment later.
  const burst = Math.max(0, amount - 1);
  if (burst > 0) {
    const flare = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
    flare.addColorStop(0, `rgba(255,226,140,${0.85 * burst})`);
    flare.addColorStop(0.5, `rgba(255,190,80,${0.35 * burst})`);
    flare.addColorStop(1, "rgba(255,170,50,0)");
    ctx.fillStyle = flare;
    ctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
  }
  sparkle(ctx, x + r * 0.62, y - r * 0.62, r * (0.46 + 0.4 * burst));
  ctx.restore();
}

const outlineOf = (kind: number): readonly Pt[] =>
  CUTS[colourOf(kind)]?.outer ?? (kind === MATCHUP_CROSS ? octagon(0.9, 0.27) : kind === MATCHUP_STAR ? (CUTS[4]?.outer ?? []) : ring(12, 0, () => 0.92));

/** The time-out's cold light crossing one gem: a pale wash and one bright sheet slid across it, `at` from its upper left (0) to its lower right (1). */
function glare(ctx: Ctx, kind: number, x: number, y: number, r: number, amount: number, at: number): void {
  if (amount <= 0.02 || kind < 0 || kind === MATCHUP_STONE || kind === MATCHUP_TREASURE) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(r, r);
  const cut = outlineOf(kind);
  trace(ctx, cut);
  ctx.clip();
  ctx.globalAlpha = Math.min(1, amount);
  ctx.fillStyle = "rgba(255,255,255,.14)";
  ctx.fillRect(-1.1, -1.1, 2.2, 2.2);
  const s = lerp(-1.3, 1.1, at);
  const sheet = ctx.createLinearGradient(s * 0.82, s * 0.57, (s + 0.8) * 0.82, (s + 0.8) * 0.57);
  sheet.addColorStop(0, "rgba(255,255,255,0)");
  sheet.addColorStop(0.1, "rgba(255,255,255,.68)");
  sheet.addColorStop(0.62, "rgba(255,255,255,.52)");
  sheet.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = sheet;
  ctx.fillRect(-1.1, -1.1, 2.2, 2.2);
  ctx.strokeStyle = "rgba(255,255,255,.6)";
  ctx.lineWidth = 0.08;
  trace(ctx, cut);
  ctx.stroke();
  ctx.restore();
}

/** A cleared line's light across one row, wall to wall. */
function rowBeam(ctx: Ctx, g: CutLayout, row: number, tone: string, alpha: number): void {
  if (alpha <= 0) return;
  const y = g.y + (row + 0.5) * g.h, u = g.u, w = g.w * COLS;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(g.x + 2 * u, y);
  ctx.lineTo(g.x + w - 2 * u, y);
  for (const [style, width] of [[fade(tone, 0.28), 13], [fade(tone, 0.6), 7], ["#FFFFFF", 3]] as const) {
    ctx.strokeStyle = style;
    ctx.lineWidth = width * u;
    ctx.stroke();
  }
  ctx.restore();
}

/** The plain gem that stands for the last line: the foot gem of the chest's column, or the nearest plain one. */
function lineGem(cells: readonly number[], foot: number): number {
  for (const i of [foot, foot - 1, foot + 1, foot - COLS]) {
    const colour = colourOf(cells[i] ?? -1);
    if (colour >= 0) return matchupKindOfColour(colour);
  }
  return matchupKindOfColour(2);
}

/**
 * The win: the last line plays (the chest drops a row as the gem under it completes three across, and the three columns
 * fall one place onto the board as it was stored), gold climbs the column, the chest opens and gold runs to each chest home.
 */
function drawCutWin(ctx: Ctx, g: CutLayout, state: MatchupState, m: Memory, ms: number, inWorld: boolean): void {
  const u = g.u, home = state.treasures ?? 0;
  const col = m.lastCol >= 0 ? m.lastCol : 3;
  const foot = (MATCHUP_ROWS - 1) * COLS + col, row = MATCHUP_ROWS - 2;
  const from = Math.max(0, Math.min(COLS - 3, col - 1));
  const c = at(g, foot);
  const cells = state.cells;
  const swap = ease(span(ms, 90, 330));
  const line = span(ms, 330, 400) * (1 - span(ms, 620, 700));
  const drop = ease(span(ms, 640, 940));
  const x3 = lineGem(cells, foot);
  // Everything the last line leaves alone.
  const moved = new Set<number>([foot]);
  if (drop < 1) for (let k = from; k < from + 3; k++) for (let r = 0; r <= row; r++) moved.add(r * COLS + k);
  drawPieces(ctx, g, cells, moved);
  if (drop < 1) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(g.x, g.y, g.w * COLS, g.h * MATCHUP_ROWS);
    ctx.clip();
    for (let k = from; k < from + 3; k++) {
      for (let r = 0; r <= row; r++) {
        const p = at(g, r * COLS + k);
        drawCutGem(ctx, cells[r * COLS + k] ?? 0, p.x, p.y - (1 - drop) * g.h + 0.14 * g.h * Math.sin(Math.PI * drop), g.r);
      }
    }
    ctx.restore();
    // The line itself: the two waiting gems, and the third that comes up from under the chest.
    const gone = span(ms, 480, 640);
    for (let k = from; k < from + 3; k++) {
      const p = at(g, row * COLS + k);
      if (k === col) drawCutGem(ctx, x3, p.x + Math.sin(swap * Math.PI) * g.w * 0.16, lerp(c.y, p.y, swap), g.r * (1 - gone));
      else drawCutGem(ctx, x3, p.x, p.y, g.r * (1 - gone));
    }
  }
  drawIce(ctx, g, { ...state, ice: (state.ice ?? []).map((v, i) => (i === foot && swap > 0.5 ? 0 : v)) });
  if (drop < 1) rowBeam(ctx, g, row, "#5FE9F5", line);
  rowBeam(ctx, g, row, "#FFFFFF", span(ms, 2100, 2160) * (1 - span(ms, 2230, 2330)));
  // The gold up the column, and the chest at its foot.
  const opened = ease(span(ms, 1360, 1580));
  const tip = lerp(c.y - g.r * 0.6, g.y + g.h * 0.12, span(ms, 520, 1180));
  goldBeam(ctx, c.x, tip, c.y - g.r * 0.5, u, span(ms, 480, 580) * (1 - span(ms, 1380, 1760)));
  const glow = ctx.createRadialGradient(c.x, c.y, g.r * 0.3, c.x, c.y, g.r * 2.5);
  glow.addColorStop(0, `rgba(255,206,150,${0.34 * swap})`);
  glow.addColorStop(1, "rgba(255,190,120,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(c.x - g.r * 2.5, c.y - g.r * 2.5, g.r * 5, g.r * 5);
  if (opened < 1) {
    ctx.globalAlpha = 1 - opened;
    drawCutGem(ctx, MATCHUP_TREASURE, c.x - Math.sin(swap * Math.PI) * g.w * 0.16, c.y - (1 - swap) * g.h, g.r * 1.02);
    ctx.globalAlpha = 1;
  }
  drawOpenChest(ctx, c.x, c.y, g.r, opened);
  if (!inWorld) return;
  const spots = chestSpots(g, matchupTreasuresOf(state));
  drawGoals(ctx, g, state, Math.max(0, home - (ms < 1540 ? 1 : 0)), true);
  // The gold runs to each recovered chest in turn, the last landing just before the finish settles.
  const first = 1980, last = 3780, run = 300;
  for (let k = 0; k < home; k++) {
    const spot = spots[k];
    if (!spot) continue;
    const lands = home > 1 ? lerp(first, last, k / (home - 1)) : first;
    const lit = span(ms, lands - 40, lands + 30);
    litChest(ctx, spot, lit ? lit + (1 - span(ms, lands + 60, lands + 420)) : 0);
    goldArc(ctx, c.x, c.y + g.r * 0.4, spot.x, spot.y - spot.r * 0.3, ease(span(ms, lands - run, lands)), ms > lands - run ? 1 - span(ms, lands + 60, lands + 300) : 0, u);
  }
}

/** The finish, `p` from 0 to 1 (1: the settled last frame, also reduced motion's). Reads the ended state only. */
export function drawCutFinish(ctx: Ctx, state: MatchupState, size: CanvasSize, won: boolean, p: number): void {
  const g = cutLayout(size), u = g.u;
  const ms = clamp(p) * CUT_CLIP_MS;
  const inWorld = hudInWorld();
  const home = state.treasures ?? 0;
  const spots = chestSpots(g, matchupTreasuresOf(state));
  const m = remember(ctx, state);
  ctx.save();
  drawTable(ctx, size, g, inWorld);
  if (!won || ms >= 790) drawTray(ctx, g, state, false);
  if (won) {
    if (ms < 790) {
      // Before the last line fell, its three columns' next gems were the ones now at the top of the board.
      const from = Math.max(0, Math.min(COLS - 3, (m.lastCol >= 0 ? m.lastCol : 3) - 1));
      const queues = state.queues.map((queue, col) => {
        if (col < from || col > from + 2) return queue;
        const head = (state.heads[col] ?? 0) % MATCHUP_QUEUE_LEN, before = queue.slice();
        for (let k = 1; k < 3; k++) before[(head + k) % MATCHUP_QUEUE_LEN] = queue[(head + k - 1) % MATCHUP_QUEUE_LEN] ?? 0;
        before[head] = state.cells[col] ?? 0;
        return before;
      });
      drawTray(ctx, g, { ...state, queues }, false);
    }
    drawCutWin(ctx, g, state, m, ms, inWorld);
    ctx.restore();
    return;
  }
  // Time: a cold sheet of light climbs the board and the light goes out behind it; one more runs back down.
  let chest = -1;
  state.cells.forEach((kind, i) => {
    if (kind === MATCHUP_TREASURE) chest = i;
  });
  const below = chest >= 0 && chest + COLS < state.cells.length ? chest + COLS : -1;
  drawPieces(ctx, g, state.cells);
  drawIce(ctx, g, state);
  const dark = (amount: number): string => `rgba(17,9,38,${amount})`;
  const tray = span(ms, 60, state.goalLeft?.filter((n) => n > 0).length === 1 ? 1740 : 980);
  if (tray > 0) {
    ctx.fillStyle = dark(0.55 * tray);
    ctx.beginPath();
    ctx.roundRect(g.tray.x, g.tray.y, g.tray.w, g.tray.h, 10 * u);
    ctx.fill();
  }
  for (let row = 0; row < MATCHUP_ROWS; row++) {
    const up = MATCHUP_ROWS - 1 - row;
    for (let col = 0; col < COLS; col++) {
      const i = row * COLS + col;
      const x0 = g.x + col * g.w, y0 = g.y + row * g.h;
      // It leaves the middle of the board first and its right side last.
      const late = Math.abs(col - 2.6) * (col > 2.6 ? 75 : 45);
      const on = 230 + 170 * up + late * 0.4;
      const gone = ease(span(ms, on + 380, on + 1000));
      if (gone > 0) {
        ctx.fillStyle = dark(0.62 * gone);
        ctx.fillRect(x0, y0, g.w + 0.5, g.h + 0.5);
      }
      if (i === chest || i === below || p >= 1) continue;
      const c = at(g, i);
      const kind = state.cells[i] ?? -1;
      const first = span(ms, on, on + 860);
      if (first > 0 && first < 1) glare(ctx, kind, c.x, c.y, g.r, clamp(Math.min(first * 5, (1 - first) * 3.2)), first);
      const back = 2080 + 80 * row + late * 0.3;
      const second = span(ms, back, back + 950 + 20 * row);
      if (second > 0 && second < 1) {
        // The gem takes its own colour back while the light is on it.
        ctx.save();
        ctx.globalAlpha = 0.72 * clamp(Math.min(second * 5, (1 - second) * 3.2));
        if (kind !== MATCHUP_STONE) drawCutGem(ctx, kind, c.x, c.y, g.r);
        ctx.restore();
      }
      if (second > 0 && second < 1) glare(ctx, kind, c.x, c.y, g.r, 0.94 * clamp(Math.min(second * 5, (1 - second) * 3.2)), 1 - second);
    }
  }
  // The chest that never got home, and the gem under it, keep their light.
  const kept = ease(span(ms, 250, 700));
  if (chest >= 0 && kept > 0) {
    ctx.save();
    ctx.globalAlpha = kept;
    for (const i of [chest, below]) {
      if (i < 0) continue;
      const c = at(g, i);
      const tone = i === chest ? "255,190,110" : "120,220,255";
      const halo = ctx.createRadialGradient(c.x, c.y, g.r * 0.5, c.x, c.y, g.r * 2.3);
      halo.addColorStop(0, `rgba(${tone},.42)`);
      halo.addColorStop(1, `rgba(${tone},0)`);
      ctx.fillStyle = halo;
      ctx.fillRect(c.x - g.r * 2.3, c.y - g.r * 2.3, g.r * 4.6, g.r * 4.6);
      const pane = ctx.createLinearGradient(0, c.y - g.h / 2, 0, c.y + g.h / 2);
      pane.addColorStop(0, i === chest ? "rgba(150,118,140,.75)" : "rgba(96,70,140,.85)");
      pane.addColorStop(1, i === chest ? "rgba(126,96,126,.75)" : "rgba(74,54,116,.85)");
      ctx.fillStyle = pane;
      ctx.fillRect(c.x - g.w / 2 + u, c.y - g.h / 2 + u, g.w - 2 * u, g.h - 2 * u);
      const kind = state.cells[i] ?? 0;
      if (i === below && colourOf(kind) >= 0) {
        ctx.save();
        ctx.shadowColor = STONES[colourOf(kind)]?.edge ?? "#FFFFFF";
        ctx.shadowBlur = 9 * u * scaleOf(ctx);
        drawCutGem(ctx, kind, c.x, c.y, g.r);
        ctx.restore();
        sparkle(ctx, c.x, c.y - g.r * 0.9, g.r * 0.26);
      } else drawCutGem(ctx, kind, c.x, c.y, i === chest ? g.r * 1.02 : g.r);
    }
    ctx.restore();
  }
  if (inWorld) {
    drawGoals(ctx, g, state, home, true);
    const lit = ease(span(ms, 3080, 3420));
    for (let k = 0; k < home; k++) if (spots[k]) litChest(ctx, spots[k]!, lit);
  }
  ctx.restore();
}

/** The velvet beyond the world, behind the header too, on the world's own light. */
export function matchupCutFill(ctx: Ctx, view: { left: number; right: number; top: number; bottom: number }): void {
  paintVelvet(ctx, view.left, view.top, view.right - view.left, view.bottom - view.top, view.top, view.bottom, view.left, view.right);
}
