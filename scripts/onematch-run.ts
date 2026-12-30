/**
 * One Match (oneMatchRev 1 and 2, by the puzzle's own stamp) for the checks: the log a thumb would send to clear every board (its winning bomb, the loose bomb
 * turned first where it must be), and the run a phone would send for any log (claimed score and checkpoints included), played on
 * the dealt boards exactly as ArcadeCanvasStage plays it. Not a check: the game's checks and the arcade-standard entry import it.
 */
import { inputAt, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { OM_CATCH, OM_CHECKPOINT_INTERVAL, omBombs, oneMatchCheckpoint, oneMatchGameFor, oneMatchRevOf, type OneMatchCheckpoint, type OneMatchState } from "../src/lib/arcade/onematch";
import { omTries, omWin, omWinEvents, type OneMatchWin } from "../src/lib/arcade/onematchDeal";
import { encodeOneMatchRun, type OneMatchPuzzleData } from "../src/lib/duel/onematch";

type Dealt = Pick<OneMatchPuzzleData, "level" | "boards" | "seed"> & { oneMatchRev?: number };

/** The log of a player who lights `pick(board)` on every board, `wait` ticks after it is up. */
export function oneMatchLog(puzzle: Dealt, wait = 20, pick: (board: Dealt["boards"][number]) => OneMatchWin = omWin): ArcadeInputEvent[] {
  const game = oneMatchGameFor(puzzle.level ?? "normal", puzzle.boards, oneMatchRevOf(puzzle));
  let s = game.init(puzzle.seed);
  const log: ArcadeInputEvent[] = [];
  const at = new Map<number, ArcadeInputEvent>();
  let board = -1;
  while (!game.isOver(s)) {
    if (s.i !== board) {
      board = s.i;
      for (const e of omWinEvents(puzzle.boards[board]!, pick(puzzle.boards[board]!), s.tick + wait, oneMatchRevOf(puzzle) > 1 ? OM_CATCH : 0)) {
        log.push({ ...e, d: 0 });
        at.set(e.t, e);
      }
    }
    const e = at.get(s.tick + 1);
    s = game.step(s, inputAt(e ? [e] : [], s.tick + 1));
  }
  return log;
}
/** The pick that blows the fewest bombs. */
export const oneMatchWorst = (board: Dealt["boards"][number]): OneMatchWin => {
  const t = [...omTries(board)].sort((a, b) => a.count - b.count)[0]!;
  return { start: t.start, turns: t.turns };
};
export const oneMatchBombCount = (puzzle: Dealt): number => puzzle.boards.reduce((n, b) => n + omBombs(b), 0);

export function oneMatchPhoneRun(puzzle: Dealt, events: readonly ArcadeInputEvent[]): { answer: string; state: OneMatchState } {
  const game = oneMatchGameFor(puzzle.level ?? "normal", puzzle.boards, oneMatchRevOf(puzzle));
  let s = game.init(puzzle.seed);
  // As on the phone: an event joins the log on the tick it is applied.
  const byTick = new Map(events.map((e) => [e.t, { ...e, d: e.d ?? 0 }]));
  const log: ArcadeInputEvent[] = [];
  const checkpoints: OneMatchCheckpoint[] = [];
  while (!game.isOver(s)) {
    const e = byTick.get(s.tick + 1);
    if (e) log.push(e);
    s = game.step(s, inputAt(log, s.tick + 1));
    if (s.tick % OM_CHECKPOINT_INTERVAL === 0) checkpoints.push(oneMatchCheckpoint(s));
  }
  return { answer: encodeOneMatchRun({ seed: puzzle.seed, claimedScore: game.score(s), events: log, endTick: s.tick, checkpoints }), state: s };
}
