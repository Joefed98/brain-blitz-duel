/**
 * Blueprint's December 2026 look (docs/build-dec-2026/, signed): the view panels over a blueprint platform that turns a
 * quarter at a time, glass-blue cubes, and the lamps' finish. Display only: the turn is the camera's, a tap still names
 * the same column, and nothing here reads or writes the log. blueprintRev 2 rounds use it; older stamps keep blueprintScene.ts.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, type PointerEvent as ReactPointerEvent, type ReactElement } from "react";

import { canvasRatio } from "@/lib/battery";
import { BLUEPRINT_VIEW_NAMES, blueprintShadows, blueprintViewGrid, blueprintViewsShown, type BlueprintPuzzleData, type BlueprintView } from "@/lib/duel/blueprint";

import type { FinishClock } from "./lookKit";
import "./blueprint.css";

export const BLUEPRINT_FINISH_MS = { win: 3_700, loss: 3_600 } as const;
/** One quarter turn, and a cube's drop onto its column (ms). */
const TURN_MS = 340;
const DROP_MS = 350;
const RAD = Math.PI / 180;

/* ================================ Layout and camera ================================ */

export interface BlueLayout {
  w: number;
  h: number;
  n: number;
  hm: number;
  /** The panels: their top, height, width and the gap between. */
  cardY: number;
  cardH: number;
  cardW: number;
  /** The camera: a cell's edge, its foreshortening, a cube's height, the platform's middle and its resting angle. */
  e: number;
  s: number;
  up: number;
  cx: number;
  cy: number;
  rest: number;
  /** The platform's thickness, and the lowest point of the platform (its foot), px. */
  thick: number;
  foot: number;
}

const CARD_PAD = 3;
const CARD_GAP = 6;

/** The board's picture in a `w` × `h` space: the signed sizes, squeezed only as far as the tallest stack needs. */
export function blueLayout(n: number, hm: number, nv: number, w: number, h: number): BlueLayout {
  const small = h < 600;
  const rest = n <= 3 ? 63.5 : 45;
  const spread = Math.abs(Math.cos(rest * RAD)) + Math.abs(Math.sin(rest * RAD));
  const e = (w - (n <= 3 ? 32 : 10)) / (n * spread);
  const thick = Math.round(e * 0.12 + 11);
  const wantUp = e * (n <= 3 ? 0.96 : 1.04);
  const cardY = 2;
  const signedCard = Math.min(small ? 145 : 205, Math.round(h * 0.32));
  const signedS = n <= 3 ? 0.377 : 0.484;
  let cardH = signedCard, s = signedS, half = 0, foot = 0, up = 0;
  for (;;) {
    half = (n * e * s * spread) / 2;
    // The signed resting height, lower only when the tallest stack would reach the panels.
    const signedFoot = h * (small ? (n <= 3 ? 0.828 : 0.87) : n <= 3 ? 0.817 : 0.912);
    const room = (f: number) => f - thick - 2 * half - (cardY + cardH + 8);
    foot = Math.min(h - 10, Math.max(signedFoot, signedFoot + (hm * wantUp - room(signedFoot))));
    up = Math.min(wantUp, room(foot) / hm);
    if (up >= wantUp * 0.94) break;
    if (s > 0.38) s -= 0.012;
    else if (cardH > Math.min(signedCard, small ? 118 : 160)) cardH -= 5;
    else break;
  }
  return { w, h, n, hm, cardY, cardH, cardW: (w - 2 * CARD_PAD - (nv - 1) * CARD_GAP) / nv, e, s, up: Math.max(10, up), cx: w / 2, cy: foot - thick - half, rest, thick, foot };
}

type Pt = [number, number];
/** A point of the build on the board, the platform turned by `turn` quarters (fractions while it moves). */
export function bluePoint(X: BlueLayout, turn: number, x: number, y: number, z: number): Pt {
  const a = (X.rest - turn * 90) * RAD, u = (x - X.n / 2) * X.e, v = (y - X.n / 2) * X.e;
  return [X.cx + u * Math.cos(a) + v * Math.sin(a), X.cy + X.s * (u * Math.sin(a) - v * Math.cos(a)) - z * X.up];
}

/** Every column, the farthest first. */
function backToFront(X: BlueLayout, turn: number): number[] {
  const depth = (c: number) => bluePoint(X, turn, Math.floor(c / X.n) + 0.5, (c % X.n) + 0.5, 0)[1];
  return Array.from({ length: X.n * X.n }, (_, c) => c).sort((a, b) => depth(a) - depth(b));
}

