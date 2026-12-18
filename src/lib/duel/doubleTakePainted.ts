/**
 * Double Take `spotRev 5` (the Attention redesign, 14 Dec 2026; Joe's gallery, docs/mockups/attention-galleries/,
 * signed off 14 Dec 2026): each picture is a painted, lit scene drawn in code (src/puzzles/doubleTakeScenes.ts) in place
 * of the grid of shapes. Shared by the phone and the server.
 *
 * The world is 400 wide; the play area is y 0–260 and every difference sits inside it. A tap names a square of a fixed
 * 20 × 13 tap grid laid over the play area (20 world units a square), so the answer ("cells|cells") and today's grader
 * (attentionRev.ts spotTwoResult, standard/attention.server.ts) read a painted round exactly as a shape round: a
 * difference counts as the squares its tap area covers. Every tap area is a circle of at least PAINT_TAP_MIN_R world
 * units (44 px across on a 375 px phone, whose panels are about 350 px wide), and no two differences dealt in a picture
 * share a square, so a tap can only ever mean one thing.
 *
 * The bank: three scenes, twelve candidate differences each; a round deals two of the scenes and, in each, the level's
 * count of differences (Easy 5, Normal 6, Hard 7, Expert 8) plus, where the level has one, the hidden bonus in one of
 * them, drawn so no two tap areas touch. Older stamps deal and draw the shapes exactly as before.
 */
import type { SpotPuzzleData } from "./types";

export const SPOT_REV_PAINTED = 5;

/** The painted world: 400 units wide, the play area y 0–260, painted bleed from y -90 to 340 for taller panels. */
export const PAINT_W = 400;
export const PAINT_PLAY_H = 260;
export const PAINT_Y0 = -90;
export const PAINT_Y1 = 340;
/** The tap grid over the play area. */
export const PAINT_CELL = 20;
export const PAINT_COLS = PAINT_W / PAINT_CELL;
export const PAINT_ROWS = PAINT_PLAY_H / PAINT_CELL;
/** A tap area's least radius in world units: 44 px across on a 350 px panel (350 / 400 × 50 = 43.75, rounded up). */
export const PAINT_TAP_MIN_R = 25;

export type PaintSceneId = "harbour" | "market" | "camp";
export const PAINT_SCENE_IDS: readonly PaintSceneId[] = ["harbour", "market", "camp"];

export interface PaintDiff {
  id: string;
  x: number;
  y: number;
  /** The change's own size (world units); its tap area is at least PAINT_TAP_MIN_R. */
  r: number;
  /** What changes, in plain words (the reveal's label). */
  what: string;
}

export interface PaintScene {
  id: PaintSceneId;
  title: string;
  diffs: readonly PaintDiff[];
}

