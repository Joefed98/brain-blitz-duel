/**
 * Gold Rush's signed December 2026 look for the deep dig (goldrushRev 3; docs/arcade-standard/goldrush.md): a pixel mine
 * of four different grounds that the camera follows down, nine cells across, the spiral digger, the depth in words and on
 * a slim gauge down the left side, and the finishes: the depot's gold running through every tunnel, or the load falling
 * back down the shaft as the lights go out. The two round buttons are the stage's own (puzzles/goldrush2.tsx).
 *
 * goldrushRev 4 (2 Jan 2027) draws the digger and the finds at the signed size, in the places the sim has them (gr4Body, GR4_FIND_HALF).
 * Everything that stands in a cell is drawn within 2 px of it (goldrushRev 4's finds: of what the sim lets the digger touch). A mover is drawn between the cell it left and the cell the
 * sim has it in. Display only: it reads the state and never writes to it.
 */
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { reducedMotion } from "./art.renderer";
import { artCanvas, artContext, type ArtCanvas } from "./cache.renderer";
import {
  goldrush2LayerOf, goldrush2LayerTop, goldrush2RulesFor, GOLDRUSH_REV_SIZE, gr2IsGem, gr4Body, GR2_DOWN, GR2_BLAST_RADIUS, GR2_COLS, GR2_DEPOT, GR2_EMPTY, GR2_FALL_TICKS, GR2_GEM, GR2_LEFT, GR2_RECOVER_TICKS,
  GR2_RESPAWN_TICKS, GR2_ROCK, GR2_WOBBLE_TICKS, type Goldrush2Pop, type Goldrush2State, type Gr4Body,
} from "./goldrush2";
import { bakeCell, bodyArt, charge, depot, DRILL_AT, DRILL_REST, drawDigger4, drillArt, dusk, GEM_LIGHT, N, objectArt, STRATA } from "./goldrushArt.renderer";
import { banked, endClock, type EndClock } from "./retroEnd.renderer";
import type { ArenaSceneView } from "./arenaScene.renderer";
import { sidePanel, type FootSize } from "./retroFoot.renderer";
import { bits, clamp, crisp, css, easeIn, easeOut, glow, hash, lerp, mix, neon, pixelArt, puff, sheet, smooth, spark, starburst, TAU, type Ctx } from "./retroGlow.renderer";

/** The finish's length (ms), win or loss. */
export const GOLDRUSH_FINISH_MS = 2_700;
/** Cells across the screen: the signed camera. */
export const GOLDRUSH_ACROSS = 9;
const AW = GOLDRUSH_ACROSS * N;
/** Rows of bedrock under the last one, so the bottom of the mine stays clear of the round buttons. */
const FLOOR = 4;
/** How far past the side walls the camera goes (art px): the gauge stands on the wall there, not on a cell. */
const MARGIN = 12;
const FONT = "'Archivo', system-ui, sans-serif";
const GOLD = "#FFB51E";
const CYAN = "#58E8FF";

/* ── where things are ── */
const colOf = (c: number) => c % GR2_COLS;
const rowOf = (c: number) => Math.floor(c / GR2_COLS);
interface Digger {
  x: number;
  y: number;
  /** Its heading, 0 to 1 through the move, and whether that move is a dig. */
  dx: number;
  dy: number;
  p: number;
  digging: boolean;
  /** The drill's length (art px) from the body. */
  drill: number;
  /** goldrushRev 4: how far it reaches, as the sim has it (null before). */
  body: Gr4Body | null;
}
/** The digger as drawn: cells, and the drill's reach. The drill leads into the cell being dug, never past it. */
export function goldrushDigger(s: Goldrush2State): Digger {
  const going = s.busy > s.tick && s.moveTicks > 0;
  const p = going ? 1 - (s.busy - s.tick) / s.moveTicks : 1;
  const step = s.at - s.from;
  const home = s.at === GR2_DEPOT && s.from === GR2_DEPOT;
  const dy = Math.abs(step) === GR2_COLS ? Math.sign(step) : home ? 1 : 0;
  const dx = dy ? 0 : Math.abs(step) === 1 ? step : s.face === GR2_LEFT ? -1 : 1;
  const start = s.busy - s.moveTicks;
  const digging = going && s.pops.some((q) => q.t === start && q.c === s.at && (q.k === 1 || q.k === 2 || q.k === 12));
  if (s.rev === GOLDRUSH_REV_SIZE) {
    const body = gr4Body(s);
    return { x: colOf(s.from) + (colOf(s.at) - colOf(s.from)) * p, y: rowOf(s.from) + (rowOf(s.at) - rowOf(s.from)) * p, dx: body.dx, dy: body.dy, p, digging, drill: body.tip - DRILL_AT, body };
  }
  const reach = digging ? N * (easeOut(p / 0.4) - p) : 0;
  return { x: colOf(s.from) + (colOf(s.at) - colOf(s.from)) * p, y: rowOf(s.from) + (rowOf(s.at) - rowOf(s.from)) * p, dx, dy, p, digging, drill: DRILL_REST + Math.max(0, reach), body: null };
}
/** What the camera looks at: the digger, or on its way back to the depot the way up to it. */
function lookAt(s: Goldrush2State, d: Digger): { x: number; y: number } {
  if (!s.out) return d;
  const k = smooth(0.18, 0.8, 1 - (s.out - s.tick) / GR2_RESPAWN_TICKS);
  return { x: lerp(d.x, GR2_DEPOT, k), y: lerp(d.y, 0, k) };
}
function aim(s: Goldrush2State, d: Digger, AH: number): { x: number; y: number } {
  const at = lookAt(s, d);
  return {
    x: clamp((at.x + 0.5) * N - AW / 2, -MARGIN, GR2_COLS * N + MARGIN - AW),
    y: clamp((at.y + 0.5) * N - AH * (AH > 350 ? 0.47 : 0.38), -N, (s.rows + FLOOR - 0.5) * N - AH),
  };
}

/* ── the cave, baked once and patched where the digging changes it ── */
interface View {
  cave: ArtCanvas;
  c: Ctx;
  rows: number;
  /** The grid it was baked from, and what each cell still waits for (1: stale). */
  grid: readonly number[];
  stale: Uint8Array;
  left: number;
  camX: number;
  camY: number;
  tick: number;
  /** The ground as it was before the tile being dug opened, three cells square round it. */
  before: ArtCanvas | null;
  bite: { c: number; start: number; was: number } | null;
}
const views = new WeakMap<object, View>();
let latest: View | null = null;
const WIDE = GR2_COLS + 2;

function openView(s: Goldrush2State): View | null {
  const cave = artCanvas(WIDE * N, (s.rows + FLOOR) * N);
  const c = cave && (artContext(cave) as Ctx | null);
  if (!cave || !c || typeof c.createImageData !== "function") return null;
  // Until a cell is baked it shows its own layer's plain ground.
  for (let j = 1; j < s.rows + FLOOR; j++) {
    c.fillStyle = css(mix(STRATA[goldrush2LayerOf(Math.min(j, s.rows - 1), s.rows)]![0], "#0A0618", 0.5));
    c.fillRect(0, j * N, WIDE * N, N);
  }
  const cells = WIDE * (s.rows + FLOOR);
  const stale = new Uint8Array(cells).fill(1);
  stale.fill(0, 0, WIDE);
  return { cave, c, rows: s.rows, grid: s.grid, stale, left: cells - WIDE, camX: 0, camY: 0, tick: -1, before: artCanvas(N * 3, N * 3), bite: null };
}
const nowMs = () => (typeof performance === "undefined" ? 0 : performance.now());