function inside(px: number, py: number, pts: readonly Pt[]): boolean {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i]!, [xj, yj] = pts[j]!;
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** The column a tap picks: the front-most whose cubes or cell it lands on, else the nearest cell beside it, else −1. */
export function bluePick(X: BlueLayout, turn: number, heights: readonly number[], px: number, py: number): number {
  for (const c of backToFront(X, turn).reverse()) {
    const x = Math.floor(c / X.n), y = c % X.n, H = heights[c] ?? 0;
    const top = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => bluePoint(X, turn, x + a!, y + b!, H));
    if (inside(px, py, top)) return c;
    if (H > 0 && top.some((p, i) => inside(px, py, [p, top[(i + 1) % 4]!, [top[(i + 1) % 4]![0], top[(i + 1) % 4]![1] + H * X.up], [p[0], p[1] + H * X.up]]))) return c;
  }
  let best = -1, near = X.e * 0.8;
  for (let c = 0; c < X.n * X.n; c++) {
    const [cx, cy] = bluePoint(X, turn, Math.floor(c / X.n) + 0.5, (c % X.n) + 0.5, 0);
    const d = Math.hypot(px - cx, (py - cy) / X.s / 1.4);
    if (d < near) [near, best] = [d, c];
  }
  return best;
}

/* ================================ The painter ================================ */

type CubeLook = "blue" | "picked" | "gold" | "amber";
/** Top (light, dark) · the lit side (light, middle, dark) · the shaded side (dark, band, dark) · the bevel. */
const CUBE: Record<CubeLook, { top: [string, string]; lit: [string, string, string]; shade: [string, string, string]; edge: string }> = {
  blue: { top: ["#d4faff", "#5ad2fa"], lit: ["#a1eeff", "#49b7ef", "#10498e"], shade: ["#1457a8", "#1a8ad6", "#0c2d6b"], edge: "#ffffff" }, // design-lint-ignore: game art (a glass-blue cube)
  picked: { top: ["#fff2af", "#ffc02a"], lit: ["#ffe596", "#fba92d", "#d8600d"], shade: ["#f08a0c", "#ff9d10", "#8c3602"], edge: "#fff3c4" }, // design-lint-ignore: game art (the picked column)
  gold: { top: ["#fffbb0", "#ffdd58"], lit: ["#ffe866", "#efbb38", "#a26a18"], shade: ["#a9700f", "#e2a51d", "#694409"], edge: "#fffbd6" }, // design-lint-ignore: game art (the win's gold)
  amber: { top: ["#ffe3a6", "#ffb84a"], lit: ["#ffd48a", "#f0a040", "#b0641c"], shade: ["#b8701c", "#dc9030", "#7a430c"], edge: "#fff0cf" }, // design-lint-ignore: game art (a spare cube)
};

function path(ctx: CanvasRenderingContext2D, pts: readonly Pt[]): void {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}
function ramp(ctx: CanvasRenderingContext2D, a: Pt, b: Pt, stops: readonly string[]): CanvasGradient {
  const g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  return g;
}

export interface BluePicture {
  heights: readonly number[];
  turn: number;
  picked?: number | null;
  /** The whole build in gold (the win's layer). */
  gold?: boolean;
  /** Per column, its top cubes that are spare (the reveal). */
  spare?: readonly number[] | null;
  /** A cube on its way down: its column and how far it has come (0 … 1). */
  drop?: { c: number; k: number } | null;
  marks?: boolean;
  /** Only the cubes (the gold layer over the board already drawn). */
  cubesOnly?: boolean;
}

// The board can be repainted by both a clock update and the drop animation.
const platform = new WeakMap<CanvasRenderingContext2D, { key: string; image: HTMLCanvasElement }>();

