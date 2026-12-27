/**
 * Rainbow Bridge inkRev 20 (six anchor puzzles, 26 Dec 2026; docs/arcade-standard/inkbridge.md "inkRev 20"): inkRev 19's
 * flexible ink, coin, pot, birds, preview, drawing, undo and live drawing, unchanged (inkFlex.ts), on six levels in 75 s
 * in place of ten in 120 s. Each of the six asks another question of the ink, in the same order on every course:
 *
 *  1. Spring: a long free line throws the coin up into a high pot, past a bird. Easy marks the bridge between two anchors.
 *  2. Roll: an anchor under the coin holds the line stiff; without it the coin springs off and misses.
 *  3. Half: an anchor part of the way along lets the ink give only some of its spring, into a high pot.
 *  4. Both: one line used twice, sprung off its free side over a bird, then rolled down the side an anchor holds.
 *  5. Slip: an anchor stands just off the good line, which must stay free of it. Live from Hard on.
 *  6. Two: a second line, held at an anchor, under the first. Live from Normal on; from Hard on the second springs too.
 *
 *  The pot moves on level 5 of Normal and level 3 of Hard and Expert. Birds sway from level 3 of Expert.
 *
 *  - Scoring (rounded once): coins potted 120 (20 each), ink efficiency 48 (8 each), completion speed 32.
 *
 * This file, inkFlex.ts and inkBridge.ts import each other, so nothing here reads inkBridge.ts while the module loads.
 */
