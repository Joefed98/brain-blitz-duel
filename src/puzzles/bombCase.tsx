/**
 * Bomb Defusal's case (the Attention redesign, 14 Dec 2026; Joe's gallery, round 3): brushed aluminium with a lit
 * chamfer, rubber corner guards, cross-head screws, a circuit board between the wires, brass ferrules and terminal
 * screws, a lit display behind glass (the round's own clock), a status LED, the switch and the two keys. Drawn in a
 * canvas (game art); a tap names a wire (its band across the board) or a key. Win: the display freezes and the LED goes
 * green. Loss: a flash, then smoke, the display dead; on the reveal the right order plays back on the bomb as numbers.
 * Display only: the stage's own action list and grading are unchanged.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { loadThreeView, markWebglFailed, threeViewWanted } from "@/lib/three/gate";
import type { ThreeView } from "@/lib/three/view";
import type { BombCaseState } from "@/lib/three/games/bomb3d";
import {
  WIRE_HEX,
  type BombAction,
  type BombButton,
  type BombSwitch,
  type WireColour,
} from "@/lib/duel/bomb";
import { canvasRatio } from "@/lib/battery";

const KEY_FILL: Record<WireColour, string> = {
  RED: "#C93A45",
  BLUE: "#3C6FD6",
  GREEN: "#2E9E5E",
  YELLOW: "#C9A21E",
  WHITE: "#8A93A8",
  BLACK: "#3A3D4A",
};

export type CaseStatus = "live" | "safe" | "dead";

export interface CaseProps {
  wires: readonly WireColour[];
  buttons: readonly BombButton[];
  switchPosition: BombSwitch;
  cut: readonly number[];
  pressed: readonly ("A" | "B")[];
  /** The display's time, "mm:ss". */
  time: string;
  status: CaseStatus;
  /** The reveal's playback: the right order, numbered on the bomb, as far as it has played. */
  numbers?: readonly BombAction[];
  /** A wire cut that set it off (drawn with a red cross). */
  wrong?: number | null;
  width: number;
  height: number;
  onAction?: (action: BombAction) => void;
  /** The loss: a flash then smoke (ms since it went off; null: none). */
  blastMs?: number | null;
  /** "overlay": only what lies over the 3D case (the lit display, LED, labels, numbers and the blast). */
  layer?: "all" | "overlay";
  /** The December 2026 look: the deck stays on top on a short phone (caseGeometry), and the board carries its plate. */
  snug?: boolean;
  serial?: string;
  /** The power down: the case at dusk, but for its display, these wires and these keys (and the switch, if it moved). */
  dusk?: { wires: readonly number[]; keys: readonly ("A" | "B")[]; gate?: boolean } | null;
}

export interface Geo {
  W: number;
  H: number;
  pad: number;
  inner: { x: number; y: number; w: number; h: number };
  /** The top deck's height ("top" layout), 0 in the "side" layout. */
  topH: number;
  /** Where the display, LED, switch and keys sit: a deck across the top, or a column on the right on short screens. */
  layout: "top" | "side";
  deck: { x: number; y: number; w: number; h: number };
  wireTop: number;
  wireBot: number;
  tl: number;
  tr: number;
  kz: number;
  keys: Record<"A" | "B", { x: number; y: number }>;
  disp: { x: number; y: number; w: number; h: number };
  led: { x: number; y: number };
  sw: { x: number; y: number };
  wireY: (i: number) => number;
  /** Each wire's tap band: at least CASE_BAND_MIN tall, CASE_BAND_GAP apart. */
  band: (i: number) => { top: number; height: number };
}

/** A wire's tap band (Joe, 14 Dec 2026): at least 44 px tall, with a gap between bands. */
export const CASE_BAND_MIN = 44;
export const CASE_BAND_GAP = 4;
const PITCH = CASE_BAND_MIN + CASE_BAND_GAP;

/** The top layout's parts for this size (the gallery's look: the display, LED, switch and keys across the top). */
function topLayout(W: number, H: number, n: number, snug = false) {
  // Give the wire bands priority over the decorative bezel. Use the same
  // compact rim as the side deck until the full deck fits at this pitch.
  const compact = H - n * PITCH < (snug ? 180 : 190);
  const pad = compact ? SIDE_PAD : 10;
  const rim = compact ? SIDE_RIM : 14;
  const inner = { x: pad + rim, y: pad + rim + 6, w: W - 2 * (pad + rim), h: H - 2 * (pad + rim) - 10 };
  const topH = compact ? 64 : Math.max(72, Math.min(96, inner.h * 0.24));
  const wm = compact ? 6 : 18;
  return { pad, rim, inner, topH, wm, compact };
}