export function paintBlueBuild(ctx: CanvasRenderingContext2D, X: BlueLayout, pic: BluePicture, ratio: number): void {
  const { n, e } = X;
  const angle = (X.rest - pic.turn * 90) * RAD;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const P = (x: number, y: number, z: number): Pt => {
    const u = (x - n / 2) * e, v = (y - n / 2) * e;
    return [X.cx + u * cos + v * sin, X.cy + X.s * (u * sin - v * cos) - z * X.up];
  };
  const drop = (p: Pt, d: number): Pt => [p[0], p[1] + d];
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, X.w, X.h);
  ctx.lineJoin = "round";
  const corners: Pt[] = [P(0, 0, 0), P(n, 0, 0), P(n, n, 0), P(0, n, 0)];
  if (!pic.cubesOnly) {
    const paintBase = (ctx: CanvasRenderingContext2D) => {
      // The platform: its shadow, the wooden edge on a dark foot, the drafting-blue top, its grid and gold trim.
      ctx.save();
      ctx.fillStyle = "rgba(1, 6, 18, 0.54)";
      path(ctx, corners.map((p) => drop(p, X.thick + 5)));
      ctx.fill();
      path(ctx, corners);
      ctx.fillStyle = "#0a1f3a"; // design-lint-ignore: game art (under the platform)
      ctx.fill();
      ctx.restore();
      const wood = Math.round(X.thick * 0.62);
      for (const [from, deep, color] of [[wood, X.thick, "#24130b"], [0, wood, "#a65c28"]] as const) { // design-lint-ignore: game art (the platform's wood)
        corners.forEach((p, i) => {
          const q = corners[(i + 1) % 4]!;
          path(ctx, [drop(p, from), drop(q, from), drop(q, deep), drop(p, deep)]);
          ctx.fillStyle = color;
          ctx.fill();
          // The side away from the light is in its own shade.
          if ((p[0] + q[0]) / 2 > X.cx + 1) {
            ctx.fillStyle = "rgba(18, 7, 4, 0.36)";
            ctx.fill();
          }
        });
      }
      const front = corners.reduce((a, b) => (b[1] > a[1] ? b : a)), at = corners.indexOf(front);
      ctx.strokeStyle = "rgba(30, 14, 6, 0.8)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(front[0], front[1]);
      ctx.lineTo(front[0], front[1] + X.thick);
      ctx.stroke();
      path(ctx, corners);
      ctx.fillStyle = ramp(ctx, [X.cx, corners.reduce((a, b) => Math.min(a, b[1]), Infinity)], [X.cx, front[1]], ["#1d5e9b", "#0d3069"]); // design-lint-ignore: game art (the blueprint top)
      ctx.fill();
      ctx.strokeStyle = "rgba(112, 184, 232, 0.72)";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let i = 1; i < n; i++) {
        ctx.moveTo(...P(i, 0, 0));
        ctx.lineTo(...P(i, n, 0));
        ctx.moveTo(...P(0, i, 0));
        ctx.lineTo(...P(n, i, 0));
      }
      ctx.stroke();
      for (const far of [true, false])
        corners.forEach((p, i) => {
          const near = i === at || (i + 1) % 4 === at;
          if (near === far) return;
          const q = corners[(i + 1) % 4]!;
          ctx.beginPath();
          ctx.moveTo(...p);
          ctx.lineTo(...q);
          ctx.strokeStyle = ramp(ctx, p, q, near ? ["#b8702a", "#ffdf8a", "#c98a34"] : ["#c98a34", "#e3b866", "#a8642a"]); // design-lint-ignore: game art (the gold trim)
          ctx.lineWidth = near ? 3.2 : 1.8;
          ctx.stroke();
        });
    };
    // Keep just the last stationary platform. A drag draws its current
    // angle directly rather than allocating a texture for each frame.
    if (Number.isInteger(pic.turn) && typeof document !== "undefined") {
      const key = [ratio, X.w, X.h, n, e, X.s, X.cx, X.cy, X.thick, angle].join();
      const cached = platform.get(ctx);
      if (cached?.key !== key) {
        const image = cached?.image ?? document.createElement("canvas");
        size(image, X, ratio);
        const g = image.getContext("2d");
        if (g) {
          g.setTransform(ratio, 0, 0, ratio, 0, 0);
          g.clearRect(0, 0, X.w, X.h);
          g.lineJoin = "round";
          paintBase(g);
          platform.set(ctx, { key, image });
        }
      }
      const layer = platform.get(ctx);
      if (layer?.key === key) {
        ctx.save();
        ctx.resetTransform();
        ctx.drawImage(layer.image, 0, 0);
        ctx.restore();
      } else paintBase(ctx);
    } else paintBase(ctx);
    // Each stack's shadow falls to the right across the top.
    ctx.save();
    path(ctx, corners);
    ctx.clip();
    ctx.fillStyle = "rgba(3, 12, 34, 0.42)";
    pic.heights.forEach((H, c) => {
      if (!H) return;
      const x = Math.floor(c / n), y = c % n;
      const cell = ([[0, 0], [1, 0], [1, 1], [0, 1]] as Pt[]).map(([a, b]) => P(x + a, y + b, 0)).sort((a, b) => a[0] - b[0]);
      const [, a, b, right] = cell as [Pt, Pt, Pt, Pt];
      const hi = a[1] < b[1] ? a : b, lo = a[1] < b[1] ? b : a, by = e * (0.28 + 0.16 * H);
      path(ctx, [hi, [hi[0] + by, hi[1] + by * 0.3], [right[0] + by, right[1] + by * 0.3], right, lo]);
      ctx.fill();
    });
    ctx.restore();
    if (pic.marks) {
      ctx.strokeStyle = "rgba(130, 226, 240, 0.85)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      pic.heights.forEach((H, c) => {
        if (H) return;
        const [x, y] = P(Math.floor(c / n) + 0.5, (c % n) + 0.5, 0), a = Math.max(4, e * 0.06);
        ctx.moveTo(x - a, y);
        ctx.lineTo(x + a, y);
        ctx.moveTo(x, y - a * 0.75);
        ctx.lineTo(x, y + a * 0.75);
      });
      ctx.stroke();
      if (pic.picked != null && !pic.heights[pic.picked]) {
        const x = Math.floor(pic.picked / n), y = pic.picked % n;
        path(ctx, [P(x + 0.05, y + 0.05, 0), P(x + 0.95, y + 0.05, 0), P(x + 0.95, y + 0.95, 0), P(x + 0.05, y + 0.95, 0)]);
        ctx.fillStyle = "rgba(255, 192, 42, 0.18)";
        ctx.fill();
        ctx.strokeStyle = "#ffc02a"; // design-lint-ignore: game art (the picked cell)
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }
  for (const c of backToFront(X, pic.turn)) {
    const H = pic.heights[c] ?? 0;
    if (!H) continue;
    const x = Math.floor(c / n), y = c % n, spare = pic.spare?.[c] ?? 0;
    const foot = ([[0, 0], [1, 0], [1, 1], [0, 1]] as Pt[]).map(([a, b]) => P(x + 0.015 + a * 0.97, y + 0.015 + b * 0.97, 0));
    const f = foot.indexOf(foot.reduce((a, b) => (b[1] > a[1] ? b : a)));
    const front = foot[f]!, one = foot[(f + 1) % 4]!, two = foot[(f + 3) % 4]!, back = foot[(f + 2) % 4]!;
    const [left, right] = one[0] < two[0] ? [one, two] : [two, one];
    for (let z = 0; z < H; z++) {
      const k = pic.drop && pic.drop.c === c && z === H - 1 ? pic.drop.k : 1;
      // The last fraction of travel is a tiny rebound on the drafting table.
      const falling = k < 0.74 ? (1 - k / 0.74) ** 2 * 1.6 : k < 1 ? Math.sin((k - 0.74) * Math.PI / 0.26) * Math.min(0.035, 1.5 / X.up) : 0;
      const look = CUBE[pic.gold ? "gold" : z >= H - spare ? "amber" : pic.picked === c ? "picked" : "blue"];
      const lo = -(z + falling) * X.up, hi = -(z + 1 + falling) * X.up + 0.6;
      const L0 = drop(left, lo), L1 = drop(left, hi), F0 = drop(front, lo), F1 = drop(front, hi), R0 = drop(right, lo), R1 = drop(right, hi), B1 = drop(back, hi);
      path(ctx, [L1, F1, F0, L0]);
      ctx.fillStyle = ramp(ctx, L1, F0, look.lit);
      ctx.fill();
      path(ctx, [F1, R1, R0, F0]);
      ctx.fillStyle = ramp(ctx, F1, [R0[0], R0[1] + X.up * 0.1], look.shade);
      ctx.fill();
      // The dark joint at the cube's foot, and the edge between its sides.
      ctx.strokeStyle = "rgba(4, 16, 48, 0.62)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(...drop(L0, -1));
      ctx.lineTo(...drop(F0, -1));
      ctx.lineTo(...drop(R0, -1));
      ctx.moveTo(...F0);
      ctx.lineTo(...F1);
      ctx.stroke();
      path(ctx, [L1, F1, R1, B1]);
      ctx.fillStyle = ramp(ctx, B1, F1, look.top);
      ctx.fill();
      ctx.strokeStyle = look.edge;
      ctx.lineWidth = z === H - 1 ? 1.8 : 1.9;
      ctx.beginPath();
      ctx.moveTo(...L1);
      ctx.lineTo(...F1);
      ctx.lineTo(...R1);
      ctx.stroke();
      if (z === H - 1) {
        ctx.globalAlpha = 0.8;
        ctx.lineWidth = 1.2;
        path(ctx, [L1, F1, R1, B1]);
        ctx.stroke();
        ctx.globalAlpha = 1;
        const m: Pt = [(L1[0] + R1[0]) / 2, (B1[1] + F1[1]) / 2];
        path(ctx, [L1, F1, R1, B1].map(([px, py]): Pt => [m[0] + (px - m[0]) * 0.78, m[1] + (py - m[1]) * 0.78]));
        ctx.strokeStyle = "rgba(20, 90, 140, 0.4)";
        ctx.lineWidth = 0.8;
        ctx.stroke();
        if (pic.picked === c && !pic.gold) {
          ctx.beginPath();
          ctx.arc(m[0], m[1], 11.5, 0, Math.PI * 2);
          ctx.fillStyle = "#4a2a0a"; // design-lint-ignore: game art (the picked column's height)
          ctx.fill();
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = "#ffe9b0"; // design-lint-ignore: game art (the picked column's height)
          ctx.stroke();
          ctx.fillStyle = "#ffffff"; // design-lint-ignore: game art (the picked column's height)
          ctx.font = "800 14px Archivo, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(String(H), m[0], m[1] + 0.8);
        }
      }
    }
  }
}

