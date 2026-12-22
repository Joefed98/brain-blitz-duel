/**
 * Blueprint's board (Pattern, Dec 2026; display only): the layout, the build's picture (BpBuildSpec) both views draw, the
 * drafting sheet under it, the 2D build painter (the fallback when the 3D build is off: reduced motion, Battery saver,
 * the low-end step-down, no WebGL, a lost context; also the intro picture's and the reveal's build) and the tap mapping.
 *
 * The look is Joe's signed round-3 mockup (PR 752, docs/mockups/new-games-dec-2026/src/pages/blueprint.js): the shadow
 * cards in a row over a deep-blue drafting sheet with a fine and a coarse grid, lit as a pool that falls to a vignette;
 * under them ice-white cubes on a navy lacquer plate with an engraved grid and a brass trim, on a walnut block, seen by
 * one true isometric camera (blueprintBoardTypes.ts bpIso), the same numbers the mockup's renders used.
 */
import { BP_ART, BP_MARGIN, BP_PLATE, BP_PLINTH, bpIso, type BpBuildSpec, type BpCubeDraw, type BpCubeLook } from "@/lib/three/blueprintBoardTypes";

/* ================================ Layout ================================ */

export interface BpLayout {
  bw: number;
  bh: number;
  n: number;
  hm: number;
  /** Shown views (2 or 3). */
  nv: number;
  padX: number;
  /** The cards' row. */
  cardY: number;
  cardW: number;
  cardH: number;
  gapV: number;
  /** One shadow panel's square. */
  sz: number;
  /** The status line's middle. */
  lineY: number;
  /** The build's top (room for the column readout above the tallest cube). */
  zTop: number;
  e: number;
  ox: number;
  oy: number;
}

/** The board's layout for an n × n base up to hm high in a `w` × `h` space (the mockup's `board`). */
export function blueprintLayout(n: number, hm: number, nv: number, w: number, h: number): BpLayout {
  const bw = Math.floor(Math.min(w, 460)), bh = Math.floor(h);
  const padX = 12, iw = bw - 2 * padX, gapV = 8;
  const cardW = (iw - gapV * (nv - 1)) / nv;
  const sz = Math.floor(Math.min((cardW - 16) / 2, 50));
  const cardH = 30 + sz + 8, cardY = 10;
  const lineY = cardY + cardH + 18;
  const tagRoom = 24, zTop = lineY + 8, zh = bh - 8 - zTop;
  const ext = n + 2 * BP_MARGIN, tall = ext + hm + BP_PLATE + BP_PLINTH;
  const e = Math.max(12, Math.min(66, (0.97 * bw) / (1.732 * ext), (zh - tagRoom) / tall));
  const ox = bw / 2;
  const oy = zTop + tagRoom + (zh - tagRoom - tall * e) / 2 + (BP_MARGIN + hm) * e;
  return { bw, bh, n, hm, nv, padX, cardY, cardW, cardH, gapV, sz, lineY, zTop, e, ox, oy };
}

/** Card i's left edge. */
export const bpCardX = (X: BpLayout, i: number) => X.padX + i * (X.cardW + X.gapV);

/* ================================ The picture ================================ */

