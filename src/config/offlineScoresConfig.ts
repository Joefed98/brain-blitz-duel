import type { PuzzleType } from "@/lib/duel/types";

/**
 * Offline practice shows the player's own result at once (24 Dec 2026; docs/offline-practice.md "The phone's own
 * score"). OFF. While off nothing changes: an offline puzzle says "Score pending", and the marking code is not even in
 * the build (src/lib/offline/phoneGradePlugin.ts writes an empty module).
 *
 * To turn it on for everyone: set OFFLINE_SCORES to true and deploy. OFFLINE_SCORED_TYPES is the games it covers; each
 * one is there because offline-practice-check proves the phone's result equals the server's stored one.
 */
const OFFLINE_SCORES: boolean = false;

/** Set by vite.config.ts for a check's build (JOULZ_OFFLINE_SCORES=1); absent under bun. */
declare const __JOULZ_OFFLINE_SCORES__: boolean | undefined;

export const OFFLINE_SCORES_ON: boolean = OFFLINE_SCORES || (typeof __JOULZ_OFFLINE_SCORES__ !== "undefined" && __JOULZ_OFFLINE_SCORES__ === true);

/** Games whose whole deal is on the phone already (nothing sealed): the full result, answer screen included. */
export const OPEN_DEAL_TYPES: ReadonlySet<PuzzleType> = new Set<PuzzleType>([
  // Arcade, cards, board and sports. Left with their games on 31 Dec 2026, to add back when one returns: rummy, touchdown, swallow, bintoss, freekick, homerun, alleyroll, stampede, bringdown, reactor.
  "hover", "swerve", "skyline", "bullseye", "matchup", "breaker", "pinball", "minesweeper", "mahjong",
  "racing", "freecell", "tripeaks", "fivehands", "minigolf", "pool", "curling", "blockfall",
  "puckrush", "vertigo", "pastlives", "sender", "outpost", "rally", "bubble", "beat", "snake", "cross",
  "ricochet", "whack", "wavefront", "bastion", "flip", "inkbridge", "burst", "orbit", "swing", "tilt", "tendrop",
  "clayshoot", "downhill", "slipstream", "goldrush", "nightshift", "storm", "chargebank", "circuit", "landing",
  "divide", "fragile", "onematch", "tightfit", "onebolt", "hitme", "flail", "allrounder",
  // Puzzles with nothing hidden.
  "numhunt", "chain", "pairmatch", "commonground", "cups", "snap", "trio", "sprint", "blowfirst",
]);

/**
 * Puzzles with a sealed part the marking never asks for: the round's score, finish and performance box show at once, and
 * the answer screen waits for the server (the solution is not on the phone). If a round's marking does ask for it
 * (phoneGrade.ts watches), that round stays "Score pending". The other 23 sealed puzzles always need theirs, so they are
 * not here and are as before (docs/offline-practice.md).
 */
export const SEALED_DEAL_TYPES: ReadonlySet<PuzzleType> = new Set<PuzzleType>([
  "balance", "target", "pipes", "laser", "tower", "tubes", "flood", "rings", "balltrack", "roundtrip", "blueprint", "untangle",
]);

export const OFFLINE_SCORED_TYPES: ReadonlySet<PuzzleType> = new Set<PuzzleType>([...OPEN_DEAL_TYPES, ...SEALED_DEAL_TYPES]);

/** Whether the phone shows its own result for a game played offline. */
export const phoneScores = (type: PuzzleType): boolean => OFFLINE_SCORES_ON && OFFLINE_SCORED_TYPES.has(type);