/* ================================ The view panels ================================ */

type Cells = "live" | "checked" | "stale" | "goal";
const INK = {
  panel: "#051a35", // design-lint-ignore: game art (a view panel)
  panelLit: "#042e4d", // design-lint-ignore: game art (a live view panel)
  rim: "#0b1220", // design-lint-ignore: game art (a panel's dark rim)
  live: "#6ee6fb", // design-lint-ignore: game art (a live panel's rim)
  empty: "#102d4a", // design-lint-ignore: game art (an empty square)
  emptyRim: "#1a3e5f", // design-lint-ignore: game art (an empty square's rim)
  want: "#587da7", // design-lint-ignore: game art (a square still to cast)
  wantRim: "#cfe3f5", // design-lint-ignore: game art (its rim and stroke)
  cast: "#50dfff", // design-lint-ignore: game art (a square cast, live)
  match: "#55ebb8", // design-lint-ignore: game art (a square cast at the last Check)
  extra: "#ff7f8e", // design-lint-ignore: game art (a square too many)
  extraInk: "#5a0f1c", // design-lint-ignore: game art (its middle)
  gold: "#ffcb45", // design-lint-ignore: game art (the win's squares)
  title: "#b9dcf6", // design-lint-ignore: game art (a panel's name)
  titleLit: "#4fd8f7", // design-lint-ignore: game art (a live panel's name)
  bulb: "#ffcf3f", // design-lint-ignore: game art (the lamp)
  white: "#ffffff", // design-lint-ignore: game art (a square's light rim)
} as const;

