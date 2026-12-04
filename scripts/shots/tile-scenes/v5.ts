/**
 * The v5 tile look (stage 12 T1; Joe approved v5 on 2 Dec 2026, docs/design/game-tile-mockups-v3/README.md on branch
 * claude/game-tile-mockups-v3, "Approved style"): one light rig for every v5 tile, drawn by the harness round each
 * game's own scene (a design tool, never imported by the app).
 *
 * - The field: a puzzle sits on its category colour, deep, with a soft glow behind the board (`CAT_GLOW`); a game with a
 *   world of its own (Bonk, Tenfall, Pull!) keeps it (`OWN_WORLD`).
 * - The poster crop: a window onto the scene (whole rows from its top) fills the art's area, the top ~55 % of the tile;
 *   below it the scene fades out, so the live band (stars, name, motif) sits on the field alone.
 * - Depth: soft contact shadows under every piece (a drop shadow on the scene's layer).
 * - The grade: a colour-and-contrast lift (`grade`), the same on every tile unless a game asks for less.
 * - The light: a soft spotlight on the art's area and a gentle vignette round it.
 * - The hero: one element lit (`hero`: CSS scoped to the tile's scene, or a canvas painter's own glow).
 *
 * The spot is also exported to the app (tileScenes.data.ts).
 */
import { isRetired, puzzleDef } from "../../../src/lib/duel/catalogue";
import type { PuzzleType } from "../../../src/lib/duel/types";

import { TILE } from "./scene";

/** A category's lit field: light at the glow's centre, deep at the edges (v5's CAT_GLOW, one per puzzle category). */
export const CAT_GLOW: Record<string, string> = {
  word: "radial-gradient(70% 60% at 50% 40%, #8FB8FF 0%, #3F7BF2 34%, #173E9A 68%, #08173F 100%)",
  number: "radial-gradient(70% 60% at 50% 40%, #7DF2B0 0%, #20B868 34%, #0A6A3A 68%, #032B18 100%)",
  speed: "radial-gradient(70% 60% at 50% 40%, #FFB47A 0%, #F06A1E 34%, #8E3207 68%, #3A1202 100%)",
  attention: "radial-gradient(70% 60% at 50% 40%, #FF9FE6 0%, #E83FB8 34%, #861667 68%, #36062A 100%)",
  pattern: "radial-gradient(70% 60% at 50% 40%, #C58CFF 0%, #8A3CF0 34%, #4A1694 68%, #1C0640 100%)",
  logic: "radial-gradient(70% 60% at 50% 40%, #3FF0D2 0%, #12B89C 34%, #076A5C 68%, #022E29 100%)",
};

/** The v5 tiles: every active game in a puzzle category (T1). The arcade games keep today's tiles until T2. */
export function isV5(type: string): boolean {
  return puzzleDef(type as PuzzleType).category !== "arcade" && !isRetired(type as PuzzleType);
}

/** Games whose tile keeps its own world (its backgrounds.ts scene) under the rig, as arcade and sports games do. */
export const OWN_WORLD = new Set<string>(["whack", "tendrop", "clayshoot"]);

/**
 * The art's area on the tile (tile px): whole pieces from `CONTENT_TOP` down, faded out by `CONTENT_END`, so the
 * live frame's band below (stars, name, motif) sits on the field alone (Joe's review of T1: nothing under the name).
 */
export const CONTENT_TOP = 4;
export const CONTENT_END = 60;
/** The height a window's rows fill (a little short of the fade, so the last row ends before it). */
const CONTENT_H = 54;

export interface Lift {
  /**
   * The crop: the scene's rows from `top` to `bottom` (scene px; a row may start above 0 where a scene draws there)
   * fill the art's area from CONTENT_TOP, centred on `cx`. `zoom` sets the scale instead of `bottom`.
   */
  top: number;
  bottom?: number;
  zoom?: number;
  cx?: number;
  /** The scene's columns shown (scene px; default its own width, 0–104). */
  clipX?: [number, number];
  /** The spotlight's radius (tile px), centred on the art's area. */
  light?: number;
  /** The colour-and-contrast grade (a CSS filter). */
  grade: string;
  /** CSS for the hero, scoped to this tile's scene by the harness. */
  hero?: string;
  /** The scene cut off below this row (scene px): the comparison's C windows end a scene's next row of glyphs here. */
  cut?: number;
}

/**
 * Design comparisons only (scripts/shots/tile-v5-compare.ts): the harness's page sets `__TILE_V5_VARIANT__` to "c" for
 * the middle way (the picture down to just above the name, then fading into the band) or "raw" (each scene whole, for
 * reading its rows). The app's tiles are always the default.
 */
export function tileVariant(): "" | "c" | "raw" {
  return ((globalThis as { __TILE_V5_VARIANT__?: string }).__TILE_V5_VARIANT__ ?? "") as "" | "c" | "raw";
}
/** Variant C: glyph rows end by C_GLYPH_END (tile px, above the stars); plain board runs on, faded into the band. */
export const C_GLYPH_END = 64;
const C_H = C_GLYPH_END - CONTENT_TOP;
const C_LIFTS: Partial<Record<PuzzleType, Partial<Lift>>> = {
  wordsmith: { top: 6, bottom: 80, cut: 77 },
  balance: { top: 22, bottom: 86 },
  sudoku: { top: 0, bottom: 52, cx: 46, clipX: [0, 88], cut: 59 },
  tubes: { top: 34, zoom: 1.2 },
  wordsearch: { top: 0, bottom: 54, cut: 55 },
  checkout: { top: -6, bottom: 50 },
  measure: { top: 2, bottom: 64, cut: 84 },
  bridges: { top: 2, zoom: 1.04 },
};

