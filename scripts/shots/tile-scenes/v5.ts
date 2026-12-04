/**
 * The v5 tile look (stage 12 T1; Joe approved v5 on 2 Dec 2026, docs/design/game-tile-mockups-v3/README.md on branch
 * claude/game-tile-mockups-v3, "Approved style"): one light rig for every v5 tile, drawn by the harness round each
 * game's own scene (a design tool, never imported by the app).
 *
 * - The field: a puzzle sits on its category colour, deep, with a soft glow behind the board (`CAT_GLOW`); a game with a
 *   world of its own (Minefield, Bonk, Tenfall, Pull!) keeps it (`OWN_WORLD`).
 * - The poster crop: the scene is scaled by `zoom` about its centre and moved so the key pieces sit in the top ~70 %,
 *   clear of the live name (`dx`, `dy` in tile px after the zoom).
 * - Depth: soft contact shadows under every piece (a drop shadow on the scene's layer).
 * - The grade: a colour-and-contrast lift (`grade`), the same on every tile unless a game asks for less.
 * - The light: a soft spotlight on the hero (`spot`: x, y, radius in tile px) and a gentle vignette round it.
 * - The hero: one element lit (`hero`: CSS scoped to the tile's scene, or a canvas painter's own glow).
 *
 * `spot` is also exported to the app (tileScenes.data.ts): below 100 px the tile draws its art about 30 % larger,
 * centred there.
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
export const OWN_WORLD = new Set<string>(["minesweeper", "whack", "tendrop", "clayshoot"]);

export interface Lift {
  /** Scale about the scene's centre (1 = as drawn). */
  zoom: number;
  /** Moves the zoomed scene (tile px). */
  dx: number;
  dy: number;
  /** The spotlight: x, y and radius in tile px (after the crop). */
  spot: [number, number, number];
  /** The colour-and-contrast grade (a CSS filter). */
  grade: string;
  /** CSS for the hero, scoped to this tile's scene by the harness. */
  hero?: string;
}

const DEFAULT: Lift = { zoom: 1.08, dx: 0, dy: -6, spot: [52, 42, 40], grade: "saturate(1.2) contrast(1.08)" };

/** Per game: what differs from the default. */
const LIFTS: Partial<Record<PuzzleType, Partial<Lift>>> = {
  // Box Six: the gold pick, lit (v5).
  sudoku: {
    spot: [50, 44, 38],
    hero: "& .logic-sudoku-cell.bg-primary\\/20{box-shadow:0 0 0 1.5px #F7D57A,0 0 12px 3px rgba(255,200,70,.85),0 0 30px 6px rgba(255,190,60,.4);z-index:3;position:relative;filter:saturate(1.5) brightness(1.06)}",
  },
  // Gridlock: the key car in a deep champagne gold, lit (v5 note 1: not yellow).
  unblock: {
    spot: [40, 50, 40],
    hero: "& .unblock-car--gold{filter:sepia(.75) saturate(1.7) hue-rotate(-8deg) brightness(.98) contrast(1.08) drop-shadow(0 0 5px rgba(230,186,110,.85)) drop-shadow(0 0 12px rgba(214,168,96,.5))}",
  },
  // Polypotions: the tubes closer together in the frame.
  tubes: { zoom: 1.04, dy: -34, spot: [52, 40, 42] },
  // Lightbender: the beam's corner and its gem in the light.
  laser: { zoom: 1.15, dx: -6, dy: -2, spot: [56, 38, 42] },
  // Island Link: the doubled bridge up top in the light.
  bridges: { zoom: 1.12, dy: 0, spot: [52, 30, 40] },
};

export function liftOf(type: string): Lift {
  return { ...DEFAULT, ...(LIFTS[type as PuzzleType] ?? {}) };
}

/** The spot as a share of the tile (what the app's small crop centres on). */
export function spotShare(type: string): [number, number] {
  const [x, y] = liftOf(type).spot;
  return [Math.round((x / TILE) * 100) / 100, Math.round((y / TILE) * 100) / 100];
}