/** The lamp's middle on panel i, and the panel's left edge. */
export const blueCardX = (X: BlueLayout, i: number) => CARD_PAD + i * (X.cardW + CARD_GAP);
const lampAt = (X: BlueLayout, i: number): Pt => [blueCardX(X, i) + X.cardW - 26, X.cardY + 15];

function Bulb({ x, y, lit }: { x: number; y: number; lit: boolean }) {
  return (
    <g data-blu-lamp={lit ? "lit" : "free"}>
      {lit ? <circle cx={x} cy={y - 0.5} r={13} fill="url(#blue-bulb)" /> : null}
      {lit ? <circle cx={x} cy={y - 0.5} r={6} fill={INK.bulb} stroke={INK.white} strokeWidth={1.4} /> : <path d={`M${x - 3} ${y + 4.4}c0-2-2.6-2.6-2.6-5.4a5.6 5.6 0 0 1 11.2 0c0 2.800-2.600 3.400-2.600 5.400Z`} fill="none" stroke={INK.title} strokeWidth={1.5} />}
      <path d={`M${x - 3} ${y + 7.4}h6M${x - 1.8} ${y + 10}h3.6`} stroke={lit ? INK.live : INK.title} strokeWidth={1.6} strokeLinecap="round" />
    </g>
  );
}

