/**
 * Each game's round maximum (25 Oct 2026, the 200-point foundation; docs/scoring-200.md).
 *
 * The one place that says how many points a round of a game can score. Every game scores up
 * to 150 today; each game's expansion PR raises its own line here to SCORE_CEILING (200) with
 * its new skill features, version stamp and scoring. Everything that shows or reacts to "the
 * round's top" reads it from here: the perfect moment and `shared.perfect` (usePerfectBurst),
 * the signature beat's no-finish threshold, the arcade reveal chart's axis, the intro and "?"
 * help score text, the podium's Perfectionist, the results' top-score styling and the
 * score-band fractions (scoreBandOf). No game's scoring reads it: a sim or grader keeps its own
 * caps, so changing a line here never changes how a stored round scores.
 *
 * Shared, pure and the same on every phone and the server. round-max-check proves every game
 * is 150 today and that one game's maximum moves its chart, texts, perfect moment and bands
 * together.
 */
import type { PuzzleType } from "./types";

/** The system's ceiling: no game's round maximum may exceed it. */
export const SCORE_CEILING = 200;

/** Today's maximum for every game (the score bands' "perfect 150"). */
export const DEFAULT_ROUND_MAX = 150;

/** Each game's round maximum. An expansion PR changes its own game's line (and its scoring). */
export const ROUND_MAX: Readonly<Record<PuzzleType, number>> = {
  // Word
  wordsmith: 200,
  wordhunt: 200,
  wordslide: 200,
  tilegrid: 200,
  letterwheel: 200,
  strikeout: 200,
  codeword: 200,
  swapword: 200,
  wordthief: 200,
  wordsearch: 200,
  wordfall: 150,
  // Number
  target: 200,
  equation: 200,
  numline: 200,
  numhunt: 200,
  numpyramid: 200,
  countup: 200,
  balance: 200,
  measure: 200,
  checkout: 200,
  // Speed
  reaction: 200,
  stopwatch: 200,
  whack: 200,
  clayshoot: 200,
  chain: 200,
  stroop: 200,
  // Attention
  spotdiff: 200,
  symscan: 200,
  pairmatch: 200,
  // Landing Lights (Dec 2026), born on the arcade standard (landingRev 1).
  landing: 200,
  // One Match and Tight Fit (Dec 2026), born on the arcade standard (oneMatchRev 1, tightFitRev 1).
  onematch: 200,
  tightfit: 200,
  tendrop: 200,
  trail: 200,
  // Pattern
  flood: 200,
  tiles: 200,
  rings: 200, // depth batch 4 (docs/depth/d4-pattern.md)
  pipes: 200, // depth batch 4 (docs/depth/d4-pattern.md)
  lightsout: 200,
  nonogram: 200,
  flow: 200, // depth batch 4 (docs/depth/d4-pattern.md)
  tubes: 200,
  blockparty: 200, // depth batch 4 (docs/depth/d4-pattern.md)
  sudoku: 200,
  // Logic
  bomb: 200,
  safe: 200,
  unblock: 200, // depth batch 4 (docs/depth/d4-pattern.md)
  maze: 200,
  iceslide: 200, // depth batch 4 (docs/depth/d4-pattern.md)
  push: 200, // depth batch 4 (docs/depth/d4-pattern.md)
  laser: 200, // depth batch 4 (docs/depth/d4-pattern.md)
  tower: 200,
  gravity: 200,
  lightup: 200,
  shikaku: 200,
  // New grid puzzles (1 Nov 2026), born on the scoring standard.
  fences: 200,
  fillomino: 200,
  bridges: 200,
  kakuro: 200,
  // Three Cups (Dec 2026, cupsRev 1), born on the scoring standard.
  cups: 200,
  snap: 200,
  blowfirst: 200,
  trio: 200,
  sprint: 200,
  // Round Trip (Dec 2026), born on 200.
  roundtrip: 200,
  // True Colours (Dec 2026), born on 200.
  truecolours: 200,
  // Codebreaker (Dec 2026, codebreakerRev 1), born on the scoring standard.
  codebreaker: 200,
  // Blueprint (Dec 2026, blueprintRev 1), born on the scoring standard.
  blueprint: 200,
  // Untangle (Dec 2026, untangleRev 1), born on the scoring standard.
  untangle: 200,
  tents: 200,
  // Crowns (id queens) and Common Ground (17 Dec 2026), born on 200.
  queens: 200,
  commonground: 200,
  // Arcade
  balltrack: 200, // expansion E6, btRev 7 (btRev 8: the arcade scoring standard)
  beat: 200, // expansion E2, beatRev 9; beatRev 10 (phone notes, easier) keeps it
  bintoss: 200,
  breaker: 200, // expansion E3, brkRev 9 (brkRev 10: phone notes; brkRev 11: the arcade scoring standard)
  pinball: 200,
  minesweeper: 200, // Cards & Board, minesRev 1 (the arcade scoring standard from the start)
  mahjong: 200, // Cards & Board, mahjongRev 1
  // The Sports group (30 Oct 2026): born on the arcade scoring standard (200).
  homerun: 200,
  freekick: 200,
  racing: 200,
  // Cards & Board (30 Oct 2026): born on the arcade scoring standard.
  freecell: 200,
  tripeaks: 200,
  pokersquares: 200,
  fivehands: 200,
  // Pyramid, Golf Solitaire, Muggins (1 Nov 2026): born on the arcade scoring standard.
  pyramid: 200,
  golfsol: 200,
  rummy: 200,
  muggins: 200,
  // Sports (30 Oct 2026): on the arcade scoring standard from their first stamp.
  minigolf: 200,
  pool: 200,
  curling: 200,
  // Blockfall and Alley Roll (1 Nov 2026): born on the standard.
  blockfall: 200,
  storm: 200,
  chargebank: 200,
  circuit: 200,
  divide: 200,
  onebolt: 200,
  hitme: 200,
  allrounder: 200,
  alleyroll: 200,
  // Downhill (Sports, Dec 2026): born on the standard.
  downhill: 200,
  // Slipstream (Sports, Dec 2026): born on the standard.
  slipstream: 200,
  puckrush: 200, // Dec 2026, puckRev 1: born on the standard
  vertigo: 200, // Dec 2026, vertigoRev 1: born on the standard
  // Swerve's comeback (swerveRev 2, 18 Dec 2026) on the arcade scoring standard; unstamped lane-runner rounds scored up to 150.
  swerve: 200,
  // Gold Rush (Retro, Dec 2026): born on the standard.
  goldrush: 200,
  stampede: 200,
  // Touchdown (Retro, Dec 2026): born on the standard.
  touchdown: 200,
  // Fragile and Bring It Down (27 Dec 2026): born on the standard.
  fragile: 200,
  bringdown: 200,
  // Past Lives and Return to Sender (Action, 27 Dec 2026): born on the standard.
  pastlives: 200,
  sender: 200,
  // Swallow the Sun and Flail (Retro, Dec 2026): born on the standard.
  swallow: 200,
  flail: 200,
  // The Reactor (19 Dec 2026): born on the arcade scoring standard.
  reactor: 200,
  outpost: 200, // Dec 2026, outpostRev 1: born on the standard; outpostRev 2 and 3 keep it
  bubble: 200, // expansion E6, bubbleRev 8 (bubbleRev 9: burst credit; bubbleRev 10: the mine's bigger blast)
  bullseye: 200, // expansion E9, bullRev 8
  burst: 200, // expansion E9, burstRev 8
  cross: 200, // Jaywalk crossRev 9 (x200, 26 Oct 2026)
  flip: 200, // expansion X200, flipRev 8 (flipRev 9: lifted curves)
  hover: 200, // expansion X200, hoverRev 9 (hoverRev 10: the arcade scoring standard)
  inkbridge: 200,
  junction: 150,
  matchup: 200, // expansion E6, matchupRev 9
  orbit: 200,
  nightshift: 200,
  rally: 200, // expansion E9, rallyRev 10 (rallyRev 11 the same scoring)
  skyline: 200, // expansion E4, skylineRev 7 (skylineRev 8: a gentler curve)
  slice: 200, // expansion E5, sliceRev 9 (sliceRev 10: bigger onions and golden fruit)
  snake: 200, // expansion E2, snakeRev 9 (snakeRev 10, Joe's phone notes, keeps 200)
  snip: 200, // expansion X200, snipRev 11
  swing: 200, // expansion x200, swingRev 13; the assault course, swingRev 14; the swinging course, swingRev 15; its dark ledge runs, swingRev 16; the sliding hooks and the streak, swingRev 17; the race, swingRev 21; the race through the forest, swingRev 24
  tilt: 200, // x200, tiltRev 8 (tiltRev 9: lifted curves; tiltRev 10: the arcade scoring standard)
  wavefront: 200,
  // bastionRev 2 (1 Nov 2026): the tank-defence shooter, born on the arcade scoring standard (the original Bastion's
  // unstamped rounds scored to 150; they replay unchanged).
  bastion: 200,
  // Retired to practice
  dig: 150,
  dual: 150,
  hotfloor: 150,
  // ricoRev 2 (1 Nov 2026): the ninja wall-climb on the arcade scoring standard.
  ricochet: 200,
  rooftop: 150,
  steady: 150,
};