/** The least case height that gives every wire a full band, in the side layout (the shortest the case can be). */
export function caseMinHeight(n: number): number {
  return n * PITCH + 2 * 4 + 2 * (SIDE_PAD + SIDE_RIM) + 4;
}
const SIDE_PAD = 4;
const SIDE_RIM = 6;

/** The least case height whose top layout still gives every wire a full band. */
export function caseTopMinHeight(n: number, snug = false): number {
  for (let H = 300; H < 2000; H += 1) {
    const t = topLayout(360, H, n, snug);
    if (t.inner.h - t.topH - 2 * t.wm >= n * (snug ? CASE_BAND_MIN : PITCH)) return H;
  }
  return 2000;
}

/** `snug`: the December 2026 look on a short phone keeps the deck on top, its 44 px wire bands standing edge to edge. */
export function caseGeometry(W: number, H: number, n: number, snug = false): Geo {
  const t = topLayout(W, H, n, snug);
  const spare = t.inner.h - t.topH - 2 * t.wm;
  const side = spare < n * (snug ? CASE_BAND_MIN : PITCH);
  const bandGap = Math.max(0, Math.min(CASE_BAND_GAP, spare / n - CASE_BAND_MIN));
  const kz = 22;
  if (!side) {
    const { pad, inner, topH, wm, compact } = t;
    const wireTop = inner.y + topH + wm;
    const wireBot = inner.y + inner.h - wm;
    const keys = {
      A: { x: inner.x + inner.w - 22 - kz * 3.3, y: inner.y + topH / 2 },
      B: { x: inner.x + inner.w - 18 - kz, y: inner.y + topH / 2 },
    };
    const disp = { x: inner.x + 14, y: inner.y + (compact ? 10 : 14), w: Math.min(150, inner.w * 0.34), h: topH - (compact ? 20 : 28) };
    const lx = (disp.x + disp.w + keys.A.x - kz) / 2;
    const ly = inner.y + topH / 2 - 10;
    const pitch = (wireBot - wireTop) / n;
    return {
      W,
      H,
      pad,
      inner,
      topH,
      layout: "top",
      deck: { x: inner.x + 6, y: inner.y + 6, w: inner.w - 12, h: topH - 6 },
      wireTop,
      wireBot,
      tl: inner.x + 30,
      tr: inner.x + inner.w - 30,
      kz,
      keys,
      disp,
      led: { x: lx, y: ly },
      sw: { x: lx, y: ly + 26 },
      wireY: (i) => wireTop + pitch * (i + 0.5),
      band: (i) => ({ top: wireTop + pitch * i + bandGap / 2, height: pitch - bandGap }),
    };
  }
  // The side layout: the wires take the case's whole height; the display, LED, switch and keys stand in a column.
  const pad = SIDE_PAD;
  const rim = SIDE_RIM;
  const inner = { x: pad + rim, y: pad + rim + 2, w: W - 2 * (pad + rim), h: H - 2 * (pad + rim) - 4 };
  const dw = 92;
  const deck = { x: inner.x + inner.w - dw - 4, y: inner.y + 4, w: dw, h: inner.h - 8 };
  const wireTop = inner.y + 4;
  const wireBot = inner.y + inner.h - 4;
  const pitch = (wireBot - wireTop) / n;
  const cx = deck.x + dw / 2;
  const disp = { x: deck.x + 8, y: deck.y + 10, w: dw - 16, h: 40 };
  const keys = {
    A: { x: cx, y: deck.y + deck.h - 14 - kz * 3 - 8 },
    B: { x: cx, y: deck.y + deck.h - 14 - kz },
  };
  return {
    W,
    H,
    pad,
    inner,
    topH: 0,
    layout: "side",
    deck,
    wireTop,
    wireBot,
    tl: inner.x + 30,
    tr: deck.x - 24,
    kz,
    keys,
    disp,
    led: { x: cx, y: disp.y + disp.h + 22 },
    sw: { x: cx, y: disp.y + disp.h + 50 },
    wireY: (i) => wireTop + pitch * (i + 0.5),
    band: (i) => ({ top: wireTop + pitch * i + CASE_BAND_GAP / 2, height: pitch - CASE_BAND_GAP }),
  };
}

/** The action a tap at (x, y) on the case names, or null. */
export function caseHit(g: Geo, n: number, x: number, y: number): BombAction | null {
  for (const label of ["A", "B"] as const) {
    const k = g.keys[label];
    if (Math.hypot(k.x - x, k.y - y) < Math.max(26, g.kz + 4)) return `b${label}`;
  }
  if (x < g.tl - 26 || x > g.tr + 26) return null;
  for (let i = 0; i < n; i++) {
    const b = g.band(i);
    if (y >= b.top && y < b.top + b.height) return `w${i}`;
  }
  return null;
}