function BluePanel({ X, i, view, deal, mine, cells, lamp, matched = false, out = false, lost = false }: { X: BlueLayout; i: number; view: BlueprintView; deal: BlueDeal; mine: readonly number[] | null; cells: Cells; lamp: "lit" | "free" | null; matched?: boolean; out?: boolean; lost?: boolean }) {
  const lit = cells === "live";
  const x = blueCardX(X, i), head = X.cardH < 160 ? 33 : 36;
  const goal = blueprintViewGrid(view, { front: deal.front, side: deal.side, top: deal.top }, deal.n, deal.hm);
  const got = mine ? blueprintViewGrid(view, blueprintShadows(mine, deal.n), deal.n, deal.hm) : null;
  const gx = x + 4, gy = X.cardY + head, gw = X.cardW - 8, gh = X.cardH - head - 7;
  const cw = gw / deal.n, ch = gh / goal.length;
  const squares: ReactElement[] = [];
  const golds: ReactElement[] = [];
  const missing: Pt[] = [];
  goal.forEach((row, r) =>
    row.forEach((want, c) => {
      const on = Boolean(got?.[r]?.[c]);
      const at = { x: gx + c * cw + 0.8, y: gy + r * ch + 0.8, width: cw - 1.6, height: ch - 1.6, rx: 2 };
      const key = `${r}-${c}`;
      if (!want && !on) squares.push(<rect key={key} {...at} fill={INK.empty} stroke={INK.emptyRim} strokeWidth={1} />);
      else if (want && !on) {
        missing.push([at.x + at.width / 2, at.y + at.height / 2]);
        squares.push(
          <g key={key} data-blu-cell="want">
            <rect {...at} fill={INK.want} stroke={INK.wantRim} strokeWidth={1.2} />
            <path d={`M${at.x + 1.5} ${at.y + at.height - 1.5}L${at.x + at.width - 1.5} ${at.y + 1.5}`} stroke={INK.wantRim} strokeWidth={1} opacity={0.85} />
          </g>,
        );
      } else if (want) squares.push(<rect key={key} data-blu-cell="cast" {...at} fill={matched ? INK.gold : lit ? INK.cast : INK.match} stroke={INK.white} strokeWidth={1.2} opacity={cells === "stale" ? 0.5 : 1} />);
      else
        squares.push(
          <g key={key} data-blu-cell="extra" opacity={cells === "stale" ? 0.5 : 1}>
            <rect {...at} fill={INK.extra} stroke={INK.white} strokeWidth={1.2} />
            <circle cx={at.x + at.width / 2} cy={at.y + at.height / 2} r={Math.min(at.width, at.height) * 0.2} fill={INK.extraInk} />
          </g>,
        );
      if (want) golds.push(<rect key={key} {...at} fill={INK.gold} stroke={INK.white} strokeWidth={1.2} />);
    }),
  );
  const [bx, by] = lampAt(X, i);
  /** The time-up finish leaves a warm glow where the shadow was never cast. */
  const missed = lost && missing.length ? (missing.reduce((a, p) => [a[0] + p[0] / missing.length, a[1] + p[1] / missing.length], [0, 0]) as Pt) : null;
  return (
    <g data-blu-card={BLUEPRINT_VIEW_NAMES[view]} data-blu-cells={cells}>
      <rect x={x} y={X.cardY + 1.5} width={X.cardW} height={X.cardH} rx={8} fill="none" stroke={INK.wantRim} strokeOpacity={0.3} strokeWidth={1.5} />
      <rect x={x + 1} y={X.cardY} width={X.cardW - 2} height={X.cardH} rx={8} fill={lit ? INK.panelLit : INK.panel} stroke={lit ? INK.live : INK.rim} strokeWidth={2} />
      <text x={lamp ? x + X.cardW * 0.4 : x + X.cardW / 2} y={X.cardY + 21} textAnchor="middle" fontSize={15} fontWeight={700} fill={lit ? INK.titleLit : INK.title}>
        {BLUEPRINT_VIEW_NAMES[view]}
      </text>
      <text data-fx="" className="blue-gold-cells" x={lamp ? x + X.cardW * 0.4 : x + X.cardW / 2} y={X.cardY + 21} textAnchor="middle" fontSize={15} fontWeight={700} fill={INK.gold}>
        {BLUEPRINT_VIEW_NAMES[view]}
      </text>
      {lamp ? <g data-fx="" className={out ? "blue-bulb-out" : undefined}><Bulb x={bx} y={by} lit={lamp === "lit"} /></g> : null}
      {out && lamp ? <g data-fx="" className="blue-bulb-dead"><Bulb x={bx} y={by} lit={false} /></g> : null}
      {out && lit ? (
        <g data-fx="" className="blue-bulb-dead">
          <rect x={x + 1} y={X.cardY} width={X.cardW - 2} height={X.cardH} rx={8} fill={INK.panel} stroke={INK.rim} strokeWidth={2} />
          <text x={x + X.cardW * 0.4} y={X.cardY + 21} textAnchor="middle" fontSize={15} fontWeight={700} fill={INK.title}>
            {BLUEPRINT_VIEW_NAMES[view]}
          </text>
          <Bulb x={bx} y={by} lit={false} />
        </g>
      ) : null}
      {squares}
      {missed ? <circle data-fx="" className="blue-miss" cx={missed[0]} cy={missed[1]} r={Math.min(ch * 1.3, Math.max(cw, ch)) * 0.95} fill="url(#blue-miss)" /> : null}
      <g data-fx="" className="blue-gold-cells">{golds}</g>
    </g>
  );
}

/* ================================ The board ================================ */

type BlueDeal = Pick<BlueprintPuzzleData, "n" | "hm" | "views" | "front" | "side" | "top" | "live">;

export interface BlueBoardProps {
  X: BlueLayout;
  deal: BlueDeal;
  heights: readonly number[];
  /** The stack at the last Check (null: none yet) and whether it has changed since. */
  atCheck: readonly number[] | null;
  stale: boolean;
  lamp: BlueprintView | null;
  /** The level has a lamp to spend (its bulbs show). */
  lamps: boolean;
  picked: number | null;
  spare?: readonly number[] | null;
  /** Whole quarters turned; the platform eases to it. */
  turn: number;
  /** The last cube put down: its column and when (performance.now). */
  dropped?: { c: number; at: number } | null;
  clock?: FinishClock | null;
  onPick?: ((c: number) => void) | undefined;
  onLamp?: ((v: BlueprintView) => void) | undefined;
  onTurn?: ((by: number) => void) | undefined;
  /** A flick down on a stack takes its top cube (blueprintRev 3). */
  onTake?: ((c: number) => void) | undefined;
  /** The stack standing matches every shadow and is kept: the cast squares turn gold (blueprintRev 3). */
  matched?: boolean;
}