export interface BpBuildState {
  /** Heights, row-major x × n + y. */
  heights: readonly number[];
  light: BpBuildSpec["light"];
  glow?: number;
  /** A cube dropping in on column c, 0 … 1. */
  drop?: { c: number; k: number } | null;
  /** The reveal's spare cubes: per column, how many of its top cubes are amber glass. */
  spare?: readonly number[] | null;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const ease = (k: number) => 1 - Math.pow(1 - clamp(k, 0, 1), 3);

/** The build's picture in a layout: every cube, back to front. */
export function blueprintSpec(X: BpLayout, st: BpBuildState): BpBuildSpec {
  const cubes: BpCubeDraw[] = [];
  const glow = st.glow ?? 1;
  const base: BpCubeLook = st.light === "win" && glow >= 0.5 ? "gold" : st.light === "loss" ? "graphite" : "plain";
  for (let x = 0; x < X.n; x++)
    for (let y = 0; y < X.n; y++) {
      const c = x * X.n + y;
      const H = st.heights[c] ?? 0;
      const spare = st.spare?.[c] ?? 0;
      for (let z = 0; z < H; z++) {
        const top = z === H - 1;
        const lift = st.drop && st.drop.c === c && top ? +((1 - ease(st.drop.k)) * 2.2).toFixed(3) : 0;
        cubes.push({ x, y, z, look: z >= H - spare ? "amber" : base, lift });
      }
    }
  cubes.sort((a, b) => a.x + a.y + a.z - (b.x + b.y + b.z));
  return { w: X.bw, h: X.bh, e: X.e, ox: X.ox, oy: X.oy, n: X.n, hm: X.hm, cubes, light: st.light, glow: st.light === "win" ? glow : 0 };
}

/* ================================ Taps ================================ */

function inPoly(px: number, py: number, pts: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i]!, [xj, yj] = pts[j]!;
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/**
 * The column a tap at board px (px, py) picks: the frontmost column whose cubes (or cell) it lands on, else the nearest
 * cell within a cube's width (so a tap just off a small Expert cell still snaps to it); −1 when it misses the base.
 */
export function blueprintPick(X: Pick<BpLayout, "n" | "e" | "ox" | "oy">, heights: readonly number[], px: number, py: number): number {
  const P = (x: number, y: number, z: number) => bpIso(X, x, y, z);
  let best = -1, bestKey = -Infinity;
  for (let x = 0; x < X.n; x++)
    for (let y = 0; y < X.n; y++) {
      const T = Math.max(0.15, heights[x * X.n + y] ?? 0);
      const hex = [P(x, y, T), P(x + 1, y, T), P(x + 1, y, 0), P(x + 1, y + 1, 0), P(x, y + 1, 0), P(x, y + 1, T)];
      if (inPoly(px, py, hex) && x + y > bestKey) {
        best = x * X.n + y;
        bestKey = x + y;
      }
    }
  if (best >= 0) return best;
  let near = Infinity;
  for (let x = 0; x < X.n; x++)
    for (let y = 0; y < X.n; y++) {
      const [cx, cy] = P(x + 0.5, y + 0.5, 0);
      const d = Math.hypot(px - cx, (py - cy) * 1.6);
      if (d < near) {
        near = d;
        best = x * X.n + y;
      }
    }
  return near <= X.e * 0.95 ? best : -1;
}

/* ================================ The 2D painters ================================ */

/** The drafting sheet's own colours (game art; never page chrome). */
const SHEET = {
  deep: "#06123a", // design-lint-ignore: game art (the drafting sheet)
  pool: "#163a8a", // design-lint-ignore: game art (the sheet's pool of light)
  fine: "rgb(150 190 255 / 0.06)", // design-lint-ignore: game art (the sheet's fine grid)
  coarse: "rgb(150 190 255 / 0.12)", // design-lint-ignore: game art (the sheet's coarse grid)
  vig: "rgb(2 6 22 / 0.6)", // design-lint-ignore: game art (the vignette)
  clear: "rgb(2 6 22 / 0)", // design-lint-ignore: game art (the vignette's clear centre)
  edge: "rgb(255 255 255 / 0.16)", // design-lint-ignore: game art (the board's edge)
} as const;

/** Paints the drafting sheet under the board (both views: the 3D build draws over it with a clear background). */
export function drawBlueprintSheet(ctx: CanvasRenderingContext2D, X: Pick<BpLayout, "bw" | "bh" | "ox" | "oy" | "e" | "n">, ratio: number): void {
  const { bw, bh } = X;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, bw, bh);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, bw, bh, 14);
  ctx.clip();
  ctx.fillStyle = SHEET.deep;
  ctx.fillRect(0, 0, bw, bh);
  const [cx, cy] = bpIso(X, X.n / 2, X.n / 2, 0);
  const pool = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(bw, bh) * 0.62);
  pool.addColorStop(0, SHEET.pool);
  pool.addColorStop(1, SHEET.deep);
  ctx.fillStyle = pool;
  ctx.fillRect(0, 0, bw, bh);
  for (const [step, col] of [[12, SHEET.fine], [60, SHEET.coarse]] as const) {
    ctx.fillStyle = col;
    for (let x = (bw / 2) % step; x < bw; x += step) ctx.fillRect(Math.round(x), 0, 1, bh);
    for (let y = cy % step; y < bh; y += step) ctx.fillRect(0, Math.round(y), bw, 1);
  }
  const vig = ctx.createRadialGradient(bw / 2, bh * 0.62, Math.max(bw, bh) * 0.4, bw / 2, bh * 0.62, Math.max(bw, bh) * 0.72);
  vig.addColorStop(0, SHEET.clear);
  vig.addColorStop(1, SHEET.vig);
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, bw, bh);
  ctx.restore();
  ctx.strokeStyle = SHEET.edge;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(0.5, 0.5, bw - 1, bh - 1, 14);
  ctx.stroke();
}

