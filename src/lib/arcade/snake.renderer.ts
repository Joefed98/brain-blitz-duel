import { portrait, light, unlight, pool, nova, shatter, rng, spectrum } from "./gallery.renderer";
import { chips, finishProgress, bank, fragments } from "./retroRound.renderer";
import { fxPuff, fxRing, fxSparks, retroFx, retroPayoffBanner } from "./retroFx.renderer";
import { snakeRockGraze } from "./retroMoments";
import { successFrame } from "./success.renderer";
import { arcadeFx } from "./arcadeFx.renderer";
import { snakeFxFor } from "./arcadeFxGames.renderer";
/** Eat and Grow's cached Retro Arcade meteor. Presentation only. */
import {
  snakeGame, snakeCol, snakeRow, SNAKE_BOARD_W,
  SNAKE_BOARD_X, SNAKE_BOARD_Y, SNAKE_CELL, SNAKE_COLS,
  SNAKE_WORLD_W, SNAKE_ROCK_WARN_TICKS, snakeRowsOf, snakeWorldHFor, SNAKE_RUN_TICKS, type SnakeState,
  snakeBoardXOf, snakeColsOf, snakeWorldWOf, snakeV9Bonus, snakeCoreStars, SNAKE_GOLD_LIFE, snakeRockBig, snakeRockShape, snakeRockSpan, SNAKE_STD_COMBO_TICKS, snakeStunned,
} from "./snake";
import { isSnakeLoops } from "./snakeLoops";
import { drawLoopBoard, drawLoopMoments, drawLoopTail, loopHud } from "./snakeLoops.renderer";
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import { reducedMotion } from "./art.renderer";
import { artCanvas, artContext, type ArtCanvas } from "./cache.renderer";
import { worldContinuedScene } from "./worldContinued.renderer";
import type { ArenaSceneView } from "./arenaScene.renderer";
import { retroClock, retroScreen, retroText, RETRO_RED, RETRO_WHITE, type RetroHudItem } from "./retro.renderer";
import { arcadeReducedEffects } from "../fx/lowEnd";
import { FX_PARTICLE_LIMIT } from "../fx/limits";
import { addPop, backdrop, blob, drawPops, glow, linear, pixelStars } from "./polishA1.renderer";

// Meteor-only art roles; the grid and pellet retain their Retro palette.
const ACCENT = "#FF8A28";
/**
 * The comet (Joe's phone notes, 28 Oct 2026, display only; replaces the 27 Oct rock-and-flame art; Joe's mockup
 * meteor-mockup.png): a glowing white-gold head and a trail of round glowing segments that shrink, fade and
 * darken along the body, with no line between them and no eyes. The tail's colours change every
 * COMET_TAIL_EVERY stars (COMET_TAILS, in order, then round again); the head stays white-gold.
 */
/** The head: a white core, a white-gold body, a gold rim and a soft gold halo inside its cell. */
const COMET_HEAD = { core: "#FFFFFF", body: "#FFF1C2", rim: "#FFD35C", halo: "#FFC23E" } as const;
export const COMET_TAIL_EVERY = 5;
/** Each tail: its colours from just behind the head to the tip (the segments blend between them). */
export const COMET_TAILS: readonly (readonly string[])[] = [
  ["#FFD45E", "#FFB940", "#FF9A30", "#F2742A", "#C95224", "#8C3A1E"], // gold to ember
  ["#A8F0FF", "#6FD8FF", "#45B6F5", "#3488D8", "#2A62AE", "#1F4078"], // ice blue
  ["#FFB0EC", "#FF7FD9", "#F05AC4", "#C8429F", "#952F7A", "#5E2052"], // pink
  ["#D9C2FF", "#B497FF", "#9273F5", "#7158D2", "#5140A2", "#332A6C"], // violet
  ["#B4FFE6", "#7AF5D0", "#4ADBB4", "#33B094", "#277F6E", "#1A524A"], // mint
  ["#FFE48A", "#FF9A3D", "#FF4FA0", "#B26BFF", "#7468E8", "#4C4BB5"], // gold to violet
];
/** The tail a run of this many stars wears. */
export function cometTail(eaten: number): number {
  return Math.floor(Math.max(0, eaten) / COMET_TAIL_EVERY) % COMET_TAILS.length;
}
const HOT = "#FFF4D2";
const SMOKE = "#85818B";
/** Polish A1: the asteroids' sandstone shades, lit top left. */
const ROCK_LIT = "#D2B7A0";
const ROCK_MID = "#A88871";
const ROCK_BASE = "#7A5C49";
const ROCK_DARK = "#4A3428";
const ROCK_SPECK = "#FFE0BF";
/** Polish A1: the stars' white-gold glow. */
export const STAR_GLOW = "#FFE9A8";
const PELLET = "#75F6FF";
const SPRITE_RATIO = 2;
const EAT_MS = 260;
const DEATH_MS = 650;
const TAIL_SPARKS = 6;
/** The comet's tail steps from just behind the head to the tip (size, fade and colour). */
const COMET_LEVELS = 12;
const stamps = new Map<string, ArtCanvas>();

type Memory = { tick: number; rng: number; eaten: number; pellet: number; dead: boolean; eatAt: number; eatCell: number; deathAt: number };
const memories = new WeakMap<CanvasRenderingContext2D, Memory>();
/** The board being drawn: its left edge and columns (snakeRev 9's wider grid, else the original); set per frame. */
let BX = SNAKE_BOARD_X;
let COLS = SNAKE_COLS;
const point = (cell: number) => ({ x: BX + snakeCol(cell, COLS) * SNAKE_CELL + SNAKE_CELL / 2, y: SNAKE_BOARD_Y + snakeRow(cell, COLS) * SNAKE_CELL + SNAKE_CELL / 2 });
const direction = (dir: number) => ({ x: dir === 1 ? 1 : dir === 3 ? -1 : 0, y: dir === 2 ? 1 : dir === 0 ? -1 : 0 });

/** Fixed DPR-2 sprites: only cache creation draws pixel planes and pays for blur. */
export function stamp(kind: "bead" | "head" | "star" | "rock" | "bigrock" | "midrock", level = 0, dir = 0, tail = 0): ArtCanvas | null {
  const id = `${kind}:${level}:${kind === "head" ? dir : 0}:${tail}`;
  const old = stamps.get(id);
  if (old) return old;
  // snakeRev 10's 2 × 2 rock: one sprite over its whole block.
  const side = kind === "bigrock" ? SNAKE_CELL * 2 : SNAKE_CELL;
  // snakeRev 14's middle rock: one sprite over its 2 × 1 block (turned a quarter for the 1 × 2 ones).
  const wide = kind === "midrock" ? SNAKE_CELL * 2 : side;
  const canvas = artCanvas(wide * SPRITE_RATIO, side * SPRITE_RATIO);
  const c = canvas && artContext(canvas);
  if (!canvas || !c) return null;
  c.scale(SPRITE_RATIO, SPRITE_RATIO);
  c.imageSmoothingEnabled = false;
  if (kind === "bigrock") paintBigRock(c as CanvasRenderingContext2D);
  else if (kind === "midrock") paintMidRock(c as CanvasRenderingContext2D);
  else paintStamp(c as CanvasRenderingContext2D, kind, level, dir, tail, SPRITE_RATIO);
  // Canvas itself clips every glow to the full-cell envelope.
  stamps.set(id, canvas);
  return canvas;
}

/**
 * A stamp's art on a SNAKE_CELL square at (0, 0) (the cached sprite above; the game icon paints it at
 * its real size). `ratio` is device px per cell px, so the glow keeps its size: the sprite's is 2.
 */
export function paintStamp(c: CanvasRenderingContext2D, kind: "bead" | "head" | "star" | "rock", level: number, dir: number, tail: number, ratio: number): void {
  const middle = SNAKE_CELL / 2;
  if (kind === "rock") {
    // A landed asteroid (Polish A1: shaded sandstone, lit from the top left, no tail): a pixel boulder
    // filling the cell (the head's whole collision square).
    for (let y = 0; y < SNAKE_CELL; y += 2) {
      for (let x = 0; x < SNAKE_CELL; x += 2) {
        const dx = x + 1 - middle, dy = y + 1 - middle;
        const lumpy = middle - 1 + (((x * 7 + y * 3) >> 2) % 3 === 0 ? -1 : 0);
        if (dx * dx + dy * dy > lumpy * lumpy) continue;
        const light = -(dx + dy) / (middle * 2);
        const crater = (dx - 3) * (dx - 3) + (dy + 2) * (dy + 2) < 10 || (dx + 4) * (dx + 4) + (dy - 4) * (dy - 4) < 6;
        const rim = dx * dx + dy * dy > (lumpy - 2) * (lumpy - 2);
        c.fillStyle = crater
          ? (dx + dy < 0 ? "#6A2A10" : "#4A1C0C")
          : light > 0.32 ? ROCK_LIT : light > 0.05 ? ROCK_MID : light > -0.3 ? ROCK_BASE : ROCK_DARK;
        if (rim && light < -0.1) c.fillStyle = "#3E170A";
        if (!crater && (x + y) % 10 === 0 && light > -0.3) c.fillStyle = ROCK_SPECK;
        c.fillRect(x, y, 2, 2);
      }
    }
    c.fillStyle = "#FFE2B8";
    c.globalAlpha = 0.75;
    c.fillRect(middle - 6, middle - 7, 2, 2);
    c.fillRect(middle - 4, middle - 7, 2, 2);
    c.globalAlpha = 1;
  } else if (kind === "star") {
    // 3 Nov 2026 (Joe's audit; display only): larger and brighter, still inside its cell. A soft gold light
    // round the whole cell, then a bigger four-pointed pixel star (18 px across) with a white-gold heart.
    // The light: a soft pixel diamond, brightest at the heart (blocks only, no gradient).
    for (let d = 10; d >= 2; d -= 4) {
      c.fillStyle = `rgba(255,233,168,${(0.34 - d * 0.024).toFixed(3)})`;
      for (let k = 0; k <= d; k += 2) c.fillRect(middle - d + k, middle - k - 1, 2 * (d - k), 2 * k + 2);
    }
    c.fillStyle = PELLET;
    c.shadowColor = PELLET;
    c.shadowBlur = 3 * ratio;
    // Four pointed pixel star; no soft/gradient geometry.
    c.fillRect(middle - 1, middle - 9, 2, 18);
    c.fillRect(middle - 9, middle - 1, 18, 2);
    c.fillRect(middle - 2, middle - 6, 4, 12);
    c.fillRect(middle - 6, middle - 2, 12, 4);
    c.fillRect(middle - 4, middle - 4, 8, 8);
    c.shadowBlur = 0;
    // Polish A1: a white-gold heart, so the star reads as light.
    c.fillStyle = "#FFF3C4";
    c.fillRect(middle - 1, middle - 6, 2, 12);
    c.fillRect(middle - 6, middle - 1, 12, 2);
    c.fillRect(middle - 2, middle - 2, 4, 4);
    c.fillStyle = RETRO_WHITE;
    c.fillRect(middle - 1, middle - 2, 2, 4);
    c.fillRect(middle - 2, middle - 1, 4, 2);
  } else {
    paintComet(c, kind, level, tail);
  }
}

const hexRgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** `a` towards `b` by k (0–1), as rgb numbers. */
function mixRgb(a: string, b: string, k: number): number[] {
  const x = hexRgb(a), y = hexRgb(b);
  return x.map((v, i) => Math.round(v + (y[i]! - v) * k));
}
const rgbHex = (rgb: number[]) => `#${rgb.map((v) => v.toString(16).padStart(2, "0")).join("")}`;

/**
 * One comet sprite (the head, or a tail segment at `level` of tail `tail`), painted once into its cached
 * cell in half-pixel squares (one device pixel at SPRITE_RATIO 2), so the round segments and their glow
 * read smooth like the mockup while every square stays inside the 24 px collision cell.
 */
function paintComet(c: CanvasRenderingContext2D, kind: "bead" | "head", level: number, tail: number): void {
  const middle = SNAKE_CELL / 2;
  const STEP = 0.5;
  const colours = COMET_TAILS[tail % COMET_TAILS.length]!;
  // Along the tail (0 just behind the head, 1 at the tip): the colour runs through the tail's steps.
  const along = Math.min(1, level / (COMET_LEVELS - 1));
  const at = along * (colours.length - 1);
  const step = Math.min(colours.length - 2, Math.floor(at));
  const colour = rgbHex(mixRgb(colours[step]!, colours[step + 1]!, at - step));
  // Head: core to rim 10.5 px (larger than any segment) and a halo out to the cell's edge. Segments: 9 px
  // just behind the head tapering to 4 px at the tip, fading as they go.
  // 3 Nov 2026 (Joe's audit; display only): a fuller body so a short early comet reads at a glance: 11 px just
  // behind the head tapering to 6 px at the tip (was 9 to 4), the head 11 px; all inside the cell.
  const solid = kind === "head" ? 11 : 11 - 5 * along;
  const haloTo = kind === "head" ? middle : Math.min(middle, solid + 3);
  const fade = kind === "head" ? 1 : 1 - 0.6 * along;
  for (let y = 0; y < SNAKE_CELL; y += STEP) {
    for (let x = 0; x < SNAKE_CELL; x += STEP) {
      const dx = x + STEP / 2 - middle, dy = y + STEP / 2 - middle;
      const r = Math.sqrt(dx * dx + dy * dy);
      if (r > haloTo) continue;
      let rgb: number[];
      let alpha: number;
      if (r <= solid) {
        const k = r / solid;
        if (kind === "head") rgb = k < 0.4 ? hexRgb(COMET_HEAD.core) : k < 0.75 ? mixRgb(COMET_HEAD.core, COMET_HEAD.body, (k - 0.4) / 0.35) : mixRgb(COMET_HEAD.body, COMET_HEAD.rim, (k - 0.75) / 0.25);
        // A segment's lit heart: a little lighter at its centre, its own colour from half way out.
        else rgb = k < 0.5 ? mixRgb(colour, "#FFFFFF", 0.3 * (1 - k / 0.5)) : hexRgb(colour);
        // Half a pixel of soft edge.
        alpha = fade * Math.min(1, (solid - r) / 0.75 + 0.55);
      } else {
        const k = (r - solid) / (haloTo - solid);
        rgb = hexRgb(kind === "head" ? COMET_HEAD.halo : colour);
        alpha = fade * (kind === "head" ? 0.6 : 0.4) * (1 - k) * (1 - k);
      }
      if (alpha < 0.02) continue;
      c.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha.toFixed(3)})`;
      c.fillRect(x, y, STEP, STEP);
    }
  }
}

/**
 * The comet's glowing tail (the Retro overhaul, 15 Nov 2026, concepts A/B, kept retro; display only): under the
 * segments, a bloom along the body that is brightest at the head and fades to the tip, and a light ribbon joining each
 * segment to the next in the tail's colours (whole-pixel bands between adjacent cell centres, so the body reads as one
 * glowing comet rather than separate balls). Everything stays inside the body's own cells (the arcade bounds rule); a
 * step that wraps across an edge (snakeRev 13) is left as a gap. Reduced effects: the ribbon only.
 */
function drawCometGlow(ctx: CanvasRenderingContext2D, state: SnakeState, tail: number, point: (cell: number) => { x: number; y: number }): void {
  const colours = COMET_TAILS[tail % COMET_TAILS.length]!;
  const n = state.body.length;
  const colourAt = (along: number) => {
    const at = Math.min(1, along) * (colours.length - 1);
    const step = Math.min(colours.length - 2, Math.floor(at));
    return rgbHex(mixRgb(colours[step]!, colours[step + 1]!, at - step));
  };
  const lite = arcadeReducedEffects();
  ctx.save();
  if (!lite) {
    for (let i = n - 1; i >= 0; i--) {
      const p = point(state.body[i]!);
      const along = i / Math.max(1, n - 1);
      glow(ctx, i === 0 ? COMET_HEAD.halo : colourAt(along), p.x, p.y, SNAKE_CELL * (i === 0 ? 1.1 : 0.85), SNAKE_CELL * (i === 0 ? 1.1 : 0.85), (state.dead ? 0.25 : 0.62) * (1 - 0.7 * along));
    }
  }
  // The head's halo: a soft white-gold light round it.
  if (!lite && n > 0 && typeof ctx.createRadialGradient === "function") {
    const h = point(state.body[0]!);
    const halo = ctx.createRadialGradient(h.x, h.y, 4, h.x, h.y, SNAKE_CELL * 1.25) as CanvasGradient | undefined;
    if (halo) {
      halo.addColorStop(0, `rgba(255,236,170,${state.dead ? 0.15 : 0.5})`);
      halo.addColorStop(1, "rgba(255,200,90,0)");
      ctx.fillStyle = halo;
      ctx.fillRect(h.x - SNAKE_CELL * 1.25, h.y - SNAKE_CELL * 1.25, SNAKE_CELL * 2.5, SNAKE_CELL * 2.5);
    }
  }
  // Two passes: a wide soft band (the tail's light, inside the cells) and the brighter ribbon over it.
  for (const [wide, peak] of [[!lite, 0.26], [true, 0.55]] as const) {
    if (!wide) continue;
    for (let i = 0; i < n - 1; i++) {
      const a = point(state.body[i]!);
      const b = point(state.body[i + 1]!);
      if (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) > SNAKE_CELL + 1) continue;
      const along = (i + 0.5) / Math.max(1, n - 1);
      const half = peak < 0.5 ? Math.max(4, Math.round(11 - 5 * along)) : Math.max(2, Math.round(5 - 3 * along));
      ctx.globalAlpha = (state.dead ? 0.45 : 1) * peak * (1 - 0.7 * along);
      ctx.fillStyle = colourAt(along);
      const x0 = Math.min(a.x, b.x), y0 = Math.min(a.y, b.y);
      if (a.y === b.y) ctx.fillRect(Math.round(x0), Math.round(a.y) - half, Math.round(Math.abs(a.x - b.x)), half * 2);
      else ctx.fillRect(Math.round(a.x) - half, Math.round(y0), half * 2, Math.round(Math.abs(a.y - b.y)));
    }
  }
  ctx.restore();
}

/**
 * snakeRev 10's 2 × 2 rock: the asteroid's look (shaded sandstone, lit from the top left, craters) as one
 * lumpy boulder filling its whole 48 px block, the head's collision area for all four squares.
 */
export function paintBigRock(c: CanvasRenderingContext2D): void {
  const size = SNAKE_CELL * 2;
  const middle = size / 2;
  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      const dx = x + 1 - middle, dy = y + 1 - middle;
      const lumpy = middle - 1 + (((x * 7 + y * 3) >> 2) % 3 === 0 ? -2 : 0) - (Math.abs(dx) > 14 && Math.abs(dy) > 14 ? 2 : 0);
      if (dx * dx + dy * dy > lumpy * lumpy) continue;
      const light = -(dx + dy) / (middle * 2);
      const crater =
        (dx - 7) * (dx - 7) + (dy + 5) * (dy + 5) < 34 || (dx + 9) * (dx + 9) + (dy - 8) * (dy - 8) < 22 || (dx - 4) * (dx - 4) + (dy - 13) * (dy - 13) < 12;
      const rim = dx * dx + dy * dy > (lumpy - 3) * (lumpy - 3);
      c.fillStyle = crater
        ? (dx + dy < 0 ? "#6A2A10" : "#4A1C0C")
        : light > 0.32 ? ROCK_LIT : light > 0.05 ? ROCK_MID : light > -0.3 ? ROCK_BASE : ROCK_DARK;
      if (rim && light < -0.1) c.fillStyle = "#3E170A";
      if (!crater && (x + y) % 14 === 0 && light > -0.3) c.fillStyle = ROCK_SPECK;
      c.fillRect(x, y, 2, 2);
    }
  }
  c.fillStyle = "#FFE2B8";
  c.globalAlpha = 0.75;
  c.fillRect(middle - 12, middle - 14, 4, 2);
  c.fillRect(middle - 14, middle - 12, 2, 4);
  c.globalAlpha = 1;
}

/**
 * snakeRev 14's middle rock (the Retro overhaul, 15 Nov 2026): the asteroid's look as one long lumpy boulder filling its
 * 2 × 1 block (48 × 24 px, the head's collision area for both squares), lit from the top left with two craters.
 */
export function paintMidRock(c: CanvasRenderingContext2D): void {
  const w = SNAKE_CELL * 2;
  const h = SNAKE_CELL;
  const mx = w / 2, my = h / 2;
  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      const dx = x + 1 - mx, dy = y + 1 - my;
      const bump = ((x * 7 + y * 3) >> 2) % 3 === 0 ? 0.92 : 1;
      const e = (dx / (mx - 1)) ** 2 + (dy / (my - 1)) ** 2;
      if (e > bump) continue;
      const light = -(dx / mx + dy / my) / 2;
      const crater = (dx - 9) ** 2 + (dy + 2) ** 2 < 20 || (dx + 12) ** 2 + (dy - 3) ** 2 < 13;
      const rim = e > 0.7 * bump;
      c.fillStyle = crater
        ? (dx + dy < 0 ? "#6A2A10" : "#4A1C0C")
        : light > 0.3 ? ROCK_LIT : light > 0.04 ? ROCK_MID : light > -0.28 ? ROCK_BASE : ROCK_DARK;
      if (rim && light < -0.1) c.fillStyle = "#3E170A";
      if (!crater && (x + y) % 14 === 0 && light > -0.3) c.fillStyle = ROCK_SPECK;
      c.fillRect(x, y, 2, 2);
    }
  }
  c.fillStyle = "#FFE2B8";
  c.globalAlpha = 0.75;
  c.fillRect(mx - 16, my - 8, 4, 2);
  c.globalAlpha = 1;
}

function blit(ctx: CanvasRenderingContext2D, sprite: ArtCanvas | null, x: number, y: number, fallback = ACCENT): void {
  if (sprite) ctx.drawImage(sprite, Math.round(x - SNAKE_CELL / 2), Math.round(y - SNAKE_CELL / 2), SNAKE_CELL, SNAKE_CELL);
  else { ctx.fillStyle = fallback; ctx.fillRect(x - 9, y - 9, 18, 18); }
}

/** The faint grid, one cached raster per row count (the original 20 rows or Tuning E's taller grid). */
const grids = new Map<string, ArtCanvas | null>();
function drawGrid(ctx: CanvasRenderingContext2D, rows: number, cols: number = SNAKE_COLS, bx: number = SNAKE_BOARD_X): void {
  const boardH = rows * SNAKE_CELL;
  const boardW = cols * SNAKE_CELL;
  let grid = grids.get(`${rows}:${cols}`) ?? null;
  if (!grid) {
    const canvas = artCanvas(boardW * SPRITE_RATIO, boardH * SPRITE_RATIO);
    const c = canvas && artContext(canvas);
    if (canvas && c) {
      c.scale(SPRITE_RATIO, SPRITE_RATIO);
      // Crisper since stage 2 (concept A): a fine violet-white grid over the field.
      c.fillStyle = "rgba(190,180,255,0.1)";
      for (let col = 0; col <= cols; col++) c.fillRect(col * SNAKE_CELL, 0, 1, boardH);
      for (let row = 0; row <= rows; row++) c.fillRect(0, row * SNAKE_CELL, boardW, 1);
      // The board's outer border is drawn live over the scanlines (drawBorder), not in this raster.
      grid = canvas;
      grids.set(`${rows}:${cols}`, grid);
    }
  }
  if (grid) ctx.drawImage(grid, bx, SNAKE_BOARD_Y, boardW, boardH);
}

function memory(key: CanvasRenderingContext2D, state: SnakeState, now: number, position = point): Memory {
  let memo = memories.get(key);
  if (!memo || state.tick < memo.tick || (state.tick === 0 && state.rng !== memo.rng) || state.eaten < memo.eaten) {
    memo = { tick: state.tick, rng: state.rng, eaten: state.eaten, pellet: state.pellet, dead: state.dead, eatAt: -Infinity, eatCell: -1, deathAt: state.dead ? now : -Infinity };
  }
  if (state.eaten > memo.eaten) {
    memo.eatAt = now; memo.eatCell = memo.pellet;
    // Polish A1: a small "+10" where the star was eaten (presentation memory only).
    const at = position(memo.pellet);
    addPop(key, at.x, at.y - 6, "+10", STAR_GLOW, 9, 3);
  }
  if (state.dead && !memo.dead) memo.deathAt = now;
  memo.tick = state.tick; memo.rng = state.rng; memo.eaten = state.eaten; memo.pellet = state.pellet; memo.dead = state.dead;
  memories.set(key, memo);
  return memo;
}

function drawWorld(ctx: CanvasRenderingContext2D, state: SnakeState, key: CanvasRenderingContext2D): void {
  const now = typeof performance === "undefined" ? 0 : performance.now();
  const motion = !reducedMotion();
  // snakeRev 9: the wider board (the original otherwise), set before anything places a square.
  BX = snakeBoardXOf(state);
  COLS = snakeColsOf(state);
  const memo = memory(key, state, now);
  const age = now - memo.eatAt;
  const deathAge = now - memo.deathAt;
  const rows = snakeRowsOf(state);
  const SNAKE_WORLD_H = snakeWorldHFor(rows);
  // snakeRev 9: the wider world and board (the original otherwise).
  const W = snakeWorldWOf(state);
  const cols = COLS, bx = BX;
  backdrop(ctx, `meteor-space:${W}`, W, SNAKE_WORLD_H, (c) => paintSpace(c, rows, SNAKE_WORLD_H, W, cols, bx));
  drawGrid(ctx, rows, cols, bx);
  // Body decoration cannot spill beyond the playable grid.
  ctx.save();
  ctx.beginPath(); ctx.rect(bx, SNAKE_BOARD_Y, cols * SNAKE_CELL, rows * SNAKE_CELL); ctx.clip();
  if (state.exp) drawFeatures(ctx, state, motion, now);
  const pellet = point(state.pellet);
  // Polish A1: the star's white-gold glow, breathing slowly (still under reduced motion), inside its cell.
  glow(ctx, STAR_GLOW, pellet.x, pellet.y, 12, 12, motion ? 0.5 + 0.18 * Math.sin(now / 380) : 0.55);
  blit(ctx, stamp("star"), pellet.x, pellet.y, PELLET);
  drawRocks(ctx, state, motion);
  const end = state.dead || state.tick >= SNAKE_RUN_TICKS;
  const progress = finishProgress(key,"snake",state.tick,end);
  const headCell = state.body[0];
  if (headCell !== undefined) {
    const head = point(headCell);
    const tail = cometTail(state.eaten);
    // snakeRev 15: a forgiven crash holds the comet still, blinking on the sim's tick.
    const stunned = snakeStunned(state);
    ctx.save();
    if(progress!==null){
      if(state.dead){
        fragments(ctx,head.x,head.y,progress,ACCENT);
        ctx.globalAlpha=1-progress;
      } else {
        const d=direction(state.dir);
        const reach=d.x>0?W-head.x:d.x<0?head.x:d.y>0?SNAKE_WORLD_H-head.y:head.y;
        const dist=(reach+60)*progress*progress;
        for(let j=1;j<=14;j++){
          ctx.fillStyle=j>6?"#FF5B98":"#FFD55B";
          ctx.fillRect(head.x+d.x*(dist-j*7)-2,head.y+d.y*(dist-j*7)-2,4,4);
        }
        ctx.translate(d.x*dist,d.y*dist);
      }
    }
    drawCometGlow(ctx, state, tail, point);
    for (let i = state.body.length - 1; i >= 0; i--) {
      const cell = state.body[i];
      if (cell === undefined) continue;
      const p = point(cell);
      // The segments shrink, fade and darken from the head to the tip (no line between them).
      const level = Math.max(0, Math.min(COMET_LEVELS - 1, Math.round(((i - 1) / Math.max(1, state.body.length - 2)) * (COMET_LEVELS - 1))));
      ctx.globalAlpha = progress!==null ? state.dead ? 1-progress : i===0 ? 1 : Math.max(0,1-2*progress) : stunned ? (Math.floor(state.tick / 8) % 2 === 0 ? 0.35 : 1) : 1;
      if (i === 0) glow(ctx, COMET_HEAD.halo, p.x, p.y, 18, 18, state.dead ? 0.3 : 0.65);
      blit(ctx, stamp(i === 0 ? "head" : "bead", i === 0 ? 0 : level, state.dir, i === 0 ? 0 : tail), p.x, p.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    if (age >= 0 && age < EAT_MS) {
      if (motion && memo.eatCell >= 0) {
        const start = point(memo.eatCell), d = direction(state.dir), k = Math.min(1, age / 150);
        const x = start.x - d.x * 8, y = start.y - d.y * 8;
        ctx.globalAlpha = 1 - k;
        blit(ctx, stamp("star"), x + (head.x - x) * k, y + (head.y - y) * k, PELLET);
      }
      ctx.globalAlpha = 0.75 * (1 - age / EAT_MS);
      // Short fire flare stays inside the head cell, leaving its rock visible.
      ctx.fillStyle = HOT;
      const d = direction(state.dir);
      if (d.x !== 0) ctx.fillRect(head.x + d.x * 8 - 1, head.y - 7, 2, 14);
      else ctx.fillRect(head.x - 7, head.y + d.y * 8 - 1, 14, 2);
      ctx.globalAlpha = 1;
    }
    if (motion) sparks(ctx, state, now, deathAge);
    snakeEffects(ctx, state, head);
    if (state.exp) v9Pops(key, state, head);
  }
  // snakeRev 12: the HUD counts the core's stars (a gold star 2); every earlier round shows the stars eaten, as before.
  const rewardPoint=memo.eatCell>=0?point(memo.eatCell):point(state.body[0]??0);
  successFrame(ctx,{id:'snake',tick:state.tick,count:state.eaten,colour:ACCENT,width:W,height:SNAKE_WORLD_H,point:{...rewardPoint,shape:'spark'},hud:{x:14,y:22,text:`STARS ${snakeCoreStars(state)}`}});
  ctx.restore();
  const on = Math.floor(retroClock() / 500) % 2 === 0;
  drawPops(ctx, key, W);
  // One Retro HUD (3 Nov 2026): stars top left; top right the combo while it scores (else the bonus so far,
  // snakeRev 9+) over the rocks or a rock warning. No "1UP".
  meteorHud(ctx, state, key, W, SNAKE_WORLD_H, end, on);
}

function meteorHud(ctx: CanvasRenderingContext2D, state: SnakeState, key: object, W: number, SNAKE_WORLD_H: number, end: boolean, on: boolean) {
  let first: RetroHudItem | null = null;
  if (state.exp) {
    const combo = state.combo ?? 0;
    // snakeRev 11: the combo shows while its 3 s window is open.
    const quick = state.tick - (state.lastStar ?? -9999) <= (state.std ? SNAKE_STD_COMBO_TICKS : 150);
    first = combo >= 2 && quick
      ? { text: `COMBO x${combo}`, colour: combo >= 3 ? GOLD : RETRO_WHITE }
      : { text: `BONUS +${snakeV9Bonus(state).total}`, colour: GOLD };
  }
  let second: RetroHudItem | null = null;
  if (state.rev) {
    const rocks = state.rocks?.length ?? 0;
    const falling = (state.rockWarn ?? -1) >= 0;
    const shower = (state.showerWarn ?? []).length > 0;
    second = {
      text: shower ? "METEOR SHOWER!" : falling ? "ROCK INCOMING" : `ROCKS ${rocks}`,
      colour: (falling || shower) && on ? RETRO_RED : "rgba(255,255,255,0.7)",
    };
  }
  // snakeRev 15: the forgiven crash's banner while the comet holds still.
  if (snakeStunned(state)) {
    const left = Math.ceil(((state.stunTo ?? 0) - state.tick) / 30);
    retroPayoffBanner(ctx, W, SNAKE_WORLD_H * 0.42, "SAVED!", `GO IN ${left}`, 1600, GOLD);
  }
  const alert = second && (second.text.includes("INCOMING")||second.text.includes("SHOWER"));
  chips(ctx,W,[["STARS",snakeCoreStars(state),RETRO_WHITE],["GOLD",state.goldsEaten??0,GOLD]],
    alert?[["",second!.text,RETRO_RED]]:[["COMBO","×"+(first?.text.startsWith("COMBO")?state.combo:1),RETRO_WHITE]]);
  bank(ctx,key,"snake",state.tick,end,W,SNAKE_WORLD_H,state.dead?"":"ORBIT COMPLETE",
    [{label:"STARS",value:snakeCoreStars(state)},{label:"GOLD",value:state.goldsEaten??0}],"#3DFFE0");
}

/**
 * snakeRev 2 asteroids: the falling rock's shadow (a red square that darkens and
 * tightens over its 2 s, timed by the sim tick) and every landed rock. All read
 * from the state; the rock fills its cell, the head's collision square.
 */
function drawRocks(ctx: CanvasRenderingContext2D, state: SnakeState, motion: boolean): void {
  // snakeRev 3: the meteor shower's three shadows use the same warning as a single rock.
  const falling: [number, number][] = [];
  if ((state.rockWarn ?? -1) >= 0) falling.push([state.rockWarn!, state.rockLandTick ?? 0]);
  for (const cell of state.showerWarn ?? []) falling.push([cell, state.showerLandTick ?? 0]);
  // snakeRev 14: a falling middle rock shows a single rock's warning on each of its two squares.
  const expanded: [number, number][] = [];
  for (const [warn, landTick] of falling) {
    const [w, h] = warn === state.rockWarn ? shapeOf(state, warn) : [1, 1];
    if (w * h === 2) for (const c of snakeRockSpan(state, warn)) expanded.push([c, landTick]);
    else expanded.push([warn, landTick]);
  }
  for (const [warn, landTick] of expanded) {
    // snakeRev 10: a 2 × 2 rock's shadow covers its whole block (centred on the block).
    const big = snakeRockBig(state, warn) && warn === state.rockWarn;
    const p0 = point(warn);
    const p = big ? { x: p0.x + SNAKE_CELL / 2, y: p0.y + SNAKE_CELL / 2 } : p0;
    const left = Math.max(0, landTick - state.tick);
    const k = 1 - Math.min(1, left / SNAKE_ROCK_WARN_TICKS);
    const half = big ? SNAKE_CELL - 1 : SNAKE_CELL / 2 - 1;
    // Polish A1: a faint red floor where it lands, under a pulsing dashed pixel ring that tightens and
    // quickens as the rock falls (the square's tint still deepens over the 2 s, timed by the sim tick).
    ctx.fillStyle = `rgba(255,59,92,${0.1 + 0.26 * k})`;
    ctx.fillRect(p.x - half + 2, p.y - half + 2, half * 2 - 4, half * 2 - 4);
    const beat = motion ? 0.5 + 0.5 * Math.sin(state.tick / (k > 0.6 ? 2.2 : 4.5)) : 1;
    // Inside the cell (never over the board's border), closing in from 10 px to 8 px as it falls.
    const ring = half - 1 - (big ? 4 : 2) * k;
    dashedRing(ctx, p.x, p.y, ring, big ? 36 : 20, motion ? state.tick * 0.03 : 0, RETRO_RED, 0.55 + 0.45 * beat);
    if (k > 0.5) dashedRing(ctx, p.x, p.y, ring - (big ? 8 : 4), big ? 24 : 12, motion ? -state.tick * 0.05 : 0, "#FF8FA3", (k - 0.5) * 2 * (0.4 + 0.6 * beat));
    // The rock itself, small and high, growing as it nears the ground.
    if (motion && k > 0.35) {
      const sprite = stamp(big ? "bigrock" : "rock");
      const size = Math.round((6 + 14 * k) * (big ? 2 : 1));
      const lift = Math.round((1 - k) * 40);
      ctx.globalAlpha = 0.5 + 0.5 * k;
      if (sprite) ctx.drawImage(sprite, Math.round(p.x - size / 2), Math.round(p.y - size / 2 - lift), size, size);
      ctx.globalAlpha = 1;
    }
  }
  for (const rock of state.rocks ?? []) {
    const p = point(rock);
    if (snakeRockBig(state, rock)) {
      // snakeRev 10: one boulder over the rock's 2 × 2 block (its top-left square is `rock`).
      const sprite = stamp("bigrock");
      const x = Math.round(p.x - SNAKE_CELL / 2), y = Math.round(p.y - SNAKE_CELL / 2);
      if (sprite) ctx.drawImage(sprite, x, y, SNAKE_CELL * 2, SNAKE_CELL * 2);
      else { ctx.fillStyle = ROCK_BASE; ctx.fillRect(x + 1, y + 1, SNAKE_CELL * 2 - 2, SNAKE_CELL * 2 - 2); }
    } else if (shapeOf(state, rock)[0] * shapeOf(state, rock)[1] === 2) drawMidRock(ctx, state, rock);
    else blit(ctx, stamp("rock"), p.x, p.y, ROCK_BASE);
  }
}

const shapeOf = (state: SnakeState, rock: number) => snakeRockShape(state, rock);
/** A landed middle rock (snakeRev 14) over its two squares, the 1 × 2 ones turned a quarter. */
function drawMidRock(ctx: CanvasRenderingContext2D, state: SnakeState, rock: number): void {
  const p = point(rock);
  const [w] = shapeOf(state, rock);
  const cx = w === 2 ? p.x + SNAKE_CELL / 2 : p.x;
  const cy = w === 2 ? p.y : p.y + SNAKE_CELL / 2;
  const sprite = stamp("midrock");
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy));
  if (w !== 2) ctx.rotate(Math.PI / 2);
  if (sprite) ctx.drawImage(sprite, -SNAKE_CELL, -SNAKE_CELL / 2, SNAKE_CELL * 2, SNAKE_CELL);
  else { ctx.fillStyle = ROCK_BASE; ctx.fillRect(-SNAKE_CELL + 1, -SNAKE_CELL / 2 + 1, SNAKE_CELL * 2 - 2, SNAKE_CELL - 2); }
  ctx.restore();
}


/** A dashed ring of 2 px pixels (two on, one off) round (x, y), turned by `turn` radians. */
function dashedRing(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, dots: number, turn: number, colour: string, alpha: number): void {
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.fillStyle = colour;
  for (let i = 0; i < dots; i++) {
    if (i % 3 === 2) continue;
    const a = turn + (i / dots) * Math.PI * 2;
    ctx.fillRect(Math.round(x + Math.cos(a) * r) - 1, Math.round(y + Math.sin(a) * r) - 1, 2, 2);
  }
  ctx.globalAlpha = 1;
}

/**
 * The play screen round the board (stage 12 N1, 5 Dec 2026; display only): Meteor's own deep space (its nebulae, stars
 * and the board's soft light) continued past the world, reflected at its edges so there is no seam. Static: painted once
 * per size (the run's rows, columns and width never change).
 */
export function snakeScene(state: SnakeState): (ctx: CanvasRenderingContext2D, view: ArenaSceneView) => void {
  const rows = snakeRowsOf(state);
  const H = snakeWorldHFor(rows);
  const W = snakeWorldWOf(state);
  const cols = snakeColsOf(state);
  const bx = snakeBoardXOf(state);
  return worldContinuedScene(`meteor-space:${W}x${H}:${rows}:${cols}:${bx}`, (c) => paintSpace(c, rows, H, W, cols, bx));
}

/**
 * Polish A1: Meteor's deep space, painted once per world size (backdrop): a near-black sky with a
 * purple and a teal nebula, a pixel starfield and a soft glow round the board's edge, fading to black
 * at the world's edges so it meets the screen fill without a seam. Static: nothing here moves.
 */

function paintSpace(c: CanvasRenderingContext2D, rows: number, worldH: number, W: number = SNAKE_WORLD_W, cols: number = SNAKE_COLS, boardX: number = SNAKE_BOARD_X): void {
  const boardH = rows * SNAKE_CELL;
  const SNAKE_BOARD_W = cols * SNAKE_CELL;
  c.fillStyle = "#04030A";
  c.fillRect(0, 0, W, worldH);
  // The polish plan's C1.9 (Joe's mockup A, 20 Nov 2026): four soft nebulae in violet and teal, no pixel field, and
  // the pixel stars over them; painted once into the backdrop.
  blob(c, W * 0.22, worldH * 0.26, W * 0.62, "#5B2A9E", 0.42, 1.25);
  blob(c, W * 0.86, worldH * 0.7, W * 0.58, "#137A78", 0.34, 1.35);
  blob(c, W * 0.55, worldH * 0.48, W * 0.36, "#7A3FC4", 0.16, 1.1);
  blob(c, W * 0.12, worldH * 0.84, W * 0.32, "#1FA8A0", 0.14, 1.2);
  pixelStars(c, 0, 0, W, worldH, 190, 512, ["#FFFFFF", "#CFC4FF", "#9FF5EA", "#FFE9A8"], 1);
  // The board's edge: a soft light just inside and outside the frame (the live border is drawn over it).
  const bx = boardX, by = SNAKE_BOARD_Y;
  c.globalAlpha = 1;
  for (const [x, y, w, h, x0, y0, x1, y1] of [
    [bx, by, SNAKE_BOARD_W, 10, 0, by, 0, by + 10],
    [bx, by + boardH - 10, SNAKE_BOARD_W, 10, 0, by + boardH, 0, by + boardH - 10],
    [bx, by, 10, boardH, bx, 0, bx + 10, 0],
    [bx + SNAKE_BOARD_W - 10, by, 10, boardH, bx + SNAKE_BOARD_W, 0, bx + SNAKE_BOARD_W - 10, 0],
  ] as const) {
    c.fillStyle = linear(c, x0, y0, x1, y1, [[0, "rgba(185,166,255,0.16)"], [1, "rgba(185,166,255,0)"]]);
    c.fillRect(x, y, w, h);
  }
  for (const [x, y, w, h, x0, y0, x1, y1] of [
    [bx - 6, by - 6, SNAKE_BOARD_W + 12, 6, 0, by, 0, by - 6],
    [bx - 6, by + boardH, SNAKE_BOARD_W + 12, 6, 0, by + boardH, 0, by + boardH + 6],
    [bx - 6, by, 6, boardH, bx, 0, bx - 6, 0],
    [bx + SNAKE_BOARD_W, by, 6, boardH, bx + SNAKE_BOARD_W, 0, bx + SNAKE_BOARD_W + 6, 0],
  ] as const) {
    c.fillStyle = linear(c, x0, y0, x1, y1, [[0, "rgba(185,166,255,0.12)"], [1, "rgba(185,166,255,0)"]]);
    c.fillRect(x, y, w, h);
  }
  // The border's own rows and the margin under the board stay pure black, as before: the live border is
  // drawn at half strength over black (its colour is judged there), and the margin under it must never
  // light (arcade-device-bottom-check, the Meteor bottom-edge fix).
  c.globalAlpha = 1;
  // The board's last cells settle to black too, so the drifting scanlines (a 28 % shade every third
  // device row) change nothing across the bottom edge: lit there, their drift was the old blink.
  c.fillStyle = linear(c, 0, by + boardH - 64, 0, by + boardH - 2, [[0, "rgba(0,0,0,0)"], [0.55, "rgba(0,0,0,0.9)"], [1, "rgba(0,0,0,1)"]]);
  c.fillRect(0, by + boardH - 64, W, 62);
  c.fillStyle = "#000000";
  c.fillRect(0, by - 2, W, 4);
  c.fillRect(0, by + boardH - 2, W, worldH - (by + boardH - 2));
  // Fade to black over the last few px of the world, where the screen fill (black, with stars) takes over.
  const edge = 6;
  for (const [x, y, w, h, x0, y0, x1, y1] of [
    [0, 0, W, edge, 0, 0, 0, edge],
    [0, worldH - edge, W, edge, 0, worldH, 0, worldH - edge],
    [0, 0, edge, worldH, 0, 0, edge, 0],
    [W - edge, 0, edge, worldH, W, 0, W - edge, 0],
  ] as const) {
    c.fillStyle = linear(c, x0, y0, x1, y1, [[0, "rgba(0,0,0,0.9)"], [1, "rgba(0,0,0,0)"]]);
    c.fillRect(x, y, w, h);
  }
}

/** Analytic sparks: no emitter allocation, shared maximum, no sim randomness. */
function sparks(ctx: CanvasRenderingContext2D, state: SnakeState, now: number, deathAge: number): void {
  const death = state.dead;
  if (death && (deathAge < 0 || deathAge >= DEATH_MS)) return;
  const count = death ? Math.min(FX_PARTICLE_LIMIT, state.body.length * 2) : Math.min(FX_PARTICLE_LIMIT, TAIL_SPARKS + 6);
  const tail = state.body[state.body.length - 1];
  if (tail === undefined) return;
  const ahead = state.body[state.body.length - 2] ?? tail;
  const t = point(tail), a = point(ahead);
  for (let i = 0; i < count; i++) {
    const tailEffect = !death && i < TAIL_SPARKS;
    const cell = death || !tailEffect ? state.body[Math.floor(i * state.body.length / count)] : tail;
    if (cell === undefined) continue;
    const p = point(cell);
    const k = death ? deathAge / DEATH_MS : ((now / 550 + i / count) % 1);
    const angle = i * 2.39996 + snakeCol(cell) * 0.3;
    const spread = death ? 15 * k : 5 * k;
    const smoke = death ? i % 3 === 0 || k > 0.65 : tailEffect && i % 3 === 0;
    const dx = death ? Math.cos(angle) * spread : tailEffect ? (t.x - a.x) / SNAKE_CELL * (5 + k * 10) + Math.cos(angle) * spread : Math.cos(angle) * spread;
    const dy = death ? Math.sin(angle) * spread - (smoke ? k * 9 : 0) : tailEffect ? (t.y - a.y) / SNAKE_CELL * (5 + k * 10) + Math.sin(angle) * spread - k * 6 : -k * 16;
    ctx.globalAlpha = (1 - k) * 0.75;
    ctx.fillStyle = smoke ? SMOKE : i % 2 === 0 ? COMET_TAILS[cometTail(state.eaten)]![2]! : HOT;
    const size = smoke ? 4 : 2;
    ctx.fillRect(Math.round(p.x + dx) - size / 2, Math.round(p.y + dy) - size / 2, size, size);
  }
  ctx.globalAlpha = 1;
}

/**
 * The board's border (16 Oct 2026, display only): a crisp 1 px neon frame round the board that,
 * every METEOR_BORDER_PERIOD_MS, gives a short glow pulse (METEOR_BORDER_PULSE_MS) and steps to the
 * next colour of a small retro palette, the step hidden at the pulse's peak. Only colour and glow
 * animate: the frame's place and width never change, and the glow is painted inside the board only,
 * so nothing outside the frame (the bottom margin, the gap under the canvas) ever changes. Reduced
 * motion and reduced effects hold the first colour (Meteor's green, as before) with no pulse.
 */
export const METEOR_BORDER_COLOURS = ["#4BFF7A", "#3DFFE0", "#FF4FD8", "#FFB43A"] as const;
export const METEOR_BORDER_PERIOD_MS = 4000;
export const METEOR_BORDER_PULSE_MS = 600;
/** The frame's alpha at rest and at the pulse's peak; the inner glow bands' alpha at the peak. */
export const METEOR_BORDER_REST_ALPHA = 0.5;
const BORDER_PEAK_ALPHA = 1;
const BORDER_GLOW = [0.34, 0.2, 0.1] as const;

/** The border's look at presentation time `t` (ms): its colour and glow (0…1). Pure, for checks. */
export function meteorBorderLook(t: number, hold: boolean): { colour: string; glow: number } {
  const n = METEOR_BORDER_COLOURS.length;
  if (hold || t <= 0) return { colour: METEOR_BORDER_COLOURS[0], glow: 0 };
  const cycle = Math.floor(t / METEOR_BORDER_PERIOD_MS);
  const phase = t - cycle * METEOR_BORDER_PERIOD_MS;
  const pulsing = phase < METEOR_BORDER_PULSE_MS;
  const index = cycle - (pulsing && phase < METEOR_BORDER_PULSE_MS / 2 ? 1 : 0);
  return {
    colour: METEOR_BORDER_COLOURS[((index % n) + n) % n]!,
    glow: pulsing ? Math.sin((Math.PI * phase) / METEOR_BORDER_PULSE_MS) : 0,
  };
}

/**
 * The border's outer edges in device pixels for a world-to-device transform (scale a, d; offset e, f):
 * left, right, top and bottom snapped to whole device pixels, and its width w (one world pixel, rounded).
 */
export function meteorBorderRect(a: number, d: number, e: number, f: number, rows: number, cols: number = SNAKE_COLS, bx: number = SNAKE_BOARD_X): { x0: number; x1: number; y0: number; y1: number; w: number } {
  return {
    x0: Math.round(a * bx + e),
    x1: Math.round(a * (bx + cols * SNAKE_CELL) + e),
    y0: Math.round(d * SNAKE_BOARD_Y + f),
    y1: Math.round(d * (SNAKE_BOARD_Y + rows * SNAKE_CELL) + f),
    w: Math.max(1, Math.round(Math.min(a, d))),
  };
}

/**
 * Draws the border in device pixels over the scanlines (retroScreen's overlay): each edge snapped to
 * whole device pixels and as wide as one world pixel rounds to, so no row is part-covered and
 * anti-aliased. Four fills at rest, twelve more during a pulse; no blur.
 */
function drawBorder(ctx: CanvasRenderingContext2D, rows: number, cols: number = SNAKE_COLS, bx: number = SNAKE_BOARD_X): void {
  const look = meteorBorderLook(retroClock(), arcadeReducedEffects());
  const m = ctx.getTransform();
  const { x0, x1, y0, y1, w } = meteorBorderRect(m.a || 1, m.d ?? (m.a || 1), m.e ?? 0, m.f ?? 0, rows, cols, bx);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = look.colour;
  const frame = (inset: number, alpha: number) => {
    const l = x0 + inset, t = y0 + inset, r = x1 - inset, b = y1 - inset;
    if (r - l <= 2 * w || b - t <= 2 * w) return;
    ctx.globalAlpha = alpha;
    ctx.fillRect(l, t, r - l, w);
    ctx.fillRect(l, b - w, r - l, w);
    ctx.fillRect(l, t + w, w, b - t - 2 * w);
    ctx.fillRect(r - w, t + w, w, b - t - 2 * w);
  };
  frame(0, METEOR_BORDER_REST_ALPHA + (BORDER_PEAK_ALPHA - METEOR_BORDER_REST_ALPHA) * look.glow);
  if (look.glow > 0) BORDER_GLOW.forEach((alpha, i) => frame((i + 1) * w, alpha * look.glow));
  ctx.restore();
}

/**
 * Meteor's bottom-edge flash (16 Oct 2026, display only), in two parts:
 *  - #80: on the play screen the canvas is the world's own box (its aspect to within a device pixel),
 *    and "fit" letterboxed the world inside it by a fraction of a pixel, leaving an edge row part
 *    bezel, part screen. When the canvas is within a pixel of the world's aspect, the screen fills it
 *    edge to edge with square corners (the play screen's corners are square; elsewhere the canvas's
 *    CSS rounds them). Any other size keeps the letterboxed fit.
 *  - The flash that remained: the board's bright bottom border (then a 35 % green stroke in the
 *    cached grid, about 9 px above the arena's bottom) lay under the scanlines, which drift a pixel
 *    every 90 ms with a 3 px period, so one phase in three darkened the whole line by 28 %: a
 *    full-width line blinking about four times a second. The border is now drawn over the scanlines
 *    (drawBorder), so nothing on the bottom edge changes but the game's own content.
 */
function draw(ctx: CanvasRenderingContext2D, state: SnakeState, size: CanvasSize): void {
  if(state.oc||isSnakeLoops(state))return portrait(ctx,size,468,h=>arcadeFx(ctx,{...snakeFxFor(state),height:h},state,()=>drawOrbit(ctx,state,h,size.width/468)));
  const rows = snakeRowsOf(state);
  const worldH = snakeWorldHFor(rows);
  const worldW = snakeWorldWOf(state);
  const cols = snakeColsOf(state);
  const bx = snakeBoardXOf(state);
  const s = Math.min(size.width / worldW, size.height / worldH);
  const ownBox = size.width - worldW * s < 1 && size.height - worldH * s < 1;
  retroScreen(ctx, size, worldW, worldH, ownBox ? "stretch" : "fit", c => arcadeFx(c, snakeFxFor(state), state, () => drawWorld(c, state, ctx)), 0, ownBox ? 0 : 6, c => drawBorder(c, rows, cols, bx));
}
export const snakeArtGame: ArcadeGame<SnakeState, ArcadeInputEvent | null> = { ...snakeGame, draw };

/* ================= snakeRev 9 features (display only) ================= */

const GOLD = "#FFD84A";
const GOLD_HOT = "#FFF4C4";
/** Wormhole pair colours (Meteor's border palette's teal and magenta; snakeRev 10's third pair its green). */
const WARP_COLOURS = ["#3DFFE0", "#FF4FD8", "#4BFF7A"] as const;
const LANE = "#9F8BFF";
type V9Memory = { tick: number; golds: number; goldPts: number; warps: number; combo: number; laneCells: number };
const v9Memories = new WeakMap<object, V9Memory>();

/** Pops for the features' moments: "+n" where a gold star was eaten, "WARP", "COMBO ×n" (presentation memory only). */
function v9Pops(key: object, state: SnakeState, head: { x: number; y: number }): void {
  let memo = v9Memories.get(key);
  const now = { tick: state.tick, golds: state.goldsEaten ?? 0, goldPts: state.goldPts ?? 0, warps: state.warpsUsed ?? 0, combo: state.combo ?? 0, laneCells: state.laneCells ?? 0 };
  if (!memo || state.tick < memo.tick) memo = now;
  if (now.golds > memo.golds) addPop(key, head.x, head.y - 10, `GOLD +${now.goldPts - memo.goldPts}`, GOLD, 10, 4);
  if (now.warps > memo.warps) addPop(key, head.x, head.y - 10, "WARP!", WARP_COLOURS[0], 9, 4);
  if (now.combo > memo.combo && now.combo >= 3) addPop(key, head.x, head.y + 14, `COMBO x${now.combo}`, GOLD_HOT, 9, 4);
  v9Memories.set(key, now);
}

/**
 * snakeRev 9's speed lanes, wormholes and gold comet star, under the stars and the meteor. Everything
 * sits inside its squares (a lane's strip, a mouth's or the gold star's cell), so the art matches what
 * the head collides with. The board's last 64 px (kept dark against the scanline drift) get only the
 * lanes' still strip: nothing there moves from frame to frame.
 */
function drawFeatures(ctx: CanvasRenderingContext2D, state: SnakeState, motion: boolean, now: number): void {
  const rows = snakeRowsOf(state);
  const boardW = COLS * SNAKE_CELL;
  const boardH = rows * SNAKE_CELL;
  const fade = SNAKE_BOARD_Y + boardH - 64;
  const shift = motion ? Math.floor(now / 45) % 24 : 0;
  // Speed lanes: a violet strip with glowing edges and chevrons running both ways.
  const lanes: [number, number, number, number, boolean][] = [];
  if (state.laneRow !== undefined) lanes.push([BX, SNAKE_BOARD_Y + state.laneRow * SNAKE_CELL, boardW, SNAKE_CELL, true]);
  if (state.laneCol !== undefined) lanes.push([BX + state.laneCol * SNAKE_CELL, SNAKE_BOARD_Y, SNAKE_CELL, boardH, false]);
  // snakeRev 10: the second vertical lane.
  if (state.laneCol2 !== undefined) lanes.push([BX + state.laneCol2 * SNAKE_CELL, SNAKE_BOARD_Y, SNAKE_CELL, boardH, false]);
  for (const [x, y, w, h, across] of lanes) {
    ctx.fillStyle = "rgba(159,139,255,0.10)";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = LANE;
    ctx.globalAlpha = 0.45;
    if (across) {
      ctx.fillRect(x, y + 1, w, 1);
      ctx.fillRect(x, y + h - 2, w, 1);
    } else {
      ctx.fillRect(x + 1, y, 1, h);
      ctx.fillRect(x + w - 2, y, 1, h);
    }
    ctx.globalAlpha = 0.5;
    // Chevrons: 2 px pixels, one row each way (right/left, or down/up), every 24 px, drifting.
    for (let k = -1; k < (across ? w : Math.min(h, fade - y)) / 24 + 1; k++) {
      for (const way of [1, -1]) {
        const along = k * 24 + (way > 0 ? shift : 24 - shift);
        for (let i = 0; i < 3; i++) {
          const a = along + i * 2 * way, b = (i === 1 ? 0 : i === 0 ? -2 : 2);
          const lx = across ? x + a : x + SNAKE_CELL / 2 + (way > 0 ? -5 : 4) + b * 0;
          const ly = across ? y + SNAKE_CELL / 2 + (way > 0 ? -5 : 4) : y + a;
          if (across ? lx < x || lx > x + w - 2 : ly < y || ly > fade - 2) continue;
          if (across) ctx.fillRect(lx, ly + b, 2, 2);
          else ctx.fillRect(lx + b, ly, 2, 2);
        }
      }
    }
    ctx.globalAlpha = 1;
  }
  // Wormholes: a dark mouth with two turning rings in its pair's colour; both mouths flash on a trip.
  const warps = state.warps ?? [];
  const flash = motion ? Math.max(0, 1 - (state.tick - (state.lastWarp ?? -9999)) / 20) : 0;
  warps.forEach((cell, i) => {
    const p = point(cell);
    const colour = WARP_COLOURS[i >> 1] ?? WARP_COLOURS[0];
    // 3 Nov 2026 (Joe's audit; display only): a larger mouth and rings, to the cell's edge (2 px past it at most).
    // Stage 2 of the Retro overhaul (concept A): a spiral galaxy, two pixel arms in the pair's colour wound round a
    // white-hot core, turning slowly (opposite ways for the two mouths of a pair); a trip flares it. Inside the cell.
    // Stage 3 (concept A's glowing rings): a stronger halo, still within 2 px of the cell. The polish plan's C1.9
    // (20 Nov 2026): mockup A's ringed wormhole again: a dark mouth and two counter-turning dashed rings inside r 12.
    glow(ctx, colour, p.x, p.y, 14, 14, 0.5 + 0.3 * flash);
    ctx.fillStyle = "#05030C";
    ctx.beginPath();
    ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
    ctx.fill();
    const turn = motion ? state.tick * 0.08 * (i % 2 ? -1 : 1) : 0;
    dashedRing(ctx, p.x, p.y, 12, 22, turn, colour, 1);
    dashedRing(ctx, p.x, p.y, 7.5, 12, -turn * 1.6, "#FFFFFF", 0.65 + 0.35 * flash);
  });
  // The gold comet star: the star sprite on a gold glow, fading as it runs out, with a timer ring.
  const gold = state.gold ?? -1;
  if (gold >= 0) {
    const p = point(gold);
    // (snakeRev 10's gold stars stay longer: goldLife.)
    const left = Math.min(1, Math.max(0, (state.goldEnd ?? 0) - state.tick) / (state.goldLife ?? SNAKE_GOLD_LIFE));
    const blink = motion && left < 0.3 ? (Math.floor(state.tick / 6) % 2 ? 0.45 : 1) : 1;
    glow(ctx, GOLD, p.x, p.y, 12, 12, (0.4 + 0.5 * left) * blink);
    ctx.globalAlpha = (0.45 + 0.55 * left) * blink;
    for(let y=-13;y<=13;y+=2) for(let x=-13;x<=13;x+=2) {
      const a=Math.atan2(x,-y);
      const angle=Math.abs(Math.atan2(Math.sin(5*a),Math.cos(5*a)))/5;
      if(Math.hypot(x,y)*(Math.cos(angle)+1.9*Math.sin(angle))>14) continue;
      ctx.fillStyle=x+y<-3?"#FFF9C2":y>4?"#F49A26":GOLD;
      ctx.fillRect(p.x+x-1,p.y+y-1,2,2);
    }
    ctx.fillStyle = GOLD;
    for (let i=0;i<Math.ceil(28*left);i++) {
      const a=-Math.PI/2+i*Math.PI/14;
      ctx.fillRect(Math.round(p.x+Math.cos(a)*18)-1,Math.round(p.y+Math.sin(a)*18)-1,2,2);
    }
    retroText(ctx,"×2",p.x>snakeWorldWOf(state)-48?p.x-41:p.x+16,Math.max(44,p.y-21),12,GOLD);
    ctx.globalAlpha = 1;
  }
}

/**
 * Meteor's in-world moments (the Retro overhaul, stage 2; display only, read from the state, aged by the sim tick): a
 * turn flares a few sparks off the head, a gold star rings out where it was eaten, the head coming in through an edge
 * (snakeRev 13's wrap) blinks a ring where it arrives, and the head grazing a rock beside it puffs dust off the rock.
 */
function snakeEffects(ctx: CanvasRenderingContext2D, state: SnakeState, head: { x: number; y: number }): void {
  if (state.dead) return;
  const fx = retroFx(ctx, "snake", state.tick);
  const lastDir = fx.get("dir", state.dir);
  const lastHead = fx.get("head", state.body[0] ?? -1);
  fx.set("dir", state.dir);
  fx.set("head", state.body[0] ?? -1);
  if (lastDir !== state.dir) fx.log("turn", { x: head.x, y: head.y, n: 0 });
  fx.each("turn", 10, (e, age) => fxSparks(fx, ctx, e.x, e.y, age, "#FFE6A0", { n: 4, spread: 8, seed: e.tick }));
  fx.rise("gold", state.goldsEaten ?? 0, () => ({ x: head.x, y: head.y, n: 0 }));
  fx.each("gold", 24, (e, age) => fxRing(fx, ctx, e.x, e.y, 6, 26, age, GOLD, 2));
  if (state.wrap && lastHead >= 0 && state.body[0] !== undefined && lastHead !== state.body[0]) {
    const a = point(lastHead);
    if (Math.abs(a.x - head.x) > SNAKE_CELL * 1.5 || Math.abs(a.y - head.y) > SNAKE_CELL * 1.5) fx.log("wrap", { x: head.x, y: head.y, n: 0 });
  }
  fx.each("wrap", 16, (e, age) => fxRing(fx, ctx, e.x, e.y, 4, 16, age, "#7CF3FF", 2));
  const graze = snakeRockGraze(state);
  if (graze >= 0 && fx.get("graze", -1) !== graze) {
    fx.set("graze", graze);
    const p = point(graze);
    fx.log("graze", { x: (p.x + head.x) / 2, y: (p.y + head.y) / 2, n: 0 });
  } else if (graze < 0) fx.set("graze", -1);
  fx.each("graze", 16, (e, age) => fxPuff(fx, ctx, e.x, e.y, age, "#B9A58C", 5));
}
// Round 5 Meteor. The simulation has 19 columns and 34 rows. Reflow the
// grid, then draw circular objects without applying the grid's aspect to them.
export function meteorView(height: number) {
  const dy = (height - 52) / 34;
  return { dy, r: Math.min(12, dy / 2) + 1.6 };
}
// Keep round pieces round whenever both projected half-pitches admit one radius.
// Only unusually large boards need different horizontal and vertical radii.
export function meteorFace(radius: number, dy: number, scale: number) {
  const slack = 1.95 / scale;
  const half = dy / 2;
  const low = Math.max(12, half) - slack;
  const high = Math.min(12, half) + slack;
  const r = Math.min(high, Math.max(low, radius));
  return low <= high ? { rx: r, ry: r } : { rx: 12, ry: half };
}

export function meteorTips(r: number, gold: boolean, dy: number, scale: number) {
  const tip = r + (gold ? 0.2 : 0);
  const fit = (v: number, half: number) =>
    Math.max(half - 1.95 / scale, Math.min(half + 1.95 / scale, v + 0.5)) - 0.5;
  const side = fit(tip * Math.cos(Math.PI / 10), 12) / Math.cos(Math.PI / 10);
  const up = fit(tip, dy / 2);
  const down = fit(tip * Math.cos(Math.PI / 5), dy / 2) / Math.cos(Math.PI / 5);
  return { side, up, down };
}

function drawOrbit(ctx: CanvasRenderingContext2D, state: SnakeState, H: number, scale: number) {
  const W = 468,
    M = 6,
    TOP = 44,
    BW = 456,
    COLS = 19,
    rows = 34,
    cs = 24;
  const { dy, r } = meteorView(H);
  const t = reducedMotion() ? 0 : retroClock();
  const point = (cell: number) => ({ x: M + (snakeCol(cell, COLS) + 0.5) * cs, y: TOP + (snakeRow(cell, COLS) + 0.5) * dy });
  const loops = isSnakeLoops(state) ? state : null;
  const end = state.dead || state.tick >= SNAKE_RUN_TICKS || Boolean(loops?.lp.done);
  const k = finishProgress(ctx, "snake", state.tick, end) ?? 0;
  // layer 1: today's purple-to-teal field, lit (a brighter violet bloom top left, teal glow at the foot)
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#0B0620");
  g.addColorStop(0.45, "#1A0E3A");
  g.addColorStop(0.8, "#0B2430");
  g.addColorStop(1, "#06141A");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  for (const [nx, ny, nr, c] of [
    [0.25, 0.3, 0.8, "rgba(150,80,255,0.45)"],
    [0.85, 0.55, 0.6, "rgba(255,79,216,0.14)"],
    [0.4, 0.92, 0.9, "rgba(40,210,190,0.32)"],
  ] as const) {
    const x = nx * W,
      y = ny * H + Math.sin(t / 3000 + nx * 5) * 6;
    const n = ctx.createRadialGradient(x, y, 0, x, y, nr * W);
    n.addColorStop(0, c);
    n.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = n;
    ctx.fillRect(0, 0, W, H);
  }
  // layer 2: pixel stars twinkling
  {
    const r = rng(5);
    for (let i = 0; i < 120; i++) {
      const x = Math.floor((r() * W) / 2) * 2,
        y = Math.floor((r() * H) / 2) * 2,
        d = r();
      ctx.globalAlpha = (0.3 + 0.6 * d) * (0.6 + 0.4 * Math.sin(t / 500 + i));
      ctx.fillStyle = i % 7 ? "#FFFFFF" : "#B9A8FF";
      ctx.fillRect(x, y, d > 0.85 ? 2 : 1, d > 0.85 ? 2 : 1);
    }
    ctx.globalAlpha = 1;
  }
  // layer 3: the board's grid, one pixel lines, as today
  ctx.fillStyle = "rgba(150,130,255,0.10)";
  for (let c = 1; c < COLS; c++) ctx.fillRect(Math.round(M + c * cs), TOP, 1, rows * dy);
  for (let r = 0; r <= rows; r++) ctx.fillRect(M, Math.round(TOP + r * dy), BW, 1);
  // today's girder speed lanes (two down, one across), lit and with chevrons running along them
  const lane = (x: number, y: number, w: number, h: number, vert: boolean) => {
    ctx.fillStyle = "rgba(70,60,170,0.30)";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "rgba(120,110,255,0.55)";
    if (vert) {
      ctx.fillRect(x, y, 2, h);
      ctx.fillRect(x + w - 2, y, 2, h);
    } else {
      ctx.fillRect(x, y, w, 2);
      ctx.fillRect(x, y + h - 2, w, 2);
    }
    const L = vert ? h : w,
      n = Math.floor(L / (cs * 0.5));
    for (let i = 0; i < n; i++) {
      const k = i * cs * 0.5;
      ctx.fillStyle = "rgba(120,110,255,0.35)";
      for (let q = 0; q < cs * 0.5; q += 2) {
        const px = vert ? x + 2 + (q / (cs * 0.5)) * (w - 6) : x + k + q,
          py = vert ? y + k + q : y + 2 + (q / (cs * 0.5)) * (h - 6);
        ctx.fillRect(Math.round(px), Math.round(py), 2, 2);
      }
    }
    const m = (t * 0.09) % (cs * 2);
    ctx.fillStyle = "rgba(124,244,255,0.55)";
    for (let k = m; k < L; k += cs * 2) {
      for (let q = 0; q < 4; q++) {
        if (vert) {
          ctx.fillRect(Math.round(x + w / 2 - 4 + q), Math.round(y + k + q), 2, 2);
          ctx.fillRect(Math.round(x + w / 2 + 2 - q), Math.round(y + k + q), 2, 2);
        } else {
          ctx.fillRect(Math.round(x + k + q), Math.round(y + h / 2 - 4 + q), 2, 2);
          ctx.fillRect(Math.round(x + k + q), Math.round(y + h / 2 + 2 - q), 2, 2);
        }
      }
    }
  };

  for (const col of [state.laneCol, state.laneCol2]) if (col !== undefined) lane(M + col * cs, TOP, cs, dy * rows, true);
  if (state.laneRow !== undefined) lane(M, TOP + state.laneRow * dy, BW, dy, false);
  ctx.save();
  light(ctx, "#A959FF", 12);
  ctx.strokeStyle = "#BC8CFF";
  ctx.lineWidth = 3;
  ctx.strokeRect(M - 1, TOP - 1, BW + 2, dy * rows + 2);
  ctx.restore();
  function orbit(cell: number, colour: string, radius: number, left = 1, warp = false) {
    const { x, y } = point(cell);
    ctx.save();
    light(ctx, colour, 6);
    ctx.strokeStyle = colour;
    ctx.lineWidth = 3;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    if (warp) {
      const { rx, ry } = meteorFace(radius + 1.5, dy, scale);
      ctx.ellipse(x, y, rx - 1.5, ry - 1.5, 0, 0, 2 * Math.PI);
    } else ctx.arc(x, y, radius, -Math.PI / 2, Math.PI * (2 * left - 0.5));
    ctx.stroke();
    ctx.restore();
  }
  if (loops) drawLoopBoard(ctx, loops, { point, dy, r, scale });
  else state.warps?.forEach((cell, i) => orbit(cell, WARP_COLOURS[i % WARP_COLOURS.length]!, r - 1.5, 1, true));
  function star(cell: number, gold: boolean) {
    const { x, y } = point(cell);
    const color = gold ? "#FFB400" : "#59F8FF";
    pool(ctx, x, y, 34, gold ? "#FFAF0099" : "#13DDFB66");
    ctx.save();
    light(ctx, color, 10);
    // Include the stroke. The lower and side points of a five-point star
    // fall short of its circumcircle. Bound the actual tips on each axis.
    ctx.lineJoin = "round";
    const { side, up, down } = meteorTips(r, gold, dy, scale);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2,
        d = i % 2 ? 0.49 : 1;
      ctx.lineTo(x + side * d * Math.cos(a), y + (Math.sin(a) < 0 ? up : down) * d * Math.sin(a));
    }
    ctx.closePath();
    ctx.fillStyle = gold ? "#FFF171" : "#DAFFFF";
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.restore();
    if (gold && !loops) {
      orbit(cell, color, r + 6, Math.min(1, ((state.goldEnd ?? 0) - state.tick) / (state.goldLife ?? SNAKE_GOLD_LIFE)));
      retroText(ctx, "×2", x > W / 2 ? x - 32 : x + 32, y + 4, 11, GOLD, "center");
    }
  }
  // snakeRev 18: five single stars and a group round its gold star, which waits (no timer, no double).
  if (loops) for (const cell of [...loops.lp.singles, ...loops.lp.group]) star(cell, false);
  else if (state.pellet >= 0) star(state.pellet, false);
  if (loops && loops.lp.gold >= 0) star(loops.lp.gold, true);
  if ((state.gold ?? -1) >= 0) star(state.gold!, true);
  // Adapt the gallery crater shader to the actual one, two and four cell rocks.
  for (const cell of state.rocks ?? []) {
    const { x, y } = point(cell),
      [w, h] = shapeOf(state, cell);
    const tile = (nx: number, ny: number, tip: boolean) => {
      const seed = cell;
      const a = Math.atan2(ny, nx),
        d = Math.hypot(nx, ny),
        q = 0.98 + 0.06 * Math.sin(a * 3 + seed) + 0.05 * Math.sin(a * 5 + seed * 2);
      if (!tip && d > Math.max(0.935, q)) return null;
      for (const [cx, cy, cr] of [
        [0.25, 0.2, 0.22],
        [-0.3, -0.1, 0.16],
      ] as const) {
        const e = Math.hypot(nx - cx, ny - cy);
        if (e < cr) return e < cr * 0.6 ? "#3A281F" : "#5B4334";
      }
      const lit = -(nx + ny) * 0.5 + 0.5 - d * 0.25;
      return d > q - 0.14 ? "#2E2019" : lit > 0.55 ? "#D2B7A0" : lit > 0.3 ? "#A88871" : lit > 0.05 ? "#7A5C49" : "#4A3428";
    };
    const nx = w * 12,
      ny = h * Math.round(dy / 2);
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < ny; j++) {
        // A missing border tile on a large display can leave a two-cell
        // rock more than two CSS pixels short. Keep its four axial tips.
        const tip = Math.abs(2 * i + 1 - nx) <= 1 || Math.abs(2 * j + 1 - ny) <= 1;
        const c = tile((2 * i + 1) / nx - 1, (2 * j + 1) / ny - 1, tip);
        if (!c) continue;
        ctx.fillStyle = c;
        ctx.fillRect(x - 12 + i * 2, y - dy / 2 + (j * h * dy) / ny, 2, (h * dy) / ny + (j + 1 === ny ? 0 : 0.25));
      }
  }
  for (const cell of [state.rockWarn ?? -1, ...(state.showerWarn ?? [])]) {
    if (cell < 0) continue;
    const [w, h] = cell === state.rockWarn ? shapeOf(state, cell) : [1, 1];
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) orbit(cell + i + j * COLS, "#FF586A", r);
  }
  const head = point(state.body[0]!);
  const d = direction(state.dir);
  const reach = d.x > 0 ? W - head.x : d.x < 0 ? head.x : d.y > 0 ? H - head.y : head.y;
  const distance = (reach + 60) * k * k;
  if (end && !state.dead) {
    for (let i = 0; i < distance; i += 4) {
      ctx.fillStyle = spectrum[Math.min(10, Math.floor(i / 12))]!;
      ctx.fillRect(head.x + d.x * (distance - i) - 4, head.y + d.y * (distance - i) - 4, 8, 8);
    }
  }
  // snakeRev 18: the bright section and the dangerous tail are drawn as two different things; only the head is shared.
  if (loops && !state.dead) drawLoopTail(ctx, loops, { point, dy, r, scale }, Math.max(0, 1 - 2 * k));
  ctx.save();
  for (let i = loops && !state.dead ? 0 : state.body.length - 1; i >= 0; i--) {
    const f = i / Math.max(1, state.body.length - 1),
      p = point(state.body[i]!);
    const colour = spectrum[Math.round(f * 10)]!;
    const x = p.x + (i === 0 && !state.dead ? distance * d.x : 0),
      y = p.y + (i === 0 && !state.dead ? distance * d.y : 0);
    ctx.globalAlpha = state.dead ? 1 - k : i ? Math.max(0, 1 - 2 * k) : 1;
    if (state.dead && k > 0 && i % 3 === 0) shatter(ctx, x, y, k);
    const radius = r - (i ? 0.9 + 1.1 * f : 0);
    if (!i) pool(ctx, x, y, r * 3, "#FFB800CE");
    light(ctx, i ? colour : "#FFAA00", i ? 9 : 18);
    const face = ctx.createRadialGradient(x - 3, y - 4, 0, x, y, radius);
    face.addColorStop(0, "#FFFFFF");
    face.addColorStop(0.55, i ? colour : "#FFF586");
    face.addColorStop(1, i ? colour : "#FF9900");
    ctx.fillStyle = face;
    ctx.beginPath();
    const { rx, ry } = meteorFace(radius, dy, scale);
    if (rx === ry) ctx.arc(x, y, rx, 0, 2 * Math.PI);
    else ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
    ctx.fill();
    unlight(ctx);
  }
  ctx.restore();
  if (end && !state.dead) nova(ctx, W, H, head.x, head.y, k);
  if (loops) {
    drawLoopMoments(ctx, loops, { point, dy, r, scale });
    snakeEffects(ctx, state, head);
    drawPops(ctx, ctx, W);
    loopHud(ctx, loops, W, H, end);
    return;
  }
  const memo = memory(ctx, state, t, point);
  if (t - memo.eatAt < 150) pool(ctx, head.x, head.y, 32, "#FFD96680");
  snakeEffects(ctx, state, head);
  v9Pops(ctx, state, head);
  drawPops(ctx, ctx, W);
  meteorHud(ctx, state, ctx, W, H, end, true);
}
