/**
 * Hanoi on its agreed rules (towerRev 3, 22 Dec 2026; docs/gameplay/games/tower.md): deals chosen by what the shortest
 * routes ask for in the opening, 150 + speed 30 + moves 20, and unfinished credit by how much nearer the board was left.
 * The scattered start on four posts, the rings a level deals and the par bands are towerScatter.ts's. Pure; shared.
 */
import type { TowerScatterLevel } from "../towerScatter";
import type { PuzzleInstructions } from "../instructions";
import { puzzleScoreList } from "../scoreList";
import type { TowerOpening } from "./towerOpening";

export const TOWER_REV_AGREED = 3;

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
  fullByS: { easy: 45, normal: 45, hard: 43, expert: 66 },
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

/** Easy's starts on the level pace (paceRev 1, 2 Jan 2027): the same seven rings, a shorter best route, so a newcomer finishes. */
export const TOWER_PACE_EASY: TowerScatterLevel = { level: "easy", discs: 7, minMoves: [15, 18] };
/** Easy's on the second lap (paceRev 2): shorter again. */
export const TOWER_PACE2_EASY: TowerScatterLevel = { level: "easy", discs: 7, minMoves: [13, 16] };
/** Expert's: the same twelve rings, a shorter best route. */
export const TOWER_PACE_EXPERT: TowerScatterLevel = { level: "expert", discs: 12, minMoves: [48, 54] };

export function usesTowerAgreed(p: { type?: string; towerRev?: number } | null | undefined): boolean {
  return p?.type === "tower" && (p.towerRev ?? 0) >= TOWER_REV_AGREED;
}

export const TOWER_AGREED_INTRO = "Move every ring to gold; bonuses for speed and the fewest moves. Up to 200.";

export function towerAgreedInstructions(): PuzzleInstructions {
  return {
    goal: "Move every ring onto the gold post.",
    how: [
      { action: "Tap a post", detail: "to lift its top ring, then tap another to drop it. Tap the same post to put it back." },
      { action: "Never put a ring", detail: "on a smaller one." },
      { action: "Par", detail: "is the fewest moves this start can be done in." },
      { action: "The rings start scattered", detail: "over three posts, never on gold. Colour shows size.", helpOnly: true },
      { action: "Moves", detail: "count each time a ring lands on another post, going back too. A cancelled or refused drop is free, and the ring stays lifted.", helpOnly: true },
      { action: "Undo and Reset", detail: "give their moves back, but the clock runs on.", helpOnly: true },
      { action: "Levels:", detail: "Easy is 7 rings; Normal 9; Hard 10; Expert 12 rings, 120 seconds. Some tidy-looking first moves are not on the shortest way.", helpOnly: true },
      { action: "Out of time?", detail: "The reveal says how many moves were left on a shortest way home.", helpOnly: true },
    ],
    score: puzzleScoreList({
      finish: "move every ring to the gold post",
      speed: { max: TOWER_AGREED.speed, fullByS: TOWER_AGREED.fullByS.normal, note: `Hard ${TOWER_AGREED.fullByS.hard} s, Expert ${TOWER_AGREED.fullByS.expert} s` },
      bonuses: [{ label: "Moves", how: "finish in par, less for each move over, 0 at twice par", max: TOWER_AGREED.moves }],
      unfinished: "how many of the moves needed at the start are no longer needed",
      total: 200,
    }),
  };
}
