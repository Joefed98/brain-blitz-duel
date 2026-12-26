/**
 * Checkout's agreed gameplay (docs/gameplay/games/checkout.md, 22 Dec 2026), `checkoutRev` 5: every target in order on
 * one dartboard, whose wedges close as they are used. Shared by phone and server, pure; the deals are
 * checkoutWedges.server.ts.
 *
 * The answer is the round's own log: a dart "wedge:ring", "u" (undo) and "R" (reset round), joined by ",". The server
 * replays it. The page's open details, decided here:
 *  - Undo takes the last dart of the current target back whole: it no longer counts and what it closed opens again.
 *  - A bust takes the target's darts out and reopens what they closed; they still count as thrown.
 *  - Out of darts with no bust, nothing is lost: the player undoes a dart or resets the round.
 *  - A reset keeps the darts thrown and the busts, and reopens the board. A round cut short pays for the most targets
 *    checked out at once, so clearing the same target twice never pays twice.
 */
import type { Level } from "../levels/levels";
import { CHECKOUT_BULL, CHECKOUT_BULL_VALUE, checkoutBustsAt, checkoutDartAllowed, checkoutFinisher, checkoutOptions, type CheckoutDart } from "./checkout";
import { stripTimeline } from "./standard/timeline";
import type { CheckoutPuzzleData, CheckoutStageData } from "./types";

export const CHECKOUT_REV_WEDGES = 5;

/* ---- Trial numbers (Joe's tuning) ---- */
export const CHECKOUT_WEDGES_CLOCK_S = 90;
export const CHECKOUT_WEDGES_FULL_BY_S = 60;
export const CHECKOUT_WEDGES_SPEED = 30;
/** Fewest darts: all of it at the round's fewest, nothing at this many times that. */
export const CHECKOUT_WEDGES_FEWEST = 15;
export const CHECKOUT_WEDGES_FEWEST_ZERO = 1.5;
export const CHECKOUT_WEDGES_BUST = 5;
export const CHECKOUT_WEDGES_BUST_COST = 2.5;
/** Unfinished: a target checked out, and the most each adds for being early. */
export const CHECKOUT_WEDGES_TARGET = 24;
export const CHECKOUT_WEDGES_EARLY = 2;

/** What closes: the finishing dart's wedge; on Hard a scoring treble's treble ring too; on Expert every scoring dart's wedge. */
export type CheckoutClosing = "finish" | "treble" | "every";

export interface CheckoutWedgesLevel {
  wedges: "standard" | "uneven" | "negative";
  closing: CheckoutClosing;
  anyRing?: boolean;
  exact?: boolean;
  /** Each target's darts, one list picked a deal. */
  limits: readonly (readonly number[])[];
  /** The span of a target's score by its darts (one-dart targets are a finish's own value). */
  span: Readonly<Record<number, readonly [number, number]>>;
  /** Targets with a finish that blocks a later one, fewest. */
  traps: number;
}

export const CHECKOUT_WEDGES_LEVELS: Record<Level, CheckoutWedgesLevel> = {
  easy: { wedges: "standard", closing: "finish", anyRing: true, limits: [[3, 3, 3]], span: { 3: [20, 100] }, traps: 0 },
  normal: { wedges: "standard", closing: "finish", limits: [[1, 2, 1, 3, 1], [1, 2, 3, 1, 1], [1, 2, 1, 2, 1], [1, 3, 1, 2, 1]], span: { 2: [41, 110], 3: [61, 130] }, traps: 1 },
  hard: { wedges: "uneven", closing: "treble", limits: [[1, 2, 3, 1, 2], [2, 1, 3, 2, 1], [1, 3, 2, 2, 1], [2, 3, 1, 2, 1]], span: { 2: [60, 200], 3: [180, 300] }, traps: 2 },
  expert: { wedges: "negative", closing: "every", exact: true, limits: [[2, 2, 3, 1, 2], [2, 1, 3, 2, 2], [1, 3, 2, 2, 2], [2, 3, 1, 2, 2]], span: { 2: [40, 180], 3: [80, 240] }, traps: 1 },
};

export function checkoutWedgesDealt(puzzle: { type?: string; checkoutRev?: number } | null | undefined): boolean {
  return puzzle?.type === "checkout" && (puzzle.checkoutRev ?? 0) >= CHECKOUT_REV_WEDGES;
}

