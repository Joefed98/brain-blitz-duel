/**
 * Tenfall art (Number polish, Oct 2026): wooden number tiles dropping down the
 * carved lanes of a toybox board (toybox.renderer.ts palette). Render only:
 * never imported by the sim or the server, it reads the sim state and never
 * writes to it.
 *
 * Geometry: the board keeps the sim's view (tdView: the 360 × 520 world stretched to
 * the arena), so every tile is drawn exactly over its collision rectangle
 * (76 × 64 world px, centred in its lane); only the corner radii and the
 * lettering are drawn at uniform screen size, so digits never look squashed. The
 * refused-tile shake moves a tile at most 2 world px.
 *
 * Caches: the board (oak, grain, lanes, vignette) is one offscreen canvas per
 * size; each tile face is a sprite per label/variant/size; the completion
 * shimmer band is one sprite. Frames only blit, stroke and fill flat colours.
 */
import { cutSince } from "./demoFeed";
import { artCanvas, artContext, type ArtCanvas } from "./cache.renderer";
import { speedArtImage, speedArtReady, type SpeedArtName } from "@/lib/fx/speedArt";
import { sceneBelow, sceneFill, sceneSides, type ArenaSceneView } from "./arenaScene.renderer";
import type { CanvasSize } from "./engine";
import { reducedMotion } from "./art.renderer";
import { drawTenDropLook, type TdLookView } from "./tenDropLook.renderer";
import { arcadeFx, type ArcadeFxPoint, type ArcadeFxSpec } from "./arcadeFx.renderer";
import {
  tdKind,
  tdLabel,
  tdView,
  tenDropHolding,
  unpackTdLog,
  TD_COL_W,
  TD_CONFIG,
  TD_DIGIT,
  TD_H,
  TD_LOG_APPLIED,
  TD_LOG_CLEAR,
  TD_LOG_RESET,
  TD_MINUS,
  TD_TARGETS,
  tdTargetsOf,
  TD_GOLD,
  TD_W,
  type TenDropState,
} from "./tenDrop";
import {
  TOY_BRASS,
  TOY_OAK,
  TOY_OAK_GRAIN,
  TOY_WOOD_DARK,
  TOY_WOOD_DEEP,
} from "./toybox.renderer";

/** Archivo, the app's one font (S1, 27 Nov 2026; the face named here before was never loaded, so a fallback drew). Display only. */
const FONT = "'Archivo', system-ui, sans-serif";

/**
 * The Speed overhaul (15 Nov 2026, docs/design/speed-art/README.md; display only): the board is Blender-rendered
 * dark oiled wood with its four lanes (the lanes on the sim's 90 px columns), and every tile face a rendered satin
 * enamel tile filling exactly the sprite box the drawn face used (the tile rectangle at (2, 2), so the bounds rule
 * holds); the label is drawn in code over it, bold and flat (no gloss, no highlight), operators bigger. Until the
 * images load (and in checks) the drawn art below is used.
 */
const TILE_ART: Record<Look, SpeedArtName> = {
  digit: "tenfall-tile-digit",
  op: "tenfall-tile-op",
  minus: "tenfall-tile-minus",
  refused: "tenfall-tile-refused",
  gold: "tenfall-tile-gold",
};
const TILE_ART_NAMES = Object.values(TILE_ART);
const TILE_W = TD_CONFIG.tileW;
const TILE_H = TD_CONFIG.tileH;
const TILE_X = (TD_COL_W - TILE_W) / 2;
/** Lettering waits for the web font so a fallback face is never cached for good. */
const FONT_PROBE = `700 24px 'Archivo'`;

/**
 * Tile looks: face top, face bottom, edge, ink. Spotlight (21 Nov 2026; display only): ivory digits in navy ink, blue
 * operators (the minus a deeper blue) in white; the gold digit stays the special piece.
 */
const LOOKS = {
  digit: ["#FBF5E8", "#ECE2CC", "#A98E62", "#1B2644"],
  op: ["#6FA2E8", "#3E7FD6", "#24569E", "#FFFFFF"],
  minus: ["#ff94a0", "#ed426a", "#a11d42", "#FFFFFF"],
  refused: ["#F2B3A6", "#DB8576", "#A8402F", "#4A120A"],
  /** tenRev 4's gold digit: a bright gilded face, a deep gold rim and a star (tileSprite). */
  gold: ["#FFF3C2", TD_GOLD, "#8A5A08", "#3A2200"],
} as const;
export type Look = keyof typeof LOOKS;

export const TD_POP_MS = 200;
export const TD_RING_MS = 360;
export const TD_SOLVE_MS = 1200;
/** A gold ten's pop: "GOLD TEN" rising from the tile, ms. */
export const TD_GOLD_POP_MS = 900;
const GHOST_MS = 220;

function lookOf(tile: number, refused: boolean, gold?: boolean): Look {
  if (refused) return "refused";
  const k = tdKind(tile);
  if (k === TD_DIGIT) return gold ? "gold" : "digit";
  if (k === TD_MINUS) return "minus";
  return "op";
}

/* ------------------------------ Caches ------------------------------ */

let board: { key: string; canvas: ArtCanvas } | null = null;
const sprites = new Map<string, ArtCanvas>();
let spriteSize = "";
let band: ArtCanvas | null = null;

