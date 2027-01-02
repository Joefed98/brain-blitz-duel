import { FC_COLS, fcAllHome, fcBestTarget, fcCellIndex, FC_INPUT_MOVE, FC_INPUT_TAP, freecellV8Game, type FcState } from "../../../src/lib/arcade/cards/freecell";
import { fcCardBox } from "../../../src/lib/arcade/cards/freecell.renderer";
import { fcBestSolution } from "../../../src/lib/arcade/cards/freecellSolver";
import { fcSignedLayout } from "../../../src/lib/arcade/cards/freecellSigned.renderer";
import { signedView } from "../../../src/lib/arcade/cards/signedDeck.renderer";
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import type { GuidePlay, Notes } from "../record";
import { SimRun } from "../plays-lib/simrun";

const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10"];
const nameOf = (c: number) => `${RANKS[c % 13]}${"♠♥♦♣"[Math.floor(c / 13)]}`;

/**
 * The example deal in its fewest moves, by the game's own solver, played in the game's own sim by taps (a drag where a tap would
 * send the card elsewhere). The eleventh move on is the lesson: two cards built down, a column emptied, a run begun in it.
 */
export function playFreecell(seed: number, size: { w: number; h: number }, log: (s: string) => void, notes: Notes) {
  const game = freecellV8Game("normal");
  const start = game.init(seed);
  const moves = fcBestSolution(start, 60_000)!;
  const run = new SimRun<FcState>(start, [], game as never, 0);
  const { k, h, u } = signedView({ width: size.w, height: size.h } as never);
  const wait = (ticks: number) => void run.to(run.s.tick + ticks);
  const box = (pile: number, index: number): [number, number, number, number] => {
    const layout = fcSignedLayout(run.s, h, u);
    const b = fcCardBox(run.s, pile, index, layout);
    return [b.x * k, b.y * k, b.w * k, b.h * k];
  };
  /** Where a thumb meets a card: near the top of a covered one. */
  const spot = (pile: number, index: number): [number, number] => {
    const [x, y, w] = box(pile, index);
    return [(x + w / 2) / size.w, (y + (pile >= FC_COLS ? 30 : index === run.s.cols[pile]!.length - 1 ? 44 : 24)) / size.h];
  };
  let n = 0;
  const go = (seen: boolean, after: number) => {
    const [from, index, to] = moves[n]!;
    const s = run.s;
    const card = from < FC_COLS ? s.cols[from]![index]! : s.cells[fcCellIndex(from, s.cells.length)]!;
    const best = fcBestTarget(s, from, index);
    const tap = best === to || (best < FC_COLS && to < FC_COLS && !s.cols[best]!.length && !s.cols[to]!.length);
    if (tap && best !== to) for (const m of moves as unknown as number[][]) for (const i of [0, 2]) m[i] = m[i] === to ? best : m[i] === best ? to : m[i]!;
    const at = spot(from, index);
    run.touch(0, ...at);
    if (seen) wait(5);
    run.touch(2, ...at);
    run.step({ t: run.s.tick + 1, k: tap ? FC_INPUT_TAP : FC_INPUT_MOVE, a: from, b: index, c: tap ? 0 : to, d: 0 } as ArcadeInputEvent);
    if (run.s.moves !== s.moves + 1) throw new Error(`move ${n + 1} (${nameOf(card)}) was refused`);
    n++;
    log(`tick ${run.s.tick}, move ${n}: ${nameOf(card)}${tap ? "" : " dragged"}, home ${run.s.home.join(" ")}`);
    wait(after);
  };
  wait(70);
  run.start("tap");
  wait(45);
  go(true, 75);
  wait(0);
  go(true, 80);
  run.end();
  while (n < 10) go(false, 11);
  wait(30);
  run.start("down");
  notes.eight = box(1, run.s.cols[1]!.length - 1);
  notes.seven = box(3, run.s.cols[3]!.length - 1);
  wait(20);
  go(true, 70);
  go(true, 75);
  run.end();
  run.start("column");
  wait(20);
  go(true, 42);
  const [x, y, w, hh] = box(3, 0);
  notes.column = [x, y, w, hh];
  go(true, 62);
  notes.columnAt = run.at();
  if (run.s.cols[3]!.length) throw new Error("the column is not empty");
  for (let i = 0; i < 4; i++) go(true, 48);
  wait(20);
  run.end();
  if (run.s.cols[3]!.length !== 4) throw new Error("no run in the column");
  while (n < moves.length - 3) go(false, 11);
  wait(40);
  run.start("home");
  wait(20);
  go(true, 50);
  go(true, 70);
  go(true, 0);
  run.end(1500);
  if (!fcAllHome(run.s)) throw new Error("not all home");
  return run;
}

export default (async (d, notes) => {
  const { seed } = d.puzzle as { seed: number };
  return (log) => playFreecell(seed, { w: log.w, h: log.h }, (s) => d.log(s), notes).into(log, seed);
}) satisfies GuidePlay;
