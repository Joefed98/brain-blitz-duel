/**
 * The Retro games' levels (the Retro overhaul, stage 3, 16 Nov 2026; docs/design/retro-overhaul.md "Levels"): each
 * game's settings at Easy, Hard and Expert, as plain data. The level registry (src/lib/levels/gameLevels.ts) lists them
 * as each game's `settings`; the sims read them from the run's state (`lv`), put there at init by `withRetroLevel`.
 *
 * Normal is never in a table: it is the game rooms deal today (the stamp's own constants), so a Normal run's state has
 * no `lv` and plays, replays and scores exactly as before. A level's run carries `lv` from its first tick; the deal
 * stamps the level on the puzzle (`level`), and every place that builds a Retro game from a stored puzzle (the stage, the
 * server's replay, the phone's replay, the bots) passes `puzzleLevel(puzzle)` to the game's `…GameFor(rev, level)`.
 *
 * Pure data and one pure wrapper: no canvas, no clock, no game code.
 */
import type { Level } from "@/lib/levels/levels";

/** Breaker: the ball's speed (per cent of Normal's start and cap), the paddle's width (px), the wall's rows (brkRev 12: 7,
 * two middle rows left out, or Normal's 9; brkRev 13: 6, 11 or 12, the dealt wall's rows from the top and bottom kept, the
 * middle ones left out), at most two hits a brick (`cap2` 1), and how many rows from the top take one hit more (at most
 * three). brkRev 13 (D5's ladder, 23 Nov 2026) adds the optional fields below (absent on brkRev 12's table, which plays as
 * it always did). */
export interface BreakerLv {
  speedPct: number;
  paddle: number;
  rows: number;
  cap2: number;
  toughRows: number;
  /** brkRev 13: 1 = every brick but gold takes one hit (Easy). */
  oneHit?: number;
  /** brkRev 13: how many rows slide (Normal 2) and the second they all start sliding (Normal: 30 s and 60 s). */
  slideRows?: number;
  slideFromS?: number;
  /** brkRev 13: balls (lives) for the run, the last one lost ends it (0: a lost ball costs only its 3 s relaunch, Normal). */
  lives?: number;
  /** brkRev 13's scoring lines at this level: the core full this many bricks short of the whole wall (Normal 2), gold
   * points a gold brick (Normal 15, so 2 of 3 fill the part) and the second a clear gets the full speed part by (Normal 80). */
  coreShort?: number;
  goldEach?: number;
  speedFullS?: number;
}
/** Rally (rallyRev 13): blue-ball lives, the paddle's start and narrowest width (px), the ball's top speed (per cent of
 * Normal's cap), the two bumpers' arrival (seconds) and the gold-ball hits the core is full at (Normal's 23). */
export interface RallyLv {
  lives: number;
  fullAt: number;
  paddleStart: number;
  paddleMin: number;
  capPct: number;
  bumper1S: number;
  bumper2S: number;
}
/**
 * Rally (rallyRev 14, D5's ladder, 23 Nov 2026; docs/arcade-standard/rally.md "Levels (D5, 23 Nov 2026)"): rallyRev 13's
 * settings (the lever is the paddle's width; a bumper time past the 60 s run, 99, means no bumper at all, 0 that it is on
 * court from the first serve), then the level's scoring lines: pink pads full at `padsFull` strikes, gold targets at
 * `targetsFull`, spin shots at `spinFull` (Normal's lines: rally.ts RALLY_V14_LINES).
 */
export interface RallyLv14 extends RallyLv {
  padsFull: number;
  targetsFull: number;
  spinFull: number;
}
/** Wavefront (wavRev 15): lives (Normal 3) and the enemy bolts' speed, at the start and at its top (it rises a step each
 * wave, so it builds through the run), as a per cent of Normal's; the final boss's hit points (per cent of Normal's)
 * and the boss kill time the speed part is full by (seconds; Normal 20). */
export interface WavefrontLv {
  lives: number;
  boltPct: number;
  bossPct: number;
  killS: number;
}
/**
 * Wavefront wavRev 16's levels (D5, 23 Nov 2026; docs/arcade-standard/wavefront.md "Levels (D5, 23 Nov 2026)"): the
 * headline lever is the enemy bolts in the air. On top of wavRev 15's four settings: the bolts each volley carries from
 * wave 1 (`volley`), one more from wave `upFrom` (0: never) on one volley in `upOdds` (1: every volley), the bolts in
 * the air at most (`maxRed`, the boss's included; Normal 10), the wave the divers start (`diveFrom`, 0: none; Normal 3)
 * and the wave two dive at once from (`diveTwoFrom`; Normal 4), and each level's own full lines for the saucers (of the 5
 * a run flies; Normal 4) and the cannons and weak points (of 6; Normal 5). wavRev 15 keeps WAVEFRONT_LEVELS exactly.
 */
export interface WavefrontLvWide extends WavefrontLv {
  volley: number;
  upFrom: number;
  upOdds: number;
  maxRed: number;
  diveFrom: number;
  diveTwoFrom: number;
  saucersFull: number;
  weakFull: number;
}
/** Fission (burstRev 13 and 14): lives, the atoms' size (per cent), the quick-clear time per wave (per cent of Normal's) and
 * the wasted beams that cost nothing (Normal: 20, or one an atom popped if more). */