function boardCanvas(wPx: number, hPx: number, ratio: number): ArtCanvas | null {
  const art = speedArtImage("tenfall-board");
  const key = `${wPx}x${hPx}@${ratio}${art ? ":art" : ""}`;
  if (board?.key === key) return board.canvas;
  const canvas = artCanvas(Math.max(1, Math.round(wPx * ratio)), Math.max(1, Math.round(hPx * ratio)));
  const c = canvas && artContext(canvas);
  if (!canvas || !c) return null;
  c.scale(ratio, ratio);
  if (art) {
    // The rendered board, stretched to the world as the sim's view is (the lanes stay on the columns).
    c.drawImage(art, 0, 0, wPx, hPx);
    const v = c.createRadialGradient(wPx / 2, hPx * 0.45, Math.min(wPx, hPx) * 0.35, wPx / 2, hPx / 2, Math.max(wPx, hPx) * 0.75);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, "rgba(0,0,0,0.32)");
    c.fillStyle = v;
    c.fillRect(0, 0, wPx, hPx);
    board = { key, canvas };
    return canvas;
  }
  const sx = wPx / TD_W;
  // Oak, lamp-lit from above.
  const oak = c.createLinearGradient(0, 0, 0, hPx);
  oak.addColorStop(0, "#E4BA80");
  oak.addColorStop(0.55, TOY_OAK);
  oak.addColorStop(1, "#A97A44");
  c.fillStyle = oak;
  c.fillRect(0, 0, wPx, hPx);
  // Grain: long soft waves, seeded by row so every phone draws the same board.
  c.strokeStyle = TOY_OAK_GRAIN;
  c.lineWidth = 1;
  for (let i = 0, gy = 6; gy < hPx; gy += 11 + (i % 3) * 3, i++) {
    c.globalAlpha = 0.12 + (i % 4) * 0.04;
    c.beginPath();
    c.moveTo(0, gy);
    c.bezierCurveTo(wPx * 0.3, gy + (i % 2 ? 5 : -4), wPx * 0.7, gy + (i % 2 ? -5 : 4), wPx, gy + ((i * 7) % 5) - 2);
    c.stroke();
  }
  c.globalAlpha = 1;
  // Four carved lanes: a shallow groove with a shadowed left wall and a lit right wall.
  for (let col = 0; col < TD_CONFIG.cols; col++) {
    const x0 = col * TD_COL_W * sx + 3;
    const x1 = (col + 1) * TD_COL_W * sx - 3;
    // Deeper grooves (polish batch W): a darker floor, a wider shaded wall and a brighter lit lip.
    c.fillStyle = "rgba(92,56,22,0.19)";
    c.fillRect(x0, 0, x1 - x0, hPx);
    c.fillStyle = "rgba(62,39,22,0.42)";
    c.fillRect(x0, 0, 3, hPx);
    c.fillStyle = "rgba(62,39,22,0.16)";
    c.fillRect(x0 + 3, 0, 4, hPx);
    c.fillStyle = "rgba(255,236,200,0.42)";
    c.fillRect(x1 - 1.5, 0, 1.5, hPx);
  }
  // Lane dividers: dark wooden rails.
  for (let col = 1; col < TD_CONFIG.cols; col++) {
    const x = col * TD_COL_W * sx;
    c.fillStyle = TOY_WOOD_DARK;
    c.fillRect(x - 2, 0, 4, hPx);
    c.fillStyle = "rgba(255,226,170,0.35)";
    c.fillRect(x - 2, 0, 1, hPx);
  }
  // The drop slot along the top and the fall-away at the bottom.
  const top = c.createLinearGradient(0, 0, 0, 22);
  top.addColorStop(0, "rgba(43,26,14,0.55)");
  top.addColorStop(1, "rgba(43,26,14,0)");
  c.fillStyle = top;
  c.fillRect(0, 0, wPx, 22);
  const foot = c.createLinearGradient(0, hPx - 30, 0, hPx);
  foot.addColorStop(0, "rgba(43,26,14,0)");
  foot.addColorStop(1, "rgba(43,26,14,0.45)");
  c.fillStyle = foot;
  c.fillRect(0, hPx - 30, wPx, 30);
  // Soft vignette.
  const v = c.createRadialGradient(wPx / 2, hPx * 0.45, Math.min(wPx, hPx) * 0.35, wPx / 2, hPx / 2, Math.max(wPx, hPx) * 0.75);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(40,20,5,0.28)");
  c.fillStyle = v;
  c.fillRect(0, 0, wPx, hPx);
  // Frame line (inside the arena; the HUD plank sits on top of it).
  c.strokeStyle = TOY_WOOD_DEEP;
  c.lineWidth = 2;
  c.strokeRect(1, 1, wPx - 2, hPx - 2);
  board = { key, canvas };
  return canvas;
}

/** The chute's mouth: TD_CHUTE_PX of dark wood with a soft shadow below it. */
export const TD_CHUTE_PX = 6;
function drawChuteMouth(ctx: CanvasRenderingContext2D, width: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, TD_CHUTE_PX);
  g.addColorStop(0, "#1A0D05");
  g.addColorStop(1, "#2B170A");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, TD_CHUTE_PX);
  const sh = ctx.createLinearGradient(0, TD_CHUTE_PX, 0, TD_CHUTE_PX + 10);
  sh.addColorStop(0, "rgba(0,0,0,0.45)");
  sh.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = sh;
  ctx.fillRect(0, TD_CHUTE_PX, width, 10);
}