/** mulberry32: a fixed scatter for the brushing and the traces. */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type C = CanvasRenderingContext2D;

function rrect(ctx: C, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function R(
  ctx: C,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string | CanvasGradient,
): void {
  rrect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function lin(
  ctx: C,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  stops: [number, string][],
): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
}

function glow(ctx: C, x: number, y: number, r: number, col: string, a: number): void {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = a;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

const SEG: Record<string, string> = {
  0: "abcdef",
  1: "bc",
  2: "abdeg",
  3: "abcdg",
  4: "bcfg",
  5: "acdfg",
  6: "acdefg",
  7: "abc",
  8: "abcdefg",
  9: "abcdfg",
};

function digit(
  ctx: C,
  x: number,
  y: number,
  w: number,
  h: number,
  d: string,
  on: string,
  off: string,
): void {
  const t = w * 0.18;
  const segs = SEG[d] ?? "";
  const S: Record<string, [number, number, number, number]> = {
    a: [x + t, y, w - 2 * t, t],
    b: [x + w - t, y + t, t, h / 2 - 1.5 * t],
    c: [x + w - t, y + h / 2 + t / 2, t, h / 2 - 1.5 * t],
    d: [x + t, y + h - t, w - 2 * t, t],
    e: [x, y + h / 2 + t / 2, t, h / 2 - 1.5 * t],
    f: [x, y + t, t, h / 2 - 1.5 * t],
    g: [x + t, y + h / 2 - t / 2, w - 2 * t, t],
  };
  for (const k of "abcdefg") {
    const lit = segs.includes(k);
    ctx.shadowColor = on;
    ctx.shadowBlur = lit ? 6 : 0;
    const [sx, sy, sw, sh] = S[k]!;
    R(ctx, sx, sy, sw, sh, t / 2, lit ? on : off);
  }
  ctx.shadowBlur = 0;
}

function screw(ctx: C, x: number, y: number, r: number, turn: number): void {
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.beginPath();
  ctx.arc(x + 0.6, y + 1.2, r + 1.4, 0, 7);
  ctx.fill();
  ctx.fillStyle = lin(ctx, x - r, y - r, x + r, y + r, [
    [0, "#F2F5FC"],
    [0.5, "#A9B1C6"],
    [1, "#4E5568"],
  ]);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 7);
  ctx.fill();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.strokeStyle = "#2B303D";
  ctx.lineWidth = Math.max(1.2, r * 0.32);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-r * 0.6, 0);
  ctx.lineTo(r * 0.6, 0);
  ctx.moveTo(0, -r * 0.6);
  ctx.lineTo(0, r * 0.6);
  ctx.stroke();
  ctx.restore();
}

/** The yellow and black hazard band on its recessed plate along the case's top rim. */
function hazardBand(ctx: CanvasRenderingContext2D, pad: number, W: number): void {
  R(ctx, pad + 28, pad + 2, W - 2 * pad - 56, 11, 3, "#101218");
  ctx.save();
  rrect(ctx, pad + 30, pad + 3.5, W - 2 * pad - 60, 8, 2);
  ctx.clip();
  for (let x = pad + 20; x < W; x += 16) {
    ctx.fillStyle = "#F2C230";
    ctx.beginPath();
    ctx.moveTo(x, pad + 11.5);
    ctx.lineTo(x + 8, pad + 3.5);
    ctx.lineTo(x + 16, pad + 3.5);
    ctx.lineTo(x + 8, pad + 11.5);
    ctx.fill();
  }
  ctx.restore();
}

/** The serial plate on the board, under the first wire. */
function serialPlate(ctx: C, W: number, y: number, serial: string): void {
  const x = W - 127;
  R(ctx, x + 0.5, y - 6.5, 65, 15, 1.5, "rgba(0,0,0,0.4)");
  R(ctx, x, y - 7.5, 65, 15, 1.5, "#CFD0B4");
  ctx.fillStyle = "#23262E";
  ctx.font = "700 10.5px Archivo";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText("S/N", x + 11, y + 0.5);
  ctx.textAlign = "right";
  ctx.fillText(serial, x + 54, y + 0.5);
}