export interface BurstLv {
  lives: number;
  sizePct: number;
  quickPct: number;
  freeWhiffs: number;
}
/**
 * Fission burstRev 14's levels (D5, 23 Nov 2026; docs/arcade-standard/burst.md "Levels (D5, 23 Nov 2026)"): the headline
 * lever is the atoms in each wave. On top of burstRev 13's four settings: the five waves' atoms by size (`waves`, each
 * wave its spawns, 0 L, 1 M, 2 S, 3 XS; the sides come from the seed as Normal's do), and each level's own full lines: the
 * atoms popped the core is full at (`coreFull`, of the level's own count), the wave-clear points the wave-clears part is
 * full at (`clearFull`, of the 35 the five waves can pay; Normal 19) and the golden atoms the golden part is full at
 * (`goldFull`, of 5; Normal 2). burstRev 13 keeps BURST_LEVELS exactly.
 */
export interface BurstLvSmall extends BurstLv {
  waves: readonly (readonly number[])[];
  coreFull: number;
  clearFull: number;
  goldFull: number;
}
/** Tempo (beatRev 12): the hit windows (Perfect, Good, OK, ticks either side), the notes' fall time on screen (ticks
 * from the top of the lane to the hit line; Normal's 90) and the chart's busyness: each section's off-beat (eighth) and
 * chord shares as a per cent of Normal's (the chart is built from the seed with the scaled plan).
 *
 * beatRev 13 (D5's ladder, 23 Nov 2026) adds the lanes and the level's own full lines (BeatLv13); a beatRev 12 level's
 * row has none of them, so it plays, replays and scores exactly as before. */
export interface BeatLv {
  perfect: number;
  good: number;
  ok: number;
  fall: number;
  eighthPct: number;
  chordPct: number;
  /** beatRev 13 only: the lanes for the whole song (Normal: four, then five from 40 s). */
  lanes?: number;
  /** beatRev 13 only: the accuracy (per mille of the chart) the Accuracy part is full at (Normal 1,000: every note Perfect). */
  accFull?: number;
  /** beatRev 13 only: the fevers the Fever part is full at (Normal 4). */
  feversFull?: number;
  /** beatRev 13 only: golden notes full at this many in every nine the chart deals (Normal 5). */
  goldNinths?: number;
  /** beatRev 13 only: the Perfect streak full at this share of the song's notes, per cent (Normal 70). */
  streakPct?: number;
}
/** Tempo's beatRev 13 levels: every field set. */
export type BeatLv13 = Required<BeatLv>;
/** Meteor (snakeRev 15 and 16): lives (crashes forgiven = lives − 1; Normal 2), the step speed (ticks a square at the start
 * and the fastest; Normal 9 and 4, one tick faster every few stars, so it speeds up through the run) and whether the
 * edges are walls (1) instead of wrapping (0, Normal), and the core stars the stars part is full at (Normal's 36). */
export interface SnakeLv {
  lives: number;
  stepStart: number;
  stepMin: number;
  walls: number;
  fullAt: number;
}
/**
 * Meteor (snakeRev 16, D5's ladder, 23 Nov 2026; docs/arcade-standard/snake.md "Levels (D5, 23 Nov 2026)"): snakeRev 15's
 * settings, then the lever, rocks on the field: how many lie on the field from the first tick (`rocksAtStart`), the timed
 * rocks after them (one every `rockEvery` s from `rockFrom` s, falling whatever the comet's length; 0: none), the most
 * rocks a run holds (`rockMax`, the shower's apart) and the meteor shower (1 on, 0 off). Then the level's scoring lines:
 * the gold stars' part is full at `goldPct` % of all the gold stars' worth, combos at `comboFull` combo stars, lane rides
 * at `laneFull` rides, warp stars at `warpFull` points (Normal's lines: snake.ts SNAKE_V16_LINES).
 */
export interface SnakeLv16 extends SnakeLv {
  rocksAtStart: number;
  rockEvery: number;
  rockFrom: number;
  rockMax: number;
  shower: number;
  goldPct: number;
  comboFull: number;
  laneFull: number;
  warpFull: number;
}
/** Spacewalk (crossRev 13): the traffic's density per crossing (twelfths of crossRev 9's, building through the run; the
 * last entry holds on; Normal's CROSS_V13_DENSITY_12), lives (Normal 3), the cost of a hit before the last (Normal 15)
 * and the rows-and-crossings figure the core is full at (Normal 76). */
export interface CrossLv {
  density: readonly number[];
  lives: number;
  hitCost: number;
  fullAt: number;
}
/** Pinball: balls (Normal 3), the ball save's seconds after each launch (0: none, Normal), gravity (per cent of Normal), the
 * multiball's seconds (Normal 20) and the table points the core is full at (pinRev 8's Normal 61,000; pinRev 9's 56,000).
 * pinRev 9 (D5's ladder, 23 Nov 2026) adds the optional fields below (absent on pinRev 8's table, which plays as it always
 * did). */
