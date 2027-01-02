/**
 * Trail on trailRev 2 (26 Dec 2026, puzzlesB.ts; docs/gameplay/games/trail.md): a smaller grid and a shorter round, boards
 * whose crossing counts settle the route in its first half and not only at its end, and a clean path charged once for each
 * time the player turns back, however far. The path, the crossings and the unfinished credit are trailRev 1's
 * (logicDec22/trailRules.ts). Every number is a trial value for Joe's tuning; a dealt puzzle stores its own clock and
 * speed line. Pure, shared.
 */
import { levelPaceLive } from "../levelPace";
import type { PuzzleInstructions } from "../instructions";
import { TRAIL_SCORE, type TrailCrossingLevel } from "../logicDec22/trailRules";
import { PUZZLES_B_STAMPS, type PuzzlesBLevel } from "../puzzlesB";
import { puzzleScoreList } from "../scoreList";

export const TRAIL_REV_TURNS = PUZZLES_B_STAMPS.trail.rev;

export interface TrailTurnsLevel extends TrailCrossingLevel {
  /**
   * Places in the first half of the path where another square would also lead to a full path through every number, and only
   * the crossing counts rule it out: at least this many a board.
   */
  early: number;
  /** The most crossings a region may need. */
  mostCrossings: number;
  /** The fewest squares a region may give a corner from (Expert's irregular regions). */
  donor: number;
}

export const TRAIL_TURNS_LEVELS: Readonly<Record<PuzzlesBLevel, TrailTurnsLevel>> = {
  easy: { size: 5, regions: 2, givens: 7, irregular: false, hidden: 0, single: 0, person: [0, 10], timeLimitMs: 60_000, fullByS: 30, early: 1, mostCrossings: 4, donor: 11 },
  normal: { size: 5, regions: 3, givens: 6, irregular: false, hidden: 0, single: 1, person: [4, 20], timeLimitMs: 75_000, fullByS: 40, early: 2, mostCrossings: 5, donor: 11 },
  hard: { size: 6, regions: 4, givens: 9, irregular: false, hidden: 0, single: 0, person: [4, 28], timeLimitMs: 90_000, fullByS: 50, early: 2, mostCrossings: 6, donor: 11 },
  expert: { size: 6, regions: 4, givens: 8, irregular: true, hidden: 1, single: 0, person: [6, 36], timeLimitMs: 110_000, fullByS: 65, early: 1, mostCrossings: 6, donor: 8 },
};

/** The level pace's boards (paceRev 1, 2 Jan 2027): Hard and Expert show more of the path. `fullByS` here is only the time the proof allows a person-style solver; the round's clock and par are levelPace.data.ts's. */
export const TRAIL_PACE_LEVELS: Readonly<Record<PuzzlesBLevel, TrailTurnsLevel>> = {
  ...TRAIL_TURNS_LEVELS,
  easy: { ...TRAIL_TURNS_LEVELS.easy, givens: 9 },
  hard: { ...TRAIL_TURNS_LEVELS.hard, givens: 15, person: [14, 20], early: 1 },
  expert: { ...TRAIL_TURNS_LEVELS.expert, givens: 13, person: [17, 25] },
};

/** Off the clean path for each time the player turns back (trTurnsBack). Speed and the clean path's most are TRAIL_SCORE's. */
export const TRAIL_PER_TURN = 4;

/**
 * How many times the player turned back over a round's drafts: one unbroken run of taking their own squares back (Undo,
 * dragging back, Reset) is one, however many squares it clears. The run ends when they put a square down. Fixed numbers
 * never count, and nothing wins a charge back.
 */
export function trTurnsBack(givens: readonly (number | null)[], paths: readonly (readonly number[])[]): number {
  let turns = 0;
  let turning = false;
  let prev: readonly number[] = [];
  const mine = (path: readonly number[], other: readonly number[]) => path.some((cell, i) => cell >= 0 && givens[cell] == null && other[i] !== cell);
  for (const path of paths) {
    if (mine(prev, path)) {
      if (!turning) turns++;
      turning = true;
    }
    if (mine(path, prev)) turning = false;
    prev = path;
  }
  return turns;
}

/** A board turned: 0 to 3 quarter turns, then the same four mirrored. The square each square goes to. */
export function trailTurned(cell: number, side: number, turn: number): number {
  let [r, c] = [Math.floor(cell / side), cell % side];
  if (turn >= 4) c = side - 1 - c;
  for (let k = 0; k < turn % 4; k++) [r, c] = [c, side - 1 - r];
  return r * side + c;
}

export function trailTurnsText(): PuzzleInstructions & { intro: string } {
  const { easy, normal, hard, expert } = levelPaceLive() ? TRAIL_PACE_LEVELS : TRAIL_TURNS_LEVELS;
  return {
    goal: "Draw one path through every square and match each count.",
    how: [
      { action: "Tap a neighbour", detail: "of the path’s end, or drag from it. Diagonals count." },
      { action: "Fixed numbers", detail: "must be reached on their own step." },
      { action: "Stepping into another region", detail: "uses one crossing of the region you leave and one of the region you enter. Plan them from the start: a wasted one can’t be won back." },
      { action: "The counts above the board", detail: "show crossings used and needed: green when exact, red when over. A white dot marks each crossing.", helpOnly: true },
      { action: "Dragging up to a dashed line", detail: "shows what crossing it would do to both counts, before you commit.", helpOnly: true },
      { action: "A region that needs one crossing", detail: "holds an end of the path, so visit it once and finish it in one go.", helpOnly: true },
      { action: "Tap the path’s end or drag back", detail: "to undo. Undo takes back your last square; Reset clears your path.", helpOnly: true },
      { action: "Turning back costs once,", detail: "however far you go: take back every square you doubt before you draw on.", helpOnly: true },
      { action: "Levels:", detail: `Easy is ${easy.size} × ${easy.size} with ${easy.regions} regions, ${easy.timeLimitMs / 1000} s; Normal ${normal.size} × ${normal.size} with ${normal.regions}, ${normal.timeLimitMs / 1000} s; Hard ${hard.size} × ${hard.size} with ${hard.regions}, ${hard.timeLimitMs / 1000} s; Expert ${expert.size} × ${expert.size} with L-shaped regions, fewer fixed numbers and one count shown as ?, ${expert.timeLimitMs / 1000} s.`, helpOnly: true },
    ],
    score: puzzleScoreList({
      finish: "fill every square with every number and crossing count right",
      speed: { max: TRAIL_SCORE.speed, fullByS: normal.fullByS, what: "finish", note: `Easy ${easy.fullByS} s, Hard ${hard.fullByS} s, Expert ${expert.fullByS} s` },
      bonuses: [{ label: "Clean path", how: `${TRAIL_PER_TURN} less each time you turn back, by Undo, dragging back or Reset, however many squares you take back in one go`, max: TRAIL_SCORE.clean }],
      unfinished: "the share of squares right, more for placing them early",
      penalties: ["When not finished, wrong squares take away from right ones"],
      total: 200,
    }),
    intro: "Complete the trail; bonuses for speed and for not turning back. Up to 200.",
  };
}
