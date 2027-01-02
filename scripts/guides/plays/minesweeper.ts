import { readFileSync } from "node:fs";

import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { MINES_FLAG, MINES_HIDDEN, MINES_OPEN, minesCleared, minesGeoFor, minesNeighbours, minesweeperGameFor } from "../../../src/lib/arcade/minesweeper";
import { SimRun } from "../plays-lib/simrun";
import type { GuidePlay } from "../record";

const TAP = 1;
/** How long a finger holds before a flag goes in, and how long it then stays. */
const HOLD = 24;
const LINGER = 20;

/** Plays the demo's minefield to a clear from what its numbers prove, one sure square at a time: no square is opened on a guess. */
export default (async (d, notes) => {
  const { seed, minesRev } = d.puzzle as { seed: number; minesRev: number };
  const geo = minesGeoFor(minesRev);
  const nbrs = (c: number) => minesNeighbours(c, geo);
  // Where a square is, from the demo's own touches on (6, 6) and (7, 4).
  const demo = (JSON.parse(readFileSync("scripts/fixtures/staged-demos/minesweeper.json", "utf8")) as { log: { w: number; h: number; clips: { touches: number[][] }[] } }).log;
  const [, , ax, ay] = demo.clips[0]!.touches[0]! as [number, number, number, number];
  const [, , bx, by] = demo.clips[3]!.touches[0]! as [number, number, number, number];
  const [w, h] = [(ax - bx) / 2, by - ay];
  const at = (c: number): [number, number] => [ax + ((c % geo.cols) - 6) * w, ay + (Math.trunc(c / geo.cols) - 6) * h];
  const box = (from: number, to = from): [number, number, number, number] => {
    const [x, y] = at(from);
    const [r, b] = at(to);
    return [(x - w / 2) * demo.w, (y - h / 2) * demo.h, (r - x + w) * demo.w, (b - y + h) * demo.h];
  };

  const game = minesweeperGameFor(minesRev);
  const run = new SimRun(game.init(seed), [] as ArcadeInputEvent[], game as never, 0);
  const wait = (n: number) => {
    for (let i = 0; i < n; i++) run.step(null);
  };
  const act = (c: number, flag: number) => run.step({ t: run.s.tick, k: TAP, a: c, b: flag, c: 0, d: 0 });
  const is = (c: number, what: number) => run.s.open[c] === what;
  /** An open number's hidden squares, and the mines still to be found among them. */
  const left = (c: number) => ({ hidden: nbrs(c).filter((n) => is(n, MINES_HIDDEN)), mines: run.s.nums[c]! - nbrs(c).filter((n) => is(n, MINES_FLAG)).length });
  const open = () => run.s.open.flatMap((v, c) => (v === MINES_OPEN && run.s.nums[c]! > 0 ? [c] : []));
  const sureMine = (c: number) => open().some((n) => left(n).hidden.includes(c) && left(n).hidden.length === left(n).mines);
  const sureSafe = (c: number) => open().some((n) => left(n).hidden.includes(c) && left(n).mines === 0);
  const want = (what: string, ok: boolean) => {
    d.log(what, `tick ${run.s.tick}`);
    if (!ok) throw new Error(`not proved by the board: ${what}`);
  };
  const tap = (c: number, after: number) => {
    run.touch(0, ...at(c));
    wait(5);
    run.touch(2, ...at(c));
    act(c, 0);
    wait(after);
  };
  const flag = (c: number, after: number) => {
    run.touch(0, ...at(c));
    wait(HOLD);
    act(c, 1);
    wait(LINGER);
    run.touch(2, ...at(c));
    wait(after);
  };

  const mine = 67;
  const one = 78;
  notes.one = box(one);
  notes.mine = box(mine);
  wait(20);
  want("the 1 touches one covered square", left(one).hidden.join() === String(mine) && left(one).mines === 1);
  run.start("flag");
  wait(36);
  flag(mine, 30);
  want("the square beside the flag is safe", sureSafe(66));
  tap(66, 60);
  run.end();

  const number = 58;
  notes.number = box(number);
  want("the number has its mine, and two more squares to open", left(number).mines === 0 && left(number).hidden.join() === "47,57");
  run.start("round");
  wait(40);
  tap(number, 90);
  run.end();
  want("both opened", is(47, MINES_OPEN) && is(57, MINES_OPEN));

  const [edge, beside, third] = [49, 48, 37];
  notes.edge = box(edge);
  notes.beside = box(beside);
  notes.pair = box(38, 39);
  notes.third = box(third);
  want("two 1s, two shared squares, one more", left(edge).hidden.join() === "38,39" && left(beside).hidden.join() === "37,38,39" && left(edge).mines === 1 && left(beside).mines === 1);
  want("no single number proves it", !sureSafe(third));
  run.start("compare");
  wait(40);
  tap(third, 100);
  run.end();
  want("it was safe", is(third, MINES_OPEN));

  // The rest, each square proved by one number, or by two as above.
  const plan: [number, number][] = [];
  const next = (): [number, number] => {
    for (const c of run.s.open.keys()) if (is(c, MINES_HIDDEN) && sureMine(c)) return [c, 1];
    for (const c of run.s.open.keys()) if (is(c, MINES_HIDDEN) && sureSafe(c)) return [c, 0];
    throw new Error("nothing is proved");
  };
  const before = run.s;
  while (!minesCleared(run.s)) {
    const [c, f] = next();
    plan.push([c, f]);
    act(c, f);
    wait(4);
  }
  run.s = before;
  run.events.splice(run.events.findIndex((e) => e.t >= before.tick));
  const shown = 4;
  for (const [c, f] of plan.slice(0, -shown)) {
    act(c, f);
    wait(4);
  }
  wait(30);
  run.start("goal");
  wait(20);
  for (const [i, [c, f]] of plan.slice(-shown).entries()) {
    const after = i === shown - 1 ? 0 : 22;
    if (f) flag(c, after);
    else tap(c, after);
  }
  run.end(1900);
  want("the field is clear, and no mine was hit", minesCleared(run.s) && run.s.hits === 0);
  d.log("the last taps", plan.slice(-shown).join(" "));
  return (log) => run.into(log, seed);
}) satisfies GuidePlay;