export interface PinballLv {
  balls: number;
  saveS: number;
  gravityPct: number;
  multiS: number;
  fullAt: number;
  /** pinRev 9: the flippers' length, px (Normal 56: about 27 px of drain between their tips at rest). */
  flipLen?: number;
  /** pinRev 9's lines at this level: points a jackpot and a ramp combo (up to each part's 15; Normal 8 and 8). */
  jackpotEach?: number;
  comboEach?: number;
}
/** Blockzone (blockfallRev 2): gravity (per cent of Normal's fall time a row: higher is slower), the lock delay (ticks)
 * and the previews shown. */
export interface BlockfallLv {
  gravityPct: number;
  lockDelay: number;
  previews: number;
  /** The lines the core is full at (Normal's 51). */
  fullAt: number;
  /** blockfallRev 3 only: the low stack's rows for all of its points and from which it pays nothing (Normal 4 and 10). */
  lowFull?: number;
  lowZero?: number;
}
/** Hover (hoverRev 11): the starting shield (1: the first crash is forgiven, Normal), the gaps' height (per cent of the
 * course's own, widened only, so every proved course stays passable) and the scroll's pace (per cent of Normal's, which
 * still speeds up barrier by barrier through the run). */
export interface HoverLv {
  shield: number;
  gapPct: number;
  scrollPct: number;
}

type Table<S> = Readonly<Record<Exclude<Level, "normal">, S>>;

/** Breaker's levels on brkRev 13 (D5's ladder, 23 Nov 2026; docs/arcade-standard/breaker.md "Levels (D5, 23 Nov 2026)"):
 * the lever is the wall's rows, the paddle carrying the rest. */
export const BREAKER_LEVELS: Table<BreakerLv> = {
  easy: { speedPct: 100, paddle: 112, rows: 6, cap2: 1, toughRows: 0, oneHit: 1, slideRows: 0, lives: 0, coreShort: 8, goldEach: 15, speedFullS: 90 },
  hard: { speedPct: 100, paddle: 44, rows: 11, cap2: 1, toughRows: 0, oneHit: 1, slideRows: 2, slideFromS: 1, lives: 2, coreShort: 2, goldEach: 15, speedFullS: 80 },
  expert: { speedPct: 110, paddle: 36, rows: 12, cap2: 1, toughRows: 0, oneHit: 1, slideRows: 4, slideFromS: 1, lives: 2, coreShort: 2, goldEach: 15, speedFullS: 80 },
};
/** A level of Breaker's brkRev 16 (22 Dec 2026; docs/arcade-standard/breaker.md "brkRev 16"). */
export interface Breaker16Lv {
  /** The wall: rows of nine, how many of the bricks take two, three and four (gold) hits; the rest take one. */
  rows: number;
  reinforced: number;
  heavy: number;
  gold: number;
  /** The way in: columns left open through the lower half, and whether the heavy bricks stand in the lower half. */
  lanes: number;
  low: number;
  slideRows: number;
  lives: number;
  paddle: number;
  /** The ball's start and top speed, per cent of Normal's. */
  speedPct: number;
  /** brkRev 17 only: the ticks the paddle stands still to charge a return (absent: brkRev 16's 21), and the share of the
   * wall's hits, per cent, that charged balls must take to fill their part. */
  settle?: number;
  ridePct?: number;
  /** brkRev 18 only: the last launch comes with this many bricks left or fewer, after this many ticks without a break
   * (absent: brkRev 17's three bricks and five seconds). */
  last?: number;
  wait?: number;
}
/** Every value Trial. */
export const BREAKER16_LEVELS: Readonly<Record<Level, Breaker16Lv>> = {
  easy: { rows: 7, reinforced: 8, heavy: 2, gold: 1, lanes: 2, low: 0, slideRows: 0, lives: 5, paddle: 100, speedPct: 88 },
  normal: { rows: 9, reinforced: 14, heavy: 5, gold: 2, lanes: 1, low: 0, slideRows: 1, lives: 4, paddle: 88, speedPct: 100 },
  hard: { rows: 11, reinforced: 20, heavy: 8, gold: 3, lanes: 1, low: 0, slideRows: 2, lives: 3, paddle: 78, speedPct: 110 },
  expert: { rows: 13, reinforced: 26, heavy: 12, gold: 4, lanes: 0, low: 1, slideRows: 3, lives: 2, paddle: 70, speedPct: 120 },
};
/** Breaker's levels on brkRev 17 (26 Dec 2026; docs/arcade-standard/breaker.md "brkRev 17"): brkRev 16's walls, balls and
 * paddles. The stand that charges a return is longer, and shorter where the ball comes down quicker. */
export const BREAKER17_LEVELS: Readonly<Record<Level, Breaker16Lv & Required<Pick<Breaker16Lv, "settle" | "ridePct">>>> = {
  easy: { ...BREAKER16_LEVELS.easy, settle: 36, ridePct: 50 },
  normal: { ...BREAKER16_LEVELS.normal, settle: 36, ridePct: 50 },
  hard: { ...BREAKER16_LEVELS.hard, settle: 28, ridePct: 45 },
  expert: { ...BREAKER16_LEVELS.expert, settle: 22, ridePct: 40 },
};
/** Breaker's levels on brkRev 18 (2 Jan 2027; docs/arcade-standard/breaker.md "brkRev 18"): walls a strong player can clear in
 * time, with the last launch sooner, and more of the wall by charged balls. */