function follow(ctx: Ctx, s: Goldrush2State, d: Digger, AH: number): View | null {
  let v = views.get(ctx) ?? null;
  let changed: number[] = [];
  if (v && v.grid !== s.grid && v.rows === s.rows) {
    for (let k = 0; k < s.grid.length; k++) if (v.grid[k] !== s.grid[k]) changed.push(k);
  }
  const fresh = !v || v.rows !== s.rows || changed.length > 80;
  if (fresh) {
    v = openView(s);
    if (!v) return null;
    changed = [];
    views.set(ctx, v);
  }
  const view = v!;
  const to = aim(s, d, AH);
  const step = s.tick - view.tick;
  if (view.tick < 0 || step < 0 || step > 20) {
    view.camX = to.x;
    view.camY = to.y;
  } else if (step > 0) {
    const ease = 1 - 0.86 ** step;
    view.camX += (to.x - view.camX) * ease;
    view.camY += (to.y - view.camY) * ease;
  }
  view.tick = s.tick;
  if (changed.length) {
    if (d.digging && changed.includes(s.at) && view.before) {
      const b = artContext(view.before) as Ctx | null;
      b?.clearRect(0, 0, N * 3, N * 3);
      b?.drawImage(view.cave, colOf(s.at) * N, (rowOf(s.at) - 1) * N, N * 3, N * 3, 0, 0, N * 3, N * 3);
      view.bite = { c: s.at, start: s.busy - s.moveTicks, was: view.grid[s.at]! };
    }
    for (const k of changed) {
      for (let j = Math.max(1, rowOf(k) - 1); j <= rowOf(k) + 1; j++) {
        for (let i = colOf(k) - 1; i <= colOf(k) + 1; i++) {
          const q = j * WIDE + i + 1;
          if (!view.stale[q]) view.left += 1;
          // The cell itself first.
          view.stale[q] = j === rowOf(k) && i === colOf(k) ? 2 : Math.max(1, view.stale[q]!);
        }
      }
    }
    view.grid = s.grid;
  }
  if (view.left) bake(view, s, AH, s.tick > 0 && fresh);
  latest = view;
  return view;
}
/** Bakes what waits: what just opened, then what is on screen, then outwards from it, a few ms a frame. */
function bake(view: View, s: Goldrush2State, AH: number, all: boolean): void {
  const until = nowMs() + (all ? 5_000 : arcadeReducedEffects() ? 5 : 8);
  const top = Math.max(1, Math.floor(view.camY / N));
  const end = Math.min(view.rows + FLOOR - 1, Math.floor((view.camY + AH) / N));
  const one = (j: number, i: number): boolean => {
    const q = j * WIDE + i;
    view.stale[q] = 0;
    view.left -= 1;
    bakeCell(view.c, s, i - 1, j);
    return nowMs() < until;
  };
  for (let j = top; j <= end; j++) for (let i = 0; i < WIDE; i++) if (view.stale[j * WIDE + i] === 2 && !one(j, i)) return;
  // The ground in view is finished whatever it takes once play is on: a jump of the camera never shows it bare.
  const must = s.tick > 0;
  for (let j = top; j <= end; j++) for (let i = 0; i < WIDE; i++) if (view.stale[j * WIDE + i] && !one(j, i) && !must) return;
  if (all || nowMs() >= until) return;
  for (let r = 1; r < view.rows + FLOOR; r++) {
    for (const j of [end + r, top - r]) {
      if (j < 1 || j >= view.rows + FLOOR) continue;
      for (let i = 0; i < WIDE; i++) if (view.stale[j * WIDE + i] && !one(j, i)) return;
    }
  }
}

/* ── the pieces ── */
/** Which rock each cell shows, brown or grey. Kept from frame to frame, so a rock that falls keeps its own look. */
const looks = new WeakMap<View, Map<number, number>>();
/** A rock as the lamp lights it: pale stone needs far less added light than the dark ground, or it burns out to white. */
const dims = new WeakMap<object, ArtCanvas>();
function dimmed(art: ArtCanvas): ArtCanvas {
  const had = dims.get(art);
  if (had) return had;
  const out = artCanvas(art.width, art.height);
  const c = out && (artContext(out) as Ctx | null);
  if (!out || !c) return art;
  c.drawImage(art, 0, 0);
  c.globalCompositeOperation = "source-atop";
  c.fillStyle = "rgba(0,0,0,0.76)";
  c.fillRect(0, 0, art.width, art.height);
  dims.set(art, out);
  return out;
}
/** Everything standing in the cells between two rows, in art px from (ox, oy). */
function things(ctx: Ctx, view: View, s: Goldrush2State, r0: number, r1: number, ox: number, oy: number, eaten: number, lamplit = false): void {
  const moving = new Map(s.loose.map((l) => [l.c, l]));
  const look = looks.get(view) ?? new Map<number, number>();
  looks.set(view, look);
  // From the bottom up, so a rock that has just fallen still finds its look in the cell it left.
  for (let j = Math.min(s.rows - 1, r1); j >= Math.max(1, r0); j--) {
    for (let i = 0; i < GR2_COLS; i++) {
      const c = j * GR2_COLS + i;
      const cell = s.grid[c]!;
      if (cell !== GR2_ROCK) look.delete(c);
      if ((cell !== GR2_ROCK && cell < GR2_GEM) || c === eaten) continue;
      if (cell === GR2_ROCK && !look.has(c)) look.set(c, (moving.get(c)?.st === 2 ? look.get(c - GR2_COLS) : undefined) ?? c);
      const whole = s.rev === GOLDRUSH_REV_SIZE && cell !== GR2_ROCK;
      const own = objectArt(cell, look.get(c) ?? c, whole);
      if (!own) continue;
      const art = lamplit && cell === GR2_ROCK ? dimmed(own) : own;
      const l = moving.get(c);
      let dx = 0;
      let dy = 0;
      const calm = reducedMotion();
      if (l?.st === 1 && !calm) dx = Math.floor(s.tick / 3) % 2 ? 1 : -1;
      // Falling: it slides down from the cell it has just left.
      else if (l?.st === 2 && !s.pops.some((q) => q.k === 11 && q.c === c && s.tick - q.t <= GR2_WOBBLE_TICKS + GR2_FALL_TICKS)) dy = -(l.t / GR2_FALL_TICKS) * N;
      const w = art.width;
      ctx.drawImage(art, Math.round(i * N + N / 2 - w / 2 + dx - ox), Math.round((whole ? j * N + (N - art.height) / 2 : j * N + N - art.height + (cell === GR2_ROCK ? 0 : 1)) + dy - oy));
      // Reduce Motion: one about to fall is marked, not shaken.
      if (l?.st === 1 && calm) {
        ctx.fillStyle = "#FFB547";
        ctx.fillRect(Math.round(i * N - ox) + 1, Math.round(j * N + N - oy) - 1, N - 2, 1);
        ctx.fillRect(Math.round(i * N - ox) + 1, Math.round(j * N - oy), N - 2, 1);
      }
    }
  }
}
const LAMP = 150;
/** The digger's own light: all round it, and a beam ahead. Black where it does not reach. */
const lampMask = (dir: number): ArtCanvas | null =>
  sheet(`gr-lamp:${dir}`, LAMP, LAMP, 1, (c) => {
    const im = c.createImageData(LAMP, LAMP);
    const a = [0, Math.PI / 2, Math.PI, -Math.PI / 2][dir]!;
    for (let y = 0; y < LAMP; y++) {
      for (let x = 0; x < LAMP; x++) {
        const dx = x - LAMP / 2;
        const dy = y - LAMP / 2;
        const q = Math.hypot(dx, dy) + 1;
        const beam = Math.cos(Math.atan2(dy, dx) - a);
        const edge = smooth(LAMP / 2, LAMP / 2 - 14, q);
        const l = Math.min(1, (0.95 * Math.exp(-((q / 34) ** 2)) + (beam > 0.55 ? 1.05 * ((beam - 0.55) / 0.45) * Math.exp(-q / 58) : 0)) * edge);
        const k = (y * LAMP + x) * 4;
        im.data[k] = 255 * l;
        im.data[k + 1] = 222 * l;
        im.data[k + 2] = 165 * l;
        im.data[k + 3] = 255;
      }
    }
    c.putImageData(im, 0, 0);
  });
