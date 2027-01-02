/**
 * Outpost's drawing for outpostRev 3 (outpostValleys.ts; 2 January 2027): the signed December look (outpostValley.renderer.ts
 * lends its grass, river, stone roads, painted army, base and light) on valleys whose roads fork and rejoin. Its own here:
 * the drawbridge, the ford, high ground, the new towers, and a coloured line for each kind of enemy showing the way it will
 * come: solid for the way it takes now, dashed for the way round it takes when the bridge is up.
 *
 * Render only. Places are the sim's own (1/256 px on a field of 360 x 470); the sim is read here and never written to.
 */
import { reducedMotion } from "./art.renderer";
import type { ArenaSceneView } from "./arenaScene.renderer";
import type { CanvasSize } from "./engine";
import { noteHud } from "./hudPlacement";
import { HELI_Z } from "./outpostArmy";
import { drawPaint, loadOutpostPaint, mirrored, paintLikely, paintOf, PIECES, RAIDER_PAINT, TOWER_PAINT, type PaintName } from "./outpostPaint";
import { SEE_Y, SEE_Z } from "./outpostSolid";
import {
  blast, clamp, crystal, CYAN, drawBase, drawGrass, drawRaider, drawRiver, drawRoads, eased, FONT, glow, GOLD, hammer, hoop, iceBlock, layer, lerp, lineOf, paintOn, part, rand, rest, rgba, rotor, sizeOf, smoke, smooth, sprite, stamp, star, stepOf, STEPS, trace, valleyAhead, valleyPaints, zigzag,
  type BaseLook, type Ctx, type Model, type P2,
} from "./outpostValley.renderer";
import {
  ARC, BOLT, FIGHT, FLAME, FOOT, FROST, HELI, LANCE, MEDIC, MORTAR, N_ARC, N_BOLT, N_BOOM, N_BUILD, N_CLEAR, N_FELL, N_FLAME, N_FROST, N_HIT, N_LANCE, N_LEAK, N_SELL, N_SPLAT, N_THUMP, N_TIP, N_UP, PLAN, RADAR, SHIELD, TAR, VY_BASE, VY_FOES, VY_INPUT,
  VY_TOWERS, VY_WAVES, vyDeal, vyDealOf, vyGameFor, vyLineOf, vyStart, vyStats, vyStatsOf, vyUpPrice, type VyDeal, type VyGun, type VyLevel, type VyRaider, type VyState,
} from "./outpostValleys";
import { vyAt, VY_RIVER_HALF, VY_U, type VyLine, type VyMap } from "./outpostValleysMap";
import { seaDeviceScale } from "./seas.renderer";

const TAU = Math.PI * 2;

/* design-lint-ignore-start: game art */
/** The towers' own colours, by the sim's number. */
export const VY_TOWER_COLOUR = ["#FFC52E", "#DDE6F4", "#FF8420", "#B58BFF", "#FF5C93", "#45DDF5", "#C08A5E", "#4FE39A"] as const;
/** The colour of each kind's route, its card's rim and its token: Troops, Bikes, Tanks, Flyers, Shields, Medics. */
export const VY_KIND_COLOUR = ["#FF5B4D", "#FFD84A", "#FFFFFF", "#C79BFF", "#4FDCFF", "#5BE38C"] as const;
const INK = "#0B140D";
/* design-lint-ignore-end */

/* ================================ Layout ================================ */

export interface VyView {
  W: number;
  H: number;
  /** Px to a field px across and down. */
  kx: number;
  ky: number;
  x0: number;
  y0: number;
  /** What a model is scaled by before its own size. */
  s: number;
  side: number;
  /** The strip's and the tray's heights (0 on a still). */
  head: number;
  foot: number;
}
/** The strip at the head and the tray at the foot, px; the page's CSS takes the same numbers (outpostValleysHud.tsx). */
export function vyBands(H: number): { head: number; foot: number; cards: number } {
  const cards = clamp(Math.round(H * 0.122), 70, 92);
  return { head: 62, foot: cards + 88, cards };
}
/** The part of the field shown: the base's foot is the lowest thing on it. */
const SHOWN = 462;
export function vyView(W: number, H: number, play = true): VyView {
  const { head, foot } = play ? vyBands(H) : { head: 0, foot: 0 };
  const room = Math.max(60, H - head - foot);
  let kx = W / 360, ky = room / SHOWN;
  // A phone's width is filled; the field leans a little flatter on a short phone and a little deeper on a tall one.
  if (ky < kx * 0.8) kx = ky / 0.8;
  ky = Math.min(ky, kx * 1.22);
  return { W, H, kx, ky, x0: (W - 360 * kx) / 2, y0: head + (room - SHOWN * ky) * 0.5, s: Math.min(kx, ky * 1.1), side: 0, head, foot };
}
const px = (v: VyView, x: number, y: number): P2 => [v.x0 + (x / VY_U) * v.kx, v.y0 + (y / VY_U) * v.ky];
const GUN = 0.76, FOE = 0.66, SOCKET = 0.78, BASE = 0.68, ROAD = 0.74;

/** A touch (canvas px) as what it is on: a spot, the bridge, or nothing. */
export function vyTouch(s: Pick<VyState, "seed" | "lv">, size: CanvasSize, x: number, y: number): { spot: number; bridge: boolean } {
  const v = vyView(size.width, size.height), deal = vyDealOf(s);
  let spot = -1, near = 31;
  deal.spots.forEach((q, i) => {
    const p = px(v, q.x, q.y), d = Math.hypot(p[0] - x, p[1] - 4 * v.s - y);
    if (d < near) { near = d; spot = i; }
  });
  const b = px(v, deal.map.bridge.x, deal.map.bridge.y);
  return { spot, bridge: spot < 0 && Math.hypot(b[0] - x, b[1] - y) < 36 };
}
export const vySpotAt = (s: Pick<VyState, "seed" | "lv">, size: CanvasSize, i: number): P2 => {
  const q = vyDealOf(s).spots[i]!;
  return px(vyView(size.width, size.height), q.x, q.y);
};

/* ================================ Lines ================================ */

const pt = { x: 0, y: 0 };
/** A road's points in px, `side` field px off its middle, from `a` to `b` (1/256 px along it). */
function linePx(v: VyView, line: VyLine, side = 0, a = 0, b = line.len, gap = 6): P2[] {
  const out: P2[] = [];
  const step = gap * VY_U;
  for (let d = a; ; d += step) {
    const at = Math.min(d, b);
    vyAt(line, at, side * VY_U, pt);
    out.push(px(v, pt.x, pt.y));
    if (at >= b) return out;
  }
}
const onLine = (v: VyView, line: VyLine, d: number, side = 0): P2 => {
  vyAt(line, clamp(d, 0, line.len), Math.round(side * VY_U), pt);
  return px(v, pt.x, pt.y);
};
const headingOn = (v: VyView, line: VyLine, d: number): number => {
  const a = onLine(v, line, d - 6 * VY_U), b = onLine(v, line, d + 6 * VY_U);
  return stepOf(b[0] - a[0], b[1] - a[1]);
};

function riverLine(v: VyView, map: VyMap): { x: number; y: number; h: number }[] {
  const out: { x: number; y: number; h: number }[] = [], r = map.river;
  const from = -(v.x0 + v.side) / v.kx - 8, to = (v.W - v.x0 + v.side) / v.kx + 8;
  for (let x = from; x <= to; x += 4) {
    const q = clamp(x * VY_U, r[0]!.x, r[r.length - 1]!.x);
    let i = 1;
    while (i < r.length - 1 && q > r[i]!.x) i += 1;
    const a = r[i - 1]!, b = r[i]!, y = lerp(a.y, b.y, clamp((q - a.x) / Math.max(1, b.x - a.x)));
    out.push({ x: v.x0 + x * v.kx, y: v.y0 + (y / VY_U) * v.ky, h: (VY_RIVER_HALF - 2) * v.ky });
  }
  return out;
}

/* ================================ The ground ================================ */