export const BREAKER18_LEVELS: Readonly<Record<Level, Breaker16Lv & Required<Pick<Breaker16Lv, "settle" | "ridePct" | "last" | "wait">>>> = {
  easy: { ...BREAKER17_LEVELS.easy, ridePct: 78, last: 4, wait: 120 },
  normal: { ...BREAKER17_LEVELS.normal, reinforced: 12, heavy: 4, ridePct: 52, last: 6, wait: 60 },
  hard: { ...BREAKER17_LEVELS.hard, rows: 10, reinforced: 16, heavy: 6, gold: 3, ridePct: 68, last: 8, wait: 45 },
  expert: { ...BREAKER17_LEVELS.expert, rows: 10, reinforced: 18, heavy: 9, gold: 4, ridePct: 76, last: 10, wait: 45 },
};
/** Breaker's levels on brkRev 12 (stage 3 of the Retro overhaul, 16 Nov 2026): the rounds dealt before brkRev 13 replay
 * on this table exactly (breakerGameFor reads it for brkRev 12). */
export const BREAKER_LEVELS_V12: Table<BreakerLv> = {
  easy: { speedPct: 108, paddle: 100, rows: 9, cap2: 1, toughRows: 0 },
  hard: { speedPct: 104, paddle: 76, rows: 9, cap2: 0, toughRows: 4 },
  expert: { speedPct: 108, paddle: 68, rows: 9, cap2: 0, toughRows: 9 },
};
/** Rally's levels on rallyRev 13 (the Retro overhaul, stage 3): the table its stored level rounds replay on. */
export const RALLY_LEVELS: Table<RallyLv> = {
  easy: { lives: 3, fullAt: 20, paddleStart: 140, paddleMin: 60, capPct: 86, bumper1S: 45, bumper2S: 60 },
  hard: { lives: 2, fullAt: 26, paddleStart: 104, paddleMin: 36, capPct: 115, bumper1S: 20, bumper2S: 35 },
  expert: { lives: 1, fullAt: 29, paddleStart: 96, paddleMin: 32, capPct: 125, bumper1S: 10, bumper2S: 25 },
};
/** Rally's levels on rallyRev 14 (D5's ladder): the table rooms and practice deal. */
export const RALLY_LEVELS_V14: Table<RallyLv14> = {
  easy: { lives: 4, fullAt: 20, paddleStart: 168, paddleMin: 84, capPct: 86, bumper1S: 99, bumper2S: 99, padsFull: 6, targetsFull: 3, spinFull: 3 },
  hard: { lives: 2, fullAt: 15, paddleStart: 72, paddleMin: 28, capPct: 115, bumper1S: 0, bumper2S: 0, padsFull: 5, targetsFull: 3, spinFull: 2 },
  expert: { lives: 1, fullAt: 16, paddleStart: 48, paddleMin: 24, capPct: 125, bumper1S: 0, bumper2S: 0, padsFull: 4, targetsFull: 3, spinFull: 3 },
};
export const WAVEFRONT_LEVELS: Table<WavefrontLv> = {
  easy: { lives: 4, boltPct: 80, bossPct: 80, killS: 24 },
  hard: { lives: 3, boltPct: 120, bossPct: 130, killS: 16 },
  expert: { lives: 2, boltPct: 140, bossPct: 160, killS: 16 },
};
/** Wavefront wavRev 16 at Easy, Hard and Expert (the sim reads it from the run's state; the registry mirrors it). */
export const WAVEFRONT_LEVELS_WIDE: Table<WavefrontLvWide> = {
  easy: { lives: 4, boltPct: 80, bossPct: 80, killS: 24, volley: 1, upFrom: 0, upOdds: 1, maxRed: 4, diveFrom: 0, diveTwoFrom: 0, saucersFull: 3, weakFull: 4 },
  hard: { lives: 3, boltPct: 100, bossPct: 100, killS: 20, volley: 2, upFrom: 3, upOdds: 1, maxRed: 14, diveFrom: 2, diveTwoFrom: 3, saucersFull: 4, weakFull: 5 },
  expert: { lives: 2, boltPct: 100, bossPct: 100, killS: 20, volley: 3, upFrom: 3, upOdds: 1, maxRed: 18, diveFrom: 1, diveTwoFrom: 2, saucersFull: 4, weakFull: 4 },
};
export const BURST_LEVELS: Table<BurstLv> = {
  easy: { lives: 4, sizePct: 125, quickPct: 150, freeWhiffs: 40 },
  hard: { lives: 3, sizePct: 100, quickPct: 75, freeWhiffs: 12 },
  expert: { lives: 2, sizePct: 100, quickPct: 60, freeWhiffs: 8 },
};
/** Fission burstRev 14 at Easy, Hard and Expert (the sim reads it from the run's state; the registry mirrors it). */
export const BURST_LEVELS_SMALL: Table<BurstLvSmall> = {
  // S; M; M; M S; L: 42 atoms.
  easy: { lives: 4, sizePct: 125, quickPct: 150, freeWhiffs: 60, waves: [[2], [1], [1], [1, 2], [0]], coreFull: 42, clearFull: 19, goldFull: 2 },
  // M M; L; L M; L M; L L: 103 atoms.
  hard: { lives: 3, sizePct: 100, quickPct: 100, freeWhiffs: 20, waves: [[1, 1], [0], [0, 1], [0, 1], [0, 0]], coreFull: 98, clearFull: 19, goldFull: 2 },
  // M M M; L M; L M; L L; L L: 125 atoms, three bouncing from the first second.
  expert: { lives: 2, sizePct: 100, quickPct: 100, freeWhiffs: 20, waves: [[1, 1, 1], [0, 1], [0, 1], [0, 0], [0, 0]], coreFull: 105, clearFull: 17, goldFull: 2 },
};
/** Tempo's beatRev 12 levels (the Retro overhaul, stage 3): stored beatRev 12 level rounds replay on this table. */
export const BEAT_LEVELS: Table<BeatLv> = {
  easy: { perfect: 5, good: 10, ok: 16, fall: 110, eighthPct: 100, chordPct: 100 },
  hard: { perfect: 3, good: 6, ok: 11, fall: 75, eighthPct: 170, chordPct: 160 },
  expert: { perfect: 2, good: 5, ok: 10, fall: 60, eighthPct: 240, chordPct: 220 },
};
/**
 * Tempo's beatRev 13 levels (D5's ladder, 23 Nov 2026; docs/arcade-standard/beat.md "Levels (D5, 23 Nov 2026)"): the
 * lever is the lanes, three for the whole song on Easy, five from the first note on Hard and six on Expert (Normal: four,
 * a fifth from 40 s); the windows, fall time and chart shares as the spec; each level's own full lines (the ladder rule,
 * Joe 23 Nov 2026: each feature full at about what the realistic elite takes on three runs in four at that level; the
 * accuracy line moved only where that alone left the elite too few runs at 200), against Normal's accuracy 1,000, 4
 * fevers, 5 golden notes in 9 and a streak of 70 % of the notes.
 */