export function BlueBoard({ X, deal, heights, atCheck, stale, lamp, lamps, picked, spare = null, turn, dropped, clock, onPick, onLamp, onTurn, onTake, matched = false }: BlueBoardProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const goldCanvas = useRef<HTMLCanvasElement>(null);
  /** Where the platform stands now, and the finger's own turn while it drags. */
  const shown = useRef(turn);
  const rendered = useRef("");
  const drag = useRef<{ id: number; x: number; y: number; by: number; moved: boolean } | null>(null);
  const paint = useRef<() => void>(() => undefined);
  const won = clock?.outcome.result === "win";
  const calm = useMemo(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);

  paint.current = () => {
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const ratio = canvasRatio();
    size(c, X, ratio);
    const k = dropped && !calm ? Math.min(1, (performance.now() - dropped.at) / DROP_MS) : 1;
    const angle = shown.current + (drag.current?.by ?? 0);
    const key = [ratio, X.w, X.h, X.n, X.e, X.up, X.s, X.cx, X.cy, X.thick, X.rest,
      angle, picked, heights.join(), spare?.join(), dropped?.c, k].join("|");
    if (key === rendered.current) return;
    rendered.current = key;
    paintBlueBuild(ctx, X, { heights, turn: angle, picked, spare, marks: true, drop: dropped && k < 1 ? { c: dropped.c, k } : null }, ratio);
  };
  useLayoutEffect(() => paint.current());
  // The gold layer is drawn once, for the win.
  useLayoutEffect(() => {
    const c = goldCanvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const ratio = canvasRatio();
    size(c, X, ratio);
    paintBlueBuild(ctx, X, { heights, turn: shown.current, gold: true, cubesOnly: true }, ratio);
  }, [won, X, heights]);
  // Frames only while the platform turns or a cube drops.
  useEffect(() => {
    if (calm) shown.current = turn;
    const from = shown.current, started = performance.now();
    if (from === turn && (!dropped || started - dropped.at > DROP_MS)) {
      paint.current();
      return;
    }
    let raf = 0;
    const frame = () => {
      const now = performance.now(), k = Math.min(1, (now - started) / TURN_MS);
      shown.current = from + (turn - from) * (1 - Math.pow(1 - k, 3));
      paint.current();
      if (k < 1 || (dropped && now - dropped.at < DROP_MS)) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [turn, dropped, calm]);
  // Drawn again once the game's font is ready (the picked column's figure).
  useEffect(() => {
    let live = true;
    void document.fonts?.ready.then(() => live && paint.current());
    return () => {
      live = false;
    };
  }, []);

  const views = blueprintViewsShown(deal);
  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((!onPick && !onTurn) || e.button > 0) return;
    const r = e.currentTarget.getBoundingClientRect();
    if (e.clientY - r.top < X.cardY + X.cardH) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, by: 0, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const moveTo = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || !onTurn) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) < 10) return;
    d.moved = true;
    // The near edge follows the finger, never past a quarter each way.
    d.by = calm ? 0 : Math.max(-1, Math.min(1, dx / (X.w * 0.55)));
    paint.current();
  };
  const upAt = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    const r = e.currentTarget.getBoundingClientRect(), dx = e.clientX - d.x;
    if (d.moved) {
      shown.current += d.by;
      if (Math.abs(dx) > 28) onTurn?.(Math.sign(dx));
      else shown.current = turn;
      paint.current();
      return;
    }
    const dy = e.clientY - d.y;
    if (onTake && dy > 22 && Math.abs(dx) < dy * 0.6) {
      const c = bluePick(X, turn, heights, d.x - r.left, d.y - r.top);
      if (c >= 0) onTake(c);
      return;
    }
    if (Math.hypot(dx, dy) > 14) return;
    const c = bluePick(X, turn, heights, e.clientX - r.left, e.clientY - r.top);
    if (c >= 0) onPick?.(c);
  };
  const cancel = () => {
    drag.current = null;
    paint.current();
  };

  return (
    <div className="blue-board" data-blu-board="" data-blue-ending={clock?.outcome.result} data-turn={turn} style={{ width: X.w, height: X.h, ...(clock?.style ?? {}) }} onPointerDown={down} onPointerMove={moveTo} onPointerUp={upAt} onPointerCancel={cancel}>
      <canvas ref={canvas} aria-hidden="true" className="blue-canvas" />
      {clock ? <span data-fx="" className="blue-dusk" /> : null}
      {won ? <canvas ref={goldCanvas} aria-hidden="true" data-fx="" className="blue-canvas blue-gold" /> : null}
      <svg className="blue-over" width={X.w} height={X.h} viewBox={`0 0 ${X.w} ${X.h}`} aria-hidden="true">
        <defs>
          <radialGradient id="blue-bulb"><stop offset="0.35" stopColor={INK.bulb} stopOpacity="0.6" /><stop offset="1" stopColor={INK.bulb} stopOpacity="0" /></radialGradient>
          <radialGradient id="blue-miss"><stop offset="0" stopColor="#ffb37a" stopOpacity="0.36" /><stop offset="1" stopColor="#ffb37a" stopOpacity="0" /></radialGradient>{/* design-lint-ignore: game art (the shadow never cast) */}
        </defs>
        {views.map((v, i) => {
          const live = deal.live || (lamp === v && clock?.outcome.result !== "loss");
          return <BluePanel key={v} X={X} i={i} view={v} deal={deal} mine={live || clock ? (clock?.outcome.result === "loss" && !deal.live ? atCheck : heights) : atCheck} cells={live ? "live" : stale && !clock ? "stale" : atCheck ? "checked" : "goal"} matched={matched} lamp={deal.live || lamp === v || (won && lamps) ? "lit" : lamps ? "free" : null} out={clock?.outcome.result === "loss" && v !== (lamp ?? 0)} lost={clock?.outcome.result === "loss"} />;
        })}
      </svg>
      {clock ? <BlueBeams X={X} clock={clock} views={views} heights={heights} turn={turn} keep={lamp ?? 0} /> : null}
      {onLamp && lamps && lamp === null
        ? views.map((v, i) => (
            <button key={v} type="button" className="blue-lamp" data-blu-lamp-btn={BLUEPRINT_VIEW_NAMES[v]} aria-label={`Light the ${BLUEPRINT_VIEW_NAMES[v]} view`} style={{ left: blueCardX(X, i), top: X.cardY, width: X.cardW, height: X.cardH }} onPointerDown={(e) => e.stopPropagation()} onClick={() => onLamp(v)} />
          ))
        : null}
    </div>
  );
}

