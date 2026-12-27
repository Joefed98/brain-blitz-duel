/**
 * Stampede's look (stampedeRev 1; display only, the sim is stampede.ts): the mockup Joe picked (draft PR 1005), run through
 * the camera in stampedeLayout.ts. The slab road over a neon city, gold-caped runners from behind, green men waiting on
 * their rings, lit glass gates with their numbers, saws on their slots, red walkers and the three battlemented walls. The
 * models are the mockup's own, baked into public/action/stampede/ (docs/design/looks-dec-2026/new-games-e/).
 *
 * Every man is drawn at the sim's own place for him (`stSlot`, held on the road as `stManX` holds it), every line between gates at `stCuts`, and every
 * saw and mob at `stAt` and as wide as the sim has it (CLAUDE.md rule 3). A big squad draws one man in a few.
 */
import type { RoundOutcome } from "@/lib/roundEnd/types";
import { actionCanvas, actionGlow, actionHash as h01, actionImage, actionSprite, clamp01, mix, ramp } from "./actionArt";
import { actionEndNow, type ActionEnd } from "./actionEnd";
import { actionFoot } from "./actionFoot.renderer";
import type { ArcadeFxSpec } from "./arcadeFx.renderer";
import { reducedMotion } from "./art.renderer";
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import {
  ST_CLIMB, ST_GATE, ST_HALF, ST_MAN, ST_MOB, ST_SAW, ST_WALL, stampedeGameFor, stAt, stCuts, stGateOut, stOut, stPast, stRoad, stSlot, stSplit, stWide,
  type StGate, type StRow, type StState,
} from "./stampede";
import { ST_FAR, ST_FOOT, ST_NEAR, ST_ROAD_H, ST_ROAD_W, stHorizon, stPoint, stView, type StView } from "./stampedeLayout";
import { STAMPEDE_LEVELS } from "./stampedeLevels";

const P = 256;
const FONT = "'Archivo', system-ui, sans-serif";
const CYAN = "#25d8ff";
const RED = "#ff2f4a";
const GREEN = "#3dff8f";
const GOLD = "#ffd45e";
export const STAMPEDE_BG = "#070a1c";
export const STAMPEDE_WIN_MS = 3600;
export const STAMPEDE_LOSS_MS = 3200;
/** The most runners drawn (a bigger squad stands for itself: its number is over it). */
const DRAWN = 260;
/** The sheet of people: seven cells, feet on one line. */
const CELL_W = 112;
const CELL_H = 144;
/** A baked man is 2.9 units tall by the cell, his feet this far up it. */
const MAN_U = 2.9;
const MAN_FEET = 0.14;
const WIN = 4;
const WAIT = 5;
const BOT = 6;

export interface StLookView {
  /** This is the round being played: its finish plays (a still or the reveal shows the end as it was). */
  live?: boolean;
}

type Ctx = CanvasRenderingContext2D;
export const stampedeOutcome = (s: Readonly<StState>): RoundOutcome => (s.ended === 1 ? { result: "win" } : { result: "loss", cause: s.ended === 4 ? "clock" : "crash" });

function say(ctx: Ctx, words: string, x: number, y: number, size: number, colour = "#ffffff", align: CanvasTextAlign = "center", weight = 850): void {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(4,6,20,0.72)";
  ctx.fillText(words, x + size * 0.03, y + size * 0.07);
  ctx.fillStyle = colour;
  ctx.fillText(words, x, y + size * 0.03);
}