export const BEAT_LEVELS_V13: Table<BeatLv13> = {
  easy: { lanes: 3, perfect: 5, good: 10, ok: 16, fall: 110, eighthPct: 50, chordPct: 50, accFull: 990, feversFull: 3, goldNinths: 4, streakPct: 75 },
  hard: { lanes: 5, perfect: 3, good: 6, ok: 11, fall: 75, eighthPct: 170, chordPct: 160, accFull: 995, feversFull: 4, goldNinths: 5, streakPct: 60 },
  expert: { lanes: 6, perfect: 3, good: 6, ok: 11, fall: 60, eighthPct: 240, chordPct: 220, accFull: 992, feversFull: 4, goldNinths: 5, streakPct: 45 },
};
/** Meteor's levels on snakeRev 15 (the Retro overhaul, stage 3): the table its stored level rounds replay on. */
export const SNAKE_LEVELS: Table<SnakeLv> = {
  easy: { lives: 3, stepStart: 9, stepMin: 5, walls: 0, fullAt: 27 },
  hard: { lives: 2, stepStart: 8, stepMin: 4, walls: 1, fullAt: 50 },
  expert: { lives: 1, stepStart: 8, stepMin: 3, walls: 1, fullAt: 48 },
};
/** Meteor's levels on snakeRev 16 (D5's ladder): the table rooms and practice deal. */
export const SNAKE_LEVELS_V16: Table<SnakeLv16> = {
  easy: { lives: 3, stepStart: 9, stepMin: 5, walls: 0, fullAt: 20, rocksAtStart: 0, rockEvery: 0, rockFrom: 0, rockMax: 0, shower: 0, goldPct: 40, comboFull: 8, laneFull: 4, warpFull: 8 },
  hard: { lives: 2, stepStart: 9, stepMin: 4, walls: 1, fullAt: 36, rocksAtStart: 8, rockEvery: 3, rockFrom: 10, rockMax: 20, shower: 1, goldPct: 61, comboFull: 12, laneFull: 5, warpFull: 10 },
  expert: { lives: 1, stepStart: 7, stepMin: 3, walls: 1, fullAt: 36, rocksAtStart: 16, rockEvery: 2, rockFrom: 5, rockMax: 32, shower: 1, goldPct: 67, comboFull: 15, laneFull: 7, warpFull: 10 },
};
export const CROSS_LEVELS: Table<CrossLv> = {
  easy: { density: [5, 6, 6, 7, 7, 8, 8, 9, 9, 10], lives: 4, hitCost: 10, fullAt: 70 },
  hard: { density: [8, 10, 12, 13, 14, 15, 15, 15, 15, 15], lives: 3, hitCost: 15, fullAt: 76 },
  expert: { density: [10, 12, 14, 15, 16, 17, 18, 18, 18, 18], lives: 2, hitCost: 20, fullAt: 80 },
};
/**
 * Spacewalk (crossRev 14, D5, 23 Nov 2026; docs/arcade-standard/cross.md "Levels (D5, 23 Nov 2026)"): the lever is the
 * traffic from the first crossing. `density` is each crossing's traffic in twelfths of crossRev 9's (the last entry holds
 * on), dealt at exactly that density: rooms deal a level only on seeds where every crossing is proved passable at it and
 * a proof run scores 200 (crossLevelDeals.server.ts), so nothing is thinned. Lives, the cost of a hit before the last and
 * the rows-and-crossings figure the core is full at as on crossRev 13's table, and the level's own full lines for the two
 * features: the no-stop crossings in a row after the first that fill the streak's 40 (`streakAt`; Normal 4) and the
 * close calls that fill their 10 (`closeAt`; Normal 10). crossRev 13's table above stays as it is, so the levels rounds
 * stored on it replay exactly. Normal stays crossRev 13.
 */