/** The bridge's own line: where it crosses, which way it runs (px). */
function bridgeAt(v: VyView, map: VyMap): { x: number; y: number; a: number; half: number; w: number } {
  const way = map.ways.find((w) => w.gate >= 0)!, mid = (way.gate + way.over) / 2;
  const p = onLine(v, way.down, mid - 22 * VY_U), q = onLine(v, way.down, mid + 22 * VY_U), c = px(v, map.bridge.x, map.bridge.y);
  return { x: c[0], y: c[1], a: Math.atan2(q[1] - p[1], q[0] - p[0]), half: (VY_RIVER_HALF + 6) * v.ky, w: 21 * v.s };
}
/** Rising ground under a spot: turf on a ring of stone. */
function hill(c: Ctx, x: number, y: number, s: number): void {
  const r = 31 * s, h = 12 * s;
  c.fillStyle = "rgba(12,30,14,0.4)";
  c.beginPath();
  c.ellipse(x + 6 * s, y + h + 3 * s, r * 1.06, r * SEE_Y * 1.08, 0, 0, TAU);
  c.fill();
  const g = c.createLinearGradient(x - r, 0, x + r, 0);
  g.addColorStop(0, "#B9AE88"); // design-lint-ignore: game art
  g.addColorStop(0.5, "#8F8562"); // design-lint-ignore: game art
  g.addColorStop(1, "#5E573F"); // design-lint-ignore: game art
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(x, y, r, r * SEE_Y, 0, 0, Math.PI);
  c.ellipse(x, y + h, r, r * SEE_Y, 0, Math.PI, 0, true);
  c.ellipse(x, y + h, r, r * SEE_Y, 0, 0, Math.PI);
  c.fill();
  c.strokeStyle = "rgba(40,34,18,0.55)";
  c.lineWidth = 1 * s;
  for (let i = 1; i < 12; i++) {
    const a = (i / 12) * Math.PI, qx = x + Math.cos(a) * r, qy = y + Math.sin(a) * r * SEE_Y;
    c.beginPath();
    c.moveTo(qx, qy + (i % 2 ? 0 : h * 0.5));
    c.lineTo(qx, qy + (i % 2 ? h * 0.5 : h));
    c.stroke();
  }
  c.beginPath();
  c.ellipse(x, y + h * 0.5, r, r * SEE_Y, 0, 0, Math.PI);
  c.stroke();
  const t = c.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
  t.addColorStop(0, "#A6D24A"); // design-lint-ignore: game art
  t.addColorStop(1, "#6FAE3A"); // design-lint-ignore: game art
  c.fillStyle = t;
  c.beginPath();
  c.ellipse(x, y, r, r * SEE_Y, 0, 0, TAU);
  c.fill();
  c.strokeStyle = "rgba(236,246,170,0.75)";
  c.lineWidth = 1.5 * s;
  c.stroke();
}
function paintGround(c: Ctx, v: VyView, deal: VyDeal, scale: number): void {
  const { map } = deal, s = v.s * ROAD, dress = { s };
  if (!v.side) drawGrass(c, 0, 0, v.W, v.H, Math.min(3, seaDeviceScale(c)));
  const water = riverLine(v, map);
  drawRiver(c, dress, water);
  const roads = map.edges.map((e) => {
    const p = linePx(v, e.line, 0, 0, e.line.len, 5);
    if (!e.key.startsWith("road")) return eased(p);
    // In from beyond the field's head.
    const [a, b] = [p[0]!, p[2]!], l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, far = v.H;
    return [[a[0] + ((a[0] - b[0]) / l) * far, a[1] + ((a[1] - b[1]) / l) * far] as P2, ...eased(p)];
  });
  drawRoads(c, dress, roads);
  const b = bridgeAt(v, map), f = px(v, map.ford.x, map.ford.y);
  // The river again over the road, where the bridge spans it and where the ford runs through it.
  c.save();
  c.beginPath();
  c.rect(b.x - 48 * v.s, b.y - 60 * v.s, 96 * v.s, 120 * v.s);
  c.clip();
  drawRiver(c, dress, water);
  c.restore();
  const ford = map.edges.find((e) => e.key.startsWith("ford"))!.line;
  c.save();
  trace(c, [...water.map((q): P2 => [q.x, q.y - q.h]), ...water.map((q): P2 => [q.x, q.y + q.h]).reverse()]);
  c.closePath();
  c.clip();
  let at = 0, best = Infinity;
  for (let i = 0; i < ford.n; i++) {
    const d = (ford.x[i]! - map.ford.x) ** 2 + (ford.y[i]! - map.ford.y) ** 2;
    if (d < best) { best = d; at = i; }
  }
  const through = linePx(v, ford, 0, Math.max(0, (at - 20) * 512), Math.min(ford.len, (at + 20) * 512), 4);
  c.lineCap = "butt";
  lineOf(c, through, 42 * s, "rgba(74,196,190,0.5)");
  lineOf(c, through, 30 * s, "rgba(150,236,214,0.28)");
  for (let i = 0; i < 20; i++) {
    const q = through[Math.floor(rand(i, 401) * through.length)]!, o = (rand(i, 402) - 0.5) * 38 * s, r = (1.6 + 2.6 * rand(i, 403)) * s;
    c.fillStyle = "rgba(20,70,80,0.4)";
    c.beginPath();
    c.ellipse(q[0] + o + 0.8 * s, q[1] + 1.2 * s, r * 1.2, r * 0.9, 0, 0, TAU);
    c.fill();
    c.fillStyle = i % 2 ? "#C9B78A" : "#A99C78"; // design-lint-ignore: game art
    c.beginPath();
    c.ellipse(q[0] + o, q[1], r, r * 0.75, 0, 0, TAU);
    c.fill();
  }
  for (let i = 0; i < 9; i++) {
    const y = f[1] + (rand(i, 411) - 0.5) * 34 * v.ky, x = f[0] + (rand(i, 412) - 0.5) * 40 * s;
    lineOf(c, [[x - 6 * s, y], [x - 2 * s, y - 1.4 * s], [x + 2 * s, y], [x + 7 * s, y - 1 * s]], 1.1 * s, "rgba(236,255,250,0.75)");
  }
  c.restore();
  const spots = deal.spots.map((q) => px(v, q.x, q.y)), base = px(v, map.base.x, map.base.y);
  const clear = (x: number, y: number, r: number) =>
    roads.every((q) => q.every((p) => Math.hypot(p[0] - x, p[1] - y) > r + 27 * s)) && spots.every((p) => Math.hypot(p[0] - x, p[1] - y) > r + 34 * v.s) && water.every((q) => Math.abs(q.x - x) > r || Math.abs(q.y - y) > r + q.h);
  for (let i = 0, set = 0; i < 260 && set < 15; i++) {
    const x = rand(i, 71 + map.id) * v.W, y = v.head + 8 + rand(i, 72 + map.id) * (v.H - v.head - v.foot - 16), r = 13 * v.s;
    if (Math.abs(x - base[0]) < 66 * v.s && Math.abs(y - base[1]) < 50 * v.s || !clear(x, y, r)) continue;
    stamp(c, sprite("bush", i % 7, scale), x, y, v.s * (0.6 + 0.3 * rand(i, 73)));
    set += 1;
  }
  deal.spots.forEach((q, i) => {
    const [x, y] = spots[i]!;
    if (q.high) hill(c, x, y, v.s);
    stamp(c, sprite("socket", 0, scale), x, y, v.s * SOCKET);
  });
}
const grounds = new Map<string, CanvasImageSource | null>();
function drawGround(c: Ctx, v: VyView, deal: VyDeal): void {
  const dpr = Math.min(3, seaDeviceScale(c));
  const id = `${deal.seed}|${deal.level}|${v.W}|${v.H}|${v.head}|${dpr}`;
  let img = grounds.get(id);
  if (img === undefined) {
    const k = layer(Math.max(1, Math.round(v.W * dpr)), Math.max(1, Math.round(v.H * dpr)));
    if (k) {
      k.ctx.scale(dpr, dpr);
      paintGround(k.ctx, v, deal, clamp(Math.round(dpr * v.s * 4) / 4, 0.5, 3));
    }
    img = k?.img ?? null;
    if (grounds.size >= 3) grounds.clear();
    grounds.set(id, img);
  }
  if (img) c.drawImage(img, 0, 0, v.W, v.H);
  else paintGround(c, v, deal, 1);
}

const WOODS = ["#9A5A30", "#A8683A", "#8C4E29", "#B27343"] as const; // design-lint-ignore: game art
/** The drawbridge: two leaves, each hinged on its own bank. `up` 0 down to 1 up. */
function drawDeck(c: Ctx, v: VyView, map: VyMap, up: number, lit: number): void {
  const b = bridgeAt(v, map), s = v.s, tilt = up * 1.2, run = Math.cos(tilt), rise = Math.sin(tilt) * b.half * SEE_Z * 1.15;
  const [dx, dy] = [Math.cos(b.a), Math.sin(b.a)], at = (on: number, off: number, z = 0): P2 => [b.x + dx * on - dy * off, b.y + dy * on + dx * off - z];
  c.save();
  c.lineJoin = "round";
  // Its shade on the water.
  c.fillStyle = `rgba(6,26,36,${0.42 - 0.2 * up})`;
  trace(c, [at(-b.half, -b.w + 5 * s), at(-b.half, b.w + 6 * s), at(b.half, b.w + 6 * s), at(b.half, -b.w + 5 * s)]);
  c.closePath();
  c.fill();
  for (const end of [-1, 1] as const) {
    // From the hinge (t 0) to the tip (t 1).
    const q = (t: number, off: number): P2 => at(end * b.half * (1 - t * run), off, rise * t);
    const n = 6;
    trace(c, [q(0, -b.w), q(0, b.w), q(1, b.w), q(1, -b.w)]);
    c.closePath();
    c.fillStyle = "#3A2418"; // design-lint-ignore: game art
    c.fill();
    for (let i = 0; i < n; i++) {
      const [a, z] = [(i + 0.08) / n, (i + 0.92) / n];
      trace(c, [q(a, -b.w), q(a, b.w), q(z, b.w), q(z, -b.w)]);
      c.closePath();
      c.fillStyle = WOODS[Math.floor(rand(i, 7 + end) * 4)]!;
      c.fill();
      // The far leaf shows its underside once it is up.
      if (end < 0 && up > 0.05) { c.fillStyle = `rgba(30,14,6,${0.45 * up})`; c.fill(); }
      lineOf(c, [q(a, -b.w), q(a, b.w)], 1 * s, "rgba(255,214,160,0.25)");
    }
    for (const e of [-1, 1]) {
      lineOf(c, [q(0, e * b.w), q(1, e * b.w)], 4 * s, "#5A3520"); // design-lint-ignore: game art
      lineOf(c, [q(0, e * b.w - 1 * s), q(1, e * b.w - 1 * s)], 1 * s, "rgba(255,206,150,0.4)");
    }
  }
  // A post at each corner, its lamp red while the way is shut.
  for (const end of [-1, 1]) for (const e of [-1, 1]) {
    const p = at(end * b.half, e * (b.w + 1 * s));
    c.fillStyle = "#2C1A10"; // design-lint-ignore: game art
    c.fillRect(p[0] - 3.6 * s, p[1] - 8 * s, 7.2 * s, 11 * s);
    c.fillStyle = "#B4743E"; // design-lint-ignore: game art
    c.fillRect(p[0] - 2.8 * s, p[1] - 8 * s, 5.6 * s, 4 * s);
    if (up > 0.1) {
      glow(c, p[0], p[1] - 9 * s, 10 * s, "#FF4A3A", 0.8 * up); // design-lint-ignore: game art
      c.fillStyle = "#FF6A58"; // design-lint-ignore: game art
      c.beginPath();
      c.arc(p[0], p[1] - 9 * s, 2.6 * s, 0, TAU);
      c.fill();
    }
  }
  if (lit > 0) {
    c.strokeStyle = `rgba(255,255,255,${0.85 * lit})`;
    c.lineWidth = 2 * s;
    trace(c, [at(-b.half - 5 * s, -b.w - 6 * s), at(-b.half - 5 * s, b.w + 6 * s), at(b.half + 5 * s, b.w + 6 * s), at(b.half + 5 * s, -b.w - 6 * s)]);
    c.closePath();
    c.stroke();
  }
  c.restore();
}