/** A tile face: (w + 4) × (h + 4) px, the tile rectangle at (2, 2), a 2 px drop shadow under it. */
export function tileSprite(label: string, look: Look, w: number, h: number, ratio: number, fontReady: boolean): ArtCanvas | null {
  const artReady = speedArtReady(TILE_ART_NAMES);
  const sizeKey = `${w.toFixed(1)}x${h.toFixed(1)}@${ratio}${fontReady ? "f" : ""}${artReady ? "a" : ""}`;
  if (sizeKey !== spriteSize) {
    sprites.clear();
    spriteSize = sizeKey;
  }
  const key = `${look}|${label}`;
  const hit = sprites.get(key);
  if (hit) return hit;
  const canvas = artCanvas(Math.ceil((w + 4) * ratio), Math.ceil((h + 4) * ratio));
  const c = canvas && artContext(canvas);
  if (!canvas || !c) return null;
  c.scale(ratio, ratio);
  const [faceTop, faceLow, edge, ink] = LOOKS[look];
  const face = artReady && look !== "minus" ? speedArtImage(TILE_ART[look]) : null;
  if (face) {
    c.drawImage(face, 0, 0, w + 4, h + 4);
    const op = look === "op" || look === "minus";
    const big = Math.round(Math.min(h * (label.length > 1 ? 0.56 : 0.66), w * (label.length > 1 ? 0.46 : 0.56)) * (op ? 1.12 : 1));
    c.font = `${op ? 900 : 800} ${big}px ${FONT}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = ink;
    c.fillText(label, 2 + w / 2, 2 + h / 2 + 1);
    sprites.set(key, canvas);
    return canvas;
  }
  const r = Math.min(11, h * 0.2);
  // Drop shadow (2 px down, inside the 2 px allowance).
  c.fillStyle = "rgba(43,26,14,0.5)";
  c.beginPath();
  c.roundRect(2, 4, w, h, r);
  c.fill();
  const g = c.createLinearGradient(0, 2, 0, 2 + h);
  g.addColorStop(0, faceTop);
  g.addColorStop(1, faceLow);
  c.fillStyle = g;
  c.beginPath();
  c.roundRect(2, 2, w, h, r);
  c.fill();
  // Light from above (polish batch W): a gloss over the top 45 % of the face and a shade low down,
  // inside the face, so the tile reads as lit; then the bevel's lit top lip and shaded bottom lip.
  c.save();
  c.beginPath();
  c.roundRect(2, 2, w, h, r);
  c.clip();
  const gloss = c.createLinearGradient(0, 2, 0, 2 + h);
  gloss.addColorStop(0, "rgba(255,255,255,0.34)");
  gloss.addColorStop(0.45, "rgba(255,255,255,0)");
  gloss.addColorStop(0.7, "rgba(40,20,5,0)");
  gloss.addColorStop(1, "rgba(40,20,5,0.2)");
  c.fillStyle = gloss;
  c.fillRect(2, 2, w, h);
  c.restore();
  c.fillStyle = "rgba(255,255,255,0.6)";
  c.fillRect(2 + r * 0.7, 4, w - r * 1.4, 2);
  c.fillStyle = "rgba(60,30,10,0.26)";
  c.fillRect(2 + r * 0.7, h - 2, w - r * 1.4, 2);
  c.lineWidth = 2;
  c.strokeStyle = edge;
  c.beginPath();
  c.roundRect(3, 3, w - 2, h - 2, r - 1);
  c.stroke();
  if (look === "gold") {
    // Gilded: a bright inner rim, a diagonal glint and a small star in the top-left corner (all inside the face).
    c.lineWidth = 1.5;
    c.strokeStyle = "rgba(255,248,214,0.9)";
    c.beginPath();
    c.roundRect(5.5, 5.5, w - 7, h - 7, Math.max(2, r - 3.5));
    c.stroke();
    c.save();
    c.beginPath();
    c.roundRect(2, 2, w, h, r);
    c.clip();
    c.fillStyle = "rgba(255,255,255,0.28)";
    c.beginPath();
    c.moveTo(2 + w * 0.58, 2);
    c.lineTo(2 + w * 0.74, 2);
    c.lineTo(2 + w * 0.36, 2 + h);
    c.lineTo(2 + w * 0.2, 2 + h);
    c.closePath();
    c.fill();
    c.restore();
    const sr = Math.max(3, Math.min(w, h) * 0.11);
    const sx = 2 + sr + 6;
    const sy = 2 + sr + 6;
    c.fillStyle = "#FFFBEA";
    c.strokeStyle = edge;
    c.lineWidth = 1;
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? sr * 0.45 : sr;
      if (i === 0) c.moveTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr);
      else c.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr);
    }
    c.closePath();
    c.fill();
    c.stroke();
  }
  // Lettering at uniform size, centred.
  const size = Math.round(Math.min(h * (label.length > 1 ? 0.5 : 0.58), w * (label.length > 1 ? 0.4 : 0.5)));
  c.font = `700 ${size}px ${FONT}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  if (look !== "minus") {
    c.fillStyle = "rgba(255,255,255,0.5)";
    c.fillText(label, 2 + w / 2, 2 + h / 2 + 2);
  }
  c.fillStyle = ink;
  c.fillText(label, 2 + w / 2, 2 + h / 2 + 1);
  sprites.set(key, canvas);
  return canvas;
}

/** The completion shimmer: a soft diagonal light band, 64 × 128 px, made once. */
function shimmerBand(): ArtCanvas | null {
  if (band) return band;
  const canvas = artCanvas(64, 128);
  const c = canvas && artContext(canvas);
  if (!canvas || !c) return null;
  const g = c.createLinearGradient(0, 0, 64, 0);
  g.addColorStop(0, "rgba(255,248,214,0)");
  g.addColorStop(0.5, "rgba(255,248,214,0.85)");
  g.addColorStop(1, "rgba(255,248,214,0)");
  c.fillStyle = g;
  c.setTransform(1, 0, -0.35, 1, 22, 0);
  c.fillRect(0, 0, 64, 128);
  band = canvas;
  return canvas;
}

/* ----------------------- Per-canvas presentation memory ----------------------- */

interface Ghost { x: number; y: number; label: string; look: Look; at: number; ms: number; grow: boolean }
interface Ring { x: number; y: number; at: number; colour: string }
interface GoldPop { x: number; y: number; at: number }
interface Memo {
  tiles: Map<number, { col: number; y: number; tile: number; gold?: true | undefined }>;
  tick: number;
  logTick: number;
  stage: number;
  ghosts: Ghost[];
  rings: Ring[];
  golds: GoldPop[];
  solveAt: number;
  solveFrom: { x: number; y: number };
}
const memos = new WeakMap<CanvasRenderingContext2D, Memo>();

function observe(ctx: CanvasRenderingContext2D, s: TenDropState, now: number): Memo {
  let m = memos.get(ctx);
  const lastLog = s.log.length ? unpackTdLog(s.log[s.log.length - 1]!).tick : -1;
  if (!m || cutSince(m) || s.tick < m.tick || m.stage > s.stage) {
    // First frame this canvas sees (or a restarted run): remember, never animate.
    m = { tiles: new Map(), tick: s.tick, logTick: lastLog, stage: s.stage, ghosts: [], rings: [], golds: [], solveAt: s.cleared >= tdTargetsOf(s) ? -Infinity : 0, solveFrom: { x: TD_W / 2, y: TD_H / 2 } };
    for (const t of s.tiles) m.tiles.set(t.id, { col: t.col, y: t.y, tile: t.tile, gold: t.gold });
    memos.set(ctx, m);
    return m;
  }
  // Taps that took a tile: the lowest vanished tile in the logged column.
  for (const entry of s.log) {
    const e = unpackTdLog(entry);
    if (e.tick <= m.logTick) continue;
    if (e.code !== TD_LOG_APPLIED && e.code !== TD_LOG_CLEAR && e.code !== TD_LOG_RESET) continue;
    let gone: { col: number; y: number; tile: number; gold?: true | undefined } | null = null;
    for (const [id, t] of m.tiles) {
      if (t.col !== e.extra || s.tiles.some((x) => x.id === id)) continue;
      if (!gone || t.y > gone.y) gone = t;
    }
    if (!gone) continue;
    const x = gone.col * TD_COL_W + TILE_X;
    const y = gone.y / 256;
    m.ghosts.push({ x, y, label: tdLabel(gone.tile), look: lookOf(gone.tile, false, gone.gold), at: now, ms: TD_POP_MS, grow: true });
    if (e.code === TD_LOG_CLEAR) {
      m.rings.push({ x: x + TILE_W / 2, y: y + TILE_H / 2, at: now, colour: gone.gold ? TD_GOLD : "#FFD978" });
      // tenRev 4: a ten made by the gold tile (the sim counts it in goldTens).
      if (gone.gold) m.golds.push({ x: x + TILE_W / 2, y: y + TILE_H / 2, at: now });
      m.solveFrom = { x: x + TILE_W / 2, y: y + TILE_H / 2 };
    } else if (e.code === TD_LOG_RESET) m.rings.push({ x: x + TILE_W / 2, y: y + TILE_H / 2, at: now, colour: "#E0503C" });
  }
  m.logTick = Math.max(m.logTick, lastLog);
  m.tick = s.tick;
  // A new target sweeps the old lane contents away: they fade where they were.
  // (tenRev 9: the tiles keep falling through a new target, so nothing fades.)
  if (s.stage > m.stage && s.actions !== undefined) m.stage = s.stage;
  if (s.stage > m.stage) {
    for (const t of m.tiles.values()) {
      m.ghosts.push({ x: t.col * TD_COL_W + TILE_X, y: t.y / 256, label: tdLabel(t.tile), look: lookOf(t.tile, false, t.gold), at: now, ms: GHOST_MS, grow: false });
    }
    m.stage = s.stage;
  }
  if (s.cleared >= tdTargetsOf(s) && m.solveAt === 0) m.solveAt = now;
  m.tiles.clear();
  for (const t of s.tiles) m.tiles.set(t.id, { col: t.col, y: t.y, tile: t.tile, gold: t.gold });
  m.ghosts = m.ghosts.filter((g) => now - g.at < g.ms).slice(-8);
  m.golds = m.golds.filter((g) => now - g.at < TD_GOLD_POP_MS).slice(-2);
  m.rings = m.rings.filter((r) => now - r.at < TD_RING_MS).slice(-4);
  return m;
}

/* -------------------------------- Drawing -------------------------------- */

const SPARKS = 22;
const SPARK_COLOURS = ["#FFD978", TOY_BRASS, "#FFF4DE", "#F6A93B"];

/**
 * Draws one frame in CSS px (the caller's canvas is `size` × `ratio` device px).
 * `now` is the presentation clock (ms) the effects animate on, never the sim.
 */
/** tenRev 8's lamps and inlays, one cached layer per size (drawn over the board, under the tiles). */
function drawLaneLight(ctx: CanvasRenderingContext2D, size: CanvasSize): void {
  const key = `${Math.round(size.width)}x${Math.round(size.height)}`;
  let layer = LANE_LIGHT.get(key);
  if (layer === undefined) {
    const c = artCanvas(Math.max(1, Math.round(size.width * 2)), Math.max(1, Math.round(size.height * 2)));
    const g = c && artContext(c);
    if (g && c) {
      g.scale(2, 2);
      const cw = size.width / 4;
      for (let col = 0; col < 4; col++) {
        const pool = g.createRadialGradient((col + 0.5) * cw, 0, 0, (col + 0.5) * cw, 0, size.height * 0.55);
        pool.addColorStop(0, "rgba(255,231,184,0.17)");
        pool.addColorStop(1, "rgba(255,231,184,0)");
        g.fillStyle = pool;
        g.fillRect(col * cw, 0, cw, size.height);
      }
      const shade = g.createLinearGradient(0, 0, 0, size.height);
      shade.addColorStop(0, "rgba(0,0,0,0)");
      shade.addColorStop(0.7, "rgba(0,0,0,0.06)");
      shade.addColorStop(1, "rgba(20,8,2,0.32)");
      g.fillStyle = shade;
      g.fillRect(0, 0, size.width, size.height);
      // The seams between the planks: a dark joint with a pale lit edge.
      for (let col = 1; col < 4; col++) {
        const x = col * cw;
        g.fillStyle = "rgba(70,36,12,0.85)";
        g.fillRect(x - 1.5, 0, 2, size.height);
        g.fillStyle = "rgba(255,226,180,0.55)";
        g.fillRect(x + 0.5, 0, 1, size.height);
      }
    }
    layer = c ?? null;
    if (LANE_LIGHT.size > 8) LANE_LIGHT.clear();
    LANE_LIGHT.set(key, layer);
  }
  if (layer) ctx.drawImage(layer as CanvasImageSource, 0, 0, size.width, size.height);
}
const LANE_LIGHT = new Map<string, ArtCanvas | null>();

/** tenRev 8's planks (the gallery's wood): warm tan, lighter at each plank's middle, wavy vertical grain and a knot or two. */
function plankBoard(size: CanvasSize): ArtCanvas | null {
  const key = `${Math.round(size.width)}x${Math.round(size.height)}`;
  const hit = PLANKS.get(key);
  if (hit !== undefined) return hit;
  const c = artCanvas(Math.max(1, Math.round(size.width * 2)), Math.max(1, Math.round(size.height * 2)));
  const g = c && artContext(c);
  if (g && c) {
    g.scale(2, 2);
    const cw = size.width / 4;
    for (let col = 0; col < 4; col++) {
      const x0 = col * cw;
      const face = g.createLinearGradient(x0, 0, x0 + cw, 0);
      face.addColorStop(0, "#9e5727");
      face.addColorStop(0.5, "#cf8847");
      face.addColorStop(1, "#a35521");
      g.fillStyle = face;
      g.fillRect(x0, 0, cw, size.height);
      // Grain: long wavy strokes running down the plank.
      g.lineWidth = 1.1;
      for (let k = 0; k < 18; k++) {
        const gx = x0 + cw * (0.04 + 0.052 * k) + ((col * 7 + k * 3) % 5) - 2;
        g.strokeStyle = k % 3 === 0 ? "rgba(120,62,22,0.3)" : "rgba(150,82,32,0.2)";
        g.beginPath();
        g.moveTo(gx, 0);
        for (let y = 0; y <= size.height; y += 8) g.lineTo(gx + 2.2 * Math.sin(y / (18 + k * 2) + col * 1.7 + k), y);
        g.stroke();
      }
      // A knot or two.
      for (let n = 0; n < (col % 2 ? 1 : 2); n++) {
        const kx = x0 + cw * (0.3 + 0.4 * ((col * 37 + n * 61) % 100) / 100);
        const ky = size.height * (0.18 + 0.6 * ((col * 53 + n * 29) % 100) / 100);
        g.fillStyle = "rgba(110,56,20,0.45)";
        g.beginPath();
        g.ellipse(kx, ky, 4, 9, 0, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = "rgba(110,56,20,0.35)";
        g.beginPath();
        g.ellipse(kx, ky, 7, 15, 0, 0, Math.PI * 2);
        g.stroke();
      }
    }
  }
  const out = c ?? null;
  if (PLANKS.size > 8) PLANKS.clear();
  PLANKS.set(key, out);
  return out;
}
const PLANKS = new Map<string, ArtCanvas | null>();

/**
 * tenRev 8's lane (the Speed redesign, 14 Dec 2026): the board fills its whole box, tiles keep their own shape (sized by
 * the width), and a tile's fall from just above the board (world y −64) to just past its foot (520, where the sim drops
 * it) is drawn over the box's whole height, so the lanes run down to the controls on any phone. Taps name the tile the
 * phone drew under the finger (tdLaneTileAt), so every player's run is the sim's.
 */
/** `top` (tenRev 9, CSS px): the board starts under a strip that lies over the box's top edge. */
export function tdLaneMap(size: CanvasSize, top = 0): { sx: number; tileH: number; y: (worldY: number) => number } {
  const sx = size.width / TD_W;
  const tileH = TILE_H * sx;
  const span = TD_H + TILE_H;
  return { sx, tileH, y: (worldY) => top + ((worldY + TILE_H) / span) * (size.height - top + tileH) - tileH };
}
/** The tile drawn under a point of a tenRev 8 board (CSS px in the box), the lowest one if two overlap; null if none. */
export function tdLaneTileAt(s: TenDropState, size: CanvasSize, x: number, y: number, top = 0): { id: number; col: number } | null {
  const { sx, tileH, y: Y } = tdLaneMap(size, top);
  const slack = 8 * sx;
  let best: { id: number; col: number; top: number } | null = null;
  for (const t of s.tiles) {
    const left = (t.col * TD_COL_W + TILE_X) * sx;
    const top = Y(t.y / 256);
    if (x < left - slack || x > left + TILE_W * sx + slack || y < top - slack || y > top + tileH + slack) continue;
    if (!best || top > best.top) best = { id: t.id, col: t.col, top };
  }
  return best && { id: best.id, col: best.col };
}

/** Bottom first. Probe the top of each hit area through the pointer resolver, so a clipped
 * or obscured tile is selectable only when a finger could still reach it. */
export function tdLaneKeyTarget(s: TenDropState, size: CanvasSize, col: number, rank: number, top = 0) {
  const map = tdLaneMap(size, top);
  const x = (col + 0.5) * TD_COL_W * map.sx;
  const column = s.tiles.filter((tile) => tile.col === col).sort((a, b) => b.y - a.y);
  for (const tile of column) {
    const y = Math.max(top, map.y(tile.y / 256) - 8 * map.sx);
    if (y >= size.height || tdLaneTileAt(s, size, x, y, top)?.id !== tile.id) continue;
    if (rank-- === 0) return tile;
  }
  return null;
}

export function drawTenDrop(ctx: CanvasRenderingContext2D, s: TenDropState, size: CanvasSize, ratio: number, now: number, lane = false, look: TdLookView = {}): void {
  const reduced = reducedMotion();
  const view = tdView(size);
  const laneMap = lane ? tdLaneMap(size, look.top) : null;
  const sx = view.scaleX;
  const sy = laneMap ? laneMap.tileH / TILE_H : view.scaleY;
  /** A world y (a tile's top, or a point) on the canvas. */
  const Y = (worldY: number) => (laneMap ? laneMap.y(worldY) : worldY * sy);
  const m = observe(ctx, s, now);
  const fontReady = typeof document !== "undefined" && !!document.fonts?.check?.(FONT_PROBE);
  ctx.save();
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, size.width, size.height);
  // tenRev 9: the signed December 2026 look, its own file.
  if (laneMap && s.actions !== undefined) {
    drawTenDropLook(ctx, s, size, ratio, now, laneMap, m, fontReady, look);
    ctx.restore();
    return;
  }
  // tenRev 8 (Joe's gallery #718 round 3): warm vertical planks, one a lane; older stamps keep the rendered board.
  const bg = laneMap ? plankBoard(size) : boardCanvas(size.width, size.height, ratio);
  if (bg) ctx.drawImage(bg as CanvasImageSource, 0, 0, size.width, size.height);
  else {
    ctx.fillStyle = TOY_OAK;
    ctx.fillRect(0, 0, size.width, size.height);
  }

  // tenRev 8's lit columns (the Speed redesign; display only): a warm lamp pool falls down each lane from the top and
  // a brass inlay runs between the lanes, the full height of the board.
  if (laneMap) drawLaneLight(ctx, size);

  // Target hit: the board warms gold through the hold (static under reduced motion).
  if (tenDropHolding(s)) {
    const f = Math.min(1, (s.tick - s.clearTick) / TD_CONFIG.clearHoldTicks);
    ctx.fillStyle = `rgba(255,214,110,${reduced ? 0.16 : 0.26 * (1 - f)})`;
    ctx.fillRect(0, 0, size.width, size.height);
  }
  // Overshoot reset: the frame flashes red for the sim's 24-tick reset window.
  const sinceReset = s.tick - s.resetTick;
  if (sinceReset >= 0 && sinceReset < 24) {
    ctx.strokeStyle = `rgba(224,80,60,${0.85 * (1 - sinceReset / 24)})`;
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, size.width - 6, size.height - 6);
  }

  const w = TILE_W * sx;
  const h = TILE_H * sy;
  // Ghosts of tapped tiles: a quick swell and fade where the tile was taken.
  for (const g of m.ghosts) {
    const f = Math.min(1, (now - g.at) / g.ms);
    const sprite = tileSprite(g.label, g.look, w, h, ratio, fontReady);
    if (!sprite) continue;
    const k = reduced || !g.grow ? 1 : 1 + 0.12 * f;
    const cx = (g.x + TILE_W / 2) * sx;
    const cy = Y(g.y) + h / 2;
    ctx.globalAlpha = 1 - f;
    ctx.drawImage(sprite as CanvasImageSource, cx - (w / 2 + 2) * k, cy - (h / 2 + 2) * k, (w + 4) * k, (h + 4) * k);
  }
  ctx.globalAlpha = 1;

  // Live tiles, each over its collision rectangle.
  const solving = m.solveAt > 0 && now - m.solveAt < TD_SOLVE_MS;
  const solveT = solving ? now - m.solveAt : 0;
  const shine = shimmerBand();
  for (const t of s.tiles) {
    const refused = s.tick < t.shakeUntil;
    const dx = refused && !reduced ? (s.tick % 4 < 2 ? -2 : 2) : 0;
    const x = (t.col * TD_COL_W + TILE_X + dx) * sx;
    const y = Y(t.y / 256);
    const sprite = tileSprite(tdLabel(t.tile), lookOf(t.tile, refused, t.gold), w, h, ratio, fontReady);
    if (sprite) {
      if (lane) {
        ctx.save();
        ctx.shadowColor = "rgba(51,20,4,.6)";
        ctx.shadowOffsetY = 3 * ratio;
        ctx.shadowBlur = 4 * ratio;
      }
      ctx.drawImage(sprite as CanvasImageSource, x - 2, y - 2, w + 4, h + 4);
      if (lane) ctx.restore();
    }
    if (!solving) continue;
    // Completion: the remaining tiles shimmer, lane by lane (a static gold rim when reduced).
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, Math.min(11, h * 0.2));
    if (reduced) {
      ctx.strokeStyle = "#FFD978";
      ctx.lineWidth = 3;
      ctx.stroke();
    } else {
      ctx.clip();
      const p = (solveT - t.col * 70) / 520;
      if (p > 0 && p < 1 && shine) {
        ctx.globalAlpha = 0.9;
        ctx.drawImage(shine as CanvasImageSource, x - w * 0.6 + p * w * 1.8, y - 2, w * 0.6, h + 4);
      }
      ctx.globalAlpha = Math.max(0, 0.5 * (1 - solveT / 900));
      ctx.strokeStyle = "#FFD978";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.restore();
  }
  // The Speed overhaul (15 Nov 2026; display only): the chute's mouth, a dark wooden lip across the board's top
  // edge that tiles slide out from under, so they come out of the board below the counters rather than from under
  // the counters' strip. A tile's top 6 px are under it for a moment (taps still land where the tile is).
  if (speedArtImage("tenfall-board")) drawChuteMouth(ctx, size.width);

  // Clear / reset rings from the tapped tile.
  if (!reduced) {
    for (const r of m.rings) {
      const f = Math.min(1, (now - r.at) / TD_RING_MS);
      ctx.globalAlpha = 1 - f;
      ctx.strokeStyle = r.colour;
      ctx.lineWidth = 4 * (1 - f) + 1;
      ctx.beginPath();
      ctx.ellipse(r.x * sx, Y(r.y - TILE_H / 2) + h / 2, (24 + 70 * f) * sx, (24 + 70 * f) * sy, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // A gold ten: "GOLD TEN" rises from the tile and fades (still, fading only, under reduced motion).
  for (const g of m.golds) {
    const f = Math.min(1, (now - g.at) / TD_GOLD_POP_MS);
    const rise = reduced ? 0 : 34 * f;
    const px = Math.min(TD_W - 52, Math.max(52, g.x)) * sx;
    const py = Math.max(16 * sy, Y(g.y - TILE_H / 2) + h / 2 - (10 + rise) * sy);
    ctx.globalAlpha = f < 0.7 ? 1 : (1 - f) / 0.3;
    ctx.font = `800 ${Math.round(Math.max(13, Math.min(20, 17 * Math.min(sx, sy))))}px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(58,34,0,0.85)";
    ctx.strokeText("GOLD TEN", px, py);
    ctx.fillStyle = TD_GOLD;
    ctx.fillText("GOLD TEN", px, py);
  }
  ctx.globalAlpha = 1;

  // Completion: brass confetti bursts from the last target's tile and falls inside the board.
  if (solving && !reduced) {
    const ox = m.solveFrom.x * sx;
    const oy = Y(m.solveFrom.y - TILE_H / 2) + h / 2;
    const t = solveT / 1000;
    const fade = Math.max(0, 1 - solveT / 1000);
    for (let i = 0; i < SPARKS; i++) {
      const a = (i / SPARKS) * Math.PI * 2 + (i % 3) * 0.21;
      const v = 150 + ((i * 37) % 5) * 40;
      const px = ox + Math.cos(a) * v * t;
      const py = oy + Math.sin(a) * v * t + 260 * t * t;
      const sz = 3 + (i % 3);
      ctx.globalAlpha = fade;
      ctx.fillStyle = SPARK_COLOURS[i % SPARK_COLOURS.length]!;
      ctx.fillRect(px - sz / 2, py - sz / 2, sz, sz * (i % 2 ? 1.6 : 1));
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/** The centre of a tile in world px. */
const tileCentre = (t: { col: number; y: number }): ArcadeFxPoint => ({ x: t.col * TD_COL_W + TD_COL_W / 2, y: t.y / 256 + TILE_H / 2 });

/**
 * Tenfall's miss moment (polish batch W, 25 Oct 2026, display only): the shared arcade miss layer
 * (arcadeFx.renderer.ts `misses`: the faint red edge pulse and a small puff) on the two counters
 * the live round's sounds already read, a refused tile (`refused`, `tendrop.refused`) and an
 * overshoot reset (`resets`, `tendrop.reset`). No success events: Tenfall keeps its own rings,
 * shimmer and confetti. Live round only; reveals and replays draw drawTenDrop unchanged.
 */
export const TENDROP_MISS_FX: ArcadeFxSpec<TenDropState> = {
  game: "tendrop",
  world: "toybox",
  width: TD_W,
  height: TD_H,
  fit: "stretch",
  shake: false,
  events: [],
  misses: [
    {
      count: (s) => s.refused,
      // The refused tile is the one shaking most recently.
      at: (s) => {
        let best: TenDropState["tiles"][number] | null = null;
        for (const t of s.tiles) if (t.shakeUntil > s.tick && (!best || t.shakeUntil > best.shakeUntil)) best = t;
        return best ? tileCentre(best) : null;
      },
    },
    {
      count: (s) => s.resets,
      // The overshooting tile left the board on that tick: its last place on the previous frame.
      at: (s, before) => {
        if (!before) return null;
        const left = before.tiles.find((t) => !s.tiles.some((u) => u.id === t.id));
        return left ? tileCentre(left) : null;
      },
    },
  ],
};

/** The live round's frame: drawTenDrop unchanged, the shared miss layer on top (device px, stretched as tdView). */
export function drawTenDropLive(ctx: CanvasRenderingContext2D, s: TenDropState, size: CanvasSize, ratio: number, now: number, lane = false, look: TdLookView = {}): void {
  arcadeFx(ctx, TENDROP_MISS_FX, s, () => drawTenDrop(ctx, s, size, ratio, now, lane, look), { width: size.width * ratio, height: size.height * ratio });
}

/**
 * Arena scene (15 Oct 2026, display only; arenaScene.renderer.ts): the cabinet goes on
 * below the play columns. A thick dark sill closes the columns at the world's bottom
 * edge; under it the frame's rails and a shaded oak backing run on to the arena box's
 * bottom, darker than the board and with no grooves, tiles or drop slots, so it reads
 * as the cabinet's lower panel, never as more of the columns.
 */
export function tenDropArenaScene(ctx: CanvasRenderingContext2D, view: ArenaSceneView): void {
  const W = TD_W, H = TD_H;
  for (const side of sceneSides(view)) {
    ctx.fillStyle = TOY_WOOD_DEEP;
    ctx.fillRect(side.x, side.y, side.w, side.h);
  }
  const below = sceneBelow(view);
  if (!below) return;
  const SILL = 14;
  // Backing: oak in shadow, lit a little where the sill throws light down.
  sceneFill(ctx, below, H, view.bottom, [[0, "#7A5531"], [Math.min(1, 120 / below.h), "#5E4026"], [1, "#4A321D"]]);
  ctx.save();
  ctx.strokeStyle = TOY_OAK_GRAIN;
  ctx.lineWidth = 1;
  for (let i = 0, gy = H + SILL + 8; gy < view.bottom; gy += 12 + (i % 3) * 3, i++) {
    ctx.globalAlpha = 0.1 + (i % 4) * 0.03;
    ctx.beginPath();
    ctx.moveTo(below.x, gy);
    ctx.bezierCurveTo(below.x + below.w * 0.3, gy + (i % 2 ? 4 : -3), below.x + below.w * 0.7, gy + (i % 2 ? -4 : 3), below.x + below.w, gy + 1);
    ctx.stroke();
  }
  ctx.restore();
  // The frame's rails continue down the panel (the same x as the lane dividers and the outer frame).
  for (let col = 0; col <= TD_CONFIG.cols; col++) {
    const x = col * TD_COL_W;
    const w = col === 0 || col === TD_CONFIG.cols ? 8 : 6;
    const x0 = col === 0 ? x : col === TD_CONFIG.cols ? x - w : x - w / 2;
    ctx.fillStyle = TOY_WOOD_DARK;
    ctx.fillRect(x0, H, w, below.h);
    ctx.fillStyle = "rgba(255,226,170,0.22)";
    ctx.fillRect(x0, H, 1, below.h);
    ctx.fillStyle = "rgba(20,10,4,0.35)";
    ctx.fillRect(x0 + w - 1, H, 1, below.h);
  }
  // A soft shadow under the sill, then the sill itself with brass screws.
  const shade = ctx.createLinearGradient(0, H + SILL, 0, H + SILL + 18);
  shade.addColorStop(0, "rgba(20,10,4,0.5)");
  shade.addColorStop(1, "rgba(20,10,4,0)");
  ctx.fillStyle = shade;
  ctx.fillRect(below.x, H + SILL, below.w, 18);
  ctx.fillStyle = TOY_WOOD_DEEP;
  ctx.fillRect(below.x, H, below.w, SILL);
  ctx.fillStyle = TOY_WOOD_DARK;
  ctx.fillRect(below.x, H + 3, below.w, SILL - 6);
  ctx.fillStyle = "rgba(255,226,170,0.3)";
  ctx.fillRect(below.x, H + 3, below.w, 1);
  for (let col = 0; col <= TD_CONFIG.cols; col++) {
    const x = Math.min(W - 8, Math.max(8, col * TD_COL_W));
    ctx.fillStyle = TOY_BRASS;
    ctx.beginPath();
    ctx.arc(x, H + SILL / 2, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // The cabinet's foot rail along the arena box's bottom.
  if (below.h > SILL * 3) {
    ctx.fillStyle = TOY_WOOD_DEEP;
    ctx.fillRect(below.x, view.bottom - 8, below.w, 8);
    ctx.fillStyle = "rgba(255,226,170,0.16)";
    ctx.fillRect(below.x, view.bottom - 8, below.w, 1);
  }
}