export interface CrossLvV14 extends CrossLv {
  streakAt: number;
  closeAt: number;
}
export const CROSS_LEVELS_V14: Table<CrossLvV14> = {
  easy: { density: [3, 4, 5, 6, 7, 8, 8, 8, 8, 8], lives: 4, hitCost: 10, fullAt: 70, streakAt: 4, closeAt: 10 },
  hard: { density: [10, 11, 12, 13, 14, 14, 14, 14, 14, 14], lives: 3, hitCost: 15, fullAt: 76, streakAt: 3, closeAt: 16 },
  expert: { density: [12, 12, 13, 14, 15, 15, 15, 15, 15, 15], lives: 2, hitCost: 20, fullAt: 72, streakAt: 2, closeAt: 8 },
};
/** Pinball's levels on pinRev 9 (D5's ladder, 23 Nov 2026; docs/arcade-standard/pinball.md "Levels (D5, 23 Nov 2026)"):
 * the lever is the flippers' length (and so the drain between them). */
export const PINBALL_LEVELS: Table<PinballLv> = {
  easy: { balls: 4, saveS: 10, gravityPct: 100, multiS: 20, fullAt: 44_000, flipLen: 62, jackpotEach: 15, comboEach: 15 },
  hard: { balls: 3, saveS: 0, gravityPct: 110, multiS: 20, fullAt: 56_000, flipLen: 52, jackpotEach: 15, comboEach: 15 },
  expert: { balls: 2, saveS: 0, gravityPct: 115, multiS: 20, fullAt: 56_000, flipLen: 50, jackpotEach: 15, comboEach: 15 },
};
/** Pinball's levels on pinRev 8 (stage 3 of the Retro overhaul, 16 Nov 2026): the rounds dealt before pinRev 9 replay on
 * this table exactly (pinball8For reads it). */
export const PINBALL_LEVELS_V8: Table<PinballLv> = {
  easy: { balls: 4, saveS: 10, gravityPct: 85, multiS: 25, fullAt: 50_000 },
  hard: { balls: 3, saveS: 0, gravityPct: 110, multiS: 18, fullAt: 61_000 },
  expert: { balls: 2, saveS: 0, gravityPct: 120, multiS: 15, fullAt: 66_000 },
};
/** Blockzone's blockfallRev 2 levels (the Retro overhaul, stage 3): stored blockfallRev 2 level rounds replay on this table. */
export const BLOCKFALL_LEVELS: Table<BlockfallLv> = {
  easy: { gravityPct: 125, lockDelay: 40, previews: 3, fullAt: 40 },
  hard: { gravityPct: 80, lockDelay: 24, previews: 2, fullAt: 57 },
  expert: { gravityPct: 60, lockDelay: 18, previews: 1, fullAt: 62 },
};
/**
 * Blockzone's blockfallRev 3 levels (D5's ladder, 23 Nov 2026; docs/arcade-standard/blockfall.md "Levels (D5, 23 Nov
 * 2026)"), dealt at Easy, Hard and Expert only (Normal stays blockfallRev 2). The lever is how fast the pieces fall:
 * Easy a row every 72 ticks quickening to 36 (150 % of Normal's fall time), Hard every 12 quickening to 6 (25 %),
 * Expert every 7 quickening to 4 (15 %); the lock delay, the previews and the lines the core is full at with it. Easy's
 * low stack is full in the bottom 10 rows (nothing from row 16; Normal's 4 and 10), about what the realistic elite
 * keeps on three runs in four there, so Easy welcomes and its 200 comes more often than Normal's; Expert's in the
 * bottom 5 (nothing from row 11), so its 200, the rarest, still comes on a fifth of the realistic elite's runs.
 */
