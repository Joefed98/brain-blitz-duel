import { bfCells, blockfallGameFor, BF_HIDDEN, BF_INPUT_DROP, BF_INPUT_MOVE, BF_INPUT_TURN, type BfState } from "../../../src/lib/arcade/blockfall";
import { blockzoneLayout } from "../../../src/lib/arcade/blockzoneNeon.renderer";
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import type { GuidePlay, Notes } from "../record";
import { SimRun } from "../plays-lib/simrun";

/** The example's pieces: turns, then columns. The first eleven are the demo's (scripts/staged-demos/games/blockfall.ts): the fifth
 *  clears a row and the eleventh starts a cascade. The rest fill four rows but for the last column, and the long piece goes down it. */
const PLAN: [turns: number, columns: number][] = [[1, 4], [0, -1], [2, -3], [0, -1], [0, 2], [1, -3], [2, 3], [1, -4], [0, 4], [0, -1], [3, 2]];
const REST: [turns: number, columns: number][] = [[1, -1], [1, -4], [0, 3], [1, -4], [0, 3], [3, -1], [1, 1], [3, -2], [1, 1], [1, 4]];

const W = 390;
const H = 776;
const L = blockzoneLayout(W, H);

/** Played in the game's own sim: the inputs are the play screen's, a column a step and one flick. */
export function playBlockfall(seed: number, rest: [number, number][], log: (s: string) => void, notes: Notes) {
  const game = blockfallGameFor(6);
  const run = new SimRun<BfState>(game.init(seed), [], game as never, 0);
  const ev = (k: number, a = 0): ArcadeInputEvent => ({ t: run.s.tick + 1, k, a, b: 0, c: 0, d: 0 });
  const wait = (ticks: number) => void run.to(run.s.tick + ticks);
  const finger = (kind: 0 | 1 | 2, x: number, y: number) => run.touch(kind, x / W, y / H);
  const landed = () => {
    for (let i = 0; i < 200 && run.s.chain; i++) run.step();
  };
  const quick = ([turns, cols]: [number, number], drop = true) => {
    wait(3);
    for (let i = 0; i < turns; i++) run.step(ev(BF_INPUT_TURN, 1));
    if (cols) run.step(ev(BF_INPUT_MOVE, cols));
    if (!drop) return;
    run.step(ev(BF_INPUT_DROP));
    landed();
    wait(2);
  };
  /** One piece as a thumb plays it: a drag, taps, a flick down. */
  const slow = ([turns, cols]: [number, number], o: { first: number; slide: number; rest: number; turnFirst?: true }) => {
    const y = 300;
    let x = L.x + (run.s.piece.x + 1.5) * L.s;
    wait(o.first);
    const turn = () => {
      for (let i = 0; i < turns; i++) {
        finger(0, x, y);
        run.step();
        wait(4);
        finger(2, x, y);
        run.step(ev(BF_INPUT_TURN, 1));
        wait(22);
      }
    };
    if (o.turnFirst) turn();
    finger(0, x, y);
    wait(8);
    const from = x;
    let sent = 0;
    for (let i = 1; i <= o.slide; i++) {
      const f = i / o.slide;
      const e = f < 0.5 ? 2 * f * f : 1 - (1 - f) * (1 - f) * 2;
      x = from + cols * L.s * e;
      finger(1, x, y);
      const due = Math.round(cols * e);
      run.step(due !== sent ? ev(BF_INPUT_MOVE, due - sent) : null);
      sent = due;
    }
    wait(6);
    finger(2, x, y);
    if (!o.turnFirst) {
      wait(22);
      turn();
    }
    wait(o.rest);
    finger(0, x, y);
    wait(7);
    for (let i = 1; i <= 6; i++) {
      finger(1, x, y + i * 30);
      run.step(i === 5 ? ev(BF_INPUT_DROP) : null);
    }
    finger(2, x, y + 180);
  };
  const show = (what: string) => {
    const s = run.s;
    log(`${what}: tick ${s.tick}, ${s.pieces} pieces, ${s.lines} rows, ${s.pts} points, next ${s.queue.slice(0, 3)}, now ${s.piece.shape}\n${Array.from({ length: 8 }, (_, y) => s.board.slice((y + 14) * 10, (y + 15) * 10).map((v) => v || ".").join("")).join("\n")}`);
  };
  const want = (what: string, ok: boolean) => {
    if (!ok) throw new Error(`off the plan: ${what}`);
  };
  /** Boxes of the well, in px of the play region. */
  const cells = (x: number, y: number, w: number, h: number) => [L.x + x * L.s, L.y + (y - BF_HIDDEN) * L.s, w * L.s, h * L.s];

  wait(20);
  for (const p of PLAN.slice(0, 4)) quick(p);
  run.start("goal");
  slow(PLAN[4]!, { first: 14, slide: 30, rest: 4 });
  landed();
  wait(50);
  run.end();
  want("one row", run.s.lines === 1);
  run.start("control");
  slow(PLAN[5]!, { first: 20, slide: 50, rest: 26 });
  wait(45);
  run.end();
  for (const p of PLAN.slice(6, 10)) quick(p);
  quick(PLAN[10]!.map((v, i) => (i ? 0 : v)) as [number, number], false);
  show("before the cascade");
  run.start("cascade");
  slow([0, PLAN[10]![1]], { first: 20, slide: 36, rest: 20 });
  landed();
  wait(45);
  run.end();
  show("after the cascade");
  want("three more rows", run.s.lines === 4 && run.s.chained === 2);
  for (const p of rest.slice(0, -1)) quick(p);
  show("before the four");
  if (rest.length) {
    const before = run.s;
    run.start("four");
    slow(rest.at(-1)!, { first: 30, slide: 40, rest: 26, turnFirst: true });
    landed();
    wait(50);
    run.end();
    show("after the four");
    want("four rows at once", run.s.quads === 1 && run.s.pts! - before.pts! === 18);
    const col = Math.min(...bfCells(0, rest.at(-1)![0]).map(([x]) => x)) + 3 + rest.at(-1)![1];
    notes.gap = cells(col, 18, 1, 4);
  }
  return run;
}

export default (async (d, notes) => {
  const { seed } = d.puzzle as { seed: number };
  return (log) => playBlockfall(seed, REST, (s) => d.log(s), notes).into(log, seed);
}) satisfies GuidePlay;