export type CheckoutBoardPuzzle = Pick<CheckoutPuzzleData, "stages" | "closing">;

/** The board's closures: a bit a wedge (bit 20 the bull), whole wedges and treble rings alone. */
export interface CheckoutClosed {
  all: number;
  treble: number;
}
export const CHECKOUT_OPEN: CheckoutClosed = { all: 0, treble: 0 };

export function checkoutShut(closed: CheckoutClosed, dart: CheckoutDart): boolean {
  const bit = 1 << dart.wedge;
  return (closed.all & bit) !== 0 || (dart.ring === 3 && (closed.treble & bit) !== 0);
}

/** A dart's score with the board as it stands: nothing in a closed wedge or ring. */
export function checkoutScore(stage: CheckoutStageData, closed: CheckoutClosed, dart: CheckoutDart): number {
  if (checkoutShut(closed, dart)) return 0;
  return (dart.wedge === CHECKOUT_BULL ? CHECKOUT_BULL_VALUE : (stage.wedges[dart.wedge] ?? 0)) * dart.ring;
}

/** The board after a dart (`finish`: it checked its target out). */
export function checkoutCloses(closing: CheckoutClosing, closed: CheckoutClosed, dart: CheckoutDart, finish: boolean): CheckoutClosed {
  if (checkoutShut(closed, dart)) return closed;
  const bit = 1 << dart.wedge;
  if (finish || closing === "every") return { all: closed.all | bit, treble: closed.treble };
  if (closing === "treble" && dart.ring === 3) return { all: closed.all, treble: closed.treble | bit };
  return closed;
}

/** One dart's end: it leaves darts to throw, checks the target out, or busts. */
export function checkoutDartEnds(stage: CheckoutStageData, closed: CheckoutClosed, left: number, dart: CheckoutDart, count: number): "on" | "out" | "bust" {
  // A dart into a closed wedge scores nothing and never busts.
  if (checkoutShut(closed, dart)) return "on";
  const rest = left - checkoutScore(stage, closed, dart);
  if (checkoutBustsAt(stage, rest, dart, count)) return "bust";
  return rest === 0 && checkoutFinisher(stage, dart) ? "out" : "on";
}

export interface CheckoutThrow extends CheckoutDart {
  value: number;
}
export interface CheckoutClosure {
  wedge: number;
  /** The whole wedge, or its treble ring alone. */
  part: "all" | "treble";
  /** The target being thrown at, and the dart that closed it. */
  target: number;
  dart: CheckoutDart;
}

export interface CheckoutRun {
  /** Targets checked out in this go at the board. */
  done: number;
  /** Most targets checked out at once over the round. */
  best: number;
  /** The current target's darts, and what it still needs. */
  darts: CheckoutThrow[];
  left: number;
  closed: CheckoutClosed;
  /** The board as each target began, and the darts that checked each one out. */
  before: CheckoutClosed[];
  outs: CheckoutThrow[][];
  closures: CheckoutClosure[];
  /** Darts thrown over the round, busts and resets included; the undone ones not. */
  thrown: number;
  busts: number;
  resets: number;
}

export function checkoutEvents(log: string): string[] {
  return stripTimeline(String(log ?? "")).split(",").map((e) => e.trim()).filter(Boolean);
}

function dartOf(event: string): CheckoutDart | null {
  const m = /^(\d{1,2}):(\d)$/.exec(event);
  return m ? { wedge: Number(m[1]), ring: Number(m[2]) } : null;
}