export const BLOCKFALL_LEVELS_V3: Table<BlockfallLv> = {
  easy: { gravityPct: 150, lockDelay: 45, previews: 5, fullAt: 15, lowFull: 10, lowZero: 16 },
  hard: { gravityPct: 25, lockDelay: 15, previews: 2, fullAt: 51 },
  expert: { gravityPct: 15, lockDelay: 12, previews: 1, fullAt: 51, lowFull: 5, lowZero: 11 },
};
/** A level of Blockzone's blockfallRev 6 (22 Dec 2026; docs/arcade-standard/blockfall.md "blockfallRev 6"). */
export interface Blockzone6Lv {
  /** Ticks a row as a share of BF_ZONE_GRAVITY (higher is slower). */
  gravityPct: number;
  /** Ticks a resting piece waits before it locks. */
  lockDelay: number;
  previews: number;
  /** The starting board: the lowest and highest column (0 and 0: empty), the covered gaps, the most squares in a row. */
  startMin: number;
  startMax: number;
  startGaps: number;
  startRowMax: number;
  /** blockfallRev 7: the row points that make 200, and 1 where the two stepped shapes come as a square and a bar. */
  full?: number;
  plain?: 1;
  /** blockfallRev 7: the level's own ticks a row, a step every 15 s (`gravityPct` is then only its first step against Normal's old 48). */
  fall?: readonly number[];
}
/** Every value Trial: how fast the pieces fall, the lock wait and the board to dig out of. Three previews at every level. */
export const BLOCKFALL6_LEVELS: Readonly<Record<Level, Blockzone6Lv>> = {
  easy: { gravityPct: 150, lockDelay: 45, previews: 3, startMin: 0, startMax: 0, startGaps: 0, startRowMax: 0 },
  normal: { gravityPct: 100, lockDelay: 30, previews: 3, startMin: 0, startMax: 0, startGaps: 0, startRowMax: 0 },
  hard: { gravityPct: 60, lockDelay: 24, previews: 3, startMin: 0, startMax: 4, startGaps: 0, startRowMax: 5 },
  expert: { gravityPct: 35, lockDelay: 18, previews: 3, startMin: 0, startMax: 7, startGaps: 3, startRowMax: 5 },
};
/**
 * blockfallRev 7 (2 Jan 2027, the difficulty pass): the same levers. Hard and Expert quicken until a good player has to
 * place a piece before it lands by itself; every run starts calm and is at full pace for its last 15 seconds.
 */
export const BLOCKFALL7_LEVELS: Readonly<Record<Level, Blockzone6Lv>> = {
  easy: { gravityPct: 150, lockDelay: 45, previews: 3, startMin: 0, startMax: 0, startGaps: 0, startRowMax: 0, full: 108, plain: 1, fall: [72, 64, 56, 48, 42, 36] },
  normal: { gravityPct: 117, lockDelay: 30, previews: 3, startMin: 0, startMax: 0, startGaps: 0, startRowMax: 0, full: 112, fall: [56, 48, 40, 33, 27, 22] },
  hard: { gravityPct: 83, lockDelay: 24, previews: 3, startMin: 0, startMax: 2, startGaps: 0, startRowMax: 5, full: 125, fall: [40, 30, 22, 15, 10, 6] },
  expert: { gravityPct: 71, lockDelay: 20, previews: 3, startMin: 0, startMax: 5, startGaps: 3, startRowMax: 5, full: 140, fall: [34, 24, 16, 10, 6, 4] },
};
export const HOVER_LEVELS: Table<HoverLv> = {
  easy: { shield: 1, gapPct: 115, scrollPct: 100 },
  hard: { shield: 0, gapPct: 100, scrollPct: 106 },
  expert: { shield: 0, gapPct: 100, scrollPct: 112 },
};
/**
 * Hover (hoverRev 12, D5, 23 Nov 2026; docs/arcade-standard/hover.md "Levels (D5, 23 Nov 2026)"): the gap ladder. The
 * lever is the height of the barrier gaps: `gapPct` scales every gap about its centre (up on Easy, down on Hard and
 * Expert; the tight gates keep their 80 px), `shield` is how many shields the run starts with (each forgives one crash;
 * Normal 1), `slide` 1 lets the sliding gaps slide as on Normal (0: every gap is still), and the scroll is Normal's
 * (`scrollPct` 100) at every level. The parts' full lines are the level's own: the core is full at `coreAt` barriers,
 * the star chains at `chainsAt` of their 30 points, the gold stars at `goldAt`, the tight gates at `tightAt` and the
 * centre line at `centreAt` per mille of its credit (every gate flown dead centre is 1,000). hoverRev 11's table above
 * stays as it is, so the levels rounds stored on it replay exactly.
 */
export interface HoverLvV12 extends HoverLv {
  slide: number;
  coreAt: number;
  chainsAt: number;
  goldAt: number;
  tightAt: number;
  centreAt: number;
}
export const HOVER_LEVELS_V12: Table<HoverLvV12> = {
  easy: { shield: 3, gapPct: 127, scrollPct: 100, slide: 0, coreAt: 42, chainsAt: 18, goldAt: 2, tightAt: 4, centreAt: 300 },
  hard: { shield: 1, gapPct: 75, scrollPct: 100, slide: 1, coreAt: 28, chainsAt: 18, goldAt: 3, tightAt: 3, centreAt: 300 },
  expert: { shield: 0, gapPct: 70, scrollPct: 100, slide: 1, coreAt: 20, chainsAt: 12, goldAt: 3, tightAt: 3, centreAt: 400 },
};

/** Hover on hoverRev 16 (22 Dec 2026, the flight race; docs/arcade-standard/hover.md "hoverRev 16"): Trial numbers, Normal's
 * included, read by hoverRace.ts. */