/* ================================ Display memory ================================ */

/** What the drawing remembers between frames of one run; never read by the sim. */
export interface VyMemory {
  tick: number;
  aim: (number | undefined)[];
  kind: number[];
  side: (boolean | undefined)[];
  face: Map<number, boolean>;
  /** The last one through to the base: its kind and whether it came round by the ford. */
  leak: { k: number; up: number } | null;
  ups: Map<number, number>;
  warmed: string;
  endAt: number;
}
export const vyMemory = (): VyMemory => ({ tick: -1, aim: [], kind: [], side: [], face: new Map(), leak: null, ups: new Map(), warmed: "", endAt: 0 });
function remember(mem: VyMemory, s: VyState): void {
  if (s.tick < mem.tick) Object.assign(mem, { ...vyMemory(), warmed: mem.warmed });
  if (s.tick === mem.tick) return;
  mem.tick = s.tick;
  s.guns.forEach((g, i) => {
    const k = g ? g.k : -1;
    if (mem.kind[i] !== k) { mem.aim[i] = undefined; mem.side[i] = undefined; }
    mem.kind[i] = k;
  });
  for (const f of s.foes) mem.ups.set(f.id, f.up);
  for (const n of s.notes) if (n[1] === N_LEAK && n[0] === s.tick) mem.leak = { k: n[2], up: mem.ups.get(n[6]) ?? 0 };
  if (s.phase === PLAN && mem.ups.size) { mem.ups.clear(); mem.face.clear(); }
}

/** What the stage tells the drawing (display only). */
export interface VyLive {
  mem: VyMemory;
  /** The chosen spot (-1 none), the tower picked from the tray first (-1), and what a pressed card would make of the spot. */
  sel: number;
  arm: number;
  preview: { k: number; path: number; tier: number } | null;
  /** The one kind whose way is shown alone (-1 all). */
  only: number;
}
interface Scene {
  v: VyView;
  deal: VyDeal;
  scale: number;
  still: boolean;
  mem: VyMemory;
  live: VyLive | null;
  look?: BaseLook;
  off?: (i: number) => number;
  gone?: number;
  past?: number;
  /** No routes and no health bars: the finishes, a small still. */
  bare?: boolean;
}

/* ================================ The ways in ================================ */

/** The kinds the lines are for: the wave about to come, or what is left of the one being fought. */
function kindsNow(deal: VyDeal, s: VyState): number[] {
  const w = deal.waves[Math.min(s.wave, VY_WAVES - 1)]!, mix = w.mix.map((m) => m[0]);
  if (s.phase === PLAN) return mix;
  return mix.filter((k) => s.foes.some((f) => f.k === k) || w.units.slice(s.due).some((u) => u.k === k));
}
export function vyKindPicture(c: Ctx, k: number, x: number, y: number, w: number, h: number, scale: number): void {
  const art = k === MEDIC ? null : paintOf(RAIDER_PAINT[k]!);
  if (art) {
    const f = Math.min(w / art.w, h / art.h);
    c.drawImage(art.whole, x - (art.w * f) / 2, y - (art.h * f) / 2, art.w * f, art.h * f);
  } else {
    const q = Math.min(w / 46, h / 40), step = k === MEDIC ? 21 : 14.4;
    stamp(c, sprite(k === MEDIC ? "medic" : (["inf1", "bike", "car", "heli", "car0"] as const)[k]!, step, scale), x, y + (k === HELI ? 20 : 8) * q, q);
    if (k === HELI) rotor(c, x, y + 20 * q, step, 0, q, true);
  }
}
/** A kind's token: its picture on a disc rimmed in its route's colour. */
function token(c: Ctx, S: Scene, k: number, x: number, y: number, a: number): void {
  const r = 12.5 * S.v.s;
  c.save();
  c.globalAlpha = a;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fillStyle = "rgba(14,24,18,0.94)";
  c.fill();
  c.lineWidth = 2.4 * S.v.s;
  c.strokeStyle = VY_KIND_COLOUR[k]!;
  c.stroke();
  vyKindPicture(c, k, x, y, r * 1.72, r * 1.6, S.scale);
  c.restore();
}
function drawWays(c: Ctx, S: Scene, s: VyState): void {
  const { v, deal } = S, kinds = kindsNow(deal, s), plan = s.phase === PLAN, t = S.still ? 0.4 : s.tick / 60;
  if (!kinds.length || s.ended) return;
  const loud = (k: number) => (S.live && S.live.only >= 0 && S.live.only !== k ? 0.14 : plan ? 1 : 0.78);
  c.save();
  c.lineJoin = c.lineCap = "round";
  const width = 3.6 * v.s;
  const tokens: (() => void)[] = [];
  kinds.forEach((k, j) => {
    const side = (j - (kinds.length - 1) / 2) * 7, col = VY_KIND_COLOUR[k]!, a = loud(k), F = VY_FOES[k]!;
    const draw = (p: readonly P2[], dash: number[] | null, f: number) => {
      c.setLineDash([]);
      if (dash) c.setLineDash(dash.map((q) => q * v.s));
      c.lineDashOffset = dash && !S.still ? -t * 16 * v.s : 0;
      lineOf(c, p, width + 2.6 * v.s, `rgba(20,16,10,${0.5 * a * f})`);
      lineOf(c, p, width, rgba(col, a * f));
      c.setLineDash([]);
    };
    /** Chevrons run along the way, so a still glance says which way it goes. */
    const arrows = (line: VyLine, from: number, to: number, f: number) => {
      const gap = 62 * VY_U, slide = S.still ? 0.5 : (t * 0.45) % 1;
      for (let d = from + gap * slide; d < to; d += gap) {
        const p = onLine(v, line, d, side), q = onLine(v, line, d + 4 * VY_U, side), g = Math.atan2(q[1] - p[1], q[0] - p[0]);
        c.save();
        c.translate(p[0], p[1]);
        c.rotate(g);
        c.globalAlpha = a * f;
        c.fillStyle = INK;
        trace(c, [[7 * v.s, 0], [-4.4 * v.s, 6.4 * v.s], [-4.4 * v.s, -6.4 * v.s]]);
        c.closePath();
        c.fill();
        c.fillStyle = col;
        trace(c, [[5 * v.s, 0], [-3.2 * v.s, 4.5 * v.s], [-3.2 * v.s, -4.5 * v.s]]);
        c.closePath();
        c.fill();
        c.restore();
      }
    };
    if (k === HELI) {
      const line = deal.map.air[deal.way[HELI]!]!, end = line.len - 26 * VY_U;
      draw(linePx(v, line, 0, 0, end, 8), [2, 9], 0.95);
      arrows(line, 0, end, 1);
      tokens.push(() => token(c, S, k, ...onLine(v, line, clamp(70 * VY_U, 0, line.len)), a));
      return;
    }
    const w = deal.map.ways[deal.way[k]!]!, end = w.down.len - 34 * VY_U, round = F.light && w.up ? w.up : null;
    const start = 18 * VY_U;
    // The bridge up: who can goes round, and who cannot waits at the bank.
    const shut = !plan && s.up === 1 && w.gate >= 0;
    if (shut && round) {
      draw(linePx(v, w.down, side, w.turn, end), [7, 7], 0.35);
      draw(linePx(v, round, side, 0, round.len - 34 * VY_U), null, 0.9);
      arrows(round, start, round.len - 40 * VY_U, 1);
    } else if (shut) {
      draw(linePx(v, w.down, side, w.gate, end), [7, 7], 0.35);
      draw(linePx(v, w.down, side, 0, w.gate), null, 0.9);
      arrows(w.down, start, w.gate - 10 * VY_U, 1);
    } else {
      if (round) draw(linePx(v, round, side, w.turn, round.len - 34 * VY_U), [7, 7], 0.72);
      draw(linePx(v, w.down, side, 0, end), null, 0.9);
      arrows(w.down, start, end - 6 * VY_U, 1);
    }
    // Its token at the head of its road, side by side where two share one; and one on the way round, so the dashes read.
    const mates = kinds.filter((q) => q !== HELI && deal.map.ways[deal.way[q]!]!.down.x[0] === w.down.x[0]), me = mates.indexOf(k);
    const head = onLine(v, w.down, (plan ? 24 : 22) * VY_U);
    if (plan || s.due < deal.waves[s.wave]!.units.length) tokens.push(() => token(c, S, k, head[0] + (me - (mates.length - 1) / 2) * 27 * v.s, head[1], a));
  });
  for (const f of tokens) f();
  c.restore();
}

