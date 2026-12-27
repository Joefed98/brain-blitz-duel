/**
 * Two toy games for live-field-check, one for each shape that has a helper, and small enough to read as examples of "How to
 * add a game" (docs/live/server-plan.md). Never dealt, and in no registry.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { boardsGame, type BoardsState } from "../src/lib/live/field/boards";
import { FieldPhone } from "../src/lib/live/field/phone";
import type { FieldClientMessage } from "../src/lib/live/field/protocol";
import { turnsGame, type TurnsState } from "../src/lib/live/field/turns";
import { simRandom, type SimBot } from "./live-field-sim";

const PRESS = 10;
const RANGES = [{ k: PRESS, a: [0, 9], b: [0, 100], c: [0, 0], d: [0, 0] }] as const;
const RUN = 45 * 60;
const count = (points: readonly [number, number]) => ({ points: [...points], winner: points[0] === points[1] ? null : points[0] > points[1] ? 0 : 1 });

/* Separate boards: press the digit the board asks for; five right in a row sends two digits to the other's queue. */

export interface DigitBoard {
  rng: number;
  queue: number;
  streak: number;
  cleared: number;
  presses: number;
}
const nextDigit = (rng: number): number => (Math.imul(rng, 1103515245) + 12345) & 0x7fffffff;
export const digitOf = (b: DigitBoard): number => (b.rng >>> 8) % 10;

export const toyBoards = boardsGame<DigitBoard>({
  id: "toyboards", rev: 1, runTicks: RUN, travelTicks: 90, inputRanges: RANGES,
  init: (seed) => ({ rng: seed & 0x7fffffff, queue: 5, streak: 0, cleared: 0, presses: 0 }),
  step: (board, input, landing) => {
    const b = { ...board, queue: board.queue + landing.reduce((n, [rows = 0]) => n + rows, 0) };
    if (!input) return { board: b };
    b.presses++;
    const right = input.a === digitOf(b);
    b.streak = right ? b.streak + 1 : 0;
    if (right) Object.assign(b, { rng: nextDigit(b.rng), queue: Math.max(0, b.queue - 1), cleared: b.cleared + 1 });
    return b.streak && b.streak % 5 === 0 ? { board: b, sent: [[2]] } : { board: b };
  },
  isOver: (boards) => boards.some((b) => b.queue >= 60),
  standing: ([a, b]) => count([a.cleared, b.cleared]),
  score: (r, seat) => Math.min(200, r.points[seat]!),
  sums: (b) => [b.rng, b.queue, b.streak, b.cleared, b.presses],
});

/** Presses the digit it sees, two or three times a second, sometimes two at once, and now and then a wrong one. */
export class DigitBot implements SimBot<BoardsState<DigitBoard>> {
  readonly phone = new FieldPhone(toyBoards);
  /** Whether this player's own board, as drawn, ever went back on a press or a digit. */
  corrected = 0;
  private readonly below: (n: number) => number;
  private wait = 0;
  private cleared = 0;
  constructor(seed: number) {
    this.below = simRandom(seed);
  }
  frame(now: number, dt: number): void {
    const frames = this.phone.frames(now);
    const s = frames[frames.length - 1];
    if (!s || this.phone.phase !== "playing") return;
    const mine = s.boards[this.phone.seat as 0 | 1];
    if (mine.cleared < this.cleared) this.corrected++;
    this.cleared = mine.cleared;
    if ((this.wait -= dt) > 0 || s.tick < 1) return;
    this.wait = 250 + this.below(300);
    const digit = this.below(12) === 0 ? this.below(10) : digitOf(mine);
    this.phone.input(PRESS, [digit], now);
    if (this.below(6) === 0) this.phone.input(PRESS, [digitOf({ ...mine, rng: nextDigit(mine.rng) })], now);
  }
}

/* Turns on one table: slide a puck of strength 1 to 100 at a mark; the nearer one after two shots each takes the end. */

export interface SlideTable {
  x: number;
  v: number;
  shot: number;
  best: readonly [number, number];
  ends: readonly [number, number];
}
const MARK = 600 * 256;
export const toyTurns = turnsGame<SlideTable>({
  id: "toyturns", rev: 1, runTicks: RUN, turnTicks: 240, inputRanges: RANGES,
  init: () => ({ x: 0, v: 0, shot: 0, best: [MARK, MARK], ends: [0, 0] }),
  step: (t, input: ArcadeInputEvent | null) => {
    if (t.v > 0) return { ...t, x: t.x + t.v, v: Math.max(0, t.v - 24) };
    return input ? { ...t, x: 0, v: 1200 + input.b * 24 } : t;
  },
  resting: (t) => t.v === 0,
  settle: (t, seat, ranOut) => {
    const best: [number, number] = [...t.best];
    if (!ranOut) best[seat as 0 | 1] = Math.min(best[seat as 0 | 1], Math.abs(MARK - t.x));
    if (t.shot < 3) return { table: { ...t, x: 0, best, shot: t.shot + 1 }, next: 1 - seat };
    const won = best[0] === best[1] ? null : best[0] < best[1] ? 0 : 1;
    const ends: [number, number] = [t.ends[0] + (won === 0 ? 1 : 0), t.ends[1] + (won === 1 ? 1 : 0)];
    return { table: { x: 0, v: 0, shot: 0, best: [MARK, MARK], ends }, next: 1 - seat };
  },
  isOver: (t) => t.ends[0] >= 8 || t.ends[1] >= 8,
  standing: (t) => count(t.ends),
  score: (r, seat) => Math.min(200, 25 * r.points[seat]!),
  sums: (t) => [t.x, t.v, t.shot, ...t.best, ...t.ends],
});

/** Shows its aim while it thinks, then shoots; now and then it lets the clock run out. */
export class SlideBot implements SimBot<TurnsState<SlideTable>> {
  readonly phone = new FieldPhone(toyTurns);
  private readonly below: (n: number) => number;
  private turn = -1;
  private wait = 0;
  constructor(seed: number) {
    this.below = simRandom(seed);
  }
  frame(now: number, dt: number): FieldClientMessage | null {
    const frames = this.phone.frames(now);
    const s = frames[frames.length - 1];
    if (!s || this.phone.phase !== "playing" || s.turn !== this.phone.seat || s.moving || s.tick < 1) return null;
    if (s.turns !== this.turn) {
      this.turn = s.turns;
      this.wait = this.below(12) === 0 ? 9_000 : 400 + this.below(900);
    }
    if (this.wait === Infinity) return null;
    if ((this.wait -= dt) <= 0) {
      this.wait = Infinity;
      this.phone.input(PRESS, [0, this.below(101)], now);
    }
    return this.below(6) === 0 ? this.phone.show([this.below(100)], now) : null;
  }
}
