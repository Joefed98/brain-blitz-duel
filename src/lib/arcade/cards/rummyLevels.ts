/**
 * Rummy Rush's four levels (Dec 2026, rummyRev 1, the first half): plain data, one row a level. Not yet in GAME_LEVELS
 * (src/lib/levels/gameLevels.ts): the second half lists them there and stamps `level` on a deal off Normal, as every
 * other arcade game does. Every figure is a starting point (nothing here was tuned toward a target; the kit players'
 * figures are in docs/arcade-standard/rummy.md).
 *
 * The sim (rummy.ts) reads its level's row from the state, so a level's run, replay and score all come from the same
 * numbers. Each level deals only bank deals whose witness line goes out within that level's `quickFull` turns under
 * its own draw rule (rummyDeals.data.ts), so a perfect run is 200 on every deal at every level.
 */

export type RummyLevelName = "easy" | "normal" | "hard" | "expert";
export const RUMMY_LEVEL_NAMES: readonly RummyLevelName[] = ["easy", "normal", "hard", "expert"];

/** What every stamp's level says: the clock, the piles a turn may draw from and whether the hand shows its groups. */
export interface RummyTableRules {
  name: RummyLevelName;
  /** The round's run length, seconds. */
  runS: number;
  /** May a turn draw the discard pile's top card? (Expert on rummyRev 1: the stock only.) */
  discardDraw: boolean;
  /** Display only: the hand shows its melds grouped and outlined (rummyRev 1: Easy and Normal; rummyRev 2: every level). */
  showMelds: boolean;
}

export interface RummyLevel extends RummyTableRules {
  /** The bank deals this level plays: witness turns (under its draw rule) from `dealMin` to `dealMax`. */
  dealMin: number;
  dealMax: number;
  /** Quick out: full when you go out within this many turns (never fewer than `dealMax`, so a perfect run is 200)… */
  quickFull: number;
  /** …nothing at this many (a straight line between). */
  quickZero: number;
  /** Speed: full when you go out by this many seconds, nothing at the buzzer. */
  speedFullS: number;
}

export const RUMMY_LEVELS: Readonly<Record<RummyLevelName, RummyLevel>> = {
  easy: { name: "easy", runS: 120, discardDraw: true, dealMin: 1, dealMax: 7, quickFull: 10, quickZero: 36, speedFullS: 60, showMelds: true },
  normal: { name: "normal", runS: 90, discardDraw: true, dealMin: 1, dealMax: 10, quickFull: 10, quickZero: 30, speedFullS: 40, showMelds: true },
  hard: { name: "hard", runS: 75, discardDraw: true, dealMin: 9, dealMax: 12, quickFull: 12, quickZero: 30, speedFullS: 40, showMelds: false },
  expert: { name: "expert", runS: 60, discardDraw: false, dealMin: 1, dealMax: 12, quickFull: 12, quickZero: 28, speedFullS: 35, showMelds: false },
};

/** A stored level name (absent = Normal) as the level's row. */
export function rummyLevelOf(level: string | null | undefined): RummyLevel {
  return level === "easy" || level === "hard" || level === "expert" ? RUMMY_LEVELS[level] : RUMMY_LEVELS.normal;
}

/** One plain line a level, for the intro and the "?" help once the second half lists the levels. */
export const RUMMY_LEVEL_ABOUT: Readonly<Record<RummyLevelName, string>> = {
  easy: "120 seconds and friendlier hands; melds shown grouped; go out within 10 turns for the quick-out points.",
  normal: "90 seconds; melds shown grouped; go out within 10 turns for the quick-out points.",
  hard: "75 seconds and tougher hands; your hand in plain order; go out within 12 turns for the quick-out points.",
  expert: "60 seconds; draw from the stock only, never the discard; go out within 12 turns for the quick-out points.",
};

/* ================================ rummyRev 2 (22 Dec 2026, docs/gameplay/games/rummy.md) ================================ */

/**
 * rummyRev 2's trial values, every one in this block, for Joe's tuning. Fixed by the page (Agreed): 20 a combined card to
 * 140, 60 for going out within the deal's turn par, 5 lost for each turn over it. The deals' own trial figures (the par's
 * rank among the no-peek players, each level's par and rebuilding bands) are RULES in scripts/rummy-bank-v2.ts.
 */
export const RUMMY_V2_SECONDS: Readonly<Record<RummyLevelName, number>> = { easy: 120, normal: 90, hard: 75, expert: 60 };
/** Turns allowed over the bank's par before the efficiency falls (0: the par as proved). */
export const RUMMY_V2_PAR_SLACK = 0;

const rulesV2 = (name: RummyLevelName): RummyTableRules => ({ name, runS: RUMMY_V2_SECONDS[name], discardDraw: true, showMelds: true });
/** Either pile and the groups shown at every level; only the clock and the deals change. */
export const RUMMY_LEVELS_V2: Readonly<Record<RummyLevelName, RummyTableRules>> = {
  easy: rulesV2("easy"),
  normal: rulesV2("normal"),
  hard: rulesV2("hard"),
  expert: rulesV2("expert"),
};