/* ================================ Towers and raiders ================================ */

const PAINTED: Readonly<Record<number, readonly PaintName[]>> = {
  // The Bolt's long barrel is its Piercing, its many barrels its Triple.
  [BOLT]: [TOWER_PAINT[0]![0]!, TOWER_PAINT[0]![2]!, TOWER_PAINT[0]![1]!], [FROST]: TOWER_PAINT[1]!, [MORTAR]: TOWER_PAINT[2]!,
};
const solidGun = (k: number, path: number): Model => (k === BOLT ? `gun0${path === 0 ? 2 : path === 1 ? 1 : 0}` : k === FROST ? `gun1${path + 1}` : k === MORTAR ? `gun2${path + 1}` : `new${k}${path + 1}`);
const gunName = (k: number, path: number): PaintName | null => PAINTED[k]?.[path + 1] ?? null;
/** Where a shot leaves a model (units: out along the barrel, up). */
const MOUTH: Readonly<Record<number, readonly [number, number]>> = { [BOLT]: [26, 29], [LANCE]: [44, 32], [MORTAR]: [15, 38], [ARC]: [0, 42], [FLAME]: [23, 20], [FROST]: [18, 25], [TAR]: [20, 30], [RADAR]: [0, 40] };
interface Gun { i: number; g: VyGun; x: number; y: number; step: number; mir: boolean; off: number }
function mouth(v: VyView, q: Gun): P2 {
  const s = v.s * GUN, name = gunName(q.g.k, q.g.path), art = name && paintOf(name) ? PIECES[name] : null;
  if (art?.mouth) return [q.x + (q.mir ? -1 : 1) * (art.mouth[0] - art.at[0]) * art.k * s, q.y + (art.mouth[1] - art.at[1]) * art.k * s];
  const [far, z] = MOUTH[q.g.k]!, yaw = (q.step / STEPS) * TAU;
  return [q.x + Math.cos(yaw) * far * s, q.y - (Math.sin(yaw) * far * SEE_Y + z * SEE_Z) * s];
}
const LIFT = 29 * SEE_Z;
function drawGunOn(c: Ctx, S: Scene, k: number, path: number, step: number, mir: boolean, x: number, y: number, s: number, off: number): void {
  const name = gunName(k, path), art = name ? paintOf(name) : null, alpha = c.globalAlpha;
  if (art && name) {
    const up = k === BOLT ? LIFT * s : 0, deg = (step / STEPS) * 360;
    const at = (img: CanvasImageSource, dx: number, dy: number) => drawPaint(c, name, img, x + dx * s, y - up + dy * s, s, deg, mir, art.w, art.h);
    c.globalAlpha = alpha * 0.3;
    at(art.shade, 7, 6 + (k === BOLT ? LIFT * 0.5 : 0));
    c.globalAlpha = alpha;
    if (off < 0.98) at(art.img, 0, 0);
    c.globalAlpha = alpha * off;
    if (off > 0.02) at(art.off, 0, 0);
    c.globalAlpha = alpha;
    return;
  }
  const m = solidGun(k, path), turn = k === ARC ? 0 : step;
  if (off < 0.98) stamp(c, sprite(m, turn, S.scale), x, y, s, k === ARC ? 0 : rest(turn));
  if (off > 0.02) {
    c.globalAlpha = alpha * off;
    stamp(c, sprite(m, turn, S.scale, true), x, y, s, k === ARC ? 0 : rest(turn));
    c.globalAlpha = alpha;
  }
}
/** A tower on its turntable with its ring and its upgrades' gold studs: the tray, the cards, the field. */
function turntable(c: Ctx, k: number, tier: number, x: number, y: number, s: number, scale: number, off: number): void {
  stamp(c, sprite("mount", 0, scale), x, y, s);
  if (off > 0.5) return;
  const col = VY_TOWER_COLOUR[k]!;
  hoop(c, x, y - 3 * s, 21.4 * s, "rgba(20,24,20,0.62)", 4.8 * s);
  hoop(c, x, y - 3 * s, 21.4 * s, col, 3.4 * s);
  for (let i = 0; i < tier; i++) {
    const a = Math.PI / 2 + (i - (tier - 1) / 2) * 0.62, sx = x + Math.cos(a) * 24 * s, sy = y - 1 * s + Math.sin(a) * 24 * s * SEE_Y;
    c.fillStyle = INK;
    c.beginPath();
    c.arc(sx, sy, 6.4 * s, 0, TAU);
    c.fill();
    c.fillStyle = GOLD;
    c.beginPath();
    c.arc(sx, sy, 4.4 * s, 0, TAU);
    c.fill();
  }
}
/** A tower's picture for a card: `path` -1 as built, 0 or 1 on a path. */
export function drawVyTower(c: Ctx, k: number, path: number, tier: number, w: number, h: number): void {
  valleyPaints(false);
  const s = w / 66, scale = sizeOf(c, s), x = w / 2, y = h * 0.66;
  c.clearRect(0, 0, w, h);
  turntable(c, k, tier, x, y, s, scale, 0);
  const step = k === FROST || k === MORTAR ? 21 : k === RADAR ? 21 : 22;
  drawGunOn(c, { scale } as Scene, k, path, step, false, x, y, s, 0);
}
/** An enemy's picture for the strip. */
export function drawVyKind(c: Ctx, k: number, w: number, h: number): void {
  valleyPaints(false);
  c.clearRect(0, 0, w, h);
  vyKindPicture(c, k, w / 2, h / 2, w, h, sizeOf(c, Math.min(w / 46, h / 40)));
}

function reachRing(c: Ctx, v: VyView, x: number, y: number, r: number, col: string, a = 1): void {
  const [rx, ry] = [(r / VY_U) * v.kx, (r / VY_U) * v.ky];
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fillStyle = `rgba(255,255,255,${0.13 * a})`;
  c.fill();
  c.strokeStyle = `rgba(8,22,14,${0.55 * a})`;
  c.lineWidth = 4 * v.s;
  c.stroke();
  c.strokeStyle = rgba(col, a);
  c.lineWidth = 2 * v.s;
  c.setLineDash([7 * v.s, 5 * v.s]);
  c.stroke();
  c.setLineDash([]);
}

function drawFoe(c: Ctx, S: Scene, s: VyState, f: VyRaider, alpha: number): void {
  const { v, mem } = S, k = v.s * FOE, fly = f.k === HELI, line = vyLineOf(S.deal, f);
  const [x, y] = px(v, f.x, f.y), step = headingOn(v, line, f.d), h = y - (fly ? (HELI_Z + 26) * SEE_Z : 8) * k;
  // A shield carrier's picture holds its shield; the van is a model.
  const art = f.k === MEDIC ? null : paintOf(RAIDER_PAINT[f.k]!);
  const walks = f.k === FOOT || f.k === SHIELD, stopped = f.held > 0 || f.stun > 0;
  const seen = clamp(f.d / (14 * VY_U) + 0.25) * alpha;
  c.globalAlpha = seen;
  if (f.tar > 0 && !fly) {
    c.fillStyle = "rgba(18,14,20,0.55)";
    c.beginPath();
    c.ellipse(x, y + 2 * k, 17 * k, 9 * k, 0, 0, TAU);
    c.fill();
  }
  const spin = walks ? 0 : rest(step);
  if (art) {
    const mir = mirrored(RAIDER_PAINT[f.k]!, (step / STEPS) * 360, S.still ? undefined : mem.face.get(f.id));
    mem.face.set(f.id, mir);
    const bob = walks && !stopped && !S.still ? Math.abs(Math.sin(f.d / (5.5 * VY_U))) * 1.6 * k : 0;
    drawRaider(c, art, f.k, x, y - bob, k, step, mir, true);
  } else {
    const stride = Math.floor(f.d / (9 * VY_U)) % 3;
    const m: Model = f.k === FOOT ? (["inf0", "inf1", "inf2"] as const)[stride]! : f.k === SHIELD ? (stride ? "car0" : "car1") : f.k === MEDIC ? "medic" : (["inf1", "bike", "car", "heli"] as const)[f.k]!;
    stamp(c, sprite(m, step, S.scale), x, y, k, spin);
  }
  if (fly) rotor(c, x, y, step, s.tick + f.id * 5, k, S.still, art ? 32 * k : undefined);
  // What has hold of it: cold, fire, a stun.
  if (f.chill > 0) {
    hoop(c, x, h, 17 * k, `rgba(150,240,255,${0.75 * alpha})`, 2.4 * k);
    glow(c, x, h, 20 * k, CYAN, 0.35);
  }
  if (f.burn > 0) for (let i = 0; i < 3; i++) {
    const t = S.still ? 0.4 : ((s.tick + i * 9 + f.id * 3) % 24) / 24;
    glow(c, x + (i - 1) * 7 * k, h + 4 * k - t * 15 * k, (9 - 4 * t) * k, i === 1 ? "#FFE28A" : "#FF7A1E", 0.9 * (1 - t)); // design-lint-ignore: game art
  }
  if (f.stun > 0 && S.deal.shop.includes(ARC)) zigzag(c, [x - 11 * k, h - 8 * k], [x + 11 * k, h - 2 * k], f.id + (s.tick >> 2), 1.8 * k, "#E3CCFF", k); // design-lint-ignore: game art
  if (f.hp * 100 < f.max * 40) smoke(c, x, h, 11 * k, S.still ? 0.3 : ((s.tick + f.id * 9) % 60) / 60, 0.8);
  c.globalAlpha = seen;
  if (f.cover) hoop(c, x, h, 20 * k, VY_KIND_COLOUR[SHIELD], 1.8 * k);
  if (f.heal && f.hp < f.max) {
    const t = S.still ? 0.5 : ((s.tick + f.id * 7) % 40) / 40, gx = x + 11 * k, gy = h - 6 * k - 10 * t * k;
    c.globalAlpha = seen * (1 - t);
    c.fillStyle = VY_KIND_COLOUR[MEDIC];
    c.fillRect(gx - 4 * k, gy - 1.4 * k, 8 * k, 2.8 * k);
    c.fillRect(gx - 1.4 * k, gy - 4 * k, 2.8 * k, 8 * k);
    c.globalAlpha = seen;
  }
  if (!S.bare && f.hp < f.max) {
    const w = (f.k === FOOT || f.k === BIKE_KIND ? 22 : 32) * k, top = h - (fly ? 17 : 19) * k;
    c.fillStyle = "rgba(8,14,10,0.85)";
    c.fillRect(x - w / 2 - 1, top - 1, w + 2, 3.2 * v.s + 2);
    c.fillStyle = f.hp * 2 > f.max ? "#FFD36A" : "#FF6A4E"; // design-lint-ignore: game art
    c.fillRect(x - w / 2, top, Math.max(1, (w * f.hp) / f.max), 3.2 * v.s);
  }
  c.globalAlpha = 1;
}
const BIKE_KIND = 1;