/** One of the sheet's people standing with his feet at a screen point, `u` px a unit. */
function person(ctx: Ctx, sheet: CanvasImageSource | null, cell: number, x: number, y: number, u: number, rot = 0): void {
  const h = MAN_U * u * 0.93;
  const w = (h * CELL_W) / CELL_H;
  if (!sheet) {
    ctx.fillStyle = cell === WAIT ? GREEN : cell === BOT ? RED : "#eba40a";
    ctx.beginPath();
    ctx.ellipse(x, y - h * 0.4, w * 0.22, h * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (rot) {
    ctx.save();
    ctx.translate(x, y - h * 0.4);
    ctx.rotate(rot);
    ctx.drawImage(sheet, cell * CELL_W, 0, CELL_W, CELL_H, -w / 2, -h * (0.6 - MAN_FEET), w, h);
    ctx.restore();
    return;
  }
  ctx.drawImage(sheet, cell * CELL_W, 0, CELL_W, CELL_H, x - w / 2, y - h * (1 - MAN_FEET), w, h);
}

/* ================================ The road ================================= */

function backdrop(ctx: Ctx, v: StView, loss: number): void {
  ctx.fillStyle = STAMPEDE_BG;
  ctx.fillRect(0, 0, v.W, v.H + 200);
  const w = Math.max(v.W, 390 * v.k) * 1.12;
  const x = (v.W - w) / 2 - v.pan * 1.6 * v.k;
  const h = (w * 720) / 780;
  const y = Math.min(0, v.cy - 424 * v.k) * 0.5;
  for (const [name, a] of [["stampede/sky", 1], ["stampede/sky-loss", loss]] as const) {
    const sky = a > 0 ? actionImage(name) : null;
    if (!sky) continue;
    ctx.globalAlpha = a;
    ctx.drawImage(sky, x, y, w, h);
  }
  ctx.globalAlpha = 1;
}

function road(ctx: Ctx, v: StView, z: number): void {
  const plate = actionImage("stampede/road");
  const hy = stHorizon(v);
  // The ground slides under a camera that moves across: a shear about the horizon.
  const shear = -((v.pan * 14.587) / (ST_FOOT + 413.8));
  ctx.save();
  const footRow = ST_ROAD_H / 2 + ST_FOOT;
  if (plate) {
    ctx.transform(1, 0, shear, 1, -shear * hy, 0);
    ctx.drawImage(plate, v.W / 2 - (ST_ROAD_W / 2) * v.k, v.oy - footRow * v.k, ST_ROAD_W * v.k, ST_ROAD_H * v.k);
  } else {
    const a = stPoint(v, -15.7, ST_FAR);
    const b = stPoint(v, 15.7, ST_FAR);
    const c = stPoint(v, 15.7, ST_NEAR - 8);
    const d = stPoint(v, -15.7, ST_NEAR - 8);
    ctx.fillStyle = "#1c2450";
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.lineTo(d.x, d.y);
    ctx.fill();
  }
  ctx.restore();
  // The slabs: their seams run at us, and every other one is a shade darker.
  const slab = 8;
  const first = Math.floor((z - 30) / slab);
  for (let j = Math.floor((z + ST_FAR - 16) / slab); j >= first; j--) {
    const y0 = j * slab - z;
    const near = stPoint(v, -15.6, Math.max(-30, y0));
    const far = stPoint(v, -15.6, Math.min(ST_FAR + 14, y0 + slab));
    const fog = clamp01(1.15 - y0 / ST_FAR);
    if (near.y < 0 && far.y < 0) continue;
    for (let i = (j & 1) as number; i < 4; i += 2) {
      const x0 = -15.7 + i * 7.85;
      const a = stPoint(v, x0, Math.max(-30, y0));
      const b = stPoint(v, x0, y0 + slab);
      ctx.fillStyle = `rgba(6,9,30,${0.2 * fog})`;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(a.x + 7.85 * a.u, a.y);
      ctx.lineTo(b.x + 7.85 * b.u, b.y);
      ctx.lineTo(b.x, b.y);
      ctx.fill();
    }
    const seam = Math.max(0.6, near.u * 0.09);
    ctx.fillStyle = `rgba(3,5,18,${0.85 * fog})`;
    ctx.fillRect(near.x, near.y - seam / 2, 31.2 * near.u, seam);
    ctx.fillStyle = `rgba(120,150,235,${0.22 * fog})`;
    ctx.fillRect(near.x, near.y + seam / 2, 31.2 * near.u, Math.max(0.5, seam * 0.35));
    // The dash down the middle.
    const d0 = stPoint(v, 0, y0 + 2.4);
    const d1 = stPoint(v, 0, y0 + 5.6);
    ctx.fillStyle = `rgba(178,190,255,${0.95 * fog})`;
    ctx.beginPath();
    ctx.moveTo(d0.x - 0.12 * d0.u, d0.y);
    ctx.lineTo(d0.x + 0.12 * d0.u, d0.y);
    ctx.lineTo(d1.x + 0.12 * d1.u, d1.y);
    ctx.lineTo(d1.x - 0.12 * d1.u, d1.y);
    ctx.fill();
  }
  // The seams that run away from us.
  ctx.strokeStyle = "rgba(3,5,18,0.7)";
  ctx.lineWidth = Math.max(1, 1.4 * v.k);
  ctx.beginPath();
  for (const x of [-7.85, 7.85]) {
    const a = stPoint(v, x, -30);
    const b = stPoint(v, x, ST_FAR);
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  }
  ctx.stroke();
  // The posts outside the rails.
  const post = actionImage("stampede/post");
  if (post)
    for (let j = Math.floor((z + ST_FAR) / 16); j * 16 - z > ST_NEAR; j--)
      for (const side of [-1, 1]) {
        const at = stPoint(v, side * 17.6, j * 16 - z);
        const h = 7 * at.u;
        ctx.drawImage(post, at.x - h / 8, at.y - h * 0.62, h / 4, h);
        actionGlow(ctx, at.x, at.y - h * 0.5, at.u * 1.6, "#35c8ff", 0.5);
      }
}

/* ================================ What stands on it ================================= */

const goodGate = (g: StGate): boolean => g.k === "+" || g.k === "x";
export const stGateWords = (g: StGate): string => (g.k === "x" ? "×" : g.k === "/" ? "÷" : g.k === "-" ? "−" : "+") + g.v;

/** A row of gates across the road: lit glass between posts, its number on it; `split` says how many would run through each. */
function gates(ctx: Ctx, v: StView, row: StRow, cuts: readonly number[], y: number, split: readonly number[] | null, passed: number): void {
  const edges = [-ST_HALF, ...cuts.map((c) => c / P), ST_HALF].map((x) => x / 10);
  const base = stPoint(v, 0, y);
  const top = stPoint(v, 0, y, 6.4);
  const fade = clamp01((ST_FAR - y) / 30) * (1 - passed);
  if (fade <= 0) return;
  const u = base.u;
  const h = base.y - top.y;
  ctx.save();
  ctx.globalAlpha = fade;
  row.gates!.forEach((g, i) => {
    const good = goodGate(g);
    const c = good ? CYAN : RED;
    const rgb = good ? "37,216,255" : "255,47,74";
    const x0 = base.x + (edges[i]! - v.pan) * u - (0 - v.pan) * u;
    const x1 = base.x + edges[i + 1]! * u;
    const w = x1 - x0;
    if (w < 1) return;
    const glass = ctx.createLinearGradient(0, top.y, 0, base.y);
    glass.addColorStop(0, `rgba(${rgb},0.78)`);
    glass.addColorStop(0.55, `rgba(${rgb},0.42)`);
    glass.addColorStop(1, `rgba(${rgb},0.62)`);
    ctx.fillStyle = good ? "rgba(6,52,92,0.55)" : "rgba(96,8,26,0.55)";
    ctx.fillRect(x0, top.y, w, h);
    ctx.fillStyle = glass;
    ctx.fillRect(x0, top.y, w, h);
    // The bar along its top, and its light on the road.
    ctx.fillStyle = good ? "#dffaff" : "#ffdfe2";
    ctx.fillRect(x0, top.y - 0.28 * u, w, 0.5 * u);
    ctx.fillStyle = `rgba(${rgb},0.28)`;
    const near = stPoint(v, 0, Math.max(ST_NEAR, y - 3));
    ctx.beginPath();
    ctx.moveTo(x0, base.y);
    ctx.lineTo(x1, base.y);
    ctx.lineTo(near.x + edges[i + 1]! * near.u, near.y);
    ctx.lineTo(near.x + edges[i]! * near.u, near.y);
    ctx.fill();
    actionGlow(ctx, (x0 + x1) / 2, top.y, Math.min(w * 0.6, h * 2.2), c, 0.28 * fade);
  });
  // The posts, the lines between the gates among them.
  edges.forEach((e, i) => {
    const x = base.x + e * u;
    const w = 0.5 * u;
    ctx.fillStyle = "#57659a";
    ctx.fillRect(x - w / 2, top.y - 0.35 * u, w, h + 0.35 * u);
    ctx.fillStyle = "#cfe3ff";
    const inner = i === 0 || i === edges.length - 1 ? 0 : 0.09 * u;
    ctx.fillRect(x - Math.max(0.5, inner) / 2, top.y, Math.max(1, inner), h);
  });
  row.gates!.forEach((g, i) => {
    const x0 = Math.max(4, base.x + edges[i]! * u);
    const x1 = Math.min(v.W - 4, base.x + edges[i + 1]! * u);
    const words = stGateWords(g);
    const count = split && y < 75 ? split[i]! : null;
    const size = Math.min(h * (count === null ? 0.86 : 0.66), ((x1 - x0) / words.length) * 1.35);
    if (size > 6) say(ctx, words, (x0 + x1) / 2, top.y + h * (count === null ? 0.52 : 0.36), size);
    if (count !== null && x1 - x0 > 26) {
      const small = Math.max(11, h * 0.24);
      say(ctx, `${count}`, (x0 + x1) / 2, top.y + h * 0.82, small, "#e9fbff", "center", 800);
    }
  });
  ctx.restore();
}

function saw(ctx: Ctx, v: StView, row: StRow, x: number, y: number, tick: number): void {
  const base = stPoint(v, x, y);
  const r = (row.w / 20) * base.u;
  const l = stPoint(v, -ST_HALF / 10, y);
  const w = 30 * base.u;
  ctx.fillStyle = "#05070d";
  ctx.fillRect(l.x, l.y - 0.3 * base.u, w, 0.5 * base.u);
  ctx.fillStyle = "#ff4a34";
  ctx.fillRect(l.x, l.y - 0.34 * base.u, w, Math.max(1, 0.12 * base.u));
  ctx.fillRect(l.x, l.y + 0.14 * base.u, w, Math.max(1, 0.12 * base.u));
  actionGlow(ctx, base.x, base.y, r * 1.5, "#ff5a2a", 0.4);
  const blade = actionImage("stampede/saw");
  const cy = base.y - r * 0.52;
  ctx.save();
  ctx.beginPath();
  ctx.rect(base.x - r * 1.2, cy - r * 1.2, r * 2.4, base.y - cy + r * 1.2);
  ctx.clip();
  // The baked blade fills 200 of its 216 parts, so it is as wide as the sim's saw.
  if (blade) actionSprite(ctx, blade, base.x, cy, r * 2.16, reducedMotion() ? 0 : tick * 0.21);
  else {
    ctx.fillStyle = "#c7cfe6";
    ctx.beginPath();
    ctx.arc(base.x, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function mob(ctx: Ctx, v: StView, row: StRow, x: number, y: number, tick: number, sheet: HTMLImageElement | null): void {
  const n = Math.min(44, row.v);
  // Every walker stands inside the width the sim gives the mob (a walker is 1.3 units across).
  const wide = row.w / 20 - 0.65;
  const men = Array.from({ length: n }, (_, k) => {
    const r = Math.sqrt((k + 0.5) / n);
    const a = k * 2.4;
    return { x: x + Math.cos(a) * r * wide, y: y + Math.sin(a) * r * wide * 0.8, k };
  }).sort((a, b) => b.y - a.y);
  const at = stPoint(v, x, y);
  actionGlow(ctx, at.x, at.y, (row.w / 20) * at.u * 1.5, RED, 0.35);
  for (const m of men) {
    const p = stPoint(v, m.x, m.y);
    person(ctx, sheet, BOT, p.x, p.y - Math.abs(Math.sin(tick * 0.2 + m.k)) * 0.12 * p.u, p.u * 0.92);
  }
  const words = stPoint(v, x, y, 4);
  say(ctx, String(row.v), words.x, words.y, Math.max(11, 1.7 * words.u), "#ffb3bb");
}

function wall(ctx: Ctx, v: StView, row: StRow, y: number, sink: number, o: { number: string; colour: string; alpha: number } | null): void {
  const base = stPoint(v, 0, y);
  const u = base.u;
  const h = 12 * u * 0.855;
  const img = actionImage("stampede/wall");
  const down = sink * h * 1.2;
  ctx.save();
  if (sink > 0) {
    ctx.beginPath();
    ctx.rect(0, -999, v.W, base.y + 999);
    ctx.clip();
  }
  // The baked wall: 34 units across its 1020, its foot on row 443 and its lip on row 96.
  const kx = (34 * u) / 1020;
  const ky = h / 347;
  if (img) ctx.drawImage(img, base.x - 17 * u, base.y - 443 * ky + down, 1020 * kx, 480 * ky);
  else {
    ctx.fillStyle = "#4a5688";
    ctx.fillRect(base.x - 17 * u, base.y - h + down, 34 * u, h);
  }
  const lip = base.y - h + down;
  actionGlow(ctx, base.x, lip + 0.4 * u, 9 * u, "#35c8ff", 0.16);
  if (o && o.alpha > 0) {
    ctx.globalAlpha = o.alpha;
    say(ctx, o.number, base.x, base.y - h * 0.5 + down, Math.min(64 * v.k, h * 0.42), o.colour);
  }
  ctx.restore();
}

/* ================================ The squad ================================= */

interface Man {
  x: number;
  y: number;
  z: number;
  k: number;
  cell: number;
}

/** The drawn men's places for a squad of `n` at fan step `f`, furthest first (1/256 px): worked out once, not every frame. */
let slots: { key: string; k: number[]; x: number[]; y: number[] } | null = null;
function slotsOf(n: number, f: number): NonNullable<typeof slots> {
  const key = `${n}|${f}`;
  if (slots?.key === key) return slots;
  const drawn = Math.min(DRAWN, n);
  const men = Array.from({ length: drawn }, (_, i) => {
    const k = drawn === n ? i : Math.floor((i * n) / drawn);
    return { k, ...stSlot(k, n, f) };
  }).sort((a, b) => b.y - a.y);
  slots = { key, k: men.map((m) => m.k), x: men.map((m) => m.x), y: men.map((m) => m.y) };
  return slots;
}

function runners(s: StState): Man[] {
  const at = slotsOf(s.n, s.f);
  // The sim's own rule for a man at the road's edge (stManX): nobody leaves it.
  const edge = ST_HALF * P;
  return at.k.map((k, i) => ({ x: Math.max(-edge, Math.min(edge, s.x + at.x[i]!)) / P / 10, y: at.y[i]! / P / 10, z: 0, k, cell: (k * 7 + (s.tick >> 2)) & 3 }));
}

/** Where man `i` of `n` stands on the pile against a wall `up` units high (the mockup's two: a tall one over, a low one short). */
function pileOf(count: number, over: boolean): { x: number; y: number; z: number }[] {
  const out: { x: number; y: number; z: number }[] = [];
  const top = over ? 13 : 6;
  // The mockup's pile, made as wide as the men there are.
  const wide = over ? 14 : 15;
  for (let h = 0; h < top && out.length < count; h++) {
    const w = Math.max(over ? 3 : 4, Math.floor(wide - h * (over ? 0.8 : 1.5)));
    const deep = Math.max(1, 3 - Math.floor(h / 3));
    for (let d = deep - 1; d >= 0 && out.length < count; d--)
      for (let i = 0; i < w && out.length < count; i++) out.push({ x: (i - (w - 1) / 2) * 1.02 + (h01(out.length, 3) - 0.5) * 0.4, y: -1.1 - d * 1.05 - h01(out.length, 4) * 0.3, z: h * (over ? 0.98 : 1) + h01(out.length, 5) * 0.12 });
  }
  return out;
}

/** The squad throwing itself at a wall: `t` 0 to 1, from the road into the pile. */
function piled(s: StState, t: number, over: boolean): Man[] {
  const men = runners(s).slice(0, over ? 230 : 150);
  const spots = pileOf(men.length, over);
  const cx = (s.x / P / 10) * 0.6;
  // The nearest to the wall go in at the foot, the rest climb over them.
  const order = [...men].sort((a, b) => b.y - a.y || a.k - b.k);
  return order.map((m, i) => {
    const spot = spots[Math.min(i, spots.length - 1)]!;
    const p = ramp(0, 1, clamp01(t * 1.7 - (i / order.length) * 0.7));
    return { x: mix(m.x, cx + spot.x, p), y: mix(m.y, spot.y, p), z: mix(0, spot.z, p) + Math.sin(p * Math.PI) * 1.1, k: m.k, cell: m.cell };
  });
}

/** The squad's own copy of the sheet, lit gold as they run (the green and red people keep the baked one). */
let lit: { from: HTMLImageElement; canvas: HTMLCanvasElement } | null = null;
function litSheet(sheet: HTMLImageElement): CanvasImageSource {
  if (lit?.from === sheet) return lit.canvas;
  const made = actionCanvas(sheet.naturalWidth, sheet.naturalHeight);
  if (!made) return sheet;
  made.ctx.drawImage(sheet, 0, 0);
  made.ctx.globalCompositeOperation = "lighter";
  made.ctx.globalAlpha = 0.32;
  made.ctx.drawImage(sheet, 0, 0);
  made.ctx.globalCompositeOperation = "source-atop";
  made.ctx.globalAlpha = 0.3;
  made.ctx.fillStyle = "#ff9a0a";
  made.ctx.fillRect(0, 0, sheet.naturalWidth, sheet.naturalHeight);
  lit = { from: sheet, canvas: made.canvas };
  return made.canvas;
}

function drawMen(ctx: Ctx, v: StView, men: readonly Man[], tick: number, baked: HTMLImageElement | null): void {
  const sheet = baked && litSheet(baked);
  const still = reducedMotion();
  for (const m of [...men].sort((a, b) => b.y - a.y || a.z - b.z)) {
    const p = stPoint(v, m.x, m.y, m.z + (still ? 0 : 0.1 * Math.abs(Math.sin(tick * 0.26 + m.k * 1.7))));
    person(ctx, sheet, m.cell, p.x, p.y, p.u, (h01(m.k, 2) - 0.5) * 0.22);
  }
}

function pill(ctx: Ctx, x: number, y: number, words: string, k: number, arrow: string | null = null): void {
  ctx.font = `850 ${20 * k}px ${FONT}`;
  const w = ctx.measureText(words).width + 24 * k;
  ctx.font = `800 ${15 * k}px ${FONT}`;
  const more = arrow ? ctx.measureText(arrow).width + 12 * k : 0;
  const h = 30 * k;
  const left = x - (w + more) / 2;
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.beginPath();
  ctx.roundRect(left, y - h / 2 + 3 * k, w + more, h, h / 2);
  ctx.fill();
  if (arrow) {
    ctx.fillStyle = "rgba(7,10,28,0.92)";
    ctx.beginPath();
    ctx.roundRect(left, y - h / 2, w + more, h, h / 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(arrow, left + w + 2 * k, y + 1);
  }
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.roundRect(left, y - h / 2, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = "#1a1204";
  ctx.font = `850 ${20 * k}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(words, left + w / 2, y + 1);
}

/* ================================ The picture ================================= */

/** The air going past at the road's edges as they run. */
function rush(ctx: Ctx, v: StView, tick: number): void {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.strokeStyle = "#cfe0ff";
  ctx.lineWidth = 1.3 * v.k;
  ctx.lineCap = "round";
  for (let i = 0; i < 10; i++) {
    const p = (tick / (26 + 10 * h01(i, 61)) + h01(i, 62)) % 1;
    const side = i & 1 ? 1 : -1;
    const y = mix(0.56, 1.02, p) * v.H;
    const x = v.W / 2 + side * v.W * mix(0.4, 0.5, h01(i, 63)) * mix(0.9, 1.05, p);
    ctx.globalAlpha = 0.5 * Math.sin(p * Math.PI);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + side * 7 * v.k, y + mix(14, 34, p) * v.k);
    ctx.stroke();
  }
  ctx.restore();
}

function dots(ctx: Ctx, v: StView, walls: number): void {
  for (let i = 0; i < 3; i++) {
    const x = v.W - (18 + (2 - i) * 12) * v.k;
    ctx.fillStyle = i < walls ? GOLD : "rgba(150,160,210,0.45)";
    ctx.beginPath();
    ctx.arc(x, 21 * v.k, 3.6 * v.k, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paint(ctx: Ctx, s: StState, size: CanvasSize, end: ActionEnd | null, foot: boolean): void {
  const L = STAMPEDE_LEVELS[s.level];
  const rows = stRoad(s.seed, s.level).rows;
  const v = stView(size.width, size.height, s.x / P / 10);
  const win = s.ended === 1;
  const t = end ? end.t : 0;
  const lost = s.ended > 1;
  const red = lost ? (end ? ramp(0.1, 1, t) : 1) : 0;
  const sheet = actionImage("stampede/crew");
  const z = s.z / P / 10;
  backdrop(ctx, v, red);
  road(ctx, v, z);
  // The wall being climbed, or that ended the run, stands at the squad's feet.
  const at = s.climb > 0 || s.ended === 1 || s.ended === 2 ? s.ri - 1 : -1;
  const climb = at >= 0 ? (s.ended ? (end ? clamp01(t / 1.5) : 1) : s.climb / ST_CLIMB) : 0;
  const cuts = new Map<number, number[]>();
  // The next row of gates, when no wall stands before it (only one in five would reach it).
  const ahead = rows.findIndex((r, i) => i >= s.ri && (r.t === ST_GATE || r.t === ST_WALL));
  const nextGate = ahead >= 0 && rows[ahead]!.t === ST_GATE ? ahead : -1;
  let out: number | null = null;
  for (let i = rows.length - 1; i >= 0; i--) {
    const row = rows[i]!;
    const y = row.z / P / 10 - z;
    if (y > ST_FAR || y < ST_NEAR || i === at) continue;
    if (row.t === ST_GATE) {
      const c = stCuts(row, s.tick);
      cuts.set(i, c);
      // What would go through, for the row the squad meets next.
      const split = L.help && i === nextGate && !s.ended && !s.climb ? stSplit(s.n, s.x, s.f, c) : null;
      if (split && L.help === 2) out = y < 60 ? stOut(row.gates!, split) : null;
      if (y > 0) gates(ctx, v, row, c, y, split, 0);
    } else if (y < 0) continue;
    else if (row.t === ST_MAN) {
      const p = stPoint(v, row.x / 10, y);
      ctx.strokeStyle = GREEN;
      ctx.lineWidth = Math.max(1, 0.15 * p.u);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 0.95 * p.u, 0.52 * p.u, 0, 0, Math.PI * 2);
      ctx.stroke();
      actionGlow(ctx, p.x, p.y, 1.9 * p.u, GREEN, 0.35);
      person(ctx, sheet, WAIT, p.x, p.y, p.u);
      if (row.v > 1 && y < 40) say(ctx, `+${row.v}`, p.x, p.y - 2.9 * p.u, Math.max(10, 0.95 * p.u), "#c8ffdf", "center", 800);
    } else if (row.t === ST_SAW) saw(ctx, v, row, stAt(row, s.tick) / P / 10, y, s.tick);
    else if (row.t === ST_MOB) mob(ctx, v, row, stAt(row, s.tick) / P / 10, y, s.tick, sheet);
    else if (row.t === ST_WALL) wall(ctx, v, row, y, 0, { number: String(row.v), colour: "#ffffff", alpha: 1 });
  }
  const cx = s.x / P / 10;
  const squad = stPoint(v, cx, 0);
  if (at >= 0) {
    const row = rows[at]!;
    // A wall that was beaten goes down under them as they run on.
    const sink = s.ended ? 0 : ramp(0.78, 1, climb);
    wall(ctx, v, row, 0.4, sink, { number: String(row.v), colour: lost ? "#ff8a96" : "#ffffff", alpha: lost ? 1 : 1 - ramp(0.2, 0.5, climb) });
    const over = !lost;
    if (climb < 0.82 || s.ended) {
      drawMen(ctx, v, piled(s, s.ended ? climb : climb / 0.75, over), s.tick + t * 60, sheet);
      if (win && climb >= 0.6)
        // The first ones over stand along the top.
        for (let i = 0; i < 7; i++) {
          const up = ramp(0.6 + i * 0.05, 0.7 + i * 0.05, climb);
          if (up <= 0) continue;
          const p = stPoint(v, cx * 0.6 + (i - 3) * 2.4, 1.8, 13 * up);
          person(ctx, sheet, WIN, p.x, p.y, p.u * 1.12);
        }
    } else drawMen(ctx, v, runners({ ...s, n: stPast(s.n) }), s.tick, sheet);
  } else if (s.n > 0) {
    actionGlow(ctx, squad.x, squad.y, 9 * squad.u, "#ffb52e", 0.34);
    drawMen(ctx, v, runners(s), s.tick, sheet);
    actionGlow(ctx, squad.x, squad.y - 0.8 * squad.u, 5.5 * squad.u, "#ffb52e", 0.3);
    if (!reducedMotion()) rush(ctx, v, s.tick);
  }
  // A gate's glass bursts over them as they go through it.
  const g = s.gate;
  if (g && s.tick - g.tick < 12 && !s.ended) {
    const p = (s.tick - g.tick) / 12;
    gates(ctx, v, rows[g.row]!, cuts.get(g.row) ?? stCuts(rows[g.row]!, g.tick), 0.2 - p * 1.4, null, 0.55 + 0.45 * p);
  }
  if (foot) return;
  // The words: how many you are, and what the last gate made of you.
  if (!s.ended && s.climb === 0) {
    const top = stPoint(v, cx, stWide(s.n, s.f) * 0.05, 3.6);
    const half = 30 * v.k;
    pill(ctx, Math.max(half + 6, Math.min(v.W - half - 6, top.x)), top.y - 12 * v.k, String(s.n), v.k, out === null ? null : `→ ${out}`);
    if (g && s.tick - g.tick < 46) {
      const p = (s.tick - g.tick) / 46;
      const diff = g.out - g.was;
      const words = g.pay >= 100 ? "Perfect split" : `${diff < 0 ? "−" : "+"}${Math.abs(diff)}`;
      ctx.globalAlpha = 1 - ramp(0.65, 1, p);
      say(ctx, words, v.W / 2, v.oy - (156 + 26 * p) * v.k, (g.pay >= 100 ? 24 : 26) * v.k, g.pay >= 100 ? GOLD : diff < 0 ? "#ff9aa5" : "#ffffff");
      ctx.globalAlpha = 1;
    }
    if (s.lostAt >= 0 && s.tick - s.lostAt < 40) {
      const p = (s.tick - s.lostAt) / 40;
      ctx.globalAlpha = 1 - p;
      say(ctx, `−${s.lost}`, squad.x, squad.y - (70 + 30 * p) * v.k, 26 * v.k, "#ff9aa5");
      ctx.globalAlpha = 0.35 * (1 - p);
      ctx.fillStyle = "#ff1a30";
      ctx.fillRect(0, 0, v.W, v.H);
      ctx.globalAlpha = 1;
    }
  }
  if (win) finishWin(ctx, v, end ? t : 3.4);
  if (lost) finishLoss(ctx, v, s, end ? t : 3);
  if (!s.ended) {
    const next = rows.slice(s.ri).find((r) => r.t === ST_WALL);
    if (next) {
      const words = `Wall ${s.walls + (s.climb ? 0 : 1)} needs ${s.climb ? rows[at]!.v : next.v}`;
      // On its own dark plate: on a short phone the far gates come up behind it.
      ctx.font = `800 ${15 * v.k}px ${FONT}`;
      const w = ctx.measureText(words).width + 26 * v.k;
      ctx.fillStyle = "rgba(7,10,28,0.72)";
      ctx.beginPath();
      ctx.roundRect(v.W / 2 - w / 2, 8 * v.k, w, 26 * v.k, 13 * v.k);
      ctx.fill();
      say(ctx, words, v.W / 2, 21 * v.k, 15 * v.k, "#ffffff", "center", 800);
    }
  }
  dots(ctx, v, s.walls);
}

function streaks(ctx: Ctx, x: number, y: number, n: number, from: number, to: number, colour: string, p: number, seed: number, width: number): void {
  if (p <= 0 || p >= 1) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = 1 - p * p;
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = h01(i, seed) * Math.PI * 2;
    const r = mix(from, to * (0.55 + 0.45 * h01(i, seed + 1)), 1 - (1 - p) * (1 - p));
    const l = (to - from) * 0.12 * (0.5 + h01(i, seed + 2));
    ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    ctx.lineTo(x + Math.cos(a) * (r + l), y + Math.sin(a) * (r + l));
  }
  ctx.stroke();
  ctx.restore();
}

function finishWin(ctx: Ctx, v: StView, t: number): void {
  const x = v.W / 2;
  const y = v.oy - 250 * v.k;
  const on = ramp(1.1, 1.5, t);
  if (on <= 0) return;
  actionGlow(ctx, x, y, 330 * v.k, "#ffb52e", 0.42 * on);
  const ring = clamp01((t - 1.1) / 1.1);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.strokeStyle = "#fff2cf";
  ctx.globalAlpha = 0.9 - 0.55 * ring;
  ctx.lineWidth = 2.6 * v.k;
  ctx.beginPath();
  ctx.arc(x, y, mix(40, 158, 1 - (1 - ring) * (1 - ring)) * v.k, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  for (const [i, dx, dy, c, r] of [[0, 0, 0, "#fff2cf", 300], [1, -118, -100, "#ff4fc4", 110], [2, 122, -122, CYAN, 120], [3, 6, -146, GOLD, 96], [4, -60, 30, "#ffe6a0", 200]] as const) {
    const start = 1.1 + i * 0.32;
    // A second burst of each, so the sky is alight to the end.
    for (const again of [0, 1.35]) {
      const p = (t - start - again) / 1.1;
      streaks(ctx, x + dx * v.k, y + dy * v.k, i ? 40 : 90, 12 * v.k, r * v.k, c, p, i * 7 + (again ? 50 : 0), 1.8 * v.k);
      if (p > 0 && p < 1) actionGlow(ctx, x + dx * v.k, y + dy * v.k, r * 0.6 * v.k, c, 0.5 * (1 - p));
    }
  }
}

function finishLoss(ctx: Ctx, v: StView, s: StState, t: number): void {
  const a = ramp(0.2, 1.2, t);
  actionGlow(ctx, v.W / 2, v.oy - 60 * v.k, 270 * v.k, RED, 0.3 * a);
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.globalAlpha = 0.4 * a;
  ctx.fillStyle = "#ff8f96";
  ctx.fillRect(0, 0, v.W, v.H + 200);
  ctx.restore();
  for (let k = 0; k < 7; k++) {
    const p = clamp01((t - 0.5 - k * 0.12) / 2.4);
    if (p <= 0) continue;
    actionGlow(ctx, v.W / 2 + (h01(k, 1) - 0.5) * 240 * v.k, v.oy + (30 - p * 90 + h01(k, 2) * 50) * v.k, (30 + 46 * p) * v.k, "#8a7888", 0.2 * (1 - p * 0.6), 1.5);
  }
  if (a > 0) {
    ctx.globalAlpha = a;
    pill(ctx, v.W / 2, Math.min(v.H - 40 * v.k, v.oy + 140 * v.k), String(s.n), v.k);
    ctx.globalAlpha = 1;
  }
}

export function drawStampede(ctx: Ctx, state: StState, size: CanvasSize, view: StLookView = {}): void {
  const outcome = state.ended ? stampedeOutcome(state) : null;
  const end = view.live ? actionEndNow("stampede", `${state.seed}:${state.endTick}`, outcome, outcome?.result === "win" ? STAMPEDE_WIN_MS : STAMPEDE_LOSS_MS) : null;
  paint(ctx, state, size, end, false);
  // The road runs on under the play area to the screen's edge, where a phone keeps its home bar.
  actionFoot(ctx, size.width, size.height, (c) => paint(c, state, size, end, true));
}

/** What the phone plays: the server's game with its picture. */
export function stampedeArtGame(level: string | null | undefined, rev: number | undefined, view: StLookView): ArcadeGame<StState, ArcadeInputEvent | null> {
  return { ...stampedeGameFor(level, rev), draw: (ctx, state, size) => drawStampede(ctx, state, size, view) };
}

/** A gate alone made of the squad (tiles and stills). */
export const stGateAlone = (g: StGate, n: number): number => stGateOut(g, n);

/** The shared success layer's events (the replay's moments read them); the art draws its own words. */
export const STAMPEDE_FX: ArcadeFxSpec<StState> = {
  game: "stampede",
  world: "space",
  width: 390,
  height: 792,
  fit: "world",
  shake: false,
  events: [
    { kind: "pop", count: (s) => (s.gate && s.gate.pay >= 100 ? s.passed : 0), label: () => "PERFECT SPLIT!" },
    { kind: "streak", count: (s) => s.walls ?? 0, label: (s) => `WALL ${s.walls ?? 0} DOWN!`, neon: true },
    { kind: "final", count: (s) => (s.ended === 1 ? 1 : 0), label: () => "OVER THE LAST WALL!" },
  ],
  misses: [{ count: (s) => (s.lostAt >= 0 ? s.traps - s.clean : 0), at: () => null }],
};
