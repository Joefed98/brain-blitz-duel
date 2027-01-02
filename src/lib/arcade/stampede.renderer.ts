import { slowPaint } from "./slowFrames";
/**
 * Stampede's look (stampedeRev 1; display only, the sim is stampede.ts): the mockup Joe picked (draft PR 1005), run through
 * the camera in stampedeLayout.ts and set in its own place (Joe, 27 Dec 2026): a sunlit canyon in sand and terracotta. A worn
 * road between banded buttes, gold-caped runners from behind, green men waiting on their rings, lit glass gates with their
 * numbers and limits, saws on their slots, red-eyed walkers and three terracotta forts. Baked into public/action/stampede/
 * (docs/design/looks-dec-2026/new-games-e/).
 *
 * Every man is drawn at the sim's own place for him (`stSlot`, held on the road as `stManX` holds it), every line between gates at `stCuts`, and every
 * saw and mob at `stAt` and as wide as the sim has it (CLAUDE.md rule 3). A big squad draws one man in a few.
 *
 * What a player steers by is kept clear of the crowd (30 Dec 2026): the counts stand over the next gates, the line between them
 * runs down the road under the squad, and a saw or mob marks the lane it will be in as the squad gets there.
 */
import type { RoundOutcome } from "@/lib/roundEnd/types";
import { actionCanvas, actionGlow, actionHash as h01, actionImage, actionSprite, clamp01, mix, ramp } from "./actionArt";
import { actionEndNow, type ActionEnd } from "./actionEnd";
import { actionFoot } from "./actionFoot.renderer";
import type { ArcadeFxSpec } from "./arcadeFx.renderer";
import { reducedMotion } from "./art.renderer";
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import {
  ST_CLIMB, ST_FAN, ST_FULL_AT, ST_GATE, ST_HALF, ST_MAN, ST_MOB, ST_SAW, ST_WALL, stampedeGameFor, stManX, stAt, stCuts, stGateOut, stOut, stPack, stPast, stRoad, stSlot, stSplit, stWide,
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
/** Ticks a gate's words have to themselves before a clean pass right behind it is said. */
const ST_GATE_WORD = 36;
export const STAMPEDE_BG = "#7a4a2e";
/** The dark a word or a plate stands on here: burnt umber, never black. */
const UMBER = "rgba(44,18,8,0.9)";
const SUN = "#ffd9a0";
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

// Perspective changes the label size on every tick. Keep one font per weight
// and project the text with the gate instead of parsing a new font per draw.
const LABEL_PX = 32;
function projectLabel(ctx: Ctx, x: number, y: number, size: number, weight = 850): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / LABEL_PX, size / LABEL_PX);
  ctx.font = `${weight} ${LABEL_PX}px ${FONT}`;
}

