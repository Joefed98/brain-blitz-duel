/**
 * Double Take spotRev 5's deal (doubleTakePainted.ts): two of the bank's painted scenes and, in each, the level's count
 * of differences, no two of whose tap areas share a square, and the hidden bonus (the subtlest change dealt) in one of
 * them where the round has one. Seeded through the room's Math.random like every deal. Server-only.
 */
import {
  PAINT_SCENES,
  PAINT_SCENE_IDS,
  SPOT_REV_PAINTED,
  paintCellsOf,
  paintDiffsTouch,
  type PaintDiff,
  type PaintedPicture,
} from "./doubleTakePainted";
import { shuffled } from "./random";
import type { SpotDifference, SpotPuzzleData } from "./types";

export type PaintLean = "large" | "any" | "small";

/** `count` differences of a scene, none touching another: Easy leans to the larger changes, Expert to the smaller. */
function pickChanges(scene: (typeof PAINT_SCENE_IDS)[number], count: number, lean: PaintLean): PaintDiff[] {
  const all = PAINT_SCENES[scene].diffs;
  for (let attempt = 0; attempt < 200; attempt++) {
    const sign = lean === "large" ? -1 : lean === "small" ? 1 : 0;
    const order = shuffled(all)
      .map((d) => ({ d, key: sign * d.r + Math.random() * 10 }))
      .sort((a, b) => a.key - b.key)
      .map((x) => x.d);
    const picked: PaintDiff[] = [];
    for (const d of order) {
      if (picked.length === count) break;
      if (!picked.some((q) => paintDiffsTouch(q, d))) picked.push(d);
    }
    if (picked.length === count) return picked;
  }
  throw new Error(`Double Take could not deal ${count} changes in the ${scene}`);
}

export interface PaintDealSettings {
  perPicture: number;
  hidden: boolean;
  lean: PaintLean;
  mirror: boolean;
  timeLimitMs?: number;
}

/** A painted round on the given settings, keeping the Normal deal's other stamps. */
export function dealPaintedSpot(p: SpotPuzzleData, s: PaintDealSettings): SpotPuzzleData {
  const scenes = shuffled(PAINT_SCENE_IDS).slice(0, 2);
  const hiddenIn = s.hidden ? (Math.random() < 0.5 ? 0 : 1) : -1;
  const differences: SpotDifference[] = [];
  let bonus: SpotDifference | null = null;
  const painted: PaintedPicture[] = scenes.map((scene, i) => {
    const picked = pickChanges(scene, s.perPicture + (i === hiddenIn ? 1 : 0), s.lean);
    // The hidden bonus: the smallest change dealt (its order among the counted ones is the room's own).
    const hidden = i === hiddenIn ? [...picked].sort((a, b) => a.r - b.r)[0]! : null;
    for (const d of picked) {
      const diff: SpotDifference = { kind: "colour", cells: paintCellsOf(d), label: d.what, scene: i };
      if (d === hidden) bonus = { ...diff, kind: "size" };
      else differences.push(diff);
    }
    return { scene, changes: picked.map((d) => d.id), ...(hidden ? { hidden: hidden.id } : {}) };
  });
  const { bonus: _old, mirror: _mirror, ...rest } = p;
  return {
    ...rest,
    spotRev: SPOT_REV_PAINTED,
    top: [],
    bottom: [],
    reef: { top: [], bottom: [] },
    painted,
    differences,
    ...(bonus ? { bonus } : {}),
    ...(s.timeLimitMs ? { timeLimitMs: s.timeLimitMs } : {}),
    ...(s.mirror ? { mirror: 1 as const } : {}),
  } as SpotPuzzleData;
}