export const PAINT_SCENES: Record<PaintSceneId, PaintScene> = {
  harbour: {
    id: "harbour",
    title: "Harbour at dusk",
    diffs: [
      { id: "sail", x: 196, y: 128, r: 20, what: "the big sail turns red" },
      { id: "stripe", x: 52, y: 92, r: 16, what: "the lighthouse loses a red band" },
      { id: "window", x: 338, y: 104, r: 12, what: "a window goes dark" },
      { id: "flag", x: 201, y: 79, r: 12, what: "the mast's pennant is gone" },
      { id: "gull", x: 128, y: 44, r: 14, what: "an extra gull" },
      { id: "buoy", x: 112, y: 196, r: 13, what: "the buoy turns green" },
      { id: "lantern", x: 314, y: 168, r: 13, what: "a pier lantern is out" },
      { id: "star", x: 352, y: 22, r: 12, what: "the evening star is gone" },
      { id: "crab", x: 30, y: 216, r: 13, what: "a crab on the rocks" },
      { id: "rowboat", x: 276, y: 236, r: 14, what: "a rowing boat on the water" },
      { id: "fish", x: 176, y: 234, r: 12, what: "a fish leaps from the sea" },
      { id: "cloud", x: 250, y: 40, r: 16, what: "a cloud is gone" },
    ],
  },
  market: {
    id: "market",
    title: "Night market",
    diffs: [
      { id: "bulb", x: 238, y: 44, r: 12, what: "a bulb turns blue" },
      { id: "awning", x: 92, y: 98, r: 22, what: "an awning's stripes turn green" },
      { id: "lantern", x: 330, y: 92, r: 16, what: "a paper lantern is gone" },
      { id: "apples", x: 186, y: 182, r: 16, what: "the apples turn yellow" },
      { id: "sign", x: 300, y: 128, r: 14, what: "the fish sign becomes a star" },
      { id: "cat", x: 62, y: 196, r: 16, what: "the cat's tail is gone" },
      { id: "moon", x: 352, y: 10, r: 14, what: "the moon is gone" },
      { id: "lantern2", x: 24, y: 66, r: 14, what: "a paper lantern turns blue" },
      { id: "barrel", x: 352, y: 222, r: 16, what: "a barrel by the stall" },
      { id: "basket", x: 128, y: 226, r: 14, what: "a basket on the street" },
      { id: "shoot", x: 120, y: 24, r: 12, what: "a shooting star" },
      { id: "fishgone", x: 348, y: 152, r: 12, what: "a fish is gone" },
    ],
  },
  camp: {
    id: "camp",
    title: "Forest camp",
    diffs: [
      { id: "moon", x: 316, y: 34, r: 18, what: "the full moon is a crescent" },
      { id: "flap", x: 150, y: 168, r: 18, what: "the tent flap turns blue" },
      { id: "kettle", x: 250, y: 170, r: 14, what: "the kettle is gone" },
      { id: "owl", x: 72, y: 92, r: 13, what: "the owl's eyes are shut" },
      { id: "mushroom", x: 352, y: 204, r: 14, what: "one more mushroom" },
      { id: "firefly", x: 196, y: 108, r: 12, what: "an extra firefly" },
      { id: "star", x: 200, y: 26, r: 10, what: "a bright star is gone" },
      { id: "lanternout", x: 112, y: 114, r: 12, what: "the lantern is out" },
      { id: "rabbit", x: 40, y: 234, r: 14, what: "a rabbit in the grass" },
      { id: "axe", x: 372, y: 128, r: 14, what: "an axe in the stump" },
      { id: "bat", x: 34, y: 40, r: 12, what: "a bat flies past" },
      { id: "pack", x: 196, y: 232, r: 14, what: "a backpack by the tent" },
    ],
  },
};

export interface PaintedPicture {
  scene: PaintSceneId;
  /** Every change drawn in the lower panel: the counted differences, then the hidden bonus (if any). */
  changes: string[];
  /** The hidden bonus difference's id, when this picture holds it. */
  hidden?: string;
}

/** True for a painted Double Take round (spotRev 5+, with its pictures). */
export function usesPaintedSpot(p: unknown): p is SpotPuzzleData & { painted: PaintedPicture[] } {
  const s = p as { type?: string; spotRev?: number; painted?: unknown } | null;
  return !!s && s.type === "spotdiff" && (s.spotRev ?? 0) >= SPOT_REV_PAINTED && Array.isArray(s.painted);
}

/** A difference's tap radius in world units. */
export function paintTapR(d: Pick<PaintDiff, "r">): number {
  return Math.max(PAINT_TAP_MIN_R, d.r + 6);
}

/** The tap squares a difference covers: every square its tap circle touches (so any tap inside the circle counts). */
export function paintCellsOf(d: Pick<PaintDiff, "x" | "y" | "r">): number[] {
  const R = paintTapR(d);
  const cells: number[] = [];
  for (let row = 0; row < PAINT_ROWS; row++)
    for (let col = 0; col < PAINT_COLS; col++) {
      const nx = Math.max(col * PAINT_CELL, Math.min(d.x, (col + 1) * PAINT_CELL));
      const ny = Math.max(row * PAINT_CELL, Math.min(d.y, (row + 1) * PAINT_CELL));
      if ((nx - d.x) ** 2 + (ny - d.y) ** 2 < R * R) cells.push(row * PAINT_COLS + col);
    }
  return cells;
}

/** The square a world point falls in, or null outside the play area. */
export function paintCellAt(x: number, y: number): number | null {
  if (!(x >= 0 && x < PAINT_W && y >= 0 && y < PAINT_PLAY_H)) return null;
  return Math.floor(y / PAINT_CELL) * PAINT_COLS + Math.floor(x / PAINT_CELL);
}

export function paintDiff(scene: PaintSceneId, id: string): PaintDiff | null {
  return PAINT_SCENES[scene]?.diffs.find((d) => d.id === id) ?? null;
}

/** Two differences whose tap areas share a square: never dealt together in a picture. */
export function paintDiffsTouch(a: PaintDiff, b: PaintDiff): boolean {
  const cells = new Set(paintCellsOf(a));
  return paintCellsOf(b).some((c) => cells.has(c));
}