function say(ctx: Ctx, words: string, x: number, y: number, size: number, colour = "#ffffff", align: CanvasTextAlign = "center", weight = 850): void {
  projectLabel(ctx, x, y, size, weight);
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(36,14,6,0.78)";
  ctx.fillText(words, LABEL_PX * 0.03, LABEL_PX * 0.07);
  ctx.fillStyle = colour;
  ctx.fillText(words, 0, LABEL_PX * 0.03);
  ctx.restore();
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

/** The sun's shadows of people standing at `at`, one path: short, and away to the right. */
function shade(ctx: Ctx, at: readonly { x: number; y: number; u: number }[]): void {
  ctx.fillStyle = "rgba(38,12,2,0.34)";
  ctx.beginPath();
  for (const p of at) {
    ctx.moveTo(p.x + 1.55 * p.u, p.y);
    ctx.ellipse(p.x + 0.55 * p.u, p.y - 0.1 * p.u, p.u, 0.34 * p.u, -0.18, 0, Math.PI * 2);
  }
  ctx.fill();
}

/* ================================ The road ================================= */

/** The canyon's end: its picture's ground line (0.635 down it) sits where the drawn ground stops. */
const SKY_LINE = 0.635;
const groundEnd = (v: StView): number => stPoint(v, 0, 165).y;

function backdrop(ctx: Ctx, v: StView, loss: number): void {
  const w = Math.max(v.W, 390 * v.k) * 1.12;
  const x = (v.W - w) / 2 - v.pan * 1.6 * v.k;
  const h = (w * 720) / 780;
  const line = groundEnd(v);
  ctx.fillStyle = loss >= 1 ? "#7a1e12" : "#5aa9da";
  ctx.fillRect(0, 0, v.W, Math.max(0, line));
  ctx.fillStyle = "#d79a5f";
  ctx.fillRect(0, line, v.W, v.H + 200 - line);
  for (const [name, a] of [["stampede/sky", 1], ["stampede/sky-loss", loss]] as const) {
    const sky = a > 0 ? actionImage(name) : null;
    if (!sky) continue;
    ctx.globalAlpha = a;
    ctx.drawImage(sky, x, line - h * SKY_LINE, w, h);
  }
  ctx.globalAlpha = 1;
}

/** Dust lying over the far ground, so the road runs out into it. */
function haze(ctx: Ctx, v: StView, loss: number): void {
  const line = groundEnd(v);
  const deep = 74 * v.k;
  const g = ctx.createLinearGradient(0, line - deep * 0.35, 0, line + deep);
  const c = loss > 0.5 ? "214,104,62" : "255,224,176";
  g.addColorStop(0, `rgba(${c},0)`);
  g.addColorStop(0.28, `rgba(${c},0.72)`);
  g.addColorStop(1, `rgba(${c},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, line - deep * 0.35, v.W, deep * 1.35);
}

/** What lies on the road, going by under them: the buttes' long soft shadows from the left, and loose stones. */
function litter(ctx: Ctx, v: StView, z: number): void {
  for (let j = Math.floor((z + 110) / 30); j * 30 - z > -34; j--) {
    const y = j * 30 - z + (h01(j, 81) - 0.5) * 10;
    const deep = 7 + 7 * h01(j, 82);
    const reach = -6 + 17 * h01(j, 83);
    const fog = clamp01(1.2 - y / 110);
    for (const [grow, a] of [[1, 0.12], [0.72, 0.12]] as const) {
      const p = [[-15.7, y - deep * grow], [reach * grow - 15.7 * (1 - grow), y + 2.5 - deep * 0.3 * grow], [reach * grow - 15.7 * (1 - grow) - 2, y + 2.5 + deep * 0.45 * grow], [-15.7, y + deep * grow]].map(([x, d]) => stPoint(v, x!, Math.max(-30, d!)));
      ctx.fillStyle = `rgba(48,10,16,${a * fog})`;
      ctx.beginPath();
      p.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
      ctx.fill();
    }
  }
  for (let j = Math.floor((z + 60) / 3); j * 3 - z > -26; j--) {
    if (h01(j, 91) > 0.62) continue;
    // Off to the sides, where nobody has to read them as anything.
    const side = h01(j, 92) < 0.5 ? -1 : 1;
    const p = stPoint(v, side * (8.5 + 6.6 * h01(j, 93)), j * 3 - z);
    const r = (0.14 + 0.24 * h01(j, 94)) * p.u;
    ctx.fillStyle = "rgba(38,12,2,0.45)";
    ctx.beginPath();
    ctx.ellipse(p.x + r * 0.7, p.y + r * 0.2, r * 1.3, r * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = h01(j, 95) < 0.5 ? "#c47a4a" : "#a45a34";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, r, r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,226,180,0.6)";
    ctx.beginPath();
    ctx.ellipse(p.x - r * 0.25, p.y - r * 0.3, r * 0.5, r * 0.26, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }
}

const ROCKS = ["stampede/rock0", "stampede/rock1", "stampede/rock2", "stampede/rock3"] as const;
/** The canyon's sides: a butte every 15 units up each side, coming at us with the road, and mirrored on the right. */
function rocks(ctx: Ctx, v: StView, z: number): void {
  const step = 15;
  for (let j = Math.floor((z + ST_FAR + 12) / step); j * step - z > -6; j--)
    for (const side of [-1, 1]) {
      const n = j * 2 + (side > 0 ? 1 : 0);
      const img = actionImage(ROCKS[Math.floor(h01(n, 71) * 4) & 3]!);
      if (!img) continue;
      const y = j * step + (h01(n, 72) - 0.5) * 6 - z;
      const p = stPoint(v, side * (34 + h01(n, 73) * 7), y);
      const h = 38 * p.u * mix(0.85, 1.1, h01(n, 74));
      const w = (h * 520) / 620;
      if (p.x + w / 2 < 0 || p.x - w / 2 > v.W) continue;
      ctx.globalAlpha = clamp01((ST_FAR + 12 - y) / 34);
      ctx.save();
      ctx.translate(p.x, p.y);
      if (side > 0) ctx.scale(-1, 1);
      // Its foot is on row 508 of the picture's 620.
      ctx.drawImage(img, -w / 2, -h * 0.82, w, h);
      ctx.restore();
    }
  ctx.globalAlpha = 1;
}

function road(ctx: Ctx, v: StView, z: number, lean: boolean): void {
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
    ctx.fillStyle = "#7d3f26";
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
    if ((near.y < 0 && far.y < 0) || (lean && (far.y > v.H || near.y - far.y < 2))) continue;
    for (let i = (j & 1) as number; i < 4; i += 2) {
      const x0 = -15.7 + i * 7.85;
      const a = stPoint(v, x0, Math.max(-30, y0));
      const b = stPoint(v, x0, y0 + slab);
      ctx.fillStyle = `rgba(38,12,2,${0.17 * fog})`;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(a.x + 7.85 * a.u, a.y);
      ctx.lineTo(b.x + 7.85 * b.u, b.y);
      ctx.lineTo(b.x, b.y);
      ctx.fill();
    }
    const seam = Math.max(0.6, near.u * 0.09);
    ctx.fillStyle = `rgba(44,16,6,${0.62 * fog})`;
    ctx.fillRect(near.x, near.y - seam / 2, 31.2 * near.u, seam);
    ctx.fillStyle = `rgba(255,190,120,${0.24 * fog})`;
    ctx.fillRect(near.x, near.y + seam / 2, 31.2 * near.u, Math.max(0.5, seam * 0.35));
    // The dash down the middle.
    const d0 = stPoint(v, 0, y0 + 2.4);
    const d1 = stPoint(v, 0, y0 + 5.6);
    ctx.fillStyle = `rgba(255,226,170,${0.9 * fog})`;
    ctx.beginPath();
    ctx.moveTo(d0.x - 0.12 * d0.u, d0.y);
    ctx.lineTo(d0.x + 0.12 * d0.u, d0.y);
    ctx.lineTo(d1.x + 0.12 * d1.u, d1.y);
    ctx.lineTo(d1.x - 0.12 * d1.u, d1.y);
    ctx.fill();
  }
  // The seams that run away from us.
  ctx.strokeStyle = "rgba(44,16,6,0.4)";
  ctx.lineWidth = Math.max(1, 1.4 * v.k);
  ctx.beginPath();
  for (const x of [-7.85, 7.85]) {
    const a = stPoint(v, x, -30);
    const b = stPoint(v, x, ST_FAR);
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  }
  ctx.stroke();
}

/** The flags outside the kerbs. */
function flags(ctx: Ctx, v: StView, z: number): void {
  const post = actionImage("stampede/post");
  if (post)
    for (let j = Math.floor((z + ST_FAR) / 16); j * 16 - z > ST_NEAR; j--)
      for (const side of [-1, 1]) {
        const at = stPoint(v, side * 17.6, j * 16 - z);
        const h = 7 * at.u;
        ctx.drawImage(post, at.x - h / 8, at.y - h * 0.62, h / 4, h);
      }
}

/* ================================ What stands on it ================================= */

const goodGate = (g: StGate): boolean => g.k === "+" || g.k === "x";
export const stGateWords = (g: StGate): string => (g.k === "x" ? "×" : g.k === "/" ? "÷" : g.k === "-" ? "−" : "+") + g.v;

/** A row of gates across the road: lit glass between posts, its number on it; `split` says how many would run through each.
 * A gate with a limit always says it, and turns amber when more are heading for it than it takes. */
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
    ctx.fillStyle = good ? "rgba(6,58,104,0.72)" : "rgba(96,4,30,0.72)";
    ctx.fillRect(x0, top.y, w, h);
    ctx.fillStyle = glass;
    ctx.fillRect(x0, top.y, w, h);
    // The bar along its top, and its light on the road.
    ctx.fillStyle = good ? "#dffaff" : "#ffdfe2";
    ctx.fillRect(x0, top.y - 0.28 * u, w, 0.5 * u);
    ctx.fillStyle = `rgba(${rgb},0.3)`;
    ctx.globalCompositeOperation = "lighter";
    const near = stPoint(v, 0, Math.max(ST_NEAR, y - 3));
    ctx.beginPath();
    ctx.moveTo(x0, base.y);
    ctx.lineTo(x1, base.y);
    ctx.lineTo(near.x + edges[i + 1]! * near.u, near.y);
    ctx.lineTo(near.x + edges[i]! * near.u, near.y);
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";
    actionGlow(ctx, (x0 + x1) / 2, top.y, Math.min(w * 0.6, h * 2.2), c, 0.28 * fade);
  });
  // The posts, the lines between the gates among them.
  edges.forEach((e, i) => {
    const x = base.x + e * u;
    const w = 0.5 * u;
    ctx.fillStyle = "#c98f5a";
    ctx.fillRect(x - w / 2, top.y - 0.35 * u, w, h + 0.35 * u);
    ctx.fillStyle = "#fff0d0";
    const inner = i === 0 || i === edges.length - 1 ? 0 : 0.09 * u;
    ctx.fillRect(x - Math.max(0.5, inner) / 2, top.y, Math.max(1, inner), h);
  });
  row.gates!.forEach((g, i) => {
    const x0 = Math.max(4, base.x + edges[i]! * u);
    const x1 = Math.min(v.W - 4, base.x + edges[i + 1]! * u);
    const words = stGateWords(g);
    const count = split && y < 75 ? split[i]! : null;
    const under = count === null && g.cap ? `max ${g.cap}` : null;
    const size = Math.min(h * (under === null ? 0.86 : 0.6), ((x1 - x0) / words.length) * 1.35);
    const mid = (x0 + x1) / 2;
    if (size > 6) say(ctx, words, mid, top.y + h * (under === null ? 0.52 : 0.33), size);
    if (under !== null && x1 - x0 > 16) {
      const small = Math.min(Math.max(11, h * 0.25), (x1 - x0 - 6) / (under.length * 0.56));
      if (small < 7) return;
      const plate = under.length * small * 0.56 + small * 0.8;
      ctx.fillStyle = "rgba(20,10,8,0.78)";
      ctx.beginPath();
      ctx.roundRect(mid - Math.min(plate, x1 - x0 - 2) / 2, top.y + h * 0.8 - small * 0.68, Math.min(plate, x1 - x0 - 2), small * 1.36, small * 0.4);
      ctx.fill();
      projectLabel(ctx, mid, top.y + h * 0.8, small);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffffff";
      ctx.fillText(under, 0, LABEL_PX * 0.05);
      ctx.restore();
    }
    if (count !== null) tally(ctx, v, g, count, mid, top.y, h, x1 - x0);
  });
  ctx.restore();
}

/**
 * How many are heading for a gate, on a plate standing over it, where the crowd at its foot never covers it: gold with the limit
 * just met, orange with too many (the men over it are lost).
 */
function tally(ctx: Ctx, v: StView, g: StGate, count: number, mid: number, top: number, h: number, w: number): void {
  const over = Boolean(g.cap && count > g.cap);
  const full = Boolean(g.cap && count === g.cap);
  const words = g.cap ? `${count} of ${g.cap}` : String(count);
  const most = Math.max(w - 4, 34 * v.k);
  const size = Math.max(10, Math.min(Math.max(17 * v.k, h * 0.4), most / (words.length * 0.6 + 0.8)));
  ctx.font = `850 ${LABEL_PX}px ${FONT}`;
  const wide = (ctx.measureText(words).width / LABEL_PX + 0.8) * size;
  const x = Math.max(wide / 2 + 3, Math.min(v.W - wide / 2 - 3, mid));
  const tall = size * 1.36;
  const y = top - tall * 0.5 - 2 * v.k;
  if (full) actionGlow(ctx, x, y, wide * 0.8, GOLD, 0.6);
  ctx.fillStyle = over ? "#ff8a1a" : full ? GOLD : UMBER;
  ctx.beginPath();
  ctx.roundRect(x - wide / 2, y - tall / 2, wide, tall, size * 0.36);
  ctx.fill();
  // A foot, so the plate belongs to the gate under it.
  ctx.beginPath();
  ctx.moveTo(x - size * 0.34, y + tall / 2 - 1);
  ctx.lineTo(x + size * 0.34, y + tall / 2 - 1);
  ctx.lineTo(x, y + tall / 2 + size * 0.28);
  ctx.fill();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = over || full ? "#241006" : "#ffffff";
  projectLabel(ctx, x, y, size);
  ctx.fillText(words, 0, LABEL_PX * 0.05);
  ctx.restore();
}

/** A strip of the road between two places across and two up it (units). */
function strip(ctx: Ctx, v: StView, xa: number, xb: number, ya: number, yb: number): void {
  const a = stPoint(v, xa, ya);
  const b = stPoint(v, xb, ya);
  const c = stPoint(v, xb, yb);
  const d = stPoint(v, xa, yb);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.lineTo(c.x, c.y);
  ctx.lineTo(d.x, d.y);
  ctx.fill();
}

/** The lines between the next gates, run down the road and under the squad: where the crowd will be cut in two. */
function cutLines(ctx: Ctx, v: StView, cuts: readonly number[], y: number, a: number, from: number): void {
  if (a <= 0) return;
  for (const c of cuts) {
    const x = c / P / 10;
    ctx.fillStyle = `rgba(30,10,4,${0.55 * a})`;
    strip(ctx, v, x - 0.24, x + 0.24, from, y);
    ctx.fillStyle = `rgba(236,252,255,${0.95 * a})`;
    strip(ctx, v, x - 0.11, x + 0.11, from, y);
  }
}

/** The lane a saw or mob will be in as the squad gets there, marked on the road in front of it: hot while any of them are in it. */
function lane(ctx: Ctx, v: StView, row: StRow, y: number, x: number, hot: boolean, tick: number): void {
  const half = row.w / 20;
  const from = Math.max(-4, y - 24);
  const a = clamp01((62 - y) / 16) * (hot ? 1 : 0.72);
  if (a <= 0 || y - from < 0.5) return;
  ctx.fillStyle = `rgba(${hot ? "120,0,0" : "60,8,2"},${(hot ? 0.66 : 0.5) * a})`;
  strip(ctx, v, x - half, x + half, from, y);
  // Bars across it, walking at us from the danger.
  const run = reducedMotion() ? 0 : (tick * 0.07) % 4;
  ctx.fillStyle = `rgba(255,${hot ? "74,40" : "96,60"},${(hot ? 0.8 : 0.42) * a})`;
  for (let d = y - run; d - 1.1 > from; d -= 4) strip(ctx, v, x - half, x + half, d - 1.1, d);
  ctx.fillStyle = `rgba(255,${hot ? "236,200" : "110,80"},${a})`;
  for (const side of [-1, 1]) strip(ctx, v, x + side * half - 0.13, x + side * half + 0.13, from, y);
}

function saw(ctx: Ctx, v: StView, row: StRow, x: number, y: number, tick: number): void {
  const base = stPoint(v, x, y);
  const r = (row.w / 20) * base.u;
  const l = stPoint(v, -ST_HALF / 10, y);
  const w = 30 * base.u;
  ctx.fillStyle = "#1c0a04";
  ctx.fillRect(l.x, l.y - 0.3 * base.u, w, 0.5 * base.u);
  ctx.fillStyle = "#ff4a34";
  ctx.fillRect(l.x, l.y - 0.34 * base.u, w, Math.max(1, 0.12 * base.u));
  ctx.fillRect(l.x, l.y + 0.14 * base.u, w, Math.max(1, 0.12 * base.u));
  actionGlow(ctx, base.x, base.y, r * 1.5, "#ff5a2a", 0.3);
  const blade = actionImage("stampede/saw");
  const cy = base.y - r * 0.52;
  ctx.save();
  ctx.beginPath();
  ctx.rect(base.x - r * 1.2, cy - r * 1.2, r * 2.4, base.y - cy + r * 1.2);
  ctx.clip();
  // The baked blade fills 200 of its 216 parts, so it is as wide as the sim's saw.
  if (blade) actionSprite(ctx, blade, base.x, cy, r * 2.16, reducedMotion() ? 0 : tick * 0.21);
  else {
    ctx.fillStyle = "#cfc9bc";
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
  shade(ctx, men.map((m) => stPoint(v, m.x, m.y)));
  actionGlow(ctx, at.x, at.y, (row.w / 20) * at.u * 1.5, RED, 0.3);
  for (const m of men) {
    const p = stPoint(v, m.x, m.y);
    person(ctx, sheet, BOT, p.x, p.y - Math.abs(Math.sin(tick * 0.2 + m.k)) * 0.12 * p.u, p.u * 0.92);
  }
  const words = stPoint(v, x, y, 4);
  say(ctx, String(row.v), words.x, words.y, Math.max(11, 1.7 * words.u), "#ffd0d4");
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
    ctx.fillStyle = "#a34d2a";
    ctx.fillRect(base.x - 17 * u, base.y - h + down, 34 * u, h);
  }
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
  made.ctx.globalAlpha = 0.16;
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
  shade(ctx, men.filter((m) => m.z < 0.2).map((m) => stPoint(v, m.x, m.y)));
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
    ctx.fillStyle = UMBER;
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

/** Dust kicked up behind them and blown off the kerbs as they run. */
function dust(ctx: Ctx, v: StView, squad: { x: number; y: number; u: number }, wide: number, n: number, tick: number): void {
  const kick = Math.min(9, 3 + (n >> 4));
  for (let i = 0; i < kick; i++) {
    const p = (tick / 34 + h01(i, 51)) % 1;
    const x = squad.x + (h01(i, 52) - 0.5) * wide * 2 * squad.u;
    actionGlow(ctx, x, squad.y + (1 + 6 * p) * squad.u, mix(1.2, 3.4, p) * squad.u, SUN, 0.2 * Math.sin(p * Math.PI), 1.5);
  }
  for (let i = 0; i < 8; i++) {
    const p = (tick / (40 + 16 * h01(i, 61)) + h01(i, 62)) % 1;
    const side = i & 1 ? 1 : -1;
    actionGlow(ctx, v.W / 2 + side * v.W * mix(0.3, 0.54, p), mix(0.4, 1.02, p) * v.H, mix(8, 34, p) * v.k, SUN, 0.16 * Math.sin(p * Math.PI), 1.5);
  }
}

function dots(ctx: Ctx, v: StView, walls: number): void {
  ctx.fillStyle = UMBER;
  ctx.beginPath();
  ctx.roundRect(v.W - 53 * v.k, 11 * v.k, 46 * v.k, 20 * v.k, 10 * v.k);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const x = v.W - (18 + (2 - i) * 12) * v.k;
    ctx.fillStyle = i < walls ? GOLD : "rgba(255,220,180,0.34)";
    ctx.beginPath();
    ctx.arc(x, 21 * v.k, 3.6 * v.k, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** What stood in the last trap's place, in a word. */
function hitBy(rows: readonly StRow[], ri: number): string {
  let i = ri - 1;
  while (i > 0 && rows[i]!.t !== ST_SAW && rows[i]!.t !== ST_MOB) i--;
  return rows[i]!.t === ST_SAW ? "saw" : "mob";
}

/** Is anyone in the squad where a saw or mob will be? The sim's own test (stStep). */
function inLane(s: StState, at: number, w: number): boolean {
  for (let k = 0; k < s.n; k++) if (Math.abs(stManX(k, s.n, s.f, s.x) - at) * 2 < w * P) return true;
  return false;
}

/** The knock of a wall being hit, or of men lost: how far off the picture stands (390-wide px). */
function knock(s: StState, end: ActionEnd | null): number {
  if (reducedMotion()) return 0;
  const hit = s.ended === 2 ? (end ? end.t * 60 : 99) : s.climb ? s.climb : 99;
  const lost = s.lostAt >= 0 && !s.ended ? s.tick - s.lostAt : 99;
  const wave = (t: number, big: number, long: number) => (t >= long ? 0 : big * (1 - t / long) * Math.cos(t * 1.9));
  return wave(hit, 6, 18) + wave(lost, 5, 12);
}

/** Dust thrown out along the foot of a wall as the crowd slams into it. */
function slam(ctx: Ctx, v: StView, cx: number, t: number): void {
  const p = clamp01(t);
  if (p >= 1) return;
  for (let i = 0; i < 12; i++) {
    const side = (i / 11 - 0.5) * 2;
    const at = stPoint(v, cx * 0.6 + side * mix(4, 15, 1 - (1 - p) * (1 - p)), -0.6, 1 + 3.2 * p * (1 - Math.abs(side) * 0.6));
    actionGlow(ctx, at.x, at.y, mix(1.6, 4.4, p) * at.u, SUN, 0.5 * (1 - p), 1.5);
  }
}

/** The men a saw or mob took, thrown clear of it. */
function thrown(ctx: Ctx, v: StView, s: StState, rows: readonly StRow[], sheet: HTMLImageElement | null): void {
  const t = s.tick - s.lostAt;
  if (s.lostAt < 0 || t >= 26 || reducedMotion()) return;
  let i = s.ri - 1;
  while (i >= 0 && rows[i]!.t !== ST_SAW && rows[i]!.t !== ST_MOB) i--;
  if (i < 0) return;
  const p = t / 26;
  const x = stAt(rows[i]!, s.lostAt) / P / 10;
  ctx.globalAlpha = 1 - p * p;
  for (let k = 0; k < Math.min(14, s.lost); k++) {
    const a = h01(k, 101) * Math.PI * 2;
    const far = 3 + 7 * h01(k, 102);
    const at = stPoint(v, x + Math.cos(a) * far * p, Math.sin(a) * far * 0.5 * p - 2 * p, 1 + Math.sin(p * Math.PI) * (3 + 3 * h01(k, 103)));
    person(ctx, sheet, k & 3, at.x, at.y, at.u, p * (4 + 5 * h01(k, 104)) * (k & 1 ? 1 : -1));
  }
  ctx.globalAlpha = 1;
}

function paint(ctx: Ctx, s: StState, size: CanvasSize, end: ActionEnd | null, foot: boolean): void {
  const by = foot ? 0 : knock(s, end);
  if (!by) return picture(ctx, s, size, end, foot);
  // A shade larger while it shakes, so no edge shows.
  const k = Math.min(size.width / 390, size.height / 560);
  const grow = 1 + (Math.abs(by) * k * 2) / size.width;
  ctx.save();
  ctx.translate((size.width * (1 - grow)) / 2, (size.height * (1 - grow)) / 2 + by * k);
  ctx.scale(grow, grow);
  picture(ctx, s, size, end, foot);
  ctx.restore();
}

function picture(ctx: Ctx, s: StState, size: CanvasSize, end: ActionEnd | null, foot: boolean): void {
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
  const lean = slowPaint(ctx);
  road(ctx, v, z, lean);
  if (!lean) {
    litter(ctx, v, z);
    haze(ctx, v, red);
    rocks(ctx, v, z);
    flags(ctx, v, z);
  }
  // The wall being climbed, or that ended the run, stands at the squad's feet.
  const at = s.climb > 0 || s.ended === 1 || s.ended === 2 ? s.ri - 1 : -1;
  const climb = at >= 0 ? (s.ended ? (end ? clamp01(t / 1.5) : 1) : s.climb / ST_CLIMB) : 0;
  const cuts = new Map<number, number[]>();
  // The next row of gates, when no wall stands before it (only one in five would reach it).
  const ahead = rows.findIndex((r, i) => i >= s.ri && (r.t === ST_GATE || r.t === ST_WALL));
  const nextGate = ahead >= 0 && rows[ahead]!.t === ST_GATE ? ahead : -1;
  // The wall they run at next, with no gate left before it, and the first one ahead (what is past it is met a climb later).
  const nextWall = ahead >= 0 && rows[ahead]!.t === ST_WALL ? ahead : -1;
  const firstWall = rows.findIndex((r, i) => i >= s.ri && r.t === ST_WALL);
  let out: number | null = null;
  for (let i = rows.length - 1; i >= 0; i--) {
    const row = rows[i]!;
    const y = row.z / P / 10 - z;
    if (y > ST_FAR || y < ST_NEAR || i === at) continue;
    if (row.t === ST_GATE) {
      const c = stCuts(row, s.tick);
      cuts.set(i, c);
      // What would go through, for the row the squad meets next.
      const split = i === nextGate && !s.ended && !s.climb ? stSplit(s.n, s.x, s.f, c) : null;
      if (split && y > 0) cutLines(ctx, v, c, y, clamp01((46 - y) / 12), -7);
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
      if (!lean) actionGlow(ctx, p.x, p.y, 1.9 * p.u, GREEN, 0.35);
      shade(ctx, [p]);
      person(ctx, sheet, WAIT, p.x, p.y, p.u);
      if (row.v > 1 && y < 40) say(ctx, `+${row.v}`, p.x, p.y - 2.9 * p.u, Math.max(10, 0.95 * p.u), "#d6ffe6", "center", 800);
    } else if (row.t === ST_SAW || row.t === ST_MOB) {
      if (!s.ended && !s.climb && (firstWall < 0 || i < firstWall)) {
        const there = stAt(row, s.tick + Math.max(1, Math.ceil((row.z - s.z) / L.speed)));
        lane(ctx, v, row, y, there / P / 10, y < 40 && inLane(s, there, row.w), s.tick);
      }
      if (row.t === ST_SAW) saw(ctx, v, row, stAt(row, s.tick) / P / 10, y, s.tick);
      else mob(ctx, v, row, stAt(row, s.tick) / P / 10, y, s.tick, sheet);
    } else if (row.t === ST_WALL) {
      // Run at with nothing left to split: gold once they are enough for it, and how many short until then.
      const facing = i === nextWall && !s.ended && !s.climb;
      wall(ctx, v, row, y, 0, { number: String(row.v), colour: facing ? (s.n >= row.v ? GOLD : "#ffc0a8") : "#ffffff", alpha: 1 });
      if (facing && s.n < row.v) {
        const p = stPoint(v, 0, y);
        say(ctx, `${row.v - s.n} short`, p.x, p.y - 2.3 * p.u, Math.max(12 * v.k, 1.7 * p.u), "#ffc0a8");
      }
    }
  }
  const cx = s.x / P / 10;
  const squad = stPoint(v, cx, 0);
  if (at >= 0) {
    const row = rows[at]!;
    // A wall that was beaten goes down under them as they run on.
    const sink = s.ended ? 0 : ramp(0.78, 1, climb);
    wall(ctx, v, row, 0.4, sink, lost ? null : { number: String(row.v), colour: "#ffffff", alpha: 1 - ramp(0.2, 0.5, climb) });
    if (lost) {
      storm(ctx, v, end ? t : 3);
      const base = stPoint(v, 0, 0.4);
      say(ctx, String(row.v), base.x, base.y - 5.13 * base.u, Math.min(64 * v.k, 4.31 * base.u), "#ffe3d4");
    }
    if (win) evening(ctx, v, end ? t : 3.4);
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
    if (!reducedMotion() && (s.climb || end)) slam(ctx, v, cx, s.climb ? s.climb / 34 : t / 0.6);
  } else if (s.n > 0) {
    if (!lean && !reducedMotion()) dust(ctx, v, squad, stWide(s.n, s.f) / 10, s.n, s.tick);
    drawMen(ctx, v, runners(s), s.tick, sheet);
    // The line again, faint over them, so the split still shows in a thick crowd.
    if (nextGate >= 0 && !s.ended) {
      const y = rows[nextGate]!.z / P / 10 - z;
      cutLines(ctx, v, cuts.get(nextGate) ?? [], Math.min(y, stPack(s.n) / 10), 0.6 * clamp01((40 - y) / 12), -stPack(s.n) / 10);
    }
    thrown(ctx, v, s, rows, sheet);
    actionGlow(ctx, squad.x, squad.y - 0.8 * squad.u, 5.5 * squad.u, "#ffb52e", 0.22);
  }
  // A gate's glass bursts over them as they go through it.
  const g = s.gate;
  if (g && s.tick - g.tick < 12 && !s.ended) {
    const p = (s.tick - g.tick) / 12;
    gates(ctx, v, rows[g.row]!, cuts.get(g.row) ?? stCuts(rows[g.row]!, g.tick), 0.2 - p * 1.4, null, 0.55 + 0.45 * p);
  }
  // Split as well as it could be: the glass goes up in gold (it is paid once they are past whatever stands after it).
  const clean = g !== null && g.led === 1 && g.out * 100 >= g.best * ST_FULL_AT;
  if (g && clean && s.tick - g.tick < 24 && !s.ended) {
    const p = (s.tick - g.tick) / 24;
    actionGlow(ctx, squad.x, squad.y - 2 * squad.u, mix(8, 15, p) * squad.u, GOLD, 0.55 * (1 - p));
    if (!reducedMotion()) streaks(ctx, squad.x, squad.y - 2 * squad.u, 26, 3 * squad.u, 17 * squad.u, "#ffe9a8", Math.max(0.02, p), 41, 2.6 * v.k);
  }
  if (foot) return;
  // The words: how many you are, and what the last gate made of you.
  if (!s.ended && s.climb === 0) {
    // All of them under the squad: the gates ahead carry numbers of their own to be read.
    const under = stPoint(v, cx, -stPack(s.n) * mix(0.082, 0.04, s.f / ST_FAN)).y + 25 * v.k;
    const half = 30 * v.k;
    pill(ctx, Math.max(half + 6, Math.min(v.W - half - 6, squad.x)), under, String(s.n), v.k, out === null ? null : `→ ${out}`);
    // At the gate, that the split was the best there was, or what it made of the squad and how many were over its max (or that
    // nobody steered, so it pays nothing); past a trap with nobody lost, a word for that once the gate's has been read. Men lost
    // to a trap are said first.
    const trap = g !== null && g.pay >= 0 && s.lostAt !== g.paidAt && rows.slice(g.row + 1, s.ri).some((r) => r.t === ST_SAW || r.t === ST_MOB);
    const passed = trap ? s.tick - Math.max(g!.paidAt, g!.tick + ST_GATE_WORD) : -1;
    const past = passed >= 0 && passed < 46;
    const hurt = s.lostAt >= 0 && s.tick - s.lostAt < 46;
    if (hurt || (g && (past || s.tick - g.tick < 46))) {
      const age = s.tick - (hurt ? s.lostAt : past ? s.tick - passed : g!.tick);
      const p = age / 46;
      const diff = g ? g.out - g.was : 0;
      const over = g ? rows[g.row]!.gates!.reduce((sum, q, i) => sum + (q.cap ? Math.max(0, g.split[i]! - q.cap) : 0), 0) : 0;
      const words = hurt ? `−${s.lost} to the ${hitBy(rows, s.ri)}` : past ? "Clean pass" : clean ? `Perfect split${diff > 0 ? ` +${diff}` : ""}` : !g!.led ? "Steer to score" : `${diff < 0 ? "−" : "+"}${Math.abs(diff)}${over ? ` · ${over} over the max` : ""}`;
      const pop = reducedMotion() ? 1 : 1 + 0.28 * Math.max(0, 1 - age / 9);
      ctx.globalAlpha = 1 - ramp(0.7, 1, p);
      say(ctx, words, v.W / 2, v.oy + (128 - 14 * p) * v.k, (hurt || past || clean ? 28 : 23) * v.k * pop, hurt ? "#ffc2c8" : past ? "#ffffff" : clean ? GOLD : diff < 0 ? "#ffc2c8" : "#ffffff");
      ctx.globalAlpha = 1;
    }
    if (s.lostAt >= 0 && s.tick - s.lostAt < 40) {
      const p = (s.tick - s.lostAt) / 40;
      ctx.globalAlpha = 0.24 * (1 - p);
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
      ctx.fillStyle = UMBER;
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

/**
 * A won run's evening: the sun goes down at the end of the road and the canyon falls into its shadow. Painted before the squad,
 * so they stand in full gold against it.
 */
function evening(ctx: Ctx, v: StView, t: number): void {
  const a = ramp(0.3, 1.4, t);
  if (a <= 0) return;
  const line = groundEnd(v);
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.globalAlpha = a;
  const dusk = ctx.createLinearGradient(0, 0, 0, v.H);
  dusk.addColorStop(0, "#a8503a");
  dusk.addColorStop(clamp01(line / v.H), "#f0a058");
  dusk.addColorStop(clamp01(line / v.H + 0.22), "#9c5a48");
  dusk.addColorStop(1, "#5c3a38");
  ctx.fillStyle = dusk;
  ctx.fillRect(0, 0, v.W, v.H + 200);
  // Its light, fanned over the road.
  ctx.globalCompositeOperation = "lighter";
  const y = line - 6 * v.k;
  for (let i = 0; i < 9; i++) {
    const at = Math.PI * (0.1 + i * 0.1);
    const wide = 0.022 + 0.02 * h01(i, 61);
    const far = 460 * v.k;
    const beam = ctx.createRadialGradient(v.W / 2, y, 0, v.W / 2, y, far);
    beam.addColorStop(0, "rgba(255,196,110,0.34)");
    beam.addColorStop(1, "rgba(255,150,60,0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(v.W / 2, y);
    ctx.lineTo(v.W / 2 + Math.cos(at - wide) * far, y + Math.sin(at - wide) * far);
    ctx.lineTo(v.W / 2 + Math.cos(at + wide) * far, y + Math.sin(at + wide) * far);
    ctx.fill();
  }
  ctx.restore();
  actionGlow(ctx, v.W / 2, y, 210 * v.k, "#ff9a3a", 0.6 * a);
  actionGlow(ctx, v.W / 2, y, 84 * v.k, "#ffe9b0", 0.95 * a);
}

function finishWin(ctx: Ctx, v: StView, t: number): void {
  const x = v.W / 2;
  const y = v.oy - 250 * v.k;
  const on = ramp(1.1, 1.5, t);
  if (on <= 0) return;
  actionGlow(ctx, x, y, 330 * v.k, "#ffb52e", 0.2 * on);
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
  for (const [i, dx, dy, c, r] of [[0, 0, 0, "#fff2cf", 300], [1, -118, -100, "#ff6a2a", 110], [2, 122, -122, "#4fe0d0", 120], [3, 6, -146, GOLD, 96], [4, -60, 30, "#ffe6a0", 200]] as const) {
    const start = 1.1 + i * 0.32;
    // A second burst of each, so the sky is alight to the end.
    for (const again of [0, 1.35]) {
      const p = (t - start - again) / 1.1;
      streaks(ctx, x + dx * v.k, y + dy * v.k, i ? 40 : 90, 12 * v.k, r * v.k, c, p, i * 7 + (again ? 50 : 0), 1.8 * v.k);
      if (p > 0 && p < 1) actionGlow(ctx, x + dx * v.k, y + dy * v.k, r * 0.6 * v.k, c, 0.5 * (1 - p));
    }
  }
}

/** A lost run's storm: red dust shuts out the sun. Painted before the squad and the wall's number, so both still read. */
function storm(ctx: Ctx, v: StView, t: number): void {
  const a = ramp(0.2, 1.2, t);
  if (a <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.globalAlpha = 0.82 * a;
  const dim = ctx.createLinearGradient(0, 0, 0, v.H);
  dim.addColorStop(0, "#d06a50");
  dim.addColorStop(0.55, "#b8604e");
  dim.addColorStop(1, "#6a3a36");
  ctx.fillStyle = dim;
  ctx.fillRect(0, 0, v.W, v.H + 200);
  ctx.restore();
  actionGlow(ctx, v.W / 2, v.oy - 40 * v.k, 230 * v.k, "#ff5a2a", 0.3 * a);
}

function finishLoss(ctx: Ctx, v: StView, s: StState, t: number): void {
  const a = ramp(0.2, 1.2, t);
  for (let k = 0; k < 7; k++) {
    const p = clamp01((t - 0.5 - k * 0.12) / 2.4);
    if (p <= 0) continue;
    actionGlow(ctx, v.W / 2 + (h01(k, 1) - 0.5) * 240 * v.k, v.oy + (30 - p * 90 + h01(k, 2) * 50) * v.k, (30 + 46 * p) * v.k, "#d98a55", 0.26 * (1 - p * 0.6), 1.5);
  }
  if (a > 0) {
    ctx.globalAlpha = a;
    const y = Math.min(v.H - 40 * v.k, v.oy + 140 * v.k);
    pill(ctx, v.W / 2, y - 34 * v.k, String(s.n), v.k);
    // In plain words what it wanted.
    const row = stRoad(s.seed, s.level).rows[s.ri - 1];
    const words = s.ended === 2 && row ? `${row.v - s.n} more needed` : s.ended === 3 ? "Nobody left" : "Out of time";
    say(ctx, words, v.W / 2, y + 8 * v.k, 30 * v.k, "#ffe3d4");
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
  world: "realworld",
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