let lampLayer: { art: ArtCanvas; c: Ctx } | null = null;
function lamp(ctx: Ctx, s: Goldrush2State, view: View, d: Digger, ox: number, oy: number, a: number): void {
  if (a <= 0.02) return;
  const X = Math.round((d.x + 0.5) * N);
  const Y = Math.round((d.y + 0.5) * N);
  if (arcadeReducedEffects()) return glow(ctx, X - ox, Y - oy, 46, "#FFC880", 0.42 * a);
  const mask = lampMask(d.dx > 0 ? 0 : d.dy > 0 ? 1 : d.dx < 0 ? 2 : 3);
  if (!lampLayer) {
    const art = artCanvas(LAMP, LAMP);
    const c = art && (artContext(art) as Ctx | null);
    if (art && c) lampLayer = { art, c };
  }
  if (!mask || !lampLayer) return;
  const L = lampLayer.c;
  const x0 = X - LAMP / 2;
  const y0 = Y - LAMP / 2;
  L.globalCompositeOperation = "source-over";
  L.fillStyle = "#000000";
  L.fillRect(0, 0, LAMP, LAMP);
  L.drawImage(view.cave, x0 + N, y0, LAMP, LAMP, 0, 0, LAMP, LAMP);
  things(L, view, s, Math.floor(y0 / N), Math.floor((y0 + LAMP) / N) + 1, x0, y0, -1, true);
  L.globalCompositeOperation = "multiply";
  L.drawImage(mask, 0, 0);
  const was = ctx.globalAlpha;
  ctx.globalCompositeOperation = "lighter";
  for (const k of [1, 0.7]) {
    ctx.globalAlpha = was * a * k;
    ctx.drawImage(lampLayer.art, x0 - ox, y0 - oy);
  }
  ctx.globalAlpha = was;
  ctx.globalCompositeOperation = "source-over";
}
function drawDigger(ctx: Ctx, s: Goldrush2State, d: Digger, ox: number, oy: number): void {
  const upright = d.dy !== 0;
  if (d.body) {
    const shake = d.digging && !reducedMotion() ? (Math.floor(s.tick / 2) % 2 ? 0.5 : -0.5) : 0;
    ctx.save();
    ctx.translate((d.x + 0.5) * N - ox + (upright ? shake : 0), (d.y + 0.5) * N - oy + (upright ? 0 : shake));
    ctx.scale(upright ? 1 : d.dx, upright ? d.dy : 1);
    drawDigger4(ctx, upright, d.body, s.carried, s.hull < 2, d.digging ? s.tick / 7 : s.busy > s.tick ? s.tick / 14 : 0);
    ctx.restore();
    return;
  }
  const body = bodyArt(upright, s.carried, s.hull < 2);
  const going = s.busy > s.tick;
  const turn = d.digging ? s.tick / 7 : going ? s.tick / 14 : 0;
  const drill = drillArt(d.drill, turn, upright);
  if (!body || !drill) return;
  const bite = d.digging && !reducedMotion() ? (Math.floor(s.tick / 2) % 2 ? 0.5 : -0.5) : 0;
  ctx.save();
  ctx.translate((d.x + 0.5) * N - ox + (upright ? bite : 0), (d.y + 0.5) * N - oy + (upright ? 0 : bite));
  // Its tip stands `drill` ahead of where the body ends; the rest of it is behind the collar.
  if (upright) {
    ctx.scale(1, d.dy);
    ctx.drawImage(drill, -Math.floor(drill.width / 2), DRILL_AT + d.drill - (drill.height - 1));
    ctx.drawImage(body, -12, -12);
  } else {
    ctx.scale(d.dx, 1);
    ctx.drawImage(drill, DRILL_AT + d.drill - (drill.width - 1), -1 - Math.floor(drill.height / 2));
    ctx.drawImage(body, -12, -12);
  }
  ctx.restore();
}
const coinArt = (turn: number): ArtCanvas | null =>
  pixelArt(`gr-coin${turn}`, 24, 24, 24 / 15, (x) => {
    x.translate(12, 12);
    x.scale([1, 0.72, 0.36][turn]!, 1);
    for (const [r, q, dx] of [[11.4, "#7A3E02", 0], [10, "#F09A12", 0], [9, "#FFD83A", -0.5], [6, "#B86A08", 0], [4.8, "#FFC22E", 0]] as const) {
      x.fillStyle = q;
      x.beginPath();
      x.arc(dx, dx, r, 0, TAU);
      x.fill();
    }
    x.fillStyle = "#FFFBD0";
    x.fillRect(-7, -6, 4, 3);
    x.fillRect(-3, -3, 3, 2);
  });
