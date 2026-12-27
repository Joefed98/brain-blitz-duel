/**
 * Tight Fit (tightFitRev 1) for the checks: the log a thumb would send to fit every wall in its fewest turns, and the run a phone
 * would send for any log (claimed score and checkpoints included), played on the dealt walls exactly as ArcadeCanvasStage plays
 * it. Not a check: the game's checks and the arcade-standard entry import it.
 */
import { inputAt, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { TF_CHECKPOINT_INTERVAL, tightFitCheckpoint, tightFitGameFor, type TightFitCheckpoint, type TightFitState, type TightFitWall } from "../src/lib/arcade/tightfit";
import { tfWinEvents } from "../src/lib/arcade/tightfitDeal";
import { encodeTightFitRun, type TightFitPuzzleData } from "../src/lib/duel/tightfit";

type Dealt = Pick<TightFitPuzzleData, "level" | "walls" | "seed">;

/** The log of a player who does `play(wall, tick, index)` at every wall, `wait` ticks after it starts coming. */
export function tightFitLog(puzzle: Dealt, wait = 4, play: (wall: TightFitWall, tick: number, i: number) => ArcadeInputEvent[] = tfWinEvents): ArcadeInputEvent[] {
  const game = tightFitGameFor(puzzle.level ?? "normal", puzzle.walls);
  let s = game.init(puzzle.seed);
  const log: ArcadeInputEvent[] = [];
  const at = new Map<number, ArcadeInputEvent>();
  let wall = -1;
  while (!game.isOver(s)) {
    if (s.i !== wall) {
      wall = s.i;
      for (const e of play(puzzle.walls[wall]!, s.tick + wait, wall)) {
        log.push({ ...e, d: 0 });
        at.set(e.t, e);
      }
    }
    const e = at.get(s.tick + 1);
    s = game.step(s, inputAt(e ? [e] : [], s.tick + 1));
  }
  return log;
}

export function tightFitPhoneRun(puzzle: Dealt, events: readonly ArcadeInputEvent[]): { answer: string; state: TightFitState } {
  const game = tightFitGameFor(puzzle.level ?? "normal", puzzle.walls);
  let s = game.init(puzzle.seed);
  // As on the phone: an event joins the log on the tick it is applied.
  const byTick = new Map(events.map((e) => [e.t, { ...e, d: e.d ?? 0 }]));
  const log: ArcadeInputEvent[] = [];
  const checkpoints: TightFitCheckpoint[] = [];
  while (!game.isOver(s)) {
    const e = byTick.get(s.tick + 1);
    if (e) log.push(e);
    s = game.step(s, inputAt(log, s.tick + 1));
    if (s.tick % TF_CHECKPOINT_INTERVAL === 0) checkpoints.push(tightFitCheckpoint(s));
  }
  return { answer: encodeTightFitRun({ seed: puzzle.seed, claimedScore: game.score(s), events: log, endTick: s.tick, checkpoints }), state: s };
}
