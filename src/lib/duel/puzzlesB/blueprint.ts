/**
 * Blueprint on blueprintRev 3 (26 Dec 2026, puzzlesB.ts): a match is kept the moment the stack casts every shown shadow,
 * with no Check, and nothing after it can take it away. Speed is the first match's; cubes are the fewest in any match. So
 * a round is a race to a stack that works and then a hunt for cubes it can lose, and the boards are dealt so that hunt is
 * real: the fullest stack stands well over par, and shaving it at random seldom gets there. Shared and pure.
 */
import { blueprintMatches, blueprintShadows, type BlueprintEvent, type BlueprintPuzzleData, type BlueprintReplay, type BlueprintView } from "../blueprint";
import type { BlueprintLevel, BlueprintLevelName } from "../blueprintLevels";

export const BLUEPRINT_REV_KEPT = 3;

export interface BlueprintKeptLevel extends BlueprintLevel {
  /** The dealt board's fewest cubes, least and most. */
  par: readonly [number, number];
  /** The fullest stack that casts the shadows holds at least this many cubes more than par. */
  spare: number;
  /** Of BLUEPRINT_SHAVES random shavings of the fullest stack, at most this many may end at par. */
  shavedToPar: number;
}

/** TRIAL (Joe tunes), every number. `fullByMs` is the first match's time. */
export const BLUEPRINT_KEPT_LEVELS: Readonly<Record<BlueprintLevelName, BlueprintKeptLevel>> = {
  easy: { name: "easy", n: 3, hm: 2, views: 3, live: true, lamp: false, timeLimitMs: 75_000, fullByMs: 25_000, fill: 0.65, lo: 5, hi: 14, par: [6, 11], spare: 2, shavedToPar: 12 },
  normal: { name: "normal", n: 4, hm: 3, views: 3, live: false, lamp: true, timeLimitMs: 90_000, fullByMs: 40_000, fill: 0.55, lo: 10, hi: 30, par: [11, 15], spare: 4, shavedToPar: 6 },
  hard: { name: "hard", n: 4, hm: 4, views: 3, live: false, lamp: true, timeLimitMs: 105_000, fullByMs: 50_000, fill: 0.55, lo: 12, hi: 40, par: [14, 19], spare: 6, shavedToPar: 5 },
  expert: { name: "expert", n: 5, hm: 5, views: 2, live: false, lamp: false, timeLimitMs: 110_000, fullByMs: 55_000, fill: 0.4, lo: 12, hi: 40, par: [14, 19], spare: 12, shavedToPar: 4 },
};
export const BLUEPRINT_SHAVES = 12;

/** True on blueprintRev 3's rules. */
export function blueprintKeepsRules(p: Pick<BlueprintPuzzleData, "blueprintRev">): boolean {
  return (p.blueprintRev ?? 1) >= BLUEPRINT_REV_KEPT;
}

export interface BlueprintKept {
  /** The first match's ms (the speed part). */
  firstMs: number;
  /** The match that scores: the fewest cubes, the earliest of them, and when it stood. */
  heights: number[];
  cubes: number;
  t: number;
  /** Matches kept: the first, and each with fewer cubes than any before it. */
  matches: number;
}

/**
 * Walks a blueprintRev 3 log. `kept` is null until a match. The round is `done` at a match on par, or at Done ("c" once a
 * match is kept); before a match "c" is Check. `finished` is a kept match, however the round went on; `heights` is then
 * the match that scores, and `standing` what stands on the platform.
 */
export function replayBlueprintKept(p: Pick<BlueprintPuzzleData, "n" | "hm" | "views" | "front" | "side" | "top" | "par">, events: readonly BlueprintEvent[]): BlueprintReplay & { kept: BlueprintKept | null; done: boolean; standing: number[] } {
  const heights = new Array<number>(p.n * p.n).fill(0);
  const checks: BlueprintReplay["checks"] = [];
  let kept = null as BlueprintKept | null;
  let lamp: BlueprintView | null = null;
  let missed = 0;
  let refused = 0;
  let done = false;
  const cubesOf = () => heights.reduce((a, b) => a + b, 0);
  for (const e of events) {
    if (done) break;
    if (e.k === "l") lamp ??= e.v;
    else if (e.k === "c") {
      if (kept) done = true;
      else {
        checks.push({ t: e.t, match: blueprintMatches(heights, p), cubes: cubesOf(), heights: heights.slice() });
        missed++;
      }
    } else {
      const h = heights[e.c]!;
      if (e.k === "+" ? h >= p.hm : h <= 0) {
        refused++;
        continue;
      }
      heights[e.c] = h + (e.k === "+" ? 1 : -1);
      const cubes = cubesOf();
      if (cubes === 0 || (kept && cubes >= kept.cubes) || !blueprintMatches(heights, p).every(Boolean)) continue;
      kept = { firstMs: kept?.firstMs ?? e.t, heights: heights.slice(), cubes, t: e.t, matches: (kept?.matches ?? 0) + 1 };
      if (cubes <= p.par) done = true;
    }
  }
  return {
    heights: kept ? kept.heights.slice() : heights.slice(),
    checks,
    finished: kept !== null,
    finishMs: kept?.firstMs ?? null,
    missed,
    lamp,
    bestShare: kept ? 1 : 0,
    bestMs: kept?.firstMs ?? null,
    refused,
    kept,
    done,
    standing: heights,
  };
}

/** The fullest stack with these shadows: every column as high as its front line and side row allow. */
export function blueprintFullest(p: Pick<BlueprintPuzzleData, "n" | "front" | "side" | "top">): number[] {
  return Array.from({ length: p.n * p.n }, (_, c) => (p.top && p.top[c] !== "1" ? 0 : Math.min(p.front[c % p.n]!, p.side[Math.floor(c / p.n)]!)));
}

/** The cubes at which the cubes part is worth nothing: the fullest stack, or twice par where that is less (Expert). */
export function blueprintNoCubePoints(p: Pick<BlueprintPuzzleData, "n" | "front" | "side" | "top" | "par">): number {
  return Math.min(2 * p.par, blueprintFullest(p).reduce((a, b) => a + b, 0));
}

/** A matching stack shaved column by column in `order`, each as low as it goes: a stack no single cube can leave. */
export function blueprintShaved(p: Pick<BlueprintPuzzleData, "n" | "views" | "front" | "side" | "top">, from: readonly number[], order: readonly number[]): number[] {
  const H = from.slice();
  for (const c of order)
    while (H[c]! > 0) {
      H[c]!--;
      const s = blueprintShadows(H, p.n);
      if (s.front.join() === p.front.join() && s.side.join() === p.side.join() && (p.views === 2 || s.top === p.top)) continue;
      H[c]!++;
      break;
    }
  return H;
}