export function drawBombCase(ctx: C, p: CaseProps): Geo {
  const W = p.width;
  const H = p.height;
  const n = p.wires.length;
  const g = caseGeometry(W, H, n, p.snug);
  const { pad, inner, topH, wireTop, wireBot, tl, tr, kz, disp } = g;
  ctx.clearRect(0, 0, W, H);
  const body = p.layer !== "overlay";
  // The 3D case has no printed band of its own: the overlay lays it on the rim's top, as the 2D case draws it.
  if (!body) hazardBand(ctx, pad, W);
  if (body) {
    // drop shadow
    ctx.save();
    ctx.filter = "blur(12px)";
    R(ctx, pad + 6, pad + 16, W - 2 * pad - 12, H - 2 * pad - 8, 22, "rgba(4,2,10,0.7)");
    ctx.restore();
    // shell: machined aluminium, brushed sideways, a lit chamfer
    R(
      ctx,
      pad,
      pad,
      W - 2 * pad,
      H - 2 * pad,
      22,
      lin(ctx, 0, pad, 0, H - pad, [
        [0, "#8A93A8"],
        [0.06, "#666F84"],
        [0.5, "#454C5E"],
        [1, "#2A2F3C"],
      ]),
    );
    ctx.save();
    rrect(ctx, pad, pad, W - 2 * pad, H - 2 * pad, 22);
    ctx.clip();
    const br = rng(17);
    for (let y = pad; y < H - pad; y += 1.5) {
      ctx.fillStyle = `rgba(255,255,255,${0.015 + br() * 0.045})`;
      ctx.fillRect(pad, y, W - 2 * pad, 0.7);
    }
    const sheen = ctx.createLinearGradient(0, 0, W, H);
    sheen.addColorStop(0, "rgba(255,255,255,0.16)");
    sheen.addColorStop(0.35, "rgba(255,255,255,0)");
    sheen.addColorStop(0.7, "rgba(255,255,255,0.05)");
    sheen.addColorStop(1, "rgba(0,0,0,0.2)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    rrect(ctx, pad + 1, pad + 1, W - 2 * pad - 2, H - 2 * pad - 2, 21);
    ctx.stroke();
    ctx.strokeStyle = "rgba(0,0,0,0.5)";
    ctx.lineWidth = 1.5;
    rrect(ctx, pad + 5, pad + 5, W - 2 * pad - 10, H - 2 * pad - 10, 18);
    ctx.stroke();
    // rubber corner guards
    (
      [
        [pad, pad, 1, 1],
        [W - pad, pad, -1, 1],
        [pad, H - pad, 1, -1],
        [W - pad, H - pad, -1, -1],
      ] as const
    ).forEach(([x, y, sx, sy]) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sx, sy);
      ctx.beginPath();
      ctx.moveTo(0, 22);
      ctx.arcTo(0, 0, 22, 0, 22);
      ctx.lineTo(34, 0);
      ctx.lineTo(34, 7);
      ctx.lineTo(14, 7);
      ctx.arcTo(7, 7, 7, 14, 7);
      ctx.lineTo(7, 34);
      ctx.lineTo(0, 34);
      ctx.closePath();
      ctx.fillStyle = "#1A1C22";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    });
    hazardBand(ctx, pad, W);
    [
      [pad + 16, pad + 16],
      [W - pad - 16, pad + 16],
      [pad + 16, H - pad - 16],
      [W - pad - 16, H - pad - 16],
    ].forEach(([x, y], i) => screw(ctx, x!, y!, 5, 0.3 + i * 0.5));
    // inner tray
    R(ctx, inner.x - 2, inner.y - 2, inner.w + 4, inner.h + 4, 13, "rgba(255,255,255,0.12)");
    R(
      ctx,
      inner.x,
      inner.y,
      inner.w,
      inner.h,
      12,
      lin(ctx, 0, inner.y, 0, inner.y + inner.h, [
        [0, "#0B0D14"],
        [1, "#161A24"],
      ]),
    );
    // circuit board
    const pcbTop = Math.max(inner.y + 4, wireTop - 12);
    const pcbBot = Math.min(inner.y + inner.h - 4, wireBot + 12);
    const pcb = { x: inner.x + 8, y: pcbTop, w: (g.layout === "side" ? g.deck.x - 6 : inner.x + inner.w - 8) - (inner.x + 8), h: pcbBot - pcbTop };
    R(
      ctx,
      pcb.x,
      pcb.y,
      pcb.w,
      pcb.h,
      8,
      lin(ctx, 0, pcb.y, 0, pcb.y + pcb.h, [
        [0, "#124733"],
        [1, "#0A2C1F"],
      ]),
    );
    ctx.save();
    ctx.beginPath();
    ctx.rect(tl, pcb.y, tr - tl, pcb.h);
    ctx.clip();
    const rr = rng(3);
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 30; i++) {
      const y = pcb.y + 6 + rr() * (pcb.h - 12);
      const x = pcb.x + 10 + rr() * (pcb.w - 40);
      ctx.strokeStyle = "rgba(214,178,92,0.28)";
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 14 + rr() * 30, y);
      ctx.lineTo(x + 24 + rr() * 30, y + (rr() - 0.5) * 20);
      ctx.stroke();
    }
    ctx.restore();
    for (let i = 0; i < n - 1; i += 2) {
      const yy = (g.wireY(i) + g.wireY(i + 1)) / 2;
      const cx = tl + 20 + ((i * 23) % 60);
      ctx.fillStyle = "#B9BECB";
      for (let k = 3; k < 20; k += 4) {
        ctx.fillRect(cx + k, yy - 6.5, 1.6, 3);
        ctx.fillRect(cx + k, yy + 3.5, 1.6, 3);
      }
      R(
        ctx,
        cx,
        yy - 4,
        22,
        8,
        2,
        lin(ctx, 0, yy - 4, 0, yy + 4, [
          [0, "#2E3038"],
          [1, "#121318"],
        ]),
      );
      const cap = tr - 40 - ((i * 17) % 50);
      R(
        ctx,
        cap - 4,
        yy - 5,
        8,
        10,
        3,
        lin(ctx, cap - 4, 0, cap + 4, 0, [
          [0, "#2D5FB0"],
          [0.5, "#6E9BE8"],
          [1, "#1E3F78"],
        ]),
      );
    }
    // terminal blocks
    [tl - 18, tr + 2].forEach((x) =>
      R(
        ctx,
        x,
        wireTop - 8,
        16,
        wireBot - wireTop + 14,
        4,
        lin(ctx, x, 0, x + 16, 0, [
          [0, "#2A2E3A"],
          [0.45, "#5A6280"],
          [1, "#22252F"],
        ]),
      ),
    );
  }
  // wires
  const wire = (i: number) => {
    const colour = p.wires[i]!;
    const y = g.wireY(i);
    const isCutWire = p.cut.includes(i) || p.wrong === i;
    const sag = 6 + (i % 3) * 3;
    const mid = (tl + tr) / 2 + (i % 2 ? 18 : -18);
    const path = (x0: number, x1: number) => {
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.bezierCurveTo(x0 + (x1 - x0) * 0.33, y + sag, x0 + (x1 - x0) * 0.66, y + sag, x1, y);
    };
    const segs: [number, number][] = isCutWire
      ? [
          [tl, mid - 7],
          [mid + 7, tr],
        ]
      : [[tl, tr]];
    if (body)
      segs.forEach(([a, b], si) => {
        ctx.save();
        if (isCutWire) ctx.translate(0, si ? 2 : 1);
        ctx.lineCap = "round";
        ctx.strokeStyle = "rgba(0,0,0,0.55)";
        ctx.lineWidth = 10;
        ctx.save();
        ctx.translate(0, 4);
        path(a, b);
        ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = "#0A0B10";
        ctx.lineWidth = 10;
        path(a, b);
        ctx.stroke();
        ctx.strokeStyle = colour === "BLACK" ? "#2C2C36" : WIRE_HEX[colour];
        ctx.lineWidth = 8;
        // The coloured jacket follows the outline exactly. Stroke its path again.
        ctx.stroke();
        ctx.strokeStyle = "rgba(255,255,255,0.45)";
        ctx.lineWidth = 2;
        ctx.save();
        ctx.translate(0, -2);
        path(a + 2, b - 2);
        ctx.stroke();
        ctx.restore();
        if (isCutWire) {
          const ex = si ? a : b;
          ctx.strokeStyle = "#E89A4A";
          // Frayed copper, with a narrow glint on one strand. Keep the cut open.
          const tip = y + sag * 0.9;
          const dir = si ? -1 : 1;
          ctx.lineWidth = 1.4;
          for (const offset of [-2, 0, 2]) {
            ctx.beginPath();
            ctx.moveTo(ex - dir, tip + offset * 0.4);
            ctx.quadraticCurveTo(ex + dir * 3, tip + offset, ex + dir * (offset ? 5 : 6), tip + 3 + offset);
            ctx.stroke();
          }
          ctx.strokeStyle = "cornsilk";
          ctx.lineWidth = 0.7;
          ctx.stroke();
        }
        ctx.restore();
      });
    if (body)
      [tl - 2, tr - 6].forEach((x) =>
        R(
          ctx,
          x,
          y - 4.5,
          8,
          9,
          2,
          lin(ctx, 0, y - 5, 0, y + 5, [
            [0, "#F6DE9A"],
            [0.32, "#FFE9B0"],
            [0.54, "#C9963A"],
            [1, "#6E4E1E"],
          ]),
        ),
      );
    if (body)
      [tl - 10, tr + 10].forEach((x) => {
        ctx.fillStyle = lin(ctx, x - 5, y - 5, x + 5, y + 5, [
          [0, "#FFF0C2"],
          [0.5, "#D6A647"],
          [1, "#6E4E1E"],
        ]);
        ctx.beginPath();
        ctx.arc(x, y, 4.8, 0, 7);
        ctx.fill();
      });
    ctx.fillStyle = "#B5C6DD";
    ctx.font = p.numbers ? "800 20px Archivo" : "800 12px Archivo";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(String(i + 1), tl - 22, y);
    if (p.wrong === i) {
      glow(ctx, mid, y + sag, 40, "rgba(255,59,92,0.9)", 0.8);
      ctx.strokeStyle = "#FF3B5C";
      ctx.lineWidth = 3.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(mid - 9, y + sag - 9);
      ctx.lineTo(mid + 9, y + sag + 9);
      ctx.moveTo(mid + 9, y + sag - 9);
      ctx.lineTo(mid - 9, y + sag + 9);
      ctx.stroke();
    }
  };
  if (body && p.serial !== undefined) serialPlate(ctx, W, (g.wireY(0) + g.wireY(1)) / 2 + 3, p.serial);
  p.wires.forEach((_, i) => wire(i));
  // top deck
  if (body) {
    const dk = g.deck;
    R(
      ctx,
      dk.x,
      dk.y,
      dk.w,
      dk.h,
      10,
      lin(ctx, 0, dk.y, 0, dk.y + Math.min(dk.h, 96), [
        [0, "#3A4052"],
        [1, "#262A36"],
      ]),
    );
    R(ctx, dk.x, dk.y, dk.w, 3, 2, "rgba(255,255,255,0.18)");
    // display
    R(
      ctx,
      disp.x - 5,
      disp.y - 5,
      disp.w + 10,
      disp.h + 10,
      9,
      lin(ctx, 0, disp.y - 5, 0, disp.y + disp.h + 5, [
        [0, "#1B1E27"],
        [1, "#4A5068"],
      ]),
    );
    R(
      ctx,
      disp.x,
      disp.y,
      disp.w,
      disp.h,
      6,
      lin(ctx, 0, disp.y, 0, disp.y + disp.h, [
        [0, "#1A0709"],
        [1, "#05070A"],
      ]),
    );
  }
  const green = p.status === "safe";
  const dead = p.status === "dead";
  const on = green ? "#46E38A" : dead ? "#3A1418" : "#FF3B3B";
  const off = green ? "rgba(70,227,138,0.1)" : "rgba(255,59,59,0.11)";
  const dw = Math.min(22, (disp.w - 30) / 4);
  const dh = Math.min(disp.h - 14, dw * 1.8);
  const digits = () => {
    let x = disp.x + (disp.w - (dw * 4 + 26)) / 2;
    const y = disp.y + (disp.h - dh) / 2;
    for (const ch of p.time) {
      if (ch === ":") {
        R(ctx, x + 2, y + dh * 0.28, 4, 4, 2, on);
        R(ctx, x + 2, y + dh * 0.62, 4, 4, 2, on);
        x += 10;
      } else {
        digit(ctx, x, y, dw, dh, ch, on, off);
        x += dw + 4;
      }
    }
  };
  digits();
  ctx.save();
  rrect(ctx, disp.x, disp.y, disp.w, disp.h, 6);
  ctx.clip();
  const gl = ctx.createLinearGradient(disp.x, disp.y, disp.x + disp.w * 0.6, disp.y + disp.h);
  gl.addColorStop(0, "rgba(255,255,255,0.16)");
  gl.addColorStop(0.45, "rgba(255,255,255,0.04)");
  gl.addColorStop(0.46, "rgba(255,255,255,0)");
  ctx.fillStyle = gl;
  ctx.fillRect(disp.x, disp.y, disp.w, disp.h);
  ctx.restore();
  if (!dead)
    glow(
      ctx,
      disp.x + disp.w / 2,
      disp.y + disp.h / 2,
      disp.w * 0.75,
      green ? "rgba(70,227,138,0.5)" : "rgba(255,59,59,0.5)",
      0.22,
    );
  // status LED and the switch under it
  const lx = g.led.x;
  const ly = g.led.y;
  if (body) {
    ctx.fillStyle = "#0A0B10";
    ctx.beginPath();
    ctx.arc(lx, ly, 9, 0, 7);
    ctx.fill();
  }
  ctx.fillStyle = on;
  ctx.shadowColor = on;
  ctx.shadowBlur = dead ? 0 : 16;
  ctx.beginPath();
  ctx.arc(lx, ly, 6.5, 0, 7);
  ctx.fill();
  ctx.shadowBlur = 0;
  if (!dead) glow(ctx, lx, ly, 30, green ? "rgba(70,227,138,0.7)" : "rgba(255,59,59,0.7)", 0.7);
  const sy = g.sw.y;
  if (body) {
    R(ctx, lx - 20, sy - 6, 40, 12, 6, "#0B0F1C");
    const sd = p.switchPosition === "LEFT" ? -13 : p.switchPosition === "RIGHT" ? 13 : 0;
    R(
      ctx,
      lx - 5 + sd,
      sy - 13,
      10,
      16,
      3,
      lin(ctx, 0, sy - 13, 0, sy + 3, [
        [0, "#FFFFFF"],
        [1, "#8C96B4"],
      ]),
    );
  }
  // keys
  const key = (b: BombButton) => {
    const k = g.keys[b.label];
    const down = p.pressed.includes(b.label);
    const dy = down ? 3 : 0;
    if (body) {
      R(ctx, k.x - kz, k.y - kz + 4, kz * 2, kz * 2, 10, "#0A0B10");
      R(
        ctx,
        k.x - kz + 1,
        k.y - kz + 1 + dy,
        kz * 2 - 2,
        kz * 2 - 4,
        9,
        lin(ctx, 0, k.y - kz, 0, k.y + kz, [
          [0, KEY_FILL[b.colour]],
          [1, "#22252F"],
        ]),
      );
      R(ctx, k.x - kz + 5, k.y - kz + 4 + dy, kz * 2 - 10, 10, 5, "rgba(255,255,255,0.28)");
    }
    ctx.fillStyle = "#fff";
    ctx.font = "800 20px Archivo";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(b.label, k.x, k.y + 2 + dy);
    if (down) glow(ctx, k.x, k.y, 34, "rgba(255,240,200,0.8)", 0.45);
  };
  p.buttons.forEach(key);
  // a lamp above: warm light from the top left
  if (body) {
    const lg = ctx.createRadialGradient(W * 0.25, 0, 0, W * 0.25, 0, W * 1.1);
    lg.addColorStop(0, "rgba(255,230,180,0.14)");
    lg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, W, H);
  }
  if (p.dusk) {
    ctx.save();
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = "rgba(5, 9, 22, 0.56)";
    const { wires, keys, gate } = p.dusk;
    // Dusk everywhere but the display, the kept wires' rows and a switch that moved.
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.roundRect(disp.x, disp.y, disp.w, disp.h, 6);
    if (gate) ctx.roundRect(lx - 21, sy - 15, 42, 23, 6);
    for (const i of wires) ctx.rect(tl - 14, g.wireY(i) - 11, tr - tl + 28, 25);
    ctx.fill("evenodd");
    ctx.restore();
    wires.forEach(wire);
    p.buttons.filter((b) => keys.includes(b.label)).forEach(key);
  }
  // the reveal's playback: the right order numbered on the bomb (large: the results shrink the case to as little as half)
  (p.numbers ?? []).forEach((a, k) => {
    let nx: number;
    let ny: number;
    if (a[0] === "w") {
      const i = Number(a.slice(1));
      nx = (tl + tr) / 2 + (i % 2 ? 18 : -18);
      ny = g.wireY(i) - 2;
    } else {
      const key = g.keys[a.slice(1) as "A" | "B"];
      nx = key.x + 18;
      ny = key.y - 20;
    }
    ctx.fillStyle = "#E2C07A";
    ctx.shadowColor = "rgba(226,192,122,0.9)";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(nx, ny, 15.5, 0, 7);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#04060C";
    ctx.font = "800 20px Archivo";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(k + 1), nx, ny + 0.5);
  });
  // the loss: a flash, then smoke rising
  if (p.blastMs != null) {
    const t = p.blastMs;
    const flash = Math.max(0, 1 - t / 600) ** 2;
    if (flash > 0) {
      const fg = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.7);
      fg.addColorStop(0, `rgba(255,250,235,${0.95 * flash})`);
      fg.addColorStop(0.55, `rgba(255,190,120,${0.6 * flash})`);
      fg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = fg;
      ctx.fillRect(0, 0, W, H);
    }
    const fade = Math.max(0.15, 1 - Math.max(0, t - 600) / 2000);
    const sm = rng(4);
    const rise = t / 1000 * (1.4 - Math.min(1, t / 3000) * 0.4);
    for (let i = 0; i < 26; i++) {
      const px = W * (0.2 + sm() * 0.6);
      const py = H * (0.35 + sm() * 0.5) - rise * (0.3 + sm() * 0.6) * 40;
      const r = (30 + sm() * 60) * (1 + t / 3000);
      const a = (0.25 + sm() * 0.3) * fade;
      const s = ctx.createRadialGradient(px, py, 0, px, py, r);
      s.addColorStop(0, `rgba(120,124,140,${a})`);
      s.addColorStop(1, "rgba(60,62,72,0)");
      ctx.fillStyle = s;
      // The gradient fades to transparent at the radius.
      ctx.fillRect(px - r, py - r, 2 * r, 2 * r);
    }
  }
  return g;
}