/* ------------------------------------------------------------------ overrides (checks only) */

let overrides: Map<string, number> | null = null;
let generation = 0;

/**
 * Runs `fn` with one game's maximum set to `max` (round-max-check: proves everything follows a
 * game's maximum before any expansion ships). Never called by the app.
 */
export function withRoundMax<T>(type: PuzzleType, max: number, fn: () => T): T {
  const before = overrides;
  overrides = new Map(before ?? []);
  overrides.set(type, max);
  generation++;
  try {
    return fn();
  } finally {
    overrides = before;
    generation++;
  }
}

/** Bumped whenever a check's override starts or ends, so cached texts rebuild (liveRecord). */
export function roundMaxGeneration(): number {
  return generation;
}

/**
 * Cached texts rebuild (liveRecord) when a check pins the scoring standard off or on (standard/stamps.ts
 * pinPreStandard: the texts of the stamps before it). Never called by the app.
 */
export function rebuildLiveRecords(): void {
  generation++;
}

/* ------------------------------------------------------------------ reads */

/**
 * The most a round of this game can score. Unknown ids (a removed game's stored round, a
 * malformed row) get DEFAULT_ROUND_MAX; never above SCORE_CEILING.
 */
export function roundMaxFor(type: string | null | undefined): number {
  const max = (type ? (overrides?.get(type) ?? (ROUND_MAX as Record<string, number>)[type]) : undefined) ?? DEFAULT_ROUND_MAX;
  return Math.min(SCORE_CEILING, Math.max(1, Math.round(max)));
}

