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

/** Under a poster cut from the real game (real.tsx): its category's deep colour, which only the poster's dark band shows. */
export const PHOTO_FIELD: Record<string, string> = {
  word: "#08173F",
  number: "#032B18",
  speed: "#3A1202",
  attention: "#36062A",
  pattern: "#1C0640",
  logic: "#022E29",
  arcade: "#06080F",
};

/** The poster's fade: whole past the art's area, then soft into the band. The tile has none (25 Dec 2026, Joe): its colour runs to the foot. */
export const PHOTO_FADE = "linear-gradient(180deg, #000 0, #000 70px, rgba(0,0,0,.6) 86px, rgba(0,0,0,.2) 104px)";

/** The v5 tiles: every active game (T1 the puzzles, T2 the arcade games). */
export function isV5(type: string): boolean {
  return !isRetired(type as PuzzleType);
}

/** Puzzle games whose tile keeps its own world (its backgrounds.ts scene) under the rig, as every arcade game does. */
export const OWN_WORLD = new Set<string>(["whack", "tendrop", "clayshoot", "landing"]);

/** The field: the game's own world (every arcade game, and OWN_WORLD) or its category's lit field. */
export function ownWorld(type: string): boolean {
  return OWN_WORLD.has(type) || puzzleDef(type as PuzzleType).category === "arcade";
}

/**
 * The art's area on the tile (tile px; Joe's choice C, 4 Dec 2026): whole pieces from `CONTENT_TOP` down, the last row
 * of letters or numbers ending by `CONTENT_END`, just above the live frame's stars (nothing readable under the stars,
 * name or motif). Below that the picture runs on and fades into the band (the harness's mask, `ART_FADE`).
 */
export const CONTENT_TOP = 4;
export const CONTENT_END = 63;
/** The height a window's rows fill. */
const CONTENT_H = CONTENT_END - CONTENT_TOP;
/** The art's fade (a CSS mask): solid a little past CONTENT_END, then soft down the band to nothing at the bottom. */
export const ART_FADE = `linear-gradient(180deg, #000 0, #000 ${CONTENT_END + 4}px, rgba(0,0,0,.6) ${CONTENT_END + 18}px, transparent 102px)`;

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
  /** The scene cut off below this row (scene px): ends a scene before its next row of letters or numbers. */
  cut?: number;
  /** The scene cut off above this row (scene px): ends the row above a window that starts mid-scene. */
  cutTop?: number;
  /** A slight turn of the scene about the art's centre (degrees; v5 note 4: Cue Ball at an angle). */
  rotate?: number;
}

/**
 * For reading a scene's rows only: the harness's page sets `__TILE_V5_VARIANT__` to "raw" (each scene whole, unmasked,
 * at its own scale; `TILE_V5_VARIANT=raw TILE_V5_OUT=<dir> bun scripts/shots/tile-scenes.ts`). The app's tiles never.
 */
export function tileVariant(): "" | "raw" {
  return ((globalThis as { __TILE_V5_VARIANT__?: string }).__TILE_V5_VARIANT__ ?? "") as "" | "raw";
}

/** Whether the harness draws the game pages' posters (TILE_POSTER=1). */
export function drawingPosters(): boolean {
  return Boolean((globalThis as { __TILE_POSTER__?: boolean }).__TILE_POSTER__);
}

const DEFAULT: Lift = { top: 0, bottom: 104, grade: "saturate(1.2) contrast(1.08)" };

/**
 * Per game: the window onto its scene (Joe's choice C, 4 Dec 2026): whole rows from the top, the last row of letters or
 * numbers ending by CONTENT_END; plain board or scene below it runs on behind the band, and `cut` ends the scene before
 * its next row of glyphs.
 */