/* ================================ The fight ================================ */

function word(c: Ctx, text: string, x: number, y: number, col: string, size: number): void {
  c.font = `800 ${size}px ${FONT}`;
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  c.lineJoin = "round";
  c.strokeStyle = "rgba(6,12,8,0.85)";
  c.lineWidth = Math.max(3, size * 0.24);
  c.strokeText(text, x, y);
  c.fillStyle = col;
  c.fillText(text, x, y);
}
function drawFight(c: Ctx, S: Scene, s: VyState, guns: readonly (Gun | null)[]): void {
  const { v, deal } = S, k = v.s;
  const at = (x: number, y: number, fly = false): P2 => { const p = px(v, x, y); return [p[0], p[1] - (fly ? 34 : 6) * FOE * k]; };
  const stats = vyStatsOf(s);
  c.save();
  c.lineCap = c.lineJoin = "round";
  for (const q of s.shells) {
    const g = guns[q.from], a = g ? mouth(v, g) : px(v, deal.spots[q.from]!.x, deal.spots[q.from]!.y), b = px(v, q.x, q.y), f = 1 - q.t / q.of;
    const top = 30 * k + 0.2 * Math.hypot(b[0] - a[0], b[1] - a[1]), p = (t: number): P2 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - 4 * t * (1 - t) * top];
    const h = p(f);
    for (let i = 1; i <= 8; i++) lineOf(c, [p(Math.max(0, f - i * 0.035)), p(Math.max(0, f - (i - 1) * 0.035))], 2.4 * k * (1 - i / 9), q.tar ? `rgba(30,22,30,${0.7 * (1 - i / 9)})` : `rgba(255,222,130,${0.8 * (1 - i / 9)})`);
    c.fillStyle = "rgba(6,16,10,0.3)";
    const sh = [lerp(a[0], b[0], f), lerp(a[1], b[1], f)];
    c.beginPath();
    c.ellipse(sh[0]!, sh[1]!, 4 * k, 2.4 * k, 0, 0, TAU);
    c.fill();
    if (!q.tar) glow(c, h[0], h[1], 11 * k, "#FFC24A", 0.75); // design-lint-ignore: game art
    c.fillStyle = q.tar ? (q.acid ? "#8BEA3A" : "#1B161F") : "#FFF0B8"; // design-lint-ignore: game art
    c.beginPath();
    c.arc(h[0], h[1], 4 * k, 0, TAU);
    c.fill();
  }
  const texts: (() => void)[] = [];
  for (const [when, kind, a, b, d, e, id] of s.notes) {
    const age = s.tick + (S.past ?? 0) - when;
    if (age < 0) continue;
    const g = guns[a];
    if (kind === N_BOLT && age < 8 && g) {
      const f = 1 - age / 8, m = mouth(v, g), q = at(b, d, e > 0), t = clamp((age + 1) / 4), h: P2 = [lerp(m[0], q[0], t), lerp(m[1], q[1], t)], r: P2 = [lerp(m[0], q[0], Math.max(0, t - 0.4)), lerp(m[1], q[1], Math.max(0, t - 0.4))];
      glow(c, m[0], m[1], 13 * k, "#FFB52E", 0.95 * f); // design-lint-ignore: game art
      if (t < 1) { lineOf(c, [r, h], 4.2 * k, "rgba(255,170,30,0.85)"); lineOf(c, [r, h], 1.7 * k, "rgba(255,250,214,0.95)"); }
      else { glow(c, q[0], q[1], 9 * k, "#FFD36A", 0.9 * f); star(c, q[0], q[1], 6 * k, f); } // design-lint-ignore: game art
    } else if (kind === N_LANCE && age < 16 && g) {
      const f = 1 - age / 16, m = mouth(v, g), q = at(b, d, id > 0);
      lineOf(c, [m, q], 11 * k * f, `rgba(80,200,255,${0.3 * f})`);
      lineOf(c, [m, q], 5 * k * f, `rgba(150,226,255,${0.85 * f})`);
      lineOf(c, [m, q], 2 * k, `rgba(255,255,255,${f})`);
      glow(c, m[0], m[1], 15 * k, "#BFEFFF", f); // design-lint-ignore: game art
      if (!e) { glow(c, q[0], q[1], 17 * k, "#DDF6FF", 0.9 * f); star(c, q[0], q[1], 13 * k, f); } // design-lint-ignore: game art
    } else if (kind === N_THUMP && age < 9 && g) {
      const m = mouth(v, g);
      glow(c, m[0], m[1], 15 * k, b ? "#8A6A58" : "#FFB030", 0.9 * (1 - age / 9)); // design-lint-ignore: game art
    } else if (kind === N_BOOM && age < 34) {
      const q = at(a, b);
      blast(c, q[0], q[1], (d / VY_U) * v.kx * 0.72, age / 34, when);
      if (age < 14) { const t = age / 14; c.strokeStyle = `rgba(255,238,190,${0.8 * (1 - t)})`; c.lineWidth = 2.4 * k * (1 - t) + 0.5; c.beginPath(); c.ellipse(q[0], q[1] + 4 * k, (d / VY_U) * v.kx * (0.3 + 0.7 * t), (d / VY_U) * v.ky * (0.3 + 0.7 * t), 0, 0, TAU); c.stroke(); }
    } else if (kind === N_SPLAT && age < 18) {
      const q = px(v, a, b), t = age / 18;
      for (let i = 0; i < 8; i++) { const w = i * 0.79, r = (d / VY_U) * v.kx * t; c.fillStyle = `rgba(24,18,26,${0.9 * (1 - t)})`; c.beginPath(); c.arc(q[0] + Math.cos(w) * r, q[1] + Math.sin(w) * r * 0.7 - Math.sin(t * Math.PI) * 9 * k, 2.8 * k, 0, TAU); c.fill(); }
    } else if (kind === N_ARC && age < 13) {
      const f = 1 - age / 13, p: P2 = a >= 0 && g ? mouth(v, g) : at(b, d), q = at(e, id), seed = when + (S.still ? 0 : age >> 2);
      zigzag(c, p, q, seed, 7 * k, `rgba(150,90,255,${0.35 * f})`, k);
      zigzag(c, p, q, seed, 3 * k, `rgba(206,170,255,${0.95 * f})`, k);
      zigzag(c, p, q, seed, 1.2 * k, `rgba(255,255,255,${f})`, k);
      glow(c, q[0], q[1], 13 * k, "#C79BFF", 0.8 * f); // design-lint-ignore: game art
      if (a >= 0) glow(c, p[0], p[1], 14 * k, "#D6B8FF", f); // design-lint-ignore: game art
    } else if (kind === N_FLAME && age < 16 && g) {
      const m = mouth(v, g), q = at(b, d), l = Math.hypot(q[0] - m[0], q[1] - m[1]) || 1, far = Math.max(l, 30 * k);
      for (let i = 0; i < 9; i++) {
        const t = (i / 9 + (S.still ? 0.4 : age / 16)) % 1, w = (rand(i, when) - 0.5) * 17 * k * t;
        const X = m[0] + ((q[0] - m[0]) / l) * far * t - ((q[1] - m[1]) / l) * w, Y = m[1] + ((q[1] - m[1]) / l) * far * t + ((q[0] - m[0]) / l) * w;
        const hot = e ? ["#E6FBFF", "#59BEFF", "#2B5BE0"] : ["#FFF2B0", "#FF9A2A", "#E2361E"]; // design-lint-ignore: game art
        glow(c, X, Y, (4 + 11 * t) * k, hot[t < 0.3 ? 0 : t < 0.68 ? 1 : 2]!, 0.85 * (1 - t * 0.7) * (1 - smooth(10, 16, age)));
      }
    } else if (kind === N_FROST && age < 24 && g) {
      const q = stats[a], t = smooth(0, 18, age), f = 1 - age / 24;
      if (q) {
        const r = (q.range / VY_U) * (0.2 + 0.8 * t);
        c.strokeStyle = `rgba(170,244,255,${0.55 * f})`;
        c.lineWidth = 3.4 * k;
        c.beginPath();
        c.ellipse(g.x, g.y, r * v.kx, r * v.ky, 0, 0, TAU);
        c.stroke();
        const m = mouth(v, g);
        glow(c, m[0], m[1], 12 * k, "#9FF4FF", 0.8 * f); // design-lint-ignore: game art
      }
    } else if (kind === N_TIP && age < 40) {
      const q = bridgeAt(v, deal.map), t = age / 40, w = (id % 5 - 2) * 5 * k;
      for (let i = 0; i < 9; i++) {
        const u = clamp(t * 1.3), ang = -Math.PI * (0.12 + (0.76 * i) / 8), r = (12 + 15 * rand(i, id)) * k * u;
        c.fillStyle = `rgba(226,252,255,${0.95 * (1 - t)})`;
        c.beginPath();
        c.arc(q.x + w + Math.cos(ang) * r, q.y + Math.sin(ang) * r * 1.3 + 30 * u * u * k, (3.4 - 2 * t) * k, 0, TAU);
        c.fill();
      }
      for (const o of [0, 0.25]) hoop(c, q.x + w, q.y + 4 * k, (8 + 26 * clamp(t - o)) * k, `rgba(240,255,255,${0.8 * (1 - t)})`, 2 * k);
    } else if (kind === N_FELL) {
      const q = at(b, d, a === HELI);
      if (age < 30) blast(c, q[0], q[1], (a === FOOT || a === BIKE_KIND ? 14 : 22) * k, age / 30, id);
      if (e > 0 && age < 42 && !S.bare) texts.push(() => { c.globalAlpha = 1 - smooth(26, 42, age); word(c, `+${e}`, q[0], q[1] - (12 + 14 * smooth(0, 30, age)) * k, "#FFD65A", 12.5); }); // design-lint-ignore: game art
    } else if (kind === N_LEAK && !S.bare) {
      const q = px(v, deal.map.base.x, deal.map.base.y), t = age / 48;
      if (age < 20) glow(c, q[0], q[1] - 10 * k, 58 * k, "#FF3A2A", 0.6 * (1 - age / 20)); // design-lint-ignore: game art
      texts.push(() => { c.globalAlpha = 1 - smooth(0.6, 1, t); word(c, `−${e}`, q[0] + ((id % 5) - 2) * 15 * k, q[1] - (34 + 20 * t) * k, "#FF8078", 20); }); // design-lint-ignore: game art
    } else if ((kind === N_BUILD || kind === N_UP) && age < 26) {
      const p = deal.spots[a]!, q = px(v, p.x, p.y), t = age / 26;
      hoop(c, q[0], q[1], (16 + 20 * t) * k, rgba(kind === N_UP ? GOLD : VY_TOWER_COLOUR[b]!, (1 - t) ** 1.5), (4.5 - 3 * t) * k);
      glow(c, q[0], q[1] - 6 * k, 36 * k, kind === N_UP ? GOLD : VY_TOWER_COLOUR[b]!, 0.7 * (1 - t));
      if (kind === N_UP) for (let i = 0; i < 6; i++) { const w = (i / 6) * TAU; star(c, q[0] + Math.cos(w) * 24 * k, q[1] - 8 * k - 20 * t * k + Math.sin(w) * 10 * k, 5 * k, 1 - t); }
    } else if (kind === N_SELL && age < 46) {
      const p = deal.spots[a]!, q = px(v, p.x, p.y);
      texts.push(() => { c.globalAlpha = 1 - smooth(28, 46, age); word(c, `+${b}`, q[0], q[1] - (10 + age * 0.35) * k, "#FFD65A", 15); }); // design-lint-ignore: game art
    } else if (kind === N_CLEAR && !S.bare && a < VY_WAVES - 1) {
      const f = 1 - smooth(36, 48, age), y = v.head + 32 * v.ky + 20 * k;
      texts.push(() => { c.globalAlpha = f * smooth(0, 5, age); word(c, b ? `Wave ${a + 1}: ${b} lost` : `Wave ${a + 1} held`, v.W / 2, y, b ? "#FFB0A4" : "#FFE08A", 22); }); // design-lint-ignore: game art
    }
  }
  for (const f of texts) f();
  c.globalAlpha = 1;
  c.restore();
}

