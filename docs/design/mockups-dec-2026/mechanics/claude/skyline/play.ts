/** High Rise runs its own loop, so its sim is run here: the proof run's taps through the dealt stamp. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { exampleFor } from "../../../../../../scripts/shots/examples";
import recipes from "../../../../../../scripts/shots/round-ends/skyline";
import { skylineGameFor } from "../../../../../../src/lib/arcade/skyline";

const puzzle: any = exampleFor("skyline"), game = skylineGameFor(puzzle.skylineRev);
export default {
  puzzle,
  states(ticks: number[]) {
    const taps = new Set<number>((recipes as any).win.audit(puzzle).taps), out = new Map<number, any>();
    let s: any = game.init(puzzle.seed);
    for (let i = 0; i <= Math.max(...ticks); i++) { if (i && !game.isOver(s)) s = game.step(s, taps.has(i)); if (ticks.includes(i)) out.set(i, structuredClone(s)); }
    return ticks.map((t) => out.get(t));
  },
};