const LIFTS: Partial<Record<PuzzleType, Partial<Lift>>> = {
  // Word
  wordsmith: { top: 6, bottom: 80, cut: 77 },
  tilegrid: { top: 8, bottom: 76, cut: 72 },
  wordslide: { top: 14, bottom: 66, cut: 60 },
  wordhunt: { top: 0, bottom: 64, cut: 66 },
  wordsearch: { top: 0, bottom: 54, cut: 55 },
  letterwheel: { top: -1, bottom: 66, cut: 76 },
  strikeout: { top: 13, bottom: 74 },
  codeword: { top: 4, bottom: 66, cut: 66 },
  swapword: { top: 0, bottom: 62, cut: 54 },
  wordthief: { top: 4, zoom: 1 },
  // Number
  balance: { top: 22, bottom: 86 },
  target: { top: 6, bottom: 88 },
  equation: { top: 18, zoom: 1 },
  numpyramid: { top: 6, bottom: 90 },
  measure: { top: 2, bottom: 64, cut: 84 },
  checkout: { top: -6, bottom: 50 },
  numline: { top: 10, bottom: 66, cut: 76 },
  kakuro: { top: 6, bottom: 58, cut: 52 },
  // Speed
  reaction: { top: 8, zoom: 1 },
  numhunt: { top: 4, bottom: 94 },
  chain: { top: 12, zoom: 1.05 },
  whack: { top: 0, zoom: 1 },
  tendrop: { top: 4, bottom: 94 },
  clayshoot: { top: 16, zoom: 1 },
  snap: { top: 6, zoom: 1 },
  sprint: { top: 0, zoom: 1 },
  // Attention
  symscan: { top: 0, zoom: 1 },
  spotdiff: { top: 10, zoom: 1 },
  countup: { top: 8, zoom: 1 },
  maze: { top: 4, zoom: 1 },
  bomb: { top: 4, bottom: 84 },
  pairmatch: { top: 4, zoom: 1.06 },
  cups: { top: 0, zoom: 1 },
  // Pattern
  unblock: {
    top: 2,
    zoom: 1,
    // Gridlock: the key car in a deep champagne gold, lit (v5 note 1: not yellow).
    hero: "& .unblock-car--gold{filter:sepia(.75) saturate(1.7) hue-rotate(-8deg) brightness(.98) contrast(1.08) drop-shadow(0 0 5px rgba(230,186,110,.85)) drop-shadow(0 0 12px rgba(214,168,96,.5))}",
  },
  blockparty: { top: 0, zoom: 1 },
  pipes: { top: 6, zoom: 1 },
  trio: { top: 4, zoom: 1 },
  flow: { top: 4, zoom: 1 },
  iceslide: { top: 0, zoom: 1 },
  push: { top: 4, zoom: 1 },
  laser: { top: 4, zoom: 1 },
  gravity: { top: 0, zoom: 1 },
  sudoku: { top: 0, bottom: 52, cx: 46, clipX: [0, 88], cut: 59 },
  tower: { top: 26, zoom: 1.1 },
  // Polypotions: the glass runs off the top; the coloured bases end above the stars (about 59 tile px).
  tubes: { top: 44, zoom: 1.05 },
  safe: { top: 26, zoom: 1.2 },
  codebreaker: { top: 6, zoom: 1 },
  blueprint: { top: 6, zoom: 1 },
  untangle: { top: 6, zoom: 1 },
  nonogram: { top: -2, bottom: 56, cut: 47 },
  flood: { top: 2, zoom: 1 },
  // Logic
  minesweeper: { top: 36, zoom: 1, cutTop: 36 },
  tents: { top: 0, zoom: 1 },
  shikaku: { top: 6, bottom: 74 },
  lightup: { top: 4, zoom: 1 },
  trail: { top: 4, bottom: 62, cut: 63 },
  fences: { top: 6, bottom: 64, cut: 68 },
  fillomino: { top: 4, bottom: 58, cut: 52 },
  bridges: { top: 2, zoom: 1.04 },
  // Arcade (T2): each on its own world (backgrounds.ts); a scene drawn from its own top edge starts at top 4 (zoom 1), so
  // nothing shows a strip above it. Pictures may sit behind the band; card indices, ball numbers
  // and the like end by CONTENT_END.
  hover: { top: 4, zoom: 1 },
  // High Rise: warmly lit, not blazing (v5 note 3): a gentler grade.
  skyline: { top: 4, zoom: 1, grade: "saturate(1.08) contrast(1.04)" },
  matchup: { top: 4, zoom: 1 },
  // Breaker: the game's own brick rows (RAINBOW, v5 note 2), drawn by its renderer.
  breaker: { top: 8, zoom: 1.1 },
  pinball: { top: 8, zoom: 1 },
  mahjong: { top: 4, zoom: 1 },
  homerun: { top: 4, zoom: 1 },
  freekick: { top: 4, zoom: 1 },
  racing: { top: 38, zoom: 1.05 },
  freecell: { top: 2, bottom: 78, cut: 82 },
  tripeaks: { top: 2, bottom: 56, cut: 55 },
  fivehands: { top: 0, bottom: 52, cut: 51 },
  pyramid: { top: 4, bottom: 60, cut: 60 },
  minigolf: { top: 4, zoom: 1 },
  // Cue Ball: a slight angle and more drama (v5 note 4); the window starts on the felt and turns 3°, so no wedge of table
  // edge shows along the top (Joe's polish list, 4 Dec 2026).
  pool: { top: 6, zoom: 1.06, cx: 56, rotate: -3 },
  curling: { top: 4, zoom: 1 },
  downhill: { top: 4, zoom: 1 },
  slipstream: { top: 4, zoom: 1 },
  blockfall: { top: 4, zoom: 1 },
  goldrush: { top: 4, zoom: 1 },
  touchdown: { top: 4, zoom: 1 },
  rally: { top: 4, zoom: 1 },
  bubble: { top: 4, zoom: 1 },
  beat: { top: 4, zoom: 1 },
  snake: { top: 6, zoom: 1 },
  cross: { top: 20, zoom: 1 },
  ricochet: { top: 4, zoom: 1 },
  storm: { top: 4, zoom: 1 },
  chargebank: { top: 4, zoom: 1 },
  circuit: { top: 4, zoom: 1 },
  reactor: { top: 4, zoom: 1 },
  wavefront: { top: 4, zoom: 1 },
  bastion: { top: 10, zoom: 1 },
  divide: { top: 4, zoom: 1 },
  flip: { top: 14, zoom: 1.1 },
  inkbridge: { top: 10, zoom: 1 },
  burst: { top: 4, zoom: 1 },
  orbit: { top: 4, zoom: 1 },
  swing: { top: 4, zoom: 1 },
  tilt: { top: 4, zoom: 1 },
  balltrack: { top: 4, zoom: 1 },
  puckrush: { top: 4, zoom: 1 },
  vertigo: { top: 4, zoom: 1 },
  outpost: { top: 4, zoom: 1 },
};