function poly(ctx: CanvasRenderingContext2D, pts: [number, number][]): void {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

const FACES: Record<BpCubeLook, [string, string, string]> = {
  plain: [BP_ART.iceTop, BP_ART.iceLeft, BP_ART.iceRight],
  gold: [BP_ART.goldTop, BP_ART.goldLeft, BP_ART.goldRight],
  graphite: [BP_ART.graphiteTop, BP_ART.graphiteLeft, BP_ART.graphiteRight],
  amber: [BP_ART.amber, BP_ART.amber, BP_ART.amber],
};

/**
 * Paints the plinth and the cubes (the 2D build). The sheet is its own layer under it. `own`: the canvas is the build's
 * alone (set its scale and clear it first); false draws into a caller's picture as it stands (the tile scene).
 */
export function drawBlueprintBuild(ctx: CanvasRenderingContext2D, sp: BpBuildSpec, ratio: number, own = true): void {
  if (own) {
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, sp.w, sp.h);
  }
  const P = (x: number, y: number, z: number) => bpIso(sp, x, y, z);
  const n = sp.n, M = BP_MARGIN;
  // The walnut block.
  const zt = -BP_PLATE, zb = -BP_PLATE - BP_PLINTH;
  ctx.fillStyle = BP_ART.walnut;
  poly(ctx, [P(-M, -M, zt), P(n + M, -M, zt), P(n + M, n + M, zt), P(-M, n + M, zt)]);
  ctx.fill();
  ctx.fillStyle = BP_ART.walnutRight;
  poly(ctx, [P(n + M, -M, zt), P(n + M, n + M, zt), P(n + M, n + M, zb), P(n + M, -M, zb)]);
  ctx.fill();
  ctx.fillStyle = BP_ART.walnutLeft;
  poly(ctx, [P(-M, n + M, zt), P(n + M, n + M, zt), P(n + M, n + M, zb), P(-M, n + M, zb)]);
  ctx.fill();
  // The navy plate, its sides, and the brass trim round its top.
  const a = -0.1, b = n + 0.1;
  ctx.fillStyle = BP_ART.navyEdge;
  poly(ctx, [P(b, a, 0), P(b, b, 0), P(b, b, zt), P(b, a, zt)]);
  ctx.fill();
  poly(ctx, [P(a, b, 0), P(b, b, 0), P(b, b, zt), P(a, b, zt)]);
  ctx.fill();
  ctx.fillStyle = BP_ART.navy;
  poly(ctx, [P(a, a, 0), P(b, a, 0), P(b, b, 0), P(a, b, 0)]);
  ctx.fill();
  ctx.strokeStyle = BP_ART.brass;
  ctx.lineWidth = Math.max(1.2, sp.e * 0.04);
  ctx.stroke();
  // The engraved grid.
  ctx.strokeStyle = BP_ART.engrave;
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.7;
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const [x0, y0] = P(i, 0, 0), [x1, y1] = P(i, n, 0);
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    const [x2, y2] = P(0, i, 0), [x3, y3] = P(n, i, 0);
    ctx.moveTo(x2, y2);
    ctx.lineTo(x3, y3);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
  // Soft contact shadows under the standing columns.
  ctx.fillStyle = "rgb(2 8 30 / 0.35)"; // design-lint-ignore: game art (a column's contact shadow)
  const seen = new Set<string>();
  for (const c of sp.cubes) {
    if (c.z !== 0) continue;
    const k = `${c.x},${c.y}`;
    if (seen.has(k)) continue;
    seen.add(k);
    poly(ctx, [P(c.x - 0.04, c.y + 0.06, 0), P(c.x + 1.0, c.y + 0.06, 0), P(c.x + 1.0, c.y + 1.14, 0), P(c.x - 0.04, c.y + 1.14, 0)]);
    ctx.fill();
  }
  // The cubes, back to front: the lit top, the key-lit left (+y) face, the shaded right (+x) face, a bevel's light edge.
  for (const c of sp.cubes) {
    const z = c.z + c.lift;
    const [top, left, right] = FACES[c.look];
    ctx.save();
    if (c.look === "amber") ctx.globalAlpha = 0.72;
    const ins = 0.03;
    const x0 = c.x + ins, x1 = c.x + 1 - ins, y0 = c.y + ins, y1 = c.y + 1 - ins, z0 = z, z1 = z + 1 - ins * 2;
    ctx.fillStyle = left;
    poly(ctx, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)]);
    ctx.fill();
    ctx.fillStyle = right;
    poly(ctx, [P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)]);
    ctx.fill();
    ctx.fillStyle = top;
    poly(ctx, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)]);
    ctx.fill();
    ctx.strokeStyle = c.look === "graphite" ? "rgb(255 255 255 / 0.12)" : "rgb(255 255 255 / 0.55)"; // design-lint-ignore: game art (a bevel's light edge)
    ctx.lineWidth = Math.max(0.8, sp.e * 0.03);
    ctx.lineJoin = "round";
    ctx.beginPath();
    const [ax, ay] = P(x0, y1, z1), [bx, by] = P(x1, y1, z1), [cx2, cy2] = P(x1, y0, z1);
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.lineTo(cx2, cy2);
    const [dx, dy] = P(x1, y1, z0);
    ctx.moveTo(bx, by);
    ctx.lineTo(dx, dy);
    ctx.stroke();
    ctx.restore();
  }
  // The finish's light: a warm bloom over the gold stack, or a red light raking from behind.
  if (sp.light === "win" && sp.glow > 0) {
    const [gx, gy] = P(n / 2, n / 2, sp.hm * 0.7);
    const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, sp.e * (n + 1));
    g.addColorStop(0, `rgb(255 210 122 / ${(0.32 * sp.glow).toFixed(3)})`); // design-lint-ignore: game art (the win's warm light)
    g.addColorStop(1, "rgb(255 210 122 / 0)"); // design-lint-ignore: game art (the win's warm light)
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, sp.w, sp.h);
  } else if (sp.light === "loss") {
    const [gx, gy] = P(0, 0, sp.hm);
    const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, sp.e * (n + 2));
    g.addColorStop(0, "rgb(255 90 110 / 0.3)"); // design-lint-ignore: game art (the loss's red light)
    g.addColorStop(1, "rgb(255 90 110 / 0)"); // design-lint-ignore: game art (the loss's red light)
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, sp.w, sp.h);
  }
}