import { clampInt, TICKS_PER_SECOND, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { bandStep } from "./scoreBands";
import { stdPart, stdRoundOnce, stdScore, type StdPart, type StdSpec } from "./arcadeStandard";
import { INK_ANCHOR_COURSES } from "./inkAnchorCourses.data";
import { decodeInkFlexSpec, inkFlexBuild, inkFlexInit, inkFlexName, inkFlexStep, mirrorInkFlexSpec, type InkFlexLevel, type InkFlexRules, type InkFlexSpec } from "./inkFlex";
import * as ink from "./inkBridge";
import type { InkLevel, InkState } from "./inkBridge";

/* ============================== Trial values (Joe's tuning) ============================== */

/** Levels a run, and its clock. A change to anything here needs a new stamp. */
export const INK_ANCHOR_LEVELS_N = 6;
export const INK_ANCHOR_RUN_S = 75;

export interface InkAnchorRules extends InkFlexRules {
  /** The first level drawn in flight (1-based; 7 = none). */
  liveFrom: number;
}
export const INK_ANCHOR_LEVELS: Readonly<Record<InkFlexLevel, InkAnchorRules>> = {
  easy: { potW: 88, inkPct: 250, parPct: 140, speedFullLeftS: 30, liveFrom: 7 },
  normal: { potW: 64, inkPct: 200, parPct: 125, speedFullLeftS: 28, liveFrom: 6 },
  hard: { potW: 58, inkPct: 160, parPct: 118, speedFullLeftS: 25, liveFrom: 5 },
  expert: { potW: 58, inkPct: 135, parPct: 112, speedFullLeftS: 22, liveFrom: 5 },
};

/** The first live level (0-based) of a difficulty. */
export function inkAnchorLiveFrom(name: InkFlexLevel): number {
  return INK_ANCHOR_LEVELS[name].liveFrom - 1;
}

/* ============================== Courses ============================== */

/** Deals a difficulty: 40 courses, each as built and mirrored left to right. */
export const INK_ANCHOR_DEALS = 80;

/** Which deal a seed plays: rooms deal the seeds 1 to INK_ANCHOR_DEALS (inkAnchorSeed), any other seed wraps round. */
export function inkAnchorDeal(seed: number): number {
  return ((seed >>> 0) + INK_ANCHOR_DEALS - 1) % INK_ANCHOR_DEALS;
}
/** The dealt seed a random number picks. */
export function inkAnchorSeed(random: number): number {
  return ((random >>> 0) % INK_ANCHOR_DEALS) + 1;
}

/** A level as the sim plays it. `index` is 0-based. */
export function inkAnchorLevel(l: InkFlexSpec, name: InkFlexLevel, index: number): InkLevel {
  return inkFlexBuild(l, INK_ANCHOR_LEVELS[name], index >= inkAnchorLiveFrom(name), name === "easy" && index === 0);
}

/** The six levels of a deal. */
export function inkAnchorCourse(name: InkFlexLevel, deal: number): InkLevel[] {
  const rows = INK_ANCHOR_COURSES[name];
  const specs = rows[(deal >> 1) % rows.length]!.split(" ").map(decodeInkFlexSpec);
  return specs.map((l, i) => inkAnchorLevel(deal & 1 ? mirrorInkFlexSpec(l) : l, name, i));
}

/* ============================== Scoring ============================== */

const CORE_MAX = 120;
const INK_MAX = 48;
const SPEED_MAX = 32;
const N = INK_ANCHOR_LEVELS_N;

export const INK_V20_STD: StdSpec = {
  field: "inkRev",
  rev: 20,
  parts: [
    { key: "core", label: "Coins potted", max: CORE_MAX, how: `${CORE_MAX / N} for each level’s coin in the pot` },
    { key: "ink", label: "Ink efficiency", max: INK_MAX, how: `${INK_MAX / N} for each coin potted within its ink target, less for more ink` },
    { key: "speed", label: "Completion speed", max: SPEED_MAX, how: `pot all six with ${INK_ANCHOR_LEVELS.normal.speedFullLeftS} s left for all of it (Easy ${INK_ANCHOR_LEVELS.easy.speedFullLeftS} s, Hard ${INK_ANCHOR_LEVELS.hard.speedFullLeftS} s, Expert ${INK_ANCHOR_LEVELS.expert.speedFullLeftS} s), falling to 0 at the buzzer` },
  ],
};

export function inkAnchorParts(state: InkState): StdPart[] {
  const levels = clampInt(state.levels, 0, N);
  const full = INK_ANCHOR_LEVELS[inkFlexName(state.flex)].speedFullLeftS * TICKS_PER_SECOND;
  const left = INK_ANCHOR_RUN_S * TICKS_PER_SECOND - (state.endedTick || state.tick);
  const done = levels >= N;
  const { points } = stdRoundOnce([
    { max: CORE_MAX, got: levels, of: N },
    { max: INK_MAX, got: state.inkPar ?? 0, of: 1000 * N },
    { max: SPEED_MAX, got: done ? left : 0, of: full },
  ]);
  return [
    stdPart(INK_V20_STD, "core", points[0]!, `${levels} of ${N} coins`),
    stdPart(INK_V20_STD, "ink", points[1]!, `${state.parLevels ?? 0} of ${N} within par`),
    stdPart(INK_V20_STD, "speed", points[2]!, done ? `${Math.floor(left / TICKS_PER_SECOND)} s left` : "not every coin"),
  ];
}

const games = new Map<InkFlexLevel, ArcadeGame<InkState, ArcadeInputEvent | null>>();
/** inkRev 20 at a level (anything else is Normal). */
export function inkAnchorGame(level?: unknown): ArcadeGame<InkState, ArcadeInputEvent | null> {
  const name = inkFlexName(level);
  let game = games.get(name);
  if (!game) {
    const runTicks = INK_ANCHOR_RUN_S * TICKS_PER_SECOND;
    game = {
      ...ink.inkBridgeGame,
      runTicks,
      init: (seed) => inkFlexInit(seed, name, ink.INK_REV_ANCHORS, inkAnchorCourse(name, inkAnchorDeal(seed))),
      step: bandStep((s: InkState, e: ArcadeInputEvent | null) => inkFlexStep(s, e, runTicks, inkAnchorLiveFrom(name))),
      score: (state) => stdScore(inkAnchorParts(state), Boolean(state.acted)),
      inputRanges: ink.INK_FLEX_INPUT_RANGES,
    };
    games.set(name, game);
  }
  return game;
}