function size(c: HTMLCanvasElement, X: BlueLayout, ratio: number): void {
  const w = Math.max(1, Math.round(X.w * ratio)), h = Math.max(1, Math.round(X.h * ratio));
  if (c.width !== w) c.width = w;
  if (c.height !== h) c.height = h;
}

/** The finish's lamps: each panel's lamp throws a beam to a stack. On a win all stay; on a loss all but one go out. */
function BlueBeams({ X, clock, views, heights, turn, keep }: { X: BlueLayout; clock: FinishClock; views: readonly BlueprintView[]; heights: readonly number[]; turn: number; keep: number }) {
  const win = clock.outcome.result === "win";
  const tops = useMemo(() => {
    // Only a top the viewer can see: light on a hidden one would lie across the cube in front.
    const all = heights.map((H, c) => ({ H, c, at: bluePoint(X, turn, Math.floor(c / X.n) + 0.5, (c % X.n) + 0.5, H) })).filter((s) => s.H > 0 && bluePick(X, turn, heights, s.at[0], s.at[1]) === s.c);
    const spots = all.length ? all.map((s) => s.at) : [[X.cx, X.cy] as Pt];
    // Left lamp to the leftmost stack, right lamp to the rightmost, the middle one to the tallest.
    const byX = [...spots].sort((a, b) => a[0] - b[0]);
    const left = byX[0]!, right = byX[byX.length - 1]!;
    const between = byX.length > 2 ? byX.slice(1, -1) : byX;
    const high = [...between].sort((a, b) => a[1] - b[1])[0]!;
    return views.length === 3 ? [left, high, right] : [left, right];
  }, [X, heights, turn, views.length]);
  const color = win ? "#fff0b8" : "#8ff6f4"; // design-lint-ignore: game art (the finish's lamplight)
  return (
    <svg className="look-finish blue-beams" style={clock.style} width={X.w} height={X.h} viewBox={`0 0 ${X.w} ${X.h}`} aria-hidden="true">
      <defs>
        <linearGradient id="blue-beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="0.14" stopColor={color} stopOpacity="0.85" />
          <stop offset="0.45" stopColor={color} stopOpacity="0.52" />
          <stop offset="1" stopColor={color} stopOpacity="0.34" />
        </linearGradient>
        <radialGradient id="blue-lamp">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.25" stopColor={color} stopOpacity="0.9" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </radialGradient>
        <filter id="blue-soft" x="-60%" y="-10%" width="220%" height="120%">
          <feGaussianBlur stdDeviation="4.500" />
        </filter>
      </defs>
      {views.map((v, i) => {
        const [lx, ly] = lampAt(X, i), [tx, ty] = tops[i]!;
        const stays = win || v === keep;
        const wide = Math.min(32, X.e * 0.44);
        return (
          <g key={v} style={{ "--fx-at": `${80 + i * 220}ms` } as React.CSSProperties}>
            <g data-fx="" className={stays ? "blue-beam" : "blue-beam blue-beam--out"}>
              <path d={`M${lx - 4} ${ly}H${lx + 4}L${tx + wide} ${ty}H${tx - wide}Z`} fill="url(#blue-beam)" filter="url(#blue-soft)" />
              <ellipse cx={tx} cy={ty} rx={wide} ry={wide * X.s} fill={win ? "#fffbe0" : color} opacity="0.55" filter="url(#blue-soft)" />
            </g>
            <path data-fx="" className="blue-line" d={`M${blueCardX(X, i) + X.cardW / 2} ${X.cardY + X.cardH}L${tx} ${ty}`} stroke={color} strokeWidth="1.2" />
            <g data-fx="" className={stays ? "blue-flare" : "blue-flare blue-flare--out"}>
              <circle cx={lx} cy={ly} r="21" fill="url(#blue-lamp)" />
              <path d={`M${lx - 22} ${ly}L${lx} ${ly - 1.5}L${lx + 22} ${ly}L${lx} ${ly + 1.5}ZM${lx} ${ly - 12}L${lx + 1.3} ${ly}L${lx} ${ly + 12}L${lx - 1.3} ${ly}Z`} fill="#fff" />
            </g>
          </g>
        );
      })}
    </svg>
  );
}
