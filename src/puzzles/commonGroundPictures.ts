/**
 * Common Ground's painted pictures (Dec 2026): public/attention/commonground/<two-digit id>-<name>.webp, 320 × 320 on a
 * clear ground, one for each picture of commonGroundSymbols.ts. A round asks only for the ones on its own cards.
 */
import { paintedSet, type PaintedSet } from "@/components/puzzles/attention/paintedSet";
import { commonGroundGlyphName, commonGroundGlyphs } from "@/lib/duel/commonGroundSymbols";

export const groundPictureUrl = (id: number) =>
  `/attention/commonground/${String(id).padStart(2, "0")}-${commonGroundGlyphName(id).toLowerCase().replace(/[^a-z0-9]+/g, "-")}.webp`;

const sets = new Map<string, PaintedSet>();

/** The painted set of these pictures (each asked for once). */
export function groundPictureSet(ids: Iterable<number>): PaintedSet {
  const list = [...new Set(ids)].sort((a, b) => a - b);
  const key = list.join(",");
  let set = sets.get(key);
  if (!set) sets.set(key, (set = paintedSet(list.map(groundPictureUrl))));
  return set;
}

/** Every picture there is: fetched behind the round intro, so a round's own are there when its cards show. */
export const loadAllGroundPictures = () => void groundPictureSet(commonGroundGlyphs().map((_, id) => id)).load();
