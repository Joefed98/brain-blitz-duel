/**
 * Snap's four levels (snapRev 2, 22 Dec 2026, docs/gameplay/games/snap.md): plain data, one row a level, listed in
 * GAME_LEVELS. Every figure is a trial value for Joe's tuning. The deal copies what the replay needs (each block's rule,
 * every flip and gap) into the stored puzzle, so a later change here never changes a stored run.
 */
import { levelPace2Live, levelPaceLive } from "./levelPace";


export interface SnapBlock {
  /** 0 number, 1 colour, 2 two cards that make ten. */
  rule: 0 | 1 | 2;
  cards: number;
  matches: number;
  /** Look-alikes that must not be tapped, and how many of them would have matched under the rule just left. */
  decoys: number;
  oldRule: number;
}

export interface SnapLevel {
  blocks: readonly SnapBlock[];
  /** How long a card stays before the next, first card to last, falling evenly (ms). */
  gapStartMs: number;
  gapEndMs: number;
  /** The pause that shows a new rule before its first card (ms). */
  pauseMs: number;
  /** Matches bunch up and thin out: at least two in a row and at least one long wait in every block. */
  irregular?: boolean;
}

/** After a rule change, a look-alike of the old rule comes by this card of the block (0 is the block's first card)… */
export const SNAP_OLD_RULE_BY = 4;
/** …and the block's first match by this one, never a match of the old rule as well. */
export const SNAP_FIRST_MATCH_BY = 7;
/** Hard: the long wait, in cards from one match to the next. */
export const SNAP_LONG_WAIT = 5;

const block = (rule: 0 | 1 | 2, cards: number, matches: number, decoys: number, oldRule: number): SnapBlock => ({ rule, cards, matches, decoys, oldRule });

export const SNAP_LEVELS = {
  // Two rules, slower flips and long pauses: 40 cards, 14 matches.
  easy: { blocks: [block(0, 20, 7, 4, 0), block(1, 20, 7, 4, 2)], gapStartMs: 1_700, gapEndMs: 1_000, pauseMs: 2_200 },
  // Three rules, seven matches and five look-alikes each: 60 cards, 21 matches.
  normal: { blocks: [block(0, 20, 7, 5, 0), block(1, 20, 7, 5, 3), block(2, 20, 7, 5, 3)], gapStartMs: 1_400, gapEndMs: 650, pauseMs: 1_400 },
  // More look-alikes of the rule just left, and matches that bunch up and thin out.
  hard: { blocks: [block(0, 20, 7, 8, 0), block(1, 20, 7, 8, 6), block(2, 20, 7, 8, 6)], gapStartMs: 1_400, gapEndMs: 650, pauseMs: 1_400, irregular: true },
  // Six shorter blocks: every rule comes back once, each change announced. A little quicker, so the run fits the clock.
  expert: {
    blocks: [block(0, 10, 4, 3, 0), block(1, 10, 3, 4, 3), block(2, 10, 4, 3, 2), block(1, 10, 3, 4, 3), block(0, 10, 4, 3, 2), block(2, 10, 3, 4, 3)],
    gapStartMs: 1_300,
    gapEndMs: 600,
    pauseMs: 1_400,
  },
} as const satisfies Record<string, SnapLevel>;

/**
 * The level pace's runs (levelPace.ts, `paceRev` 1, 2 Jan 2027): the same cards and look-alikes, slower flips on Easy and
 * quicker ones on Hard and Expert, so each level asks more than the one below.
 */
export const SNAP_PACE_LEVELS: Readonly<Record<SnapLevelName, SnapLevel>> = {
  easy: { ...SNAP_LEVELS.easy, gapStartMs: 2_100, gapEndMs: 1_500 },
  normal: SNAP_LEVELS.normal,
  hard: { ...SNAP_LEVELS.hard, gapStartMs: 1_300, gapEndMs: 600 },
  expert: { ...SNAP_LEVELS.expert, gapStartMs: 980, gapEndMs: 480 },
};

/** The second lap (paceRev 2): Easy has 36 cards and 12 matches, and every card stays longer, so a newcomer finishes. */
export const SNAP_PACE2_LEVELS: Readonly<Record<SnapLevelName, SnapLevel>> = {
  ...SNAP_PACE_LEVELS,
  easy: { blocks: [block(0, 18, 6, 4, 0), block(1, 18, 6, 4, 2)], gapStartMs: 2_300, gapEndMs: 1_800, pauseMs: 2_200 },
};

/** The runs dealt now. */
export const snapLevels = (): Readonly<Record<SnapLevelName, SnapLevel>> => (levelPace2Live() ? SNAP_PACE2_LEVELS : levelPaceLive() ? SNAP_PACE_LEVELS : SNAP_LEVELS);

export type SnapLevelName = keyof typeof SNAP_LEVELS;
export const SNAP_LEVEL_NAMES = Object.keys(SNAP_LEVELS) as SnapLevelName[];