/** The case as a canvas, its taps naming the action under them. */
/**
 * The 3D case (src/lib/three/games/bomb3d.ts) under the 2D canvas, when the engine's switch is on for "bomb" and the
 * device can draw it; null until it is built, and null again for good after any failure (the 2D case draws).
 */
function useCase3d(
  canvas: React.RefObject<HTMLCanvasElement | null>,
): ThreeView<BombCaseState> | null {
  const [wanted] = useState(() => typeof window !== "undefined" && threeViewWanted("bomb"));
  const [view, setView] = useState<ThreeView<BombCaseState> | null>(null);
  useEffect(() => {
    if (!wanted) return;
    let alive = true;
    let built: ThreeView<BombCaseState> | null = null;
    const lost = () => {
      markWebglFailed();
      if (alive) setView(null);
    };
    loadThreeView("bomb")
      .then(async (mod) => {
        const el = canvas.current;
        if (!mod || !el || !alive) return;
        const v = (await mod.create(el, {} as never, lost)) as ThreeView<BombCaseState> | null;
        if (!alive) v?.dispose();
        else if (v) {
          built = v;
          setView(v);
        }
      })
      .catch(lost);
    return () => {
      alive = false;
      built?.dispose();
    };
  }, [wanted, canvas]);
  return view;
}