export interface HoverRaceLevel {
  /** Shields at the start. */
  shields: number;
  /** A barrier's opening and a fork's narrow lane (px). */
  gap: number;
  narrow: number;
  /** Level flight's tolerance: the vertical speed allowed either way (1/256 px a tick). */
  level: number;
  /** How far one opening can sit from the last (px). */
  swing: number;
  /** A current's pull (1/256 px a tick, each tick; gravity is 90). */
  current: number;
}
export const HOVER_RACE_LEVELS: Readonly<Record<Level, HoverRaceLevel>> = {
  easy: { shields: 3, gap: 236, narrow: 140, level: 960, swing: 140, current: 30 },
  normal: { shields: 2, gap: 208, narrow: 128, level: 800, swing: 170, current: 40 },
  hard: { shields: 1, gap: 184, narrow: 118, level: 660, swing: 200, current: 50 },
  expert: { shields: 0, gap: 164, narrow: 110, level: 560, swing: 230, current: 60 },
};

/** Hover on hoverRev 17 (31 Dec 2026, the race Joe agreed; docs/arcade-standard/hover.md "hoverRev 17"): Trial numbers, Normal's
 * included, read by hoverSkim.ts and hoverSkimCourse.ts. */
export interface HoverSkimLevel {
  /** The speed it settles to half way up, with no momentum (px a second). */
  base: number;
  /** The course, start to line (px). */
  len: number;
  /** A gate's opening, and a tunnel's height (px). */
  open: number;
  tunnel: number;
  /** How far heights change from one gate or ledge to the next (per cent of Normal's). */
  swing: number;
  /** How much is packed into the narrow ways, 0 to 3. */
  blocks: number;
  /** hoverRev 18: how long everything is, and how far apart, for its pace (per cent of hoverRev 17's, absent there). */
  pack?: number;
  /** hoverRev 18: how far behind the course's best run a finish still pays all of the time part (seconds; absent: none). */
  grace?: number;
}
export const HOVER_SKIM_LEVELS: Readonly<Record<Level, HoverSkimLevel>> = {
  easy: { base: 178, len: 20_000, open: 240, tunnel: 176, swing: 75, blocks: 0 },
  normal: { base: 182, len: 20_000, open: 200, tunnel: 148, swing: 100, blocks: 1 },
  hard: { base: 193, len: 20_000, open: 172, tunnel: 128, swing: 112, blocks: 2 },
  expert: { base: 208, len: 21_800, open: 150, tunnel: 112, swing: 125, blocks: 3 },
};
/** Hover on hoverRev 18 (2 Jan 2027, the levels made real; docs/arcade-standard/hover.md "hoverRev 18"): the same race. */
export const HOVER_SKIM_LEVELS_V18: Readonly<Record<Level, HoverSkimLevel>> = {
  easy: { base: 178, len: 18_000, open: 250, tunnel: 180, swing: 70, blocks: 0, pack: 105, grace: 8 },
  normal: { base: 182, len: 20_600, open: 200, tunnel: 148, swing: 100, blocks: 1, pack: 100, grace: 5 },
  hard: { base: 187, len: 22_100, open: 186, tunnel: 138, swing: 108, blocks: 2, pack: 99, grace: 3 },
  expert: { base: 200, len: 25_000, open: 166, tunnel: 124, swing: 118, blocks: 3, pack: 98, grace: 2 },
};

/** Every Retro game's table, by game id. */
export const RETRO_LEVEL_TABLES = {
  breaker: BREAKER_LEVELS,
  // rallyRev 14 (D5's ladder): the table dealt today; rallyRev 13's rounds replay on RALLY_LEVELS (rally.ts reads it).
  rally: RALLY_LEVELS_V14,
  wavefront: WAVEFRONT_LEVELS,
  burst: BURST_LEVELS,
  beat: BEAT_LEVELS_V13,
  // snakeRev 16 (D5's ladder): the table dealt today; snakeRev 15's rounds replay on SNAKE_LEVELS (snake.ts reads it).
  snake: SNAKE_LEVELS_V16,
  cross: CROSS_LEVELS,
  pinball: PINBALL_LEVELS,
  blockfall: BLOCKFALL_LEVELS_V3,
  hover: HOVER_LEVELS,
} as const;
export type RetroLevelGame = keyof typeof RETRO_LEVEL_TABLES;

/** A Retro game's settings at a level, or null at Normal (and for anything unknown). */
export function retroLevelSettings<G extends RetroLevelGame>(game: G, level: Level | null | undefined): (typeof RETRO_LEVEL_TABLES)[G]["easy"] | null {
  if (!level || level === "normal") return null;
  return (RETRO_LEVEL_TABLES[game] as Table<unknown>)[level] as (typeof RETRO_LEVEL_TABLES)[G]["easy"];
}

/**
 * A game played at a level: its init puts the level's settings on the state as `lv` (and lets `apply` set anything the
 * first tick needs, such as the lives); at Normal the game itself, untouched.
 */
export function withRetroLevel<S extends object, L, G extends { init: (seed: number) => S }>(
  game: G,
  lv: L | null,
  apply?: (state: S, lv: L) => S,
): G {
  if (!lv) return game;
  return {
    ...game,
    init: (seed: number) => {
      const base = { ...game.init(seed), lv } as S;
      return apply ? apply(base, lv) : base;
    },
  };
}
