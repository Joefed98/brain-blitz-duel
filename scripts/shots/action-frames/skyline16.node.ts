import { skylineGameFor } from "../../../src/lib/arcade/skyline";
import { SKYLINE_REV_THROW } from "../../../src/lib/arcade/skylineThrow";
import { SKYLINE_V16_DEAL } from "../../../src/lib/duel/skylineDealV16.server";
import type { ActionLevel } from "../../action-gameplay-lib";
import { throwOracle } from "../../skyline-throw-deal";
import { HANDS, thrower } from "../../skyline-throw-players";
import type { ActionFrameRun } from "./types";

/**
 * `oracle` the proof run; `master`, `good`, `beginner` a made-up player; `miss<n>` a good player who throws wide for good after
 * n floors; `stop<n>` a master who throws nothing more after n floors (the clock). The ticks of what happened are printed.
 */
export function run(level: string, input: string, seed: number | null): ActionFrameRun {
  const s = seed ?? SKYLINE_V16_DEAL[level as ActionLevel][1]!;
  const game = skylineGameFor(SKYLINE_REV_THROW, level === "normal" ? null : level);
  const events: { t: number; a: number }[] = [];
  let state = game.init(s);
  const taps = input === "oracle" ? new Set(throwOracle(s, level as ActionLevel).taps) : null;
  const m = /^(miss|stop)(\d+)$/.exec(input);
  const tap = taps ? null : thrower(HANDS[m ? (m[1] === "miss" ? "good" : "master") : (input as "master")], s);
  const said: string[] = [];
  while (!game.isOver(state)) {
    let go = taps ? taps.has(state.tick + 1) : tap!(state);
    if (m && state.placed >= Number(m[2])) go = m[1] === "miss" && state.thr!.hang === 12;
    if (go) events.push({ t: state.tick + 1, a: 1 });
    const was = state.thr!.marks;
    state = game.step(state, go);
    const now = state.thr!.marks;
    for (const k of ["lean", "level", "snap", "set", "lost", "both", "land"] as const) if (now[k] !== was[k]) said.push(`${k === "land" ? "land" + now.landK : k}@${state.tick}`);
  }
  console.log(`skyline16 ${level} ${input} seed ${s}: ${state.placed} floors, ${game.score(state)} points, ${state.missed ? "missed" : "stands"}, tick ${state.tick}\n  ${said.join(" ")}`);
  return { seed: s, level, events: events as never };
}