export function liftOf(type: string): Lift {
  if (tileVariant() === "raw") return { ...DEFAULT, ...(LIFTS[type as PuzzleType] ?? {}), top: 0, bottom: undefined, zoom: 1, cx: undefined, clipX: undefined, cut: undefined, cutTop: undefined };
  return { ...DEFAULT, ...(LIFTS[type as PuzzleType] ?? {}) };
}

/** The crop as a CSS transform (origin 0 0) and its scale. */
export function cropOf(type: string): { transform: string; zoom: number; clip: string } {
  const lift = liftOf(type);
  const raw = tileVariant() === "raw";
  const h = CONTENT_H;
  const zoom = lift.zoom ?? h / ((lift.bottom ?? 104) - lift.top);
  const cx = lift.cx ?? TILE / 2;
  const tx = TILE / 2 - cx * zoom;
  const ty = raw ? 0 : CONTENT_TOP - lift.top * zoom;
  const [l, r] = lift.clipX ?? [0, TILE];
  const b = lift.cut === undefined ? -80 : TILE - lift.cut;
  const t = lift.cutTop === undefined ? -80 : lift.cutTop;
  const cy = lift.top + CONTENT_H / 2 / zoom;
  const turn = lift.rotate && !raw ? ` translate(${cx}px, ${cy.toFixed(2)}px) rotate(${lift.rotate}deg) translate(${-cx}px, ${(-cy).toFixed(2)}px)` : "";
  return { transform: `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${zoom.toFixed(4)})${turn}`, zoom, clip: `inset(${t}px ${TILE - r}px ${b}px ${l}px)` };
}

/** The spotlight: x, y and radius (tile px), on the art's area. */
export function spotOf(type: string): [number, number, number] {
  return [TILE / 2, (CONTENT_TOP + CONTENT_END) / 2, liftOf(type).light ?? 40];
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
