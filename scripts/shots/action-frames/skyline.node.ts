import { SKYLINE_REV_PAIRS, skylineAimOf, skylineGameFor, SKYLINE_WORLD_RIGHT } from "../../../src/lib/arcade/skyline";
import { SKYLINE_V15_DEAL } from "../../../src/lib/duel/skylineDealV15.server";
import type { ActionLevel } from "../../action-gameplay-lib";
import { pairsOracle } from "../../skyline-pairs-deal";
import type { ActionFrameRun } from "./types";

/**
 * `oracle` the proof run (all 40 floors, every one true). The others are a hand that is a few px out on every other floor:
 * `hand` builds to the end, `stop<n>` drops nothing after n floors (the clock), `miss<n>` misses for good after n floors, off
 * the roof's right where there is room (`missl<n>`: left) by 6 px; its trims are three times as wide, or a miss could not clear the roof at all.
 */
export function run(level: string, input: string, seed: number | null): ActionFrameRun {
  const s = seed ?? SKYLINE_V15_DEAL[level as ActionLevel][1]!;
  const events: { t: number; a: number }[] = [];
  if (input === "oracle") for (const t of pairsOracle(s, level as ActionLevel).taps) events.push({ t, a: 1 });
  else {
    const m = /^(hand|stop|missl?)(\d*)$/.exec(input);
    if (!m) throw new Error(`skyline: no input ${input}`);
    const stop = m[1] === "hand" ? 99 : Number(m[2] || 12);
    const game = skylineGameFor(SKYLINE_REV_PAIRS, level === "normal" ? null : level);
    let state = game.init(s);
    let free = 24;
    while (!game.isOver(state)) {
      let want = skylineAimOf(state) + [0, 1_400, -300, -2_000, 500, 0, 1_100][state.placed % 7]! * (m[1]!.startsWith("miss") ? 3 : 1);
      let near = 700;
      if (state.placed >= stop) {
        if (m[1] === "stop") want = -1e9;
        const on = state.blocks[state.placed]!;
        const right = on.x + on.w + 1_536;
        want = m[1] === "missl" || right + state.w > SKYLINE_WORLD_RIGHT ? on.x - state.w - 1_536 : right;
        near = 1_000;
        if (m[1] === "stop") near = -1;
      }
      const tap = state.tick >= free && Math.abs(state.x - want) <= near;
      if (tap) {
        events.push({ t: state.tick + 1, a: 1 });
        free = state.tick + 34;
      }
      state = game.step(state, tap);
    }
    console.log(`skyline ${level} ${input}: ${state.placed} floors, ${state.missed ? "missed" : "stands"}, tick ${state.tick}`);
  }
  return { seed: s, level, events: events as never };
}
