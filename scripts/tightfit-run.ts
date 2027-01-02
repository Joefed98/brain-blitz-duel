/**
 * Tight Fit (tightFitRev 1 and 2, by the puzzle's own stamp) for the checks: the log a thumb would send to fit every wall in its fewest turns, and the run a phone
 * would send for any log (claimed score and checkpoints included), played on the dealt walls exactly as ArcadeCanvasStage plays
 * it. Not a check: the game's checks and the arcade-standard entry import it.
 */
import { inputAt, rngBelow, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  TF_CHARGE,
  TF_CHECKPOINT_INTERVAL,
  TF_EASE,
  TF_INPUT,
  TF_NEXT,
  TF_TURNS,
  TF_WAYS,
  tfFits,
  tfOutline,
  tfSolve,
  tfTurning,
  tightFitCheckpoint,
  tightFitGameFor,
  tightFitRevOf,
  type TightFitCheckpoint,
  type TightFitState,
} from "../src/lib/arcade/tightfit";
import { tfWinEvents } from "../src/lib/arcade/tightfitDeal";
import { encodeTightFitRun, type TightFitPuzzleData } from "../src/lib/duel/tightfit";

type Dealt = Pick<TightFitPuzzleData, "level" | "walls" | "seed"> & { tightFitRev?: number };

/** The log of a player who does `play(tick, index)` at every wall, `wait` ticks after it starts coming. */
export function tightFitLog(puzzle: Dealt, wait = 4, play: (tick: number, i: number) => ArcadeInputEvent[] = (tick, i) => tfWinEvents(puzzle.walls, i, tick)): ArcadeInputEvent[] {
  const game = tightFitGameFor(puzzle.level ?? "normal", puzzle.walls, tightFitRevOf(puzzle));
  let s = game.init(puzzle.seed);
  const log: ArcadeInputEvent[] = [];
  const at = new Map<number, ArcadeInputEvent>();
  let wall = -1;
  while (!game.isOver(s)) {
    if (s.i !== wall) {
      // The charge that brought the last wall in is let go as the next one starts.
      if (s.charge) at.set(s.tick + 1, { t: s.tick + 1, k: TF_INPUT, a: TF_EASE, b: 0, c: 0, d: 0 });
      if (s.charge) log.push(at.get(s.tick + 1)!);
      wall = s.i;
      for (const e of play(s.tick + wait, wall)) {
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
  const game = tightFitGameFor(puzzle.level ?? "normal", puzzle.walls, tightFitRevOf(puzzle));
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

/** Players who do not read the walls, or not both of a pair: what each would send, tick by tick (tightfit-check says what they earn). */
export type LazyFit = "burst" | "burst, then look" | "turn and look" | "one wall at a time";
/** Ticks an eye takes to see that an outline is the hole and stop the thumb (a quarter second). */
const EYE = 15;

export function lazyFit(puzzle: Dealt, how: LazyFit, seed = 1): TightFitState {
  const game = tightFitGameFor(puzzle.level ?? "normal", puzzle.walls, tightFitRevOf(puzzle));
  let rng = seed | 0 || 1;
  const roll = (n: number) => {
    const next = rngBelow(rng, n);
    rng = next.state;
    return next.value;
  };
  let s = game.init(puzzle.seed);
  let wall = -1;
  let last = -1;
  let seen = 0;
  let plan: number[] | null = null;
  const been = new Set<number>();
  while (!game.isOver(s)) {
    if (s.i !== wall) {
      wall = s.i;
      seen = 0;
      plan = null;
      last = -1;
      been.clear();
    }
    const { cubes, hole } = puzzle.walls[wall]!;
    been.add(s.way);
    // What is on the screen: an outline is only there to be judged once its turn is done.
    const fits = !tfTurning(s) && s.next < 0 && tfOutline(cubes, s.way) === hole;
    seen = fits ? seen + 1 : 0;
    let a = -1;
    if (s.pause === 0) {
      const opposite = last < 0 ? -1 : last ^ 1;
      const any = () => {
        let k = roll(TF_TURNS);
        while (k === opposite) k = roll(TF_TURNS);
        return k;
      };
      // A swipe on every tick a thumb could ever make one (as fast as keys can be struck), never undoing the last.
      if (how === "burst") a = any();
      // Six quick swipes, a look at what they made, six more.
      else if (how === "burst, then look") a = seen > 0 || s.tick % (24 + 8 + EYE) >= 24 || s.tick % 4 ? -1 : any();
      // One turn, a look, another turn: somewhere it has not been, if there is such a turn.
      else if (how === "turn and look") {
        if (!tfTurning(s) && !fits && s.next < 0 && s.tick - (s.turned?.tick ?? s.tick - 99) >= 8 + EYE) {
          const fresh = Array.from({ length: TF_TURNS }, (_, k) => k).filter((k) => !been.has(TF_NEXT[s.way]![k]!));
          a = fresh.length ? fresh[roll(fresh.length)]! : any();
        }
      } else {
        // Reads every wall, but only the one in front: the nearest way through it, either of them where there are two.
        if (!plan) {
          const ways = tfFits(cubes, hole);
          const roads = TF_WAYS.map((_, w) => (ways[w] ? tfSolve(cubes, hole, s.way) && road(s.way, w) : null)).filter((q): q is number[] => q !== null);
          const near = Math.min(...roads.map((q) => q.length));
          const best = roads.filter((q) => q.length === near);
          plan = [...best[roll(best.length)]!];
        }
        if (plan.length && !tfTurning(s) && s.next < 0 && s.tick % 14 === 0) a = plan.shift()!;
      }
      if (a >= 0) last = a;
      // Whoever sees it fit charges, and lets go for the next.
      if (a < 0 && how !== "burst") a = seen > EYE && !s.charge ? TF_CHARGE : s.charge && !fits ? TF_EASE : -1;
    }
    s = game.step(s, a < 0 ? null : { t: s.tick + 1, k: TF_INPUT, a, b: 0, c: 0, d: 0 });
  }
  return s;
}
/** The fewest turns from one way round to another. */
function road(from: number, to: number): number[] {
  let front = [{ way: from, turns: [] as number[] }];
  for (;;) {
    const hit = front.find((f) => f.way === to);
    if (hit) return hit.turns;
    front = front.flatMap((f) => TF_NEXT[f.way]!.map((way, k) => ({ way, turns: [...f.turns, k] })));
  }
}