/** Replays a round's log. An event the phone could not have sent (a dart past the allowance, say) changes nothing. */
export function replayCheckoutLog(puzzle: CheckoutBoardPuzzle, log: string): CheckoutRun {
  const closing = puzzle.closing ?? "finish";
  const run: CheckoutRun = { done: 0, best: 0, darts: [], left: puzzle.stages[0]?.target ?? 0, closed: CHECKOUT_OPEN, before: [], outs: [], closures: [], thrown: 0, busts: 0, resets: 0 };
  let marks: { closed: CheckoutClosed; closures: number }[] = [];
  const start = (k: number) => {
    run.darts = [];
    run.left = puzzle.stages[k]?.target ?? 0;
    marks = [];
  };
  for (const event of checkoutEvents(log)) {
    const stage = puzzle.stages[run.done];
    if (!stage) break;
    if (event === "R") {
      if (!run.done && !run.darts.length) continue;
      run.done = 0;
      run.closed = CHECKOUT_OPEN;
      run.before = [];
      run.outs = [];
      run.closures = [];
      run.resets++;
      start(0);
      continue;
    }
    if (event === "u") {
      const last = run.darts.pop();
      const mark = marks.pop();
      if (!last || !mark) continue;
      run.left += last.value;
      run.closed = mark.closed;
      run.closures.length = mark.closures;
      run.thrown--;
      continue;
    }
    const dart = dartOf(event);
    if (!dart || !checkoutDartAllowed(stage, dart) || run.darts.length >= stage.maxDarts) continue;
    const ends = checkoutDartEnds(stage, run.closed, run.left, dart, run.darts.length + 1);
    run.thrown++;
    if (ends === "bust") {
      run.busts++;
      const first = marks[0];
      if (first) {
        run.closed = first.closed;
        run.closures.length = first.closures;
      }
      start(run.done);
      continue;
    }
    const value = checkoutScore(stage, run.closed, dart);
    const next = checkoutCloses(closing, run.closed, dart, ends === "out");
    marks.push({ closed: run.closed, closures: run.closures.length });
    if (next !== run.closed) run.closures.push({ wedge: dart.wedge, part: next.all !== run.closed.all ? "all" : "treble", target: run.done, dart });
    run.darts.push({ ...dart, value });
    run.left -= value;
    run.closed = next;
    if (ends !== "out") continue;
    run.before.push(marks[0]!.closed);
    run.outs.push(run.darts);
    run.done++;
    run.best = Math.max(run.best, run.done);
    start(run.done);
  }
  return run;
}

export function checkoutLogDone(puzzle: CheckoutBoardPuzzle, log: string): boolean {
  return replayCheckoutLog(puzzle, log).done === puzzle.stages.length;
}

export interface CheckoutWay {
  darts: CheckoutDart[];
  closed: CheckoutClosed;
}

/**
 * Every way to check one target out from a board: one way for each board it can leave (the fewest darts to it), fewest
 * darts first. Exhaustive over legal darts, a dart into a closed wedge included (it fills an exact count).
 */
export function checkoutWays(puzzle: CheckoutBoardPuzzle, index: number, closed: CheckoutClosed): CheckoutWay[] {
  const stage = puzzle.stages[index]!;
  const closing = puzzle.closing ?? "finish";
  const all = checkoutOptions(stage);
  const found = new Map<string, CheckoutWay>();
  const top = Math.max(50, ...stage.wedges.map((v) => v * 3));
  const low = Math.min(0, ...stage.wedges.map((v) => v * 3));
  // Boards that differ only by a dart's order lead to the same place: each (board, left) is walked once a dart count.
  let layer = new Map<string, { darts: CheckoutDart[]; closed: CheckoutClosed; left: number }>([["", { darts: [], closed, left: stage.target }]]);
  for (let count = 1; count <= stage.maxDarts; count++) {
    const next = new Map<string, { darts: CheckoutDart[]; closed: CheckoutClosed; left: number }>();
    const after = stage.maxDarts - count;
    for (const at of layer.values()) {
      let filled = false;
      for (const dart of all) {
        const shut = checkoutShut(at.closed, dart);
        // Closed wedges are all alike: one is enough.
        if (shut && filled) continue;
        if (shut) filled = true;
        const ends = checkoutDartEnds(stage, at.closed, at.left, dart, count);
        if (ends === "bust") continue;
        const left = at.left - checkoutScore(stage, at.closed, dart);
        const to = checkoutCloses(closing, at.closed, dart, ends === "out");
        const key = `${to.all}.${to.treble}`;
        if (ends === "out") {
          if (!found.has(key)) found.set(key, { darts: [...at.darts, dart], closed: to });
        } else if (after > 0 && left <= top * after && left >= low * after) {
          const k = `${key}.${left}`;
          if (!next.has(k)) next.set(k, { darts: [...at.darts, dart], closed: to, left });
        }
      }
    }
    layer = next;
  }
  return [...found.values()].sort((a, b) => a.darts.length - b.darts.length);
}

