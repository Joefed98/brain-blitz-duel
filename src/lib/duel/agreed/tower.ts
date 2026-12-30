/**
 * Hanoi on its agreed rules (towerRev 3 and 4; docs/gameplay/games/tower.md): deals chosen by what the shortest
 * routes ask for in the opening, 150 + speed 30 + moves 20, and unfinished credit by how much nearer the board was left.
 * The scattered start on four posts, the rings a level deals and the par bands are towerScatter.ts's. Pure; shared.
 */
import type { PuzzleInstructions } from "../instructions";
import { puzzleScoreList } from "../scoreList";
import type { TowerOpening } from "./towerOpening";

/** Revision 3 introduced the agreed finish. Revision 4 deals prepared starts and uses tighter speed targets. */
export const TOWER_REV_AGREED_FIRST = 3;
export const TOWER_REV_AGREED = 4;
export const TOWER_FULL_BY_3 = { easy: 45, normal: 45, hard: 43, expert: 66 } as const;

export type TowerAgreedLevel = "easy" | "normal" | "hard" | "expert";

/** What a level's openings must hold (towerOpening.ts), each optional. */
export interface TowerOpeningRule {
  /** Every shortest route has the largest ring home by this share of par. */
  largestHomeBy?: number;
  /** At most this many false openings. */
  mostFalse?: number;
  /** At least this many. */
  leastFalse?: number;
  /** Both waiting stacks hold this many rings when the largest moves, on every shortest route. */
  secondStack?: number;
  /** Neighbouring sizes sharing a post at the start, at most. */
  mostPairs?: number;
  /** A run of this many neighbouring sizes that no shortest route touches before the largest ring is home. */
  keptRun?: number;
}

/** Trial values, for Joe's tuning (rings and par bands: TOWER_SCATTER_LEVELS). */
export const TOWER_AGREED = {
  /** Speed points, full by the level's time, nothing at the buzzer. */
  speed: 30,
  /** Moves points: all at par, evenly down to none at twice par. */
  moves: 20,
  unfinished: 130,
  timeLimitMs: { easy: 90_000, normal: 90_000, hard: 90_000, expert: 120_000 },
  fullByS: { easy: 16, normal: 24, hard: 29, expert: 47 },
  openings: {
    /** A clear large-ring route: the largest ring home early and nothing that only looks right. */
    easy: { largestHomeBy: 0.35, mostFalse: 0 },
    /** Two waiting stacks compete: both hold three rings or more when the largest moves. */
    normal: { secondStack: 3 },
    /** Interleaved, with one partial stack of three or more worth leaving alone. */
    hard: { mostPairs: 4, keptRun: 3 },
    /** A first move that tidies two rings together and is on no shortest route. */
    expert: { leastFalse: 1 },
  } satisfies Record<TowerAgreedLevel, TowerOpeningRule> as Record<TowerAgreedLevel, TowerOpeningRule>,
} as const;

export function towerOpeningFits(o: TowerOpening, rule: TowerOpeningRule): boolean {
  return (
    o.largestHomeBy <= (rule.largestHomeBy ?? 1) &&
    o.falseOpenings <= (rule.mostFalse ?? Infinity) &&
    o.falseOpenings >= (rule.leastFalse ?? 0) &&
    o.secondStack >= (rule.secondStack ?? 0) &&
    o.pairs <= (rule.mostPairs ?? Infinity) &&
    o.keptRun >= (rule.keptRun ?? 0)
  );
}

export function usesTowerAgreed(p: { type?: string; towerRev?: number } | null | undefined): boolean {
  return p?.type === "tower" && (p.towerRev ?? 0) >= TOWER_REV_AGREED_FIRST;
}

export const TOWER_AGREED_INTRO = "Stack every ring on gold. Finish fast in the fewest moves for 200.";

export function towerAgreedInstructions(): PuzzleInstructions {
  return {
    goal: "Stack every ring on gold.",
    how: [
      { action: "Drag a ring", detail: "or tap two posts. Only smaller rings go on larger ones." },
      { action: "Swipe up", detail: "on a post to send its top ring to gold." },
      { action: "Use gold", detail: "as a spare post while you free the largest ring.", helpOnly: true },
      { action: "Tap the same post", detail: "to put a ring back. A refused drop leaves it lifted.", helpOnly: true },
      { action: "Par", detail: "is the fewest moves. Each transfer counts, even a move back.", helpOnly: true },
      { action: "Undo and Reset", detail: "return your moves. The clock keeps running.", helpOnly: true },
      { action: "The rings start scattered", detail: "over three posts. Easy has 7 rings, Normal 9, Hard 10 and Expert 12.", helpOnly: true },
      { action: "Time", detail: "is 90 seconds, or 120 on Expert. See a shortest route after the round.", helpOnly: true },
    ],
    score: puzzleScoreList({
      finish: "move every ring to the gold post",
      speed: { max: TOWER_AGREED.speed, fullByS: TOWER_AGREED.fullByS.normal, note: `Easy ${TOWER_AGREED.fullByS.easy} s, Hard ${TOWER_AGREED.fullByS.hard} s, Expert ${TOWER_AGREED.fullByS.expert} s` },
      bonuses: [{ label: "Moves", how: "finish in par, falling to 0 at twice par", max: TOWER_AGREED.moves }],
      unfinished: "how much closer you are to the shortest finish",
      total: 200,
    }),
  };
}
