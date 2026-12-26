/**
 * Polypotions on its agreed rules (tubesRev 4, 22 Dec 2026; docs/gameplay/games/tubes.md): the pours with a marked spare
 * that takes a set number of incoming pours all game, and on Expert a second spare that takes only its own colour.
 * Pouring out of either is a normal pour and gives no use back; a refused pour spends nothing. Undo and Reset give back
 * the liquid, the use and the count, at the limit too. Pure; shared by phone and server.
 */
import { cloneTubes, pour, pourAmount, sortedTubeCount, tubesCapacity, tubesSolved, type TubeMove, type TubeState, type TubeToken } from "../tubes";

export interface VialRules {
  /** The marked spare, and the incoming pours it takes all game. */
  vial: { flask: number; uses: number };
  /** Expert's second spare: it takes only this colour. */
  only?: { flask: number; colour: number };
}

/** A board in play: its flasks and the vial's uses left. */
export interface VialBoard {
  tubes: TubeState;
  uses: number;
}

/** The layers a pour moves, or 0 when it is refused. */
export function vialPourAmount(rules: VialRules, board: VialBoard, from: number, to: number, capacity: number): number {
  if (to === rules.vial.flask && board.uses <= 0) return 0;
  if (rules.only && to === rules.only.flask && board.tubes[from]?.at(-1) !== rules.only.colour) return 0;
  return pourAmount(board.tubes, from, to, capacity);
}

export function vialPour(rules: VialRules, board: VialBoard, move: TubeMove, capacity: number): VialBoard {
  return { tubes: pour(board.tubes, move.from, move.to, capacity), uses: board.uses - (move.to === rules.vial.flask ? 1 : 0) };
}

export interface VialReplay extends VialBoard {
  /** Pours standing on the board (an Undo takes its pour off the count). */
  moves: number;
  solved: boolean;
  sorted: number;
  /** The last allowed pour is on the board and it is not sorted: only Undo or Reset goes on. */
  outOfPours: boolean;
  depth: number;
}

/** Replays a pour log. The board is checked for a finish before the limit, so the last allowed pour can finish it. */
export function replayVials(start: TubeState, rules: VialRules, tokens: readonly TubeToken[], limit: number | null): VialReplay {
  const capacity = tubesCapacity(start);
  const history: VialBoard[] = [{ tubes: cloneTubes(start), uses: rules.vial.uses }];
  for (const token of tokens) {
    const board = history[history.length - 1]!;
    if (history.length > 1 && tubesSolved(board.tubes, capacity)) break;
    if (token === "undo") {
      if (history.length > 1) history.pop();
    } else if (token === "reset") history.length = 1;
    else if ((limit === null || history.length - 1 < limit) && vialPourAmount(rules, board, token.from, token.to, capacity) > 0) history.push(vialPour(rules, board, token, capacity));
  }
  const board = history[history.length - 1]!;
  const moves = history.length - 1;
  const solved = moves > 0 && tubesSolved(board.tubes, capacity);
  return { ...board, moves, solved, sorted: sortedTubeCount(board.tubes, capacity), outOfPours: limit !== null && moves >= limit && !solved, depth: moves };
}

/** Places where one colour lies on another, over the whole rack: 0 on a sorted one. */
export function unlikeBoundaries(tubes: TubeState): number {
  return tubes.reduce((n, t) => n + t.filter((v, i) => i > 0 && v !== t[i - 1]).length, 0);
}