/** Whether one target alone can still be checked out from a board. */
function checkoutOpenTo(puzzle: CheckoutBoardPuzzle, index: number, closed: CheckoutClosed, memo: Map<string, CheckoutWay[]>): CheckoutWay[] {
  const key = `${index}.${closed.all}.${closed.treble}`;
  let ways = memo.get(key);
  if (!ways) memo.set(key, (ways = checkoutWays(puzzle, index, closed)));
  return ways;
}

export interface CheckoutLookahead {
  memo: Map<string, CheckoutWay[]>;
  /** Boards already proved to lead nowhere. */
  dead: Set<string>;
  /** Boards still allowed to be weighed; at 0 the answer is "don't know". */
  budget: number;
}
export const checkoutLookahead = (budget = 4000): CheckoutLookahead => ({ memo: new Map(), dead: new Set(), budget });

/**
 * A way through every target from `index` on, from a board: the darts target by target, "none" when every legal
 * continuation was tried and none works, or null when the budget ran out first. With `fewest`, only ways that use
 * exactly that many darts a target.
 */
export function checkoutPath(puzzle: CheckoutBoardPuzzle, index: number, closed: CheckoutClosed, look: CheckoutLookahead, fewest?: readonly number[]): CheckoutDart[][] | "none" | null {
  if (index >= puzzle.stages.length) return [];
  const key = `${index}.${closed.all}.${closed.treble}`;
  if (look.dead.has(key)) return "none";
  // A later target already out of reach ends it at once: closing more never brings it back.
  for (let k = puzzle.stages.length - 1; k > index; k--) {
    if (look.budget-- <= 0) return null;
    if (!checkoutOpenTo(puzzle, k, closed, look.memo).length) {
      look.dead.add(key);
      return "none";
    }
  }
  if (look.budget-- <= 0) return null;
  let unsure = false;
  for (const way of checkoutOpenTo(puzzle, index, closed, look.memo)) {
    if (fewest && way.darts.length > fewest[index]!) break;
    const rest = checkoutPath(puzzle, index + 1, way.closed, look, fewest);
    if (rest === null) {
      unsure = true;
      break;
    }
    if (rest !== "none") return [way.darts, ...rest];
  }
  if (unsure) return null;
  look.dead.add(key);
  return "none";
}

export interface CheckoutBlame {
  /** The target whose finish cost a later one, and the darts that finished it. */
  target: number;
  darts: CheckoutDart[];
  /** The first later target left with no way to check it out on its own, when one is (null: only the order fails). */
  blocked: number | null;
  /** Darts that check the same target out and leave a way through every later one. */
  better: CheckoutDart[];
}

/**
 * When a round stopped at a board no legal darts could finish, the finish that did it: the first after which every
 * continuation fails, though one was there before it. Null when a way was still open, or it couldn't be proved.
 */
export function checkoutBlame(puzzle: CheckoutBoardPuzzle, run: Pick<CheckoutRun, "done" | "before" | "outs" | "closed" | "darts">, budget?: number): CheckoutBlame | null {
  if (run.done >= puzzle.stages.length || run.done === 0) return null;
  const look = checkoutLookahead(budget);
  for (let k = 0; k < run.done; k++) {
    const before = run.before[k]!;
    const darts = run.outs[k]!;
    const closing = puzzle.closing ?? "finish";
    const after = darts.reduce((c, d, i) => checkoutCloses(closing, c, d, i === darts.length - 1), before);
    const then = checkoutPath(puzzle, k + 1, after, look);
    if (then === null) return null;
    if (then !== "none") continue;
    const other = checkoutPath(puzzle, k, before, look);
    if (!other || other === "none") return null;
    const blocked = puzzle.stages.findIndex((_, i) => i > k && !checkoutOpenTo(puzzle, i, after, look.memo).length);
    return { target: k, darts: darts.map(({ wedge, ring }) => ({ wedge, ring })), blocked: blocked < 0 ? null : blocked, better: other[0]! };
  }
  return null;
}

/** The fewest-darts points: all of them at the round's fewest, none at 1½ times that. */
export function checkoutFewestPoints(thrown: number, fewest: number): number {
  const zero = fewest * CHECKOUT_WEDGES_FEWEST_ZERO;
  return CHECKOUT_WEDGES_FEWEST * Math.max(0, Math.min(1, (zero - thrown) / (zero - fewest)));
}

export function checkoutBustPoints(busts: number): number {
  return Math.max(0, CHECKOUT_WEDGES_BUST - CHECKOUT_WEDGES_BUST_COST * busts);
}