/** The highest round maximum of any game (the onboarding's "top score"), and whether every game shares it. */
export function topRoundMax(): { top: number; shared: boolean } {
  const maxes = (Object.keys(ROUND_MAX) as PuzzleType[]).map((type) => roundMaxFor(type));
  const top = Math.max(...maxes);
  return { top, shared: maxes.every((m) => m === top) };
}

/** A stored score that is this game's maximum (the perfect moment, Perfectionist). */
export function isPerfectScore(type: string | null | undefined, score: number | null | undefined): boolean {
  return typeof score === "number" && Number.isFinite(score) && score >= roundMaxFor(type);
}

/** A score as a share of the game's maximum, 0 to 1. */
export function roundShare(type: string | null | undefined, score: number): number {
  if (!Number.isFinite(score)) return 0;
  return Math.max(0, Math.min(1, score / roundMaxFor(type)));
}

/**
 * Scales a threshold stated on today's 150 scale to this game's maximum (rounded): 120 of 150 is
 * 160 of 200. At 150 it returns the threshold unchanged.
 */
export function scaledToMax(type: string | null | undefined, onScale150: number): number {
  const max = roundMaxFor(type);
  return max === DEFAULT_ROUND_MAX ? onScale150 : Math.round((onScale150 * max) / DEFAULT_ROUND_MAX);
}

/* ------------------------------------------------------------------ score bands */

export type ScoreBand = "perfect" | "near-perfect" | "great" | "good" | "decent" | "average" | "low";

/**
 * Joe's score bands (docs/scoring-targets.md, 19 Oct 2026), stated on the 150 scale: perfect 150
 * only, near perfect 130–149, great 110–129, good 90–109, decent 80–89, average 60–79. Each lower
 * edge is scaled to the game's maximum (scaledToMax), so a 200 game's perfect is 200 only.
 */
export const SCORE_BAND_EDGES_150: readonly (readonly [ScoreBand, number])[] = [
  ["perfect", 150],
  ["near-perfect", 130],
  ["great", 110],
  ["good", 90],
  ["decent", 80],
  ["average", 60],
  ["low", 0],
];

/** The lowest score in a band for this game. */
export function scoreBandFloor(type: string | null | undefined, band: ScoreBand): number {
  if (band === "perfect") return roundMaxFor(type);
  const edge = SCORE_BAND_EDGES_150.find(([b]) => b === band)![1];
  return scaledToMax(type, edge);
}

/** The band a stored score sits in for this game. */
export function scoreBandOf(type: string | null | undefined, score: number): ScoreBand {
  for (const [band] of SCORE_BAND_EDGES_150) if (score >= scoreBandFloor(type, band)) return band;
  return "low";
}

/** A score is valid for a game when it is a whole number from 0 to the game's maximum. */
export function isValidRoundScore(type: string | null | undefined, score: unknown): score is number {
  return typeof score === "number" && Number.isInteger(score) && score >= 0 && score <= roundMaxFor(type);
}

/* ------------------------------------------------------------------ texts */

/** The token texts write where they mean "this game's maximum". */
export const MAX_TOKEN = "{max}";

/** Fills MAX_TOKEN with the game's maximum. */
export function fillMax(text: string, type: string | null | undefined): string {
  return text.includes(MAX_TOKEN) ? text.split(MAX_TOKEN).join(String(roundMaxFor(type))) : text;
}

/**
 * A record built by `build` (texts that state a game's maximum), rebuilt only when a check's
 * override changes the maximums (roundMaxGeneration) or a check pins the scoring standard off
 * (rebuildLiveRecords: the texts of the stamps before it), so the app builds it once.
 */
export function liveRecord<T extends object>(build: () => T): T {
  let built: T | null = null;
  let at = -1;
  const current = (): T => {
    if (built === null || at !== generation) {
      built = build();
      at = generation;
    }
    return built;
  };
  return new Proxy({} as T, {
    get: (_, key) => Reflect.get(current(), key),
    has: (_, key) => Reflect.has(current(), key),
    ownKeys: () => Reflect.ownKeys(current()),
    getOwnPropertyDescriptor: (_, key) => {
      const d = Reflect.getOwnPropertyDescriptor(current(), key);
      return d ? { ...d, configurable: true } : undefined;
    },
  });
}