const DEFAULT: Lift = { top: 0, bottom: 104, grade: "saturate(1.2) contrast(1.08)" };

/** Per game: the window onto its scene (whole rows from the top; the rows below fade out above the band). */
const LIFTS: Partial<Record<PuzzleType, Partial<Lift>>> = {
  // Word
  wordsmith: { top: 2, bottom: 84 },
  tilegrid: { top: 6, bottom: 74 },
  wordslide: { top: 12, bottom: 64 },
  wordhunt: { top: 0, bottom: 70 },
  wordsearch: { top: 0, bottom: 54 },
  letterwheel: { top: -1, bottom: 76 },
  strikeout: { top: 14, bottom: 84 },
  codeword: { top: 4, bottom: 66 },
  swapword: { top: 0, bottom: 74 },
  // Number
  balance: { top: 12, bottom: 88 },
  target: { top: 2, bottom: 86 },
  equation: { top: 22, zoom: 1 },
  numpyramid: { top: 8, bottom: 92 },
  measure: { top: 0, bottom: 82 },
  checkout: { top: -9, bottom: 72 },
  numline: { top: 10, bottom: 94 },
  kakuro: { top: 16, bottom: 78 },
  // Speed
  reaction: { top: 10, bottom: 102 },
  numhunt: { top: 2, bottom: 100 },
  chain: { top: 10, bottom: 88 },
  whack: { top: 0, zoom: 1 },
  tendrop: { top: 4, bottom: 98 },
  clayshoot: { top: 18, bottom: 86 },
  // Attention
  symscan: { top: 0, zoom: 1 },
  spotdiff: { top: 8, bottom: 56 },
  countup: { top: 8, bottom: 94 },
  maze: { top: 6, bottom: 98 },
  bomb: { top: 4, bottom: 94 },
  pairmatch: { top: 4, zoom: 1.06 },
  // Pattern
  unblock: {
    top: 0,
    bottom: 88,
    // Gridlock: the key car in a deep champagne gold, lit (v5 note 1: not yellow).
    hero: "& .unblock-car--gold{filter:sepia(.75) saturate(1.7) hue-rotate(-8deg) brightness(.98) contrast(1.08) drop-shadow(0 0 5px rgba(230,186,110,.85)) drop-shadow(0 0 12px rgba(214,168,96,.5))}",
  },
  blockparty: { top: 0, zoom: 1 },
  pipes: { top: 8, bottom: 68 },
  flow: { top: 4, bottom: 100 },
  iceslide: { top: 0, bottom: 104 },
  push: { top: 0, bottom: 66 },
  laser: { top: 2, bottom: 70 },
  gravity: { top: 0, bottom: 76 },
  sudoku: { top: 0, bottom: 62, cx: 46, clipX: [0, 88] },
  tower: { top: 6, bottom: 100 },
  tubes: { top: 0, bottom: 104 },
  safe: { top: 26, zoom: 1.1 },
  nonogram: { top: -2, bottom: 96 },
  flood: { top: 2, bottom: 66 },
  // Logic
  minesweeper: { top: 36, bottom: 98 },
  tents: { top: 0, bottom: 64 },
  shikaku: { top: 6, bottom: 94 },
  lightup: { top: 4, bottom: 70 },
  trail: { top: 6, bottom: 98 },
  fences: { top: 4, bottom: 94 },
  fillomino: { top: 4, bottom: 78 },
  bridges: { top: 4, bottom: 54 },
};

export function liftOf(type: string): Lift {
  const v = tileVariant();
  if (v === "raw") return { ...DEFAULT, ...(LIFTS[type as PuzzleType] ?? {}), top: 0, bottom: undefined, zoom: 1, cx: undefined, clipX: undefined, cut: undefined };
  if (v === "c" && C_LIFTS[type as PuzzleType]) return { ...DEFAULT, ...(LIFTS[type as PuzzleType] ?? {}), cx: undefined, clipX: undefined, ...C_LIFTS[type as PuzzleType] };
  return { ...DEFAULT, ...(LIFTS[type as PuzzleType] ?? {}) };
}

/** The crop as a CSS transform (origin 0 0) and its scale. */
export function cropOf(type: string): { transform: string; zoom: number; clip: string } {
  const lift = liftOf(type);
  const raw = tileVariant() === "raw";
  const h = tileVariant() === "c" ? C_H : CONTENT_H;
  const zoom = lift.zoom ?? h / ((lift.bottom ?? 104) - lift.top);
  const cx = lift.cx ?? TILE / 2;
  const tx = TILE / 2 - cx * zoom;
  const ty = raw ? 0 : CONTENT_TOP - lift.top * zoom;
  const [l, r] = lift.clipX ?? [0, TILE];
  const b = lift.cut === undefined ? -80 : TILE - lift.cut;
  return { transform: `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${zoom.toFixed(4)})`, zoom, clip: `inset(-80px ${TILE - r}px ${b}px ${l}px)` };
}

/** The spotlight: x, y and radius (tile px), on the art's area. */
export function spotOf(type: string): [number, number, number] {
  return [TILE / 2, (CONTENT_TOP + (tileVariant() === "c" ? C_GLYPH_END : CONTENT_END)) / 2, liftOf(type).light ?? 40];
}

/** The small crop's scale in the app (GameIcon under 100 px draws the art alone, this much larger). */
export const SMALL_SCALE = 1.3;

/**
 * Where the app's small crop is centred, as a share of the tile: across, the art's middle; down, the point that keeps
 * the art's top row 2 px from the tile's top at SMALL_SCALE (so the small tile cuts no piece along its top either).
 */
export function spotShare(_type: string): [number, number] {
  const y = (2 * SMALL_SCALE) / (SMALL_SCALE - 1);
  return [0.5, Math.round((y / TILE) * 100) / 100];
}