export function BombCase(props: CaseProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const ref3d = useRef<HTMLCanvasElement>(null);
  const view = useCase3d(ref3d);
  const [failed3d, setFailed3d] = useState(false);
  const three = view && !failed3d ? view : null;
  const geo = useRef<Geo | null>(null);
  const [fontTick, setFontTick] = useState(0);
  useEffect(() => {
    // The keys and wire numbers are Archivo: redraw once the face has loaded.
    if (typeof document !== "undefined" && document.fonts)
      document.fonts
        .load("800 20px Archivo")
        .then(() => setFontTick((t) => t + 1))
        .catch(() => undefined);
  }, []);
  useLayoutEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ratio = canvasRatio();
    const w = Math.round(props.width * ratio);
    const h = Math.round(props.height * ratio);
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (three) {
      try {
        three.draw(
          {
            wires: props.wires,
            buttons: props.buttons,
            switchPosition: props.switchPosition,
            cut: props.cut,
            pressed: props.pressed,
            status: props.status,
            width: props.width,
            height: props.height,
          },
          { width: props.width, height: props.height },
          ratio,
          performance.now(),
        );
      } catch {
        markWebglFailed();
        setFailed3d(true);
      }
    }
    geo.current = drawBombCase(ctx, three ? { ...props, layer: "overlay" } : props);
  });
  void fontTick;
  const canvas2d = (
    <canvas
      ref={ref}
      className="bomb-case"
      data-bomb-case={props.status}
      role="img"
      aria-label={`The bomb: ${props.wires.length} wires, ${props.cut.length} cut; buttons A and B; the display reads ${props.time}`}
      style={{
        width: props.width,
        height: props.height,
        display: "block",
        position: "relative",
        touchAction: "manipulation",
      }}
      onPointerDown={
        props.onAction
          ? (e) => {
              const g = geo.current;
              if (!g) return;
              const r = e.currentTarget.getBoundingClientRect();
              const a = caseHit(g, props.wires.length, e.clientX - r.left, e.clientY - r.top);
              if (a) props.onAction?.(a);
            }
          : undefined
      }
    />
  );
  if (!three && !view) {
    // No 3D (the default): the 2D canvas alone, but the 3D canvas stays mounted while a view may still be loading.
    return threeViewWantedOnce() ? (
      <span
        style={{ position: "relative", display: "block", width: props.width, height: props.height }}
      >
        <canvas
          ref={ref3d}
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            width: props.width,
            height: props.height,
            visibility: "hidden",
            clipPath: CASE_CLIP,
          }}
        />
        {canvas2d}
      </span>
    ) : (
      canvas2d
    );
  }
  return (
    <span
      style={{ position: "relative", display: "block", width: props.width, height: props.height }}
      data-bomb-3d=""
    >
      <canvas
        ref={ref3d}
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          width: props.width,
          height: props.height,
          display: three ? "block" : "none",
          clipPath: CASE_CLIP,
        }}
      />
      {canvas2d}
    </span>
  );
}

/** The 3D canvas shows only the case's own outline (its corners and margin stay the page's: WebGL draws opaque). */
const CASE_CLIP = "inset(10px round 22px)";

let wantedOnce: boolean | null = null;
/** Whether this visit asks for the 3D case at all (read once; the default is no, and then no extra element is drawn). */
function threeViewWantedOnce(): boolean {
  if (wantedOnce === null) wantedOnce = typeof window !== "undefined" && threeViewWanted("bomb");
  return wantedOnce;
}