/** One gold coin, turning; `tail` draws the light it leaves behind it. */
function coin(ctx: Ctx, x: number, y: number, r: number, turn: number, a = 1, tail: readonly [number, number] | null = null): void {
  if (a <= 0.01) return;
  const was = ctx.globalAlpha;
  if (tail && !arcadeReducedEffects()) {
    const L = Math.hypot(tail[0], tail[1]) || 1;
    const nx = (-tail[1] / L) * r * 0.7;
    const ny = (tail[0] / L) * r * 0.7;
    ctx.globalCompositeOperation = "lighter";
    for (const [k, q] of [[1, 0.22], [0.6, 0.34]] as const) {
      ctx.globalAlpha = was * a * q;
      ctx.fillStyle = "#FFC23A";
      ctx.beginPath();
      ctx.moveTo(x + nx * k, y + ny * k);
      ctx.lineTo(x - tail[0] * k, y - tail[1] * k);
      ctx.lineTo(x - nx * k, y - ny * k);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
  }
  glow(ctx, x, y, r * 2.6, "#FFB01E", 0.5 * a);
  ctx.globalAlpha = was * a;
  const f = Math.abs(Math.cos(turn));
  crisp(ctx, coinArt(f > 0.8 ? 0 : f > 0.4 ? 1 : 2), x, y, r * 2, r * 2);
  ctx.globalAlpha = was;
}
/** What is aboard, over the digger. */
function carriedLabel(ctx: Ctx, x: number, y: number, text: string, s = 1): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.font = `900 21px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  glow(ctx, 0, 0, 30, "#FFB01E", 0.5);
  ctx.strokeStyle = "#2A1002";
  ctx.lineWidth = 5;
  ctx.strokeText(text, 0, 0);
  const g = ctx.createLinearGradient(0, -9, 0, 9);
  ["#FFFBD8", "#FFDE4A", "#FFA81E"].forEach((q, i) => g.addColorStop(i / 2, q));
  ctx.fillStyle = g;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

/* ── depth: a readout, and under it the four layers in one slim run, lit as far as the digger has gone. Never the finds ── */
const HOME = ["00001110000", "00111111100", "11111111111", "01100000110", "01101110110", "01101110110"] as const;
const POINTER = ["11111111111", "11111111111", "01111111110", "00111111100", "00111111100", "00011111000", "00001110000", "00000100000"] as const;
/** The words of the depth readout. */
export function goldrushDepthWords(s: Goldrush2State): readonly [string, string, string] {
  const y = s.out ? lookAt(s, goldrushDigger(s)).y : rowOf(s.at);
  return ["Depth ", String(Math.round(y)), ` of ${s.rows}`];
}
function depthGauge(ctx: Ctx, s: Goldrush2State, row: number, H: number): void {
  const words = goldrushDepthWords(s);
  ctx.save();
  ctx.font = `800 14px ${FONT}`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(14,6,26,0.92)";
  ctx.lineWidth = 4.5;
  let x = 10;
  const at = words.map((w) => {
    const here = x;
    x += ctx.measureText(w).width;
    return here;
  });
  words.forEach((w, i) => ctx.strokeText(w, at[i]!, 22));
  words.forEach((w, i) => {
    ctx.fillStyle = i === 1 ? "#FFD84A" : "#E9E2FF";
    ctx.fillText(w, at[i]!, 22);
  });
  const X = 15;
  const y0 = 68;
  const gap = 3;
  const h = (H - 88 - y0 - gap * 3) / 4;
  const tops = [1, goldrush2LayerTop(1, s.rows), goldrush2LayerTop(2, s.rows), goldrush2LayerTop(3, s.rows), s.rows];
  let mark = y0;
  for (let b = 0; b < 4; b++) {
    const a = y0 + b * (h + gap);
    const to = clamp((row + 0.5 - tops[b]!) / (tops[b + 1]! - tops[b]!));
    const col = mix(STRATA[b]![1], STRATA[b]![3], 0.45);
    ctx.fillStyle = "rgba(8,4,24,0.85)";
    ctx.fillRect(X - 6, a - 1.5, 12, h + 3);
    ctx.fillStyle = css(mix(col, "#0A0618", 0.6));
    ctx.fillRect(X - 4.5, a, 9, h);
    if (to <= 0) continue;
    mark = a + h * to;
    ctx.fillStyle = css(mix(col, "#FFFFFF", 0.14));
    ctx.fillRect(X - 4.5, a, 9, h * to);
    ctx.fillStyle = "rgba(255,255,255,0.42)";
    ctx.fillRect(X - 4.5, a, 3, h * to);
  }
  ctx.restore();
  bits(ctx, X, y0 - 14, 1.5, HOME, "#FFC23A");
  glow(ctx, X, mark, 26, "#FFB52E", 0.95);
  bits(ctx, X, mark + 1, 1.5, POINTER, "#FFD23A");
}

/* ── the finish: light through the tunnels ── */
interface Runs {
  key: string;
  /** Every tunnel cell the light can reach, the cell it comes from and how far along it is. */
  list: { c: number; from: number; d: number }[];
}
const runs = new WeakMap<View, Runs>();
function tunnels(view: View, s: Goldrush2State, start: number): Runs {
  const key = `${start}:${s.tick}`;
  const had = runs.get(view);
  if (had?.key === key) return had;
  const seen = new Set([start]);
  const list: Runs["list"] = [];
  for (let at = [{ c: start, d: 0 }]; at.length; ) {
    const next: typeof at = [];
    for (const { c, d } of at) {
      for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) {
        const x = colOf(c) + dx;
        const y = rowOf(c) + dy;
        const q = y * GR2_COLS + x;
        if (x < 0 || x >= GR2_COLS || y < 0 || y >= s.rows || seen.has(q) || s.grid[q] !== GR2_EMPTY) continue;
        // Over the ground the light keeps to the depot's own shaft.
        if (y === 0 && q !== GR2_DEPOT) continue;
        seen.add(q);
        list.push({ c: q, from: c, d: d + 1 });
        next.push({ c: q, d: d + 1 });
      }
    }
    at = next;
  }
  // In an open hollow the light takes one way through, not every side of it.
  const goesOn = new Set(list.map((q) => q.from));
  const touching = (c: number) => [1, -1, GR2_COLS, -GR2_COLS].filter((n) => seen.has(c + n)).length;
  const made = { key, list: list.filter((q) => goesOn.has(q.c) || touching(q.c) < 2) };
  runs.set(view, made);
  return made;
}
interface Place {
  /** The middle of a cell in px. */
  px: (c: number) => readonly [number, number];
  K: number;
  W: number;
  H: number;
}
/** The part of the tunnels the light has reached, `front` cells along; the lit ends are returned. */
function lit(r: Runs, front: number, at: Place): { path: (c: Ctx) => void; ends: (readonly [number, number])[]; any: boolean } {
  const L: (readonly [number, number, number, number])[] = [];
  const ends: (readonly [number, number])[] = [];
  for (const q of r.list) {
    const k = clamp(front - q.d + 1);
    if (!k) continue;
    const [x0, y0] = at.px(q.from);
    const [x1, y1] = at.px(q.c);
    if (Math.max(y0, y1) < -40 || Math.min(y0, y1) > at.H + 40) continue;
    const x = lerp(x0, x1, k);
    const y = lerp(y0, y1, k);
    L.push([x0, y0, x, y]);
    if (k < 1) ends.push([x, y]);
  }
  return {
    path: (c) => {
      for (const [a, b, x, y] of L) {
        c.moveTo(a, b);
        c.lineTo(x, y);
      }
    },
    ends,
    any: L.length > 0,
  };
}
/** The furthest cell of the tunnels on screen, so the light is through all of them when the finish ends. */
function reach(r: Runs, at: Place): readonly [number, number] {
  let near = 1e9;
  let far = 0;
  for (const q of r.list) {
    const [, y] = at.px(q.c);
    if (y < -20 || y > at.H + 20) continue;
    near = Math.min(near, q.d);
    far = Math.max(far, q.d);
  }
  return far ? [near - 1, far + 1] : [0, 1];
}
function winFinish(ctx: Ctx, view: View, s: Goldrush2State, d: Digger, at: Place, clock: EndClock): void {
  const { W, H, K } = at;
  const t = clock.t;
  const done = clock.rest > 0;
  const [dx, dy] = at.px(GR2_DEPOT);
  const home = dy > -20;
  const r = tunnels(view, s, GR2_DEPOT);
  const [near, far] = reach(r, at);
  const thin = lit(r, lerp(near, far, easeOut((t - 0.12) / 0.7)), at);
  const thick = lit(r, lerp(near, far, clamp((t - 0.2) / 1.9)), at);
  if (thin.any) neon(ctx, thin.path, "#FFD24A", 2.4, { a: 0.75 * smooth(0.1, 0.4, t), bloom: 0.8 });
  if (thick.any) {
    const hot = 1 - 0.25 * smooth(2, 2.7, t);
    neon(ctx, thick.path, GOLD, 15 * (K / 1.97) * hot, { core: "#FFF6C8", bloom: 1.1 });
  }
  if (!done) for (const [x, y] of thick.ends) starburst(ctx, x, y, 34, 0.95, "#FFC23A");
  // It is hottest straight down from the depot, with a star every few cells.
  if (thick.any) {
    const hot = done ? 0.25 : 1 - 0.75 * smooth(1.7, 2.6, t);
    const front = lerp(near, far, clamp((t - 0.2) / 1.9));
    for (const q of r.list) {
      if (q.d > front || q.d % 4 !== 2) continue;
      const [x, y] = at.px(q.c);
      if (y < -20 || y > H + 20) continue;
      glow(ctx, x, y, 46 * (K / 1.97), "#FFB01E", 0.75 * hot);
      starburst(ctx, x, y, 26 * (0.8 + 0.2 * Math.sin(t * 7 + q.d)), 0.9 * hot, "#FFE27A");
    }
  }
  // The gold breaks out of the depot, or down the shaft from it when the depot is far above.
  const X = home ? dx : at.px(s.at)[0];
  const Y = home ? dy - N * K * 0.6 : -10;
  const burst = smooth(0, 0.35, t);
  if (home) {
    const beat = done ? 1 : 1 + 0.12 * Math.sin(t * 9);
    glow(ctx, X, Y, 150 * beat, "#FFB01E", 0.95 * burst);
    glow(ctx, X, dy, 74, "#FFE9A0", 0.9 * burst);
    if (!arcadeReducedEffects()) {
      // Fine rays thrown out either side of the roof.
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = css("#FFD23A", 0.4 * burst);
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const u = (i - 2.5) * 46;
        ctx.moveTo(X, Y + 6);
        ctx.quadraticCurveTo(X + u * 0.5, Y - 10 + Math.abs(u) * 0.1, X + u, dy + N * K * 0.4);
      }
      ctx.stroke();
      ctx.restore();
    }
    starburst(ctx, X, dy + N * K * 0.4, 42 * beat, 0.95 * burst, "#FFE27A");
    // Coins settle along the ground either side of the roof.
    for (let i = 0; i < 6; i++) {
      const side = i % 2 ? 1 : -1;
      const n = Math.floor(i / 2);
      const k = easeOut((t - 0.3 - n * 0.1) / 0.4);
      if (k <= 0) continue;
      const u = side * (52 + n * 43) * (W / 390);
      coin(ctx, lerp(X, dx + u, k), dy + N * K * 0.5 - 11 - 40 * Math.sin(Math.PI * k), 9, done ? 0.7 : t * 4 + i, 1);
    }
  }
  if (done) return;
  for (let i = 0; i < 30; i++) {
    const age = t - 0.25 - i * 0.052;
    if (age <= 0) continue;
    const q = hash(i, 1, 90);
    const vx = (q - 0.5) * 340 * (0.4 + 0.6 * hash(i, 2, 90));
    const vy = -120 + 150 * hash(i, 3, 90);
    const g = 430 + 240 * hash(i, 4, 90);
    const x = X + vx * age;
    const y = Y + vy * age + (g * age * age) / 2;
    if (y > H + 40 || x < -30 || x > W + 30) continue;
    const V = vy + g * age;
    coin(ctx, x, y, 9 + 5 * hash(i, 5, 90), age * (5 + 4 * q) + i, clamp((2.6 - t) / 0.4), [vx * 0.16, V * 0.17]);
  }
}
function lossFinish(ctx: Ctx, view: View, s: Goldrush2State, d: Digger, at: Place, clock: EndClock): void {
  const { K } = at;
  const t = clock.t;
  const done = clock.rest > 0;
  const size = K / 1.97;
  const r = tunnels(view, s, s.at);
  const [near, far] = reach(r, at);
  // The shaft under and over the digger stays dark: only the tunnels off it are lit.
  let roof = s.at;
  while (roof - GR2_COLS > 0 && s.grid[roof - GR2_COLS] === GR2_EMPTY) roof -= GR2_COLS;
  let floor = s.at;
  while (floor + GR2_COLS < s.grid.length && s.grid[floor + GR2_COLS] === GR2_EMPTY) floor += GR2_COLS;
  const inShaft = (c: number) => colOf(c) === colOf(s.at) && c >= roof && c <= floor;
  const arms = { ...r, list: r.list.filter((q) => !(inShaft(q.c) && inShaft(q.from))) };
  const run = lit(arms, lerp(near, far, clamp((t - 0.25) / 1.75)), at);
  if (run.any) neon(ctx, run.path, CYAN, 3.4 * size, { a: 0.9, bloom: 0.9 });
  if (!done) for (const [x, y] of run.ends) starburst(ctx, x, y, 24, 0.95, CYAN);
  const [X, Y] = [at.px(0)[0] + d.x * N * K, at.px(0)[1] + d.y * N * K];
  if (!s.out) neon(ctx, (c) => c.arc(X, Y, 52 * size * easeOut(t / 0.35), 0, TAU), CYAN, 1.8, { a: 0.85 * smooth(0, 0.2, t) });
  // The load, back down the shaft as far as it is open.
  const drop = (rowOf(floor) - d.y) * N * K + N * K * 0.32;
  const many = Math.min(16, Math.ceil(s.load / 3));
  const rows = Math.floor(drop / (N * K * 1.8));
  // Short cyan dashes run down the dark shaft ahead of the coins, and go out before they land.
  const dash = done ? 0 : smooth(0.05, 0.25, t) * (1 - smooth(1.1, 1.6, t));
  if (dash > 0.01) neon(ctx, (c) => {
    for (let y = 58 * size; y < Math.min(drop, at.H - Y + 20); y += 50 * size) {
      c.moveTo(X, Y + y);
      c.lineTo(X, Y + Math.min(drop, y + 13 * size));
    }
  }, CYAN, 2.4 * size, { a: 0.8 * dash });
  // A white glint travels down the guide just ahead of the falling load.
  if (many && dash > 0 && drop > 58 * size && !arcadeReducedEffects() && !reducedMotion()) {
    const front = Math.min(drop, 58 * size + 350 * t * t);
    starburst(ctx, X, Y + front, 25 * size, dash, CYAN);
  }
  for (let i = 1; i <= rows; i++) {
    const y = Y + i * N * K * 1.8;
    if (y > at.H + 20) break;
    const when = t - 0.4 - Math.sqrt((2 * (y - Y)) / 700);
    const a = smooth(0, 0.15, when) * (done ? 0 : 1 - smooth(1.7, 2.6, t));
    if (many && a > 0.01) neon(ctx, (c) => c.ellipse(X, y, 32 * size * easeOut(when / 0.3), 9 * size, 0, 0, TAU), CYAN, 2, { a: 0.8 * a });
  }
  for (let i = 0; i < many; i++) {
    const age = done ? 9 : t - 0.12 - i * 0.075;
    if (age <= 0) continue;
    const u = (hash(i, 1, 93) - 0.5) * 24 * size;
    const fall = 20 * age + 350 * age * age;
    const rest = drop - (i % 3) * 7 * size;
    const down = Math.min(fall, rest);
    const landed = fall >= rest;
    const tail = landed ? null : ([0, Math.min(60, (20 + 700 * age) * 0.09)] as const);
    coin(ctx, X + u * (0.3 + Math.min(1, age * 2) * 0.7), Y + 12 * size + down, 8.5, landed ? i * 0.7 : age * 9 + i, 1, tail);
  }
}

/* ── play's own effects, read from the sim's own display events ── */
const since = (s: Goldrush2State, k: number, within: number): readonly Goldrush2Pop[] => s.pops.filter((p) => p.k === k && s.tick - p.t < within);

function chips(ctx: Ctx, s: Goldrush2State, d: Digger, at: Place): void {
  if (!d.digging) return;
  const [ox, oy] = at.px(0);
  const u = N * at.K;
  const ahead = DRILL_AT + d.drill;
  const X = ox + d.x * u + d.dx * ahead * at.K;
  const Y = oy + d.y * u + d.dy * ahead * at.K;
  const S = STRATA[goldrush2LayerOf(rowOf(s.at), s.rows)]!;
  glow(ctx, X, Y, 26, "#FFB04A", 0.9);
  if (reducedMotion()) return;
  const few = arcadeReducedEffects() ? 3 : 7;
  for (let i = 0; i < few; i++) {
    const life = s.tick / 16 + i / few;
    const p = life - Math.floor(life);
    const seed = Math.floor(life) * 7 + i;
    const side = (i % 2 ? 1 : -1) * (12 + 26 * hash(seed, 1, 80)) * easeOut(p);
    const back = (22 * hash(seed, 2, 80) - 8) * p;
    const x = X - d.dx * back + (d.dy ? side : 0);
    const y = Y - d.dy * back + (d.dx ? side : 0) + 16 * p * p;
    const z = (6 + 6 * hash(seed, 3, 80)) * (1 - 0.5 * p);
    if (i % 3 === 2) {
      spark(ctx, x, y, z * 0.6, "#FFC24A", 1 - p);
      continue;
    }
    ctx.globalAlpha = Math.min(1, 2 * (1 - p));
    ctx.fillStyle = "#1C1220";
    ctx.fillRect(x - z / 2 + 1.5, y - z / 2 + 1.5, z, z);
    ctx.fillStyle = S[1];
    ctx.fillRect(x - z / 2, y - z / 2, z, z);
    ctx.fillStyle = css(mix(S[3], "#FFFFFF", 0.35));
    ctx.fillRect(x - z / 2, y - z / 2, z, z * 0.34);
    ctx.fillRect(x - z / 2, y - z / 2, z * 0.3, z);
    ctx.globalAlpha = 1;
  }
}
function effects(ctx: Ctx, s: Goldrush2State, d: Digger, at: Place): void {
  const u = N * at.K;
  const calm = arcadeReducedEffects() || reducedMotion();
  for (const p of since(s, 3, 18)) {
    const [x, y] = at.px(p.c);
    const a = (s.tick - p.t) / 18;
    for (const k of [-1, 1]) puff(ctx, x + k * u * (0.3 + 0.4 * a), y + u * 0.4, 7 + 7 * a, 0.7 * (1 - a), 0, k + 2);
  }
  // Crumbs run out from under anything about to fall.
  for (const l of s.loose) {
    if (l.st !== 1) continue;
    const [x, y] = at.px(l.c);
    ctx.fillStyle = css(STRATA[goldrush2LayerOf(rowOf(l.c), s.rows)]![3], 0.9);
    for (let i = 0; i < 4; i++) {
      const k = (s.tick / 20 + i / 4) % 1;
      ctx.fillRect(x + (hash(l.c, i, 81) - 0.5) * u * 0.8, y + u * (0.5 + 0.5 * k), 3, 3);
    }
  }
  for (const p of since(s, 1, 26)) {
    // A find comes loose as the drill reaches it: light, and square sparks into the hopper.
    const lag = p.t === s.busy - s.moveTicks ? s.moveTicks * 0.5 : 0;
    const age = s.tick - p.t - lag;
    if (age < 0) continue;
    const k = age / 26;
    const tier = goldrush2RulesFor(s.rev).gemValues.indexOf(p.n);
    const col = GEM_LIGHT[clamp(tier, 0, 3)]!;
    const [x, y] = at.px(p.c);
    const [hx, hy] = [at.px(0)[0] + d.x * u, at.px(0)[1] + d.y * u];
    glow(ctx, x, y, 52 * (1 - k * 0.42), col, 1 - k);
    if (calm) continue;
    const reach = easeOut(k * 2);
    const back = easeIn((k - 0.35) / 0.65);
    const drop = 20 * k * k;
    for (let i = 0; i < 7; i++) {
      const q = hash(p.c, i, 82) * TAU;
      const out = (i % 2 ? 32 : 21) * reach;
      spark(ctx, lerp(x + Math.cos(q) * out, hx, back), lerp(y + Math.sin(q) * out + drop, hy, back), 6 * (1 - k * 0.6), col, 1 - k * 0.6);
    }
  }
  for (const p of since(s, 12, 30)) {
    const [x, y] = at.px(p.c);
    glow(ctx, x, y, 60, "#FF7A3A", 0.9 * (1 - (s.tick - p.t) / 30));
  }
  for (const p of since(s, 5, 44)) blast(ctx, p.c, s.tick - p.t, at, calm);
  for (const p of since(s, 7, 50)) blast(ctx, p.c, s.tick - p.t, at, calm, 0.7);
}
function blast(ctx: Ctx, c: number, tick: number, at: Place, calm: boolean, size = 1): void {
  const [x, y] = at.px(c);
  const R = (GR2_BLAST_RADIUS + 0.5) * N * at.K * size;
  const k = tick / 44;
  if (tick < 5) {
    ctx.fillStyle = css("#FFF6D0", 0.9 - tick * 0.13);
    ctx.fillRect(x - R, y - R, R * 2, R * 2);
  }
  glow(ctx, x, y, R * (1.5 + k), "#FF8A2E", 1.2 * (1 - k));
  glow(ctx, x, y, R * 0.9, "#FFF2B0", 1.1 * clamp(1 - k * 2.2));
  const n = calm ? 4 : 9;
  for (let i = 0; i < n; i++) {
    const q = (i / n) * TAU + hash(c, i, 83);
    const d = R * (0.25 + 0.55 * easeOut(k * 1.6)) * (0.7 + 0.4 * hash(c, i, 84));
    puff(ctx, x + Math.cos(q) * d, y + Math.sin(q) * d - 14 * k, R * (0.34 + 0.2 * k), clamp(1.5 - k * 1.6), clamp(1 - k * 1.9), i);
    if (calm) continue;
    const far = R * 1.7 * easeOut(k * 1.4) * (0.5 + 0.5 * hash(c, i, 85));
    spark(ctx, x + Math.cos(q + 0.4) * far, y + Math.sin(q + 0.4) * far + 60 * k * k, 7 * (1 - k * 0.7), "#FFB02E", clamp(1.3 - k * 1.4));
  }
}
/** A placed charge: the sticks, the ground its blast will take, and the seconds left. */
function placed(ctx: Ctx, s: Goldrush2State, at: Place): void {
  const u = N * at.K;
  for (const q of s.charges) {
    const [x, y] = at.px(q.c);
    const R = (GR2_BLAST_RADIUS + 0.5) * u;
    const beat = 0.5 + 0.5 * Math.cos((q.t / (q.t < 60 ? 10 : 30)) * TAU);
    ctx.fillStyle = css("#FF3B2E", 0.1 + 0.12 * beat);
    ctx.fillRect(x - R, y - R, R * 2, R * 2);
    neon(ctx, (c) => {
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
        c.moveTo(x + a * R - a * 22, y + b * R);
        c.lineTo(x + a * R, y + b * R);
        c.lineTo(x + a * R, y + b * R - b * 22);
      }
    }, "#FF5A3A", 2.6, { a: 0.7 + 0.3 * beat, cap: "butt" });
    const art = charge();
    if (art) crisp(ctx, art, x, y, art.width * at.K, art.height * at.K);
    glow(ctx, x + 5 * at.K, y - 9 * at.K, 16 + 5 * beat, "#FFD24A", 1);
    carriedLabel(ctx, x, y - u * 0.86, String(Math.ceil(q.t / 60)));
  }
}

/* ── the frame ── */
export function drawGoldrushDeep(ctx: Ctx, s: Goldrush2State, size: FootSize): void {
  const W = size.width;
  const H = size.height + (size.foot ?? 0);
  const K = W / AW;
  const AH = H / K;
  sidePanel(size, () => [
    ["Banked", s.banked],
    ["Aboard", s.load],
    ["Depth", `${Math.floor(s.at / GR2_COLS)} of ${s.rows}`],
    ["TNT", s.tnt],
    s.out ? ["Back in", `${Math.ceil((s.out - s.tick) / 60)} s`] : ["Digger", s.hull < 2 ? "Damaged" : "Sound"],
  ]);
  const d = goldrushDigger(s);
  const view = size.strip ? latest : follow(ctx, s, d, AH);
  if (!view) return;
  const over = s.ended !== 0;
  const clock = endClock("goldrush", over, GOLDRUSH_FINISH_MS / 1000);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.clip();
  // A blast shakes the picture, never the sim.
  if (!reducedMotion() && !clock) for (const p of since(s, 5, 14)) if (s.tick - p.t < 14) ctx.translate(0, Math.sin(s.tick * 2.4) * 4 * (1 - (s.tick - p.t) / 14));
  const cx = view.camX;
  const cy = view.camY;
  const at: Place = { px: (c) => [((colOf(c) + 0.5) * N - cx) * K, ((rowOf(c) + 0.5) * N - cy) * K], K, W, H };
  const smoothing = ctx.imageSmoothingEnabled;

  ctx.save();
  ctx.scale(K, K);
  ctx.imageSmoothingEnabled = false;
  // The sky over the ground, then the cave under it.
  if (cy < N) {
    const sky = dusk(WIDE * N, N * 2 + 6);
    if (sky) ctx.drawImage(sky, -N - cx, -N - 6 - cy);
  }
  const top = Math.max(0, Math.floor(cy) - 1);
  const tall = Math.min(Math.ceil(AH) + 3, (view.rows + FLOOR) * N - top);
  ctx.drawImage(view.cave, 0, top, WIDE * N, tall, -N - cx, top - cy, WIDE * N, tall);
  // The tile being dug: its old ground stays ahead of the drill's tip.
  const bite = d.digging && view.bite?.c === s.at && view.bite.start === s.busy - s.moveTicks ? view.bite : null;
  let gem = -1;
  if (bite && view.before) {
    const X = colOf(bite.c) * N - cx;
    const Y = rowOf(bite.c) * N - cy;
    const tip = (d.dx ? (d.x + 0.5) * N - cx : (d.y + 0.5) * N - cy) + (d.dx || d.dy) * (d.body ? d.body.front : DRILL_AT + d.drill - 2);
    ctx.save();
    ctx.beginPath();
    for (let k = 0; k < N * 3; k += 3) {
      const e = tip + (d.dx || d.dy) * Math.round(5 * Math.abs(k - N * 1.5 + 1.5) * 0.12 + 3 * hash(k, bite.c, 86) - 3);
      if (d.dx) ctx.rect(d.dx > 0 ? e : X - N, Y - N + k, d.dx > 0 ? X + N * 2 - e : e - X + N, 3);
      else ctx.rect(X - N + k, d.dy > 0 ? e : Y - N, 3, d.dy > 0 ? Y + N * 2 - e : e - Y + N);
    }
    ctx.clip();
    ctx.drawImage(view.before, X - N, Y - N);
    ctx.restore();
    if (bite.was >= GR2_GEM && d.p < 0.5) {
      gem = bite.was;
      const art = objectArt(bite.was, 0);
      if (art) ctx.drawImage(art, Math.round(X + N / 2 - art.width / 2 + (s.tick % 4 < 2 ? 0.5 : -0.5)), Math.round(Y + N - art.height + 1));
    }
  }
  const r0 = Math.floor(cy / N);
  const r1 = Math.floor((cy + AH) / N) + 1;
  things(ctx, view, s, r0, r1, cx, cy, -1);
  const dark = clock && !clock.won ? smooth(0, 0.5, clock.t) : 0;
  if (!s.out) lamp(ctx, s, view, d, cx, cy, 1 - dark);
  if (cy < N) {
    const roof = depot();
    if (roof) ctx.drawImage(roof, (GR2_DEPOT + 0.5) * N - 46 - cx, -N - cy);
  }
  ctx.restore();

  // Each find's own light.
  for (let j = Math.max(1, r0); j <= Math.min(s.rows - 1, r1); j++) {
    for (let i = 0; i < GR2_COLS; i++) {
      const c = j * GR2_COLS + i;
      const cell = c === s.at && gem > 0 ? gem : s.grid[c]!;
      if (!gr2IsGem(cell)) continue;
      const [x, y] = at.px(c);
      if (x > -60 && x < W + 60) {
        const gold = cell === GR2_GEM + 3;
        // Spread the colour onto the rock without bleaching the crystal facets.
        glow(ctx, x, y, gold ? 66 : 51, GEM_LIGHT[cell - GR2_GEM]!, gold ? 0.61 : 0.41);
      }
    }
  }
  const [hx, hy] = at.px(GR2_DEPOT);
  if (cy < N) {
    const eave = hy - N * K * 0.68;
    const pay = since(s, 8, 40)[0];
    neon(ctx, (c) => {
      c.moveTo(hx - 84 * (W / 390), eave);
      c.lineTo(hx + 84 * (W / 390), eave);
    }, "#FFD23A", 2, { bloom: 1.3 });
    glow(ctx, hx, hy - 4, 80 * (W / 390) + (pay ? 50 * (1 - (s.tick - pay.t) / 40) : 0), "#FFC24A", 0.6 * (1 - 0.5 * dark), 0.7);
    // The buzzer closes the depot.
    if (clock && !clock.won) {
      shutter(ctx, hx, eave + 3, K, easeOut(clock.t / 0.8));
      // Its roof lamp stays lit over the closed door.
      const on = smooth(0, 0.4, clock.t);
      glow(ctx, hx, eave - 13 * K, 58 * (W / 390), "#FFD23A", 1.25 * on, 0.8);
      glow(ctx, hx, eave + 10, 34 * (W / 390), "#FFF1B0", 0.85 * on, 1.1);
    }
  }
  placed(ctx, s, at);

  // The digger, and what is happening to it.
  const X = ((d.x + 0.5) * N - cx) * K;
  const Y = ((d.y + 0.5) * N - cy) * K;
  if (!s.out) {
    if (dark < 1 && !arcadeReducedEffects()) headlight(ctx, X, Y, d, K, 1 - dark);
    if (clock && !clock.won) lossFinish(ctx, view, s, d, at, clock);
    ctx.save();
    ctx.scale(K, K);
    ctx.imageSmoothingEnabled = false;
    drawDigger(ctx, s, d, cx, cy);
    ctx.restore();
    if (s.hull < 2 && !clock) for (let i = 0; i < 3; i++) {
      const p = (s.tick / 50 + i / 3) % 1;
      puff(ctx, X + (hash(i, 1, 87) - 0.5) * 16, Y - 16 - 34 * p, 6 + 9 * p, 0.75 * (1 - p), 0.25 * (1 - p), i);
    }
    for (const p of since(s, 6, 20)) glow(ctx, X, Y, 70, "#FF3B2E", 1.1 * (1 - (s.tick - p.t) / 20));
    for (const p of since(s, 14, 30)) glow(ctx, X, Y, 60, "#5CFFB0", 0.9 * (1 - (s.tick - p.t) / 30));
    if (s.recover && !over) {
      const f = clamp((s.tick - s.recover) / GR2_RECOVER_TICKS);
      glow(ctx, X, Y, 60, CYAN, 0.35 + 0.5 * f);
      neon(ctx, (c) => c.arc(X, Y, 38 * (K / 1.97), -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0.02, f)), CYAN, 4);
    }
  } else {
    if (clock && !clock.won) lossFinish(ctx, view, s, d, at, clock);
    waiting(ctx, s, at, cx, cy, over);
  }
  chips(ctx, s, d, at);
  effects(ctx, s, d, at);
  for (const p of since(s, 8, 46)) {
    if (clock) break;
    // Banked: the load goes up into the depot.
    const age = s.tick - p.t;
    const n = reducedMotion() ? 0 : Math.min(9, 2 + Math.floor(p.n / 8));
    for (let i = 0; i < n; i++) {
      const k = (age - i * 2) / 26;
      if (k > 0 && k < 1) coin(ctx, hx + (hash(i, p.t, 88) - 0.5) * 70 * Math.sin(Math.PI * k), hy - (N * K * 1.3) * easeOut(k), 8, age / 4 + i, 1);
    }
  }
  if (s.load && !s.out && !clock) {
    const last = since(s, 1, 40).at(-1);
    const pop = last && !reducedMotion() ? 1 + 0.35 * clamp(1 - (s.tick - last.t - 6) / 14) * (s.tick - last.t > 6 ? 1 : 0) : 1;
    // Distinguish the cargo value from nearby TNT countdowns.
    const label = String(s.load);
    const y = Y - (d.body ? (d.dy < 0 ? d.body.tip + 9 : d.dy > 0 ? 21 : 24) : d.dy < 0 ? 24 : 19) * K;
    const half = (label.length * 7 + 13) * pop;
    const centre = Math.max(half + 2, Math.min(W - half - 2, X));
    ctx.save();
    ctx.translate(centre - half + 9 * pop, y);
    ctx.scale(pop, pop);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = "#2B112A";
    ctx.fillRect(-6, -6, 12, 12);
    ctx.fillStyle = "#62FFD9";
    ctx.fillRect(-4, -4, 8, 8);
    ctx.fillStyle = "#EDFFFF";
    ctx.fillRect(-4, -4, 4, 4);
    ctx.restore();
    carriedLabel(ctx, centre + 7 * pop, y, label, pop);
  }
  if (clock?.won) winFinish(ctx, view, s, d, at, clock);

  // The finish pictures have no gauge: it goes as the round ends.
  const gauge = clock ? 1 - smooth(0, 0.35, clock.t) : 1;
  if (!size.strip && gauge > 0.01) {
    ctx.save();
    ctx.globalAlpha *= gauge;
    depthGauge(ctx, s, lookAt(s, d).y, H);
    ctx.restore();
  }
  if (clock) banked(ctx, W, H, clock, H * 0.862);
  ctx.imageSmoothingEnabled = smoothing;
  ctx.restore();
}
/** The lamps' beam ahead of the drill. */
function headlight(ctx: Ctx, x: number, y: number, d: Digger, K: number, a: number): void {
  const s = (DRILL_AT + d.drill) * K;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(d.dy, d.dx));
  ctx.globalCompositeOperation = "lighter";
  for (const k of [1, 0.7, 0.4]) {
    const g = ctx.createLinearGradient(s - 14, 0, s + 110, 0);
    g.addColorStop(0, css("#FFE9B0", 0));
    g.addColorStop(0.14, css("#FFE9B0", 0.11 * a));
    g.addColorStop(1, css("#FFE9B0", 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(s - 14, -9 * k);
    ctx.lineTo(s + 110, -42 * k);
    ctx.lineTo(s + 110, 42 * k);
    ctx.lineTo(s - 14, 9 * k);
    ctx.fill();
  }
  ctx.restore();
}
/** The depot's shutter, from both sides to the middle. */
function shutter(ctx: Ctx, x: number, y: number, K: number, k: number): void {
  const half = 34 * K;
  const w = half * clamp(k);
  const h = N * K * 0.98;
  for (const side of [-1, 1]) {
    const a = side < 0 ? x - half : x + half - w;
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = i % 2 ? "#5A3A8E" : "#C9A4F4";
      ctx.fillRect(a, y + (i * h) / 7, w, h / 7 + 0.5);
    }
  }
  glow(ctx, x, y + h / 2, 60, "#D9BCFF", 0.4 * k, 0.4);
}
/** Lost: the seconds to the next digger, built at the depot. */
function waiting(ctx: Ctx, s: Goldrush2State, at: Place, cx: number, cy: number, over: boolean): void {
  if (cy > N * 2 || over) return;
  const [x, y] = at.px(GR2_DEPOT);
  const left = s.out - s.tick;
  ctx.save();
  ctx.globalAlpha = 0.25 + 0.45 * (1 - left / GR2_RESPAWN_TICKS);
  ctx.scale(at.K, at.K);
  ctx.imageSmoothingEnabled = false;
  const ready = { ...s, at: GR2_DEPOT, from: GR2_DEPOT, busy: 0, carried: 0, hull: 2, face: GR2_DOWN };
  drawDigger(ctx, ready, { x: GR2_DEPOT, y: 0, dx: 0, dy: 1, p: 1, digging: false, drill: DRILL_REST, body: s.rev === GOLDRUSH_REV_SIZE ? gr4Body(ready) : null }, cx, cy);
  ctx.restore();
  carriedLabel(ctx, x, y + N * at.K * 0.95, `Back in ${Math.ceil(left / 60)}`);
}
/** Still ground beyond the mine: beside a sideways screen's column, and behind the four-way pad. */
export function goldrushDeepScene(ctx: CanvasRenderingContext2D, view: ArenaSceneView): void {
  const g = ctx.createLinearGradient(0, view.top, 0, view.bottom);
  g.addColorStop(0, "#1A0B22");
  g.addColorStop(1, "#0A0618");
  ctx.fillStyle = g;
  ctx.fillRect(view.left, view.top, view.right - view.left, view.bottom - view.top);
}