/* ================================ The world ================================ */

/** The base's health on its front: a bar and the number. */
function health(c: Ctx, v: VyView, x: number, y: number, hp: number): void {
  const k = v.s, w = 74 * k, h = 11 * k, top = y + 20 * k, f = clamp(hp / VY_BASE);
  c.fillStyle = "rgba(8,14,10,0.92)";
  c.beginPath();
  c.roundRect(x - w / 2 - 2, top - 2, w + 4, h + 4, h / 2 + 2);
  c.fill();
  if (f > 0) {
    c.fillStyle = f > 0.6 ? "#3ECF7C" : f > 0.3 ? "#FFB52E" : "#FF5A44"; // design-lint-ignore: game art
    c.beginPath();
    c.roundRect(x - w / 2, top, Math.max(h, w * f), h, h / 2);
    c.fill();
  }
  c.font = `800 ${Math.max(10, 10.5 * k)}px ${FONT}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  c.lineWidth = 3;
  c.strokeStyle = "rgba(8,14,10,0.9)";
  c.strokeText(String(hp), x, top + h / 2 + 0.5);
  c.fillStyle = "#FFFFFF";
  c.fillText(String(hp), x, top + h / 2 + 0.5);
}
function drawWorld(c: Ctx, S: Scene, s: VyState): void {
  const { v, deal, live, mem } = S, over = s.ended !== 0;
  drawGround(c, v, deal);
  const stats = vyStatsOf(s);
  for (const p of s.pools) {
    const [x, y] = px(v, p.x, p.y), r = p.r / VY_U, a = clamp(p.life / 30);
    c.globalAlpha = a;
    c.fillStyle = p.acid ? "rgba(70,110,22,0.85)" : "rgba(20,16,24,0.86)";
    c.beginPath();
    for (let i = 0; i <= 14; i++) { const w = (i / 14) * TAU, q = r * (0.86 + 0.14 * Math.sin(i * 3.1 + p.x)); c.lineTo(x + Math.cos(w) * q * v.kx, y + Math.sin(w) * q * v.ky); }
    c.closePath();
    c.fill();
    c.fillStyle = p.acid ? "rgba(190,255,90,0.5)" : "rgba(170,160,190,0.28)";
    c.beginPath();
    c.ellipse(x - r * 0.3 * v.kx, y - r * 0.3 * v.ky, r * 0.3 * v.kx, r * 0.14 * v.ky, -0.4, 0, TAU);
    c.fill();
    c.globalAlpha = 1;
  }
  const canLift = live && !over && s.phase === FIGHT && !s.up && s.winch > 68 && deal.waves[s.wave]!.mix.some(([k]) => k !== HELI && deal.map.ways[deal.way[k]!]!.gate >= 0);
  drawDeck(c, v, deal.map, s.lift / 24, canLift ? (S.still ? 0.5 : 0.35 + 0.35 * Math.sin(s.tick * 0.12)) : 0);
  if (!S.bare) drawWays(c, S, s);
  const guns: (Gun | null)[] = deal.spots.map((q, i) => {
    const g = s.guns[i], [x, y] = px(v, q.x, q.y);
    if (live && live.sel === i) { hoop(c, x, y, 25 * v.s, rgba(GOLD, 0.35), 7 * v.s); hoop(c, x, y, 25 * v.s, GOLD, 2.6 * v.s); }
    if (!g) {
      const beat = S.still ? 0.7 : 0.6 + 0.4 * Math.sin(s.tick * 0.12);
      if (live && live.arm >= 0 && !over) hoop(c, x, y, 25 * v.s, rgba(VY_TOWER_COLOUR[live.arm]!, beat), 3.4 * v.s);
      hammer(c, x, y, v.s * SOCKET);
      return null;
    }
    const off = S.off?.(i) ?? 0;
    turntable(c, g.k, g.tier, x, y, v.s * GUN, S.scale, off);
    const t = px(v, g.ax, g.ay), want = g.k === RADAR ? (S.still ? 21 : (s.tick * 0.12) % STEPS) : stepOf(t[0] - x, t[1] - y);
    let a = mem.aim[i];
    if (a === undefined || g.k === RADAR) a = want;
    else {
      const d = ((((want - a) % STEPS) + STEPS * 1.5) % STEPS) - STEPS / 2;
      a += S.still ? d : clamp(d, -1.3, 1.3);
    }
    mem.aim[i] = a;
    const name = gunName(g.k, g.path), mir = name ? mirrored(name, (a / STEPS) * 360, S.still ? undefined : mem.side[i]) : false;
    mem.side[i] = mir;
    return { i, g, x, y, step: a, mir, off };
  });
  // The chosen tower's reach, or what a pressed card would reach.
  if (live && live.sel >= 0 && !over) {
    const q = deal.spots[live.sel]!, [x, y] = px(v, q.x, q.y), g = s.guns[live.sel], p = live.preview;
    if (g && stats[live.sel]) reachRing(c, v, x, y, stats[live.sel]!.range, VY_TOWER_COLOUR[g.k]!, p ? 0.45 : 1);
    if (p) reachRing(c, v, x, y, vyStats(deal, q.high, p.k, p.path, p.tier).range, VY_TOWER_COLOUR[p.k]!);
  }
  const things: { y: number; draw: () => void }[] = [];
  for (const q of guns) if (q) {
    const shot = [...s.notes].reverse().find((n) => n[2] === q.i && (n[1] === N_BOLT || n[1] === N_LANCE || n[1] === N_THUMP)), since = shot ? s.tick - shot[0] : 99;
    const built = s.notes.find((n) => n[1] === N_BUILD && n[2] === q.i), rise = built ? s.tick - built[0] : 99;
    things.push({ y: q.y, draw: () => {
      const kick = since < 9 && !S.still ? (1 - since / 9) * (q.g.k === BOLT ? 2 : 4) * v.s : 0, yaw = (q.step / STEPS) * TAU;
      const pop = rise < 14 && !S.still ? 0.7 + 0.3 * smooth(0, 14, rise) + 0.1 * Math.sin((rise / 14) * Math.PI) : 1;
      drawGunOn(c, S, q.g.k, q.g.path, q.step, q.mir, q.x - Math.cos(yaw) * kick, q.y + Math.sin(yaw) * SEE_Y * kick, v.s * GUN * pop, q.off);
      // A gold arrow over a tower whose upgrade the purse can pay for.
      if (live && !over && !S.bare && q.g.tier < 2 && [0, 1].some((p) => (q.g.path < 0 || q.g.path === p) && s.coins >= vyUpPrice(deal, q.g, p))) {
        const [bx, by, r] = [q.x + 19 * v.s, q.y - 24 * v.s, 7.4 * v.s];
        c.fillStyle = INK;
        c.beginPath();
        c.arc(bx, by, r, 0, TAU);
        c.fill();
        lineOf(c, [[bx - 3.4 * v.s, by], [bx, by - 3.6 * v.s], [bx + 3.4 * v.s, by]], 2 * v.s, GOLD);
        lineOf(c, [[bx, by - 3 * v.s], [bx, by + 4 * v.s]], 2 * v.s, GOLD);
      }
    } });
  }
  const [bx, by] = px(v, deal.map.base.x, deal.map.base.y);
  things.push({ y: by + 4, draw: () => {
    drawBase(c, { s: v.s * BASE }, bx, by, S.look ?? { hearts: -1, dark: s.ended === 2 ? 1 : 0 }, S.scale, S.still ? 0 : s.tick);
    if (!S.bare || over) health(c, v, bx, by, s.hp);
  } });
  const left = 1 - (S.gone ?? 0);
  if (left > 0) for (const f of s.foes) things.push({ y: px(v, f.x, f.y)[1] + (f.k === HELI ? 9999 : 0), draw: () => drawFoe(c, S, s, f, left) });
  things.sort((a, b) => a.y - b.y);
  for (const t of things) t.draw();
  drawFight(c, S, s, guns);
}

/* ================================ The whole picture ================================ */

const stray = vyMemory();
function sceneOf(c: Ctx, s: VyState, size: CanvasSize, live: VyLive | null, play: boolean): Scene {
  const v = vyView(size.width, size.height, play), mem = live?.mem ?? stray;
  if (!live) Object.assign(stray, vyMemory());
  remember(mem, s);
  if (!s.ended) mem.endAt = 0;
  else if (!mem.endAt) mem.endAt = performance.now();
  const past = s.ended ? { past: live ? Math.floor((performance.now() - mem.endAt) * 0.06) : 99 } : {};
  return { ...past, v, deal: vyDealOf(s), scale: sizeOf(c, v.s * GUN), still: !live || reducedMotion(), mem, live };
}
/** Lists what the round will need painted, soonest first: its new towers as built, then its enemies, then the upgrades. */
function plan(S: Scene, s: VyState): void {
  const id = `${s.seed}|${s.lv}|${S.scale}`;
  if (S.mem.warmed === id) return;
  S.mem.warmed = id;
  loadOutpostPaint();
  const list: { k: Model; step: number }[] = [], { deal } = S;
  const held = new Set([...deal.shop, ...(deal.twist.tower >= 0 ? [deal.twist.tower] : [])]);
  const gun = (k: number, p: number, by: number) => {
    const name = gunName(k, p);
    if (name && paintLikely(name)) return;
    for (let i = 0; i < STEPS; i += by) if (k !== ARC || i === 0) list.push({ k: solidGun(k, p), step: i });
  };
  for (const k of held) gun(k, -1, 4);
  for (const w of deal.waves) for (const [k] of w.mix) {
    if (k !== MEDIC && paintLikely(RAIDER_PAINT[k]!)) continue;
    const m: Model[] = k === FOOT ? ["inf0", "inf1", "inf2"] : k === SHIELD ? ["car0", "car1"] : k === MEDIC ? ["medic"] : [(["inf1", "bike", "car", "heli"] as const)[k]!];
    for (let i = 0; i < STEPS; i += 1) for (const q of m) list.push({ k: q, step: i });
  }
  for (const by of [2, 1]) for (const p of [-1, 0, 1]) for (const k of held) gun(k, p, by);
  valleyAhead(list, S.scale);
}

/** The live field (`live`), or a still of it (a replay, a reveal, a card). `play`: with room for the strip and the tray. */
export function drawVy(c: Ctx, s: VyState, size: CanvasSize, live: VyLive | null, play = live !== null): void {
  valleyPaints(live !== null);
  const S = sceneOf(c, s, size, live, play);
  // For the framed desktop screen's side board.
  noteHud({ label: "Wave", value: `${Math.min(VY_WAVES, s.wave + 1)} / ${VY_WAVES}`, desk: true });
  noteHud({ label: "Coins", value: String(s.coins), desk: true });
  drawWorld(c, S, s);
  if (live) {
    plan(S, s);
    paintOn(3);
  }
}
/** The run summary's picture, with no routes on it; where things are, for its labels. */
export function drawVyStill(c: Ctx, s: VyState, size: CanvasSize): { spots: P2[]; base: P2; k: number } {
  valleyPaints(false);
  const S = { ...sceneOf(c, s, size, null, false), bare: true };
  drawWorld(c, S, s);
  return { spots: S.deal.spots.map((q) => px(S.v, q.x, q.y)), base: px(S.v, S.deal.map.base.x, S.deal.map.base.y), k: S.v.s };
}
/** The intro's still: a proved Normal deal, how far in, and its run so far (outpost-valleys-check keeps it true). */
export const VY_STILL: { readonly seed: number; readonly ticks: number; readonly run: readonly (readonly [number, number, number, number])[] } = {
  seed: 426138695, ticks: 2232,
  run: [[82, 1, 1, 4], [127, 1, 3, 0], [196, 4, 0, 0], [320, 5, 0, 1], [545, 1, 5, 0], [590, 2, 1, 0], [635, 2, 3, 1], [704, 4, 0, 0], [847, 5, 0, 1], [912, 5, 0, 0], [1172, 2, 5, 0], [1217, 1, 2, 6], [1286, 4, 0, 0], [1433, 5, 0, 1], [1898, 2, 2, 0], [1943, 1, 4, 7], [1988, 2, 4, 0], [2057, 4, 0, 0], [2129, 5, 0, 1], [2181, 5, 0, 0], [2217, 5, 0, 1]],
};
/** A round part played, for the intro's picture and the checks: `events` up to a tick. */
export function vyStill(seed: number, level: VyLevel, ticks: number, events: readonly (readonly [number, number, number, number])[]): VyState {
  const g = vyGameFor(level);
  let s = vyStart(vyDeal(seed, level)), at = 0;
  while (s.tick < ticks && !s.ended) {
    const e = events[at], due = e && e[0] === s.tick + 1;
    s = g.step(s, due ? { t: e[0], k: VY_INPUT, a: e[1], b: e[2], c: e[3], d: 0 } : null);
    if (due) at += 1;
  }
  return s;
}

/** The ground round the field, behind the canvas: the grass everywhere, and on a wide stage the river and roads to its sides. */
export function vyMeadow(c: Ctx, view: ArenaSceneView, s: Pick<VyState, "seed" | "lv">): void {
  const k = 1 / view.scale, side = Math.max(0, -view.left, view.right - view.worldW) / k;
  c.save();
  c.scale(k, k);
  drawGrass(c, view.left / k, 0, view.right / k, view.bottom / k, 1.5);
  if (side > 24) {
    valleyPaints(false);
    paintGround(c, { ...vyView(view.worldW / k, view.worldH / k), side }, vyDealOf(s), 1);
  }
  c.restore();
}

/* ================================ The finishes ================================ */

/** The finishes' lengths, ms (the signed clips' own). */
export const VY_FINISH_MS = { win: 4000, loss: 4000 } as const;

/** The six waves at the head of the finish: gold held clean, teal held clean and sent early, red with losses. */
function wavePips(c: Ctx, S: Scene, s: VyState, lit: number, flare: number): P2[] {
  const { v } = S, w = Math.min(v.W - 20, 300), x = (v.W - w) / 2, y = 15, h = 32, step = (w - 24) / VY_WAVES, at: P2[] = [];
  c.save();
  c.beginPath();
  c.roundRect(x, y, w, h, 16);
  c.fillStyle = "rgba(24,34,26,0.93)";
  c.fill();
  c.strokeStyle = "rgba(150,150,118,0.6)";
  c.lineWidth = 1.2;
  c.stroke();
  for (let i = 0; i < VY_WAVES; i++) {
    const o = s.out[i], clean = o && o[1] === 0, early = clean && o[0] > 0, q: P2 = [x + 12 + (i + 0.5) * step, y + h / 2], on = i < lit;
    at.push(q);
    c.beginPath();
    c.roundRect(q[0] - step / 2 + 3, q[1] - 4.5, step - 6, 9, 4.5);
    c.fillStyle = !o ? "rgba(120,124,104,0.4)" : !clean ? "#E4574A" : early && on ? "#5FEBDD" : "#FFCB3D"; // design-lint-ignore: game art
    c.fill();
    if (i === flare - 1) { glow(c, q[0], q[1], 24, "#D8FFFA", 0.85); star(c, q[0], q[1], 14, 1); } // design-lint-ignore: game art
  }
  c.restore();
  return at;
}

/**
 * The end of the round (`p` 0 to 1), as signed. Held: gold runs down every road to the base, the crystal rises over its bowl,
 * and a thread of light carries each wave sent early and held clean to its place at the head. Fallen: the crystal cracks and
 * goes dark, the heat runs back up the way the last enemy came, the towers go out, then come back one by one.
 */
export function drawVyRoundEnd(c: Ctx, s: VyState, size: CanvasSize, won: boolean, p: number, live: VyLive | null): void {
  valleyPaints(live !== null);
  const S = { ...sceneOf(c, s, size, live ? { ...live, sel: -1, arm: -1, preview: null } : null, true), bare: true } as Scene;
  if (live) paintOn(8);
  // `t` is the signed clip's own clock, s.
  const { v, deal } = S, t = p * 4.25, k = v.s * BASE * 1.25, map = deal.map;
  const [cx, cy] = px(v, map.base.x, map.base.y), by = cy - 15.5 * SEE_Z * v.s * BASE;
  const tick = reducedMotion() ? 0 : t * 60;
  const apart = () => {
    // Behind the base, so the light ends at its wall.
    c.beginPath();
    c.rect(0, 0, v.W, v.H);
    c.rect(cx - 55 * v.s * BASE, cy - 20 * v.s * BASE, 110 * v.s * BASE, 62 * v.s * BASE);
    c.clip("evenodd");
  };
  if (won) {
    const lift = smooth(1.3, 1.85, t);
    S.look = { hearts: -1, lift };
    S.past = tick || 99;
    drawWorld(c, S, s);
    c.save();
    c.lineCap = c.lineJoin = "round";
    const run = clamp((t - 0.25) / 1.15), soft = lerp(1, 0.42, smooth(1.5, 2, t));
    if (run > 0) {
      const front: P2[] = [];
      apart();
      for (const w of map.ways) for (const line of w.up ? [w.down, w.up] : [w.down]) {
        const q = part(linePx(v, line), 0, run);
        if (q.length < 2) continue;
        lineOf(c, q, 13 * v.s, rgba(GOLD, 0.14 * soft));
        lineOf(c, q, 6 * v.s, rgba(GOLD, 0.36 * soft));
        lineOf(c, q, 1.9 * v.s, `rgba(255,240,176,${lerp(1, 0.8, smooth(1.5, 2, t))})`);
        front.push(q[q.length - 1]!);
      }
      if (run < 1) for (const q of front) { glow(c, q[0], q[1], 16 * v.s, "#FFF2B8", 0.9); star(c, q[0], q[1], 13 * v.s, 1); } // design-lint-ignore: game art
    }
    c.restore();
    c.save();
    c.lineCap = "round";
    if (lift > 0) {
      const wide = lerp(70, 44, smooth(2, 2.7, t)) * smooth(1.35, 1.8, t) * k;
      c.beginPath();
      c.ellipse(cx, by + 4 * k, wide, wide * 0.3, 0, -0.32 * Math.PI, 1.32 * Math.PI);
      c.strokeStyle = rgba(GOLD, 0.4 * lift);
      c.lineWidth = 5 * k;
      c.stroke();
      c.strokeStyle = `rgba(255,232,150,${lift})`;
      c.lineWidth = 1.8 * k;
      c.stroke();
    }
    const clean = s.out.map((o, i) => (o[0] > 0 && o[1] === 0 ? i : -1)).filter((i) => i >= 0);
    let lit = 0, flare = 0;
    clean.forEach((w, j) => { const a = 1.86 + j * 0.3; if (t >= a + 0.4) { lit = w + 1; if (t < a + 0.6) flare = w + 1; } });
    const pips = wavePips(c, S, s, lit, flare);
    clean.forEach((w, j) => {
      const a = 1.86 + j * 0.3, f = clamp((t - a) / 0.4);
      if (f <= 0 || t > a + 0.7) return;
      const from: P2 = [cx, by - 50 * k], to = pips[w]!, bend = (j - 2) * 30;
      const arc = Array.from({ length: 26 }, (_, i): P2 => { const q = i / 25; return [lerp(from[0], to[0], q) + Math.sin(q * Math.PI) * bend, lerp(from[1], to[1], q)]; });
      const q = part(arc, 0, smooth(0, 1, f)), fade = 1 - smooth(a + 0.42, a + 0.7, t);
      if (q.length < 2) return;
      lineOf(c, q, 6 * v.s, rgba(CYAN, 0.24 * fade));
      lineOf(c, q, 1.7 * v.s, `rgba(170,246,255,${0.95 * fade})`);
      if (f < 1) star(c, q[q.length - 1]![0], q[q.length - 1]![1], 9 * v.s, 1);
    });
    c.restore();
    return;
  }
  const out = smooth(0.5, 1.35, t), order = s.guns.map((g, i) => (g ? i : -1)).filter((i) => i >= 0);
  const spot = (i: number) => px(v, deal.spots[i]!.x, deal.spots[i]!.y), far = (i: number) => Math.hypot(spot(i)[0] - cx, spot(i)[1] - cy);
  // They come back from the base outwards.
  order.sort((a, b) => far(a) - far(b));
  const gap = Math.min(0.24, 1.5 / Math.max(1, order.length)), back = (i: number) => smooth(0, 0.42, t - 2 - order.indexOf(i) * gap);
  S.off = (i) => out * (1 - back(i));
  S.past = tick || 99;
  S.gone = smooth(0.45, 1.2, t);
  const cracked = smooth(0.12, 0.3, t);
  S.look = { hearts: -1, dark: smooth(0.12, 0.42, t), hot: cracked * (1 - smooth(1, 1.6, t)), crack: smooth(3.85, 4.2, t) };
  drawWorld(c, S, s);
  c.save();
  c.fillStyle = `rgba(26,20,48,${0.42 * smooth(0.45, 1.5, t)})`;
  c.fillRect(0, 0, v.W, v.H);
  c.lineCap = c.lineJoin = "round";
  // The way of the one that broke through: heat runs back along it and leaves a dark scar.
  const last = S.mem.leak ?? { k: FOOT, up: 0 };
  const way = last.k === HELI ? map.air[deal.way[HELI]!]! : ((w) => (last.up && w.up ? w.up : w.down))(map.ways[deal.way[last.k]!]!);
  const r = linePx(v, way), deep = 0.56, run = smooth(0.4, 1.7, t) * deep;
  c.save();
  apart();
  const scar = part(r, 1 - run, 1);
  if (scar.length > 1) {
    lineOf(c, scar, 6.4 * v.s, "rgba(74,26,38,0.8)");
    const hot = part(r, 1 - run, Math.min(1, 1 - run + 0.16)), f = 1 - smooth(1.45, 1.9, t);
    if (hot.length > 1 && f > 0) {
      lineOf(c, hot, 11 * v.s, `rgba(255,90,40,${0.4 * f})`);
      lineOf(c, hot, 5 * v.s, `rgba(255,126,70,${0.9 * f})`);
      lineOf(c, hot, 1.8 * v.s, `rgba(255,236,210,${f})`);
    }
  }
  c.restore();
  for (const q of [0, 0.16, 0.32]) {
    const f = clamp((t - 0.14 - q) / 0.95);
    if (f <= 0 || f >= 1) continue;
    c.beginPath();
    c.ellipse(cx, by + 3 * k, (24 + 74 * f) * k, (9 + 32 * f) * k, 0, 0, TAU);
    c.strokeStyle = `rgba(240,176,96,${0.9 * (1 - f)})`;
    c.lineWidth = 1.8 * k;
    c.stroke();
  }
  const blink = clamp((t - 0.1) / 0.32);
  if (blink > 0 && blink < 1) blast(c, cx, by, 40 * k, blink, 5);
  // The towers that come back stand over the dusk.
  for (const i of order) {
    const f = back(i);
    if (f <= 0) continue;
    const [x, y] = spot(i), g = s.guns[i]!, q = v.s * GUN;
    c.globalAlpha = f;
    glow(c, x, y - 6 * q, 42 * q, "#8FEFFF", 0.4); // design-lint-ignore: game art
    drawGunOn(c, S, g.k, g.path, S.mem.aim[i] ?? 0, S.mem.side[i] ?? false, x, y, q, 0);
    c.globalAlpha = 1;
    const wide = lerp(38, 29, f) * q;
    hoop(c, x, y, wide, rgba(CYAN, 0.35 * f), 7 * q);
    hoop(c, x, y, wide, `rgba(190,248,255,${f})`, 2.2 * q);
    star(c, x + 15 * q, y - 15 * q, 9 * q, Math.sin(clamp((t - 2 - order.indexOf(i) * gap) / 0.8) * Math.PI) * 0.9 + 0.1 * f);
  }
  const z = v.s * BASE;
  if (S.look.crack) crystal(c, cx, cy - 15.5 * SEE_Z * z - 2 * z, 1.12 * z, 0, 1, S.look.crack, 0);
  c.restore();
  wavePips(c, S, s, VY_WAVES, 0);
}
