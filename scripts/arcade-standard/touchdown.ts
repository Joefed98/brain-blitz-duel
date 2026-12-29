/**
 * arcade-standard-check's entry for `touchdown` (Touchdown, touchdownRev 2, 22 Dec 2026, the gameplay record;
 * docs/arcade-standard/touchdown.md "touchdownRev 2"). Revision 1's own assertions (120 / 30 / 30 / 20) are in
 * touchdown-check, section 5b.
 *
 * Perfect runs are the oracle's logs on Normal's own deal seeds through the server replay (all five pads, every grade
 * perfect, inside the fuel and time pars). The core is the pads landed on a straight line; precision is a landing's four
 * grades; efficiency and speed need all five pads.
 */
import {
  TD_RUN_TICKS, TOUCHDOWN2_STD_SPEC, touchdown2Supply, touchdownGameFor, touchdownInit, touchdownStdParts, type TouchdownLanding, type TouchdownState,
} from "../../src/lib/arcade/touchdown";
import { TOUCHDOWN2_DEAL_NORMAL } from "../../src/lib/duel/touchdownDealV2.server";
import { touchdown2OracleRun } from "../touchdown2-oracle";
import type { StdEntry } from "./entry";

const game = touchdownGameFor("normal", 2);
const rec = (s: TouchdownState) => Object.fromEntries((touchdownStdParts(s) ?? []).map((p) => [p.key, p.points]));
const maxes = (s: TouchdownState) => Object.fromEntries((touchdownStdParts(s) ?? []).map((p) => [p.key, p.max]));

let base: TouchdownState | null = null;
const init = () => (base ??= touchdownInit(3, "normal", 2));
const landing = (grades?: TouchdownLanding["grades"]): TouchdownLanding => ({ vy: 0, off: 0, soft: 0, centre: 0, fuel: 0, tilt: 0, vx: 0, ...(grades ? { grades } : {}) });
const lands = (n: number, grades?: TouchdownLanding["grades"]) => Array.from({ length: n }, () => landing(grades));
/** A state with `n` pads landed and none of them graded, all the fuel burnt, at the buzzer: the core alone. */
function coreOnly(n: number): TouchdownState {
  const s = init();
  return { ...s, acted: 1, ended: 2, why: 3, used: touchdown2Supply(s.lv), tick: TD_RUN_TICKS, endTick: TD_RUN_TICKS, landings: lands(n) };
}

export const entry: StdEntry = {
  type: "touchdown",
  field: "touchdownRev",
  rev: 2,
  before: 1,
  parts: TOUCHDOWN2_STD_SPEC.parts,
  spec: TOUCHDOWN2_STD_SPEC,
  perfect: () =>
    TOUCHDOWN2_DEAL_NORMAL.slice(0, 2).map((seed) => {
      const r = touchdown2OracleRun(seed, "normal").result;
      return { label: `Normal deal seed ${seed}'s oracle run through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
    }),
  played: () => [
    { label: "a turn, then the clock with no pad landed", score: game.score({ ...init(), acted: 1, ended: 2, why: 3, crashes: 5 }), want: 1 },
    { label: "two rough pads, then out of fuel", score: game.score({ ...init(), acted: 1, ended: 2, why: 2, landings: lands(2, [0, 0, 0, 0]) }), want: 48 },
  ],
  idle: () => [
    { label: "an untouched init(12)", score: game.score(touchdownInit(12, "normal", 2)) },
    { label: "no input, the craft crashing to the buzzer", score: game.score({ ...touchdownInit(12, "normal", 2), ended: 2, why: 3, crashes: 8 }) },
  ],
  help: { terms: ["pad", "fuel", "perfect"] },
  core: { fullAt: init().lv.pads, at: coreOnly, parts: touchdownStdParts },
  // Revision 1 keeps its own parts (Pads landed 120, Softness 30, Centre 30, Fuel 20).
  older: () => touchdownStdParts({ ...init(), rev: 0, acted: 1 }) === null && maxes({ ...touchdownInit(3, "normal"), acted: 1 })["core"] === 120,
  extra(ok) {
    const s = init();
    const lv = s.lv;
    const part = (st: TouchdownState, key: string) => touchdownStdParts(st)!.find((p) => p.key === key)!.points;
    const won = (o: Partial<TouchdownState>): TouchdownState => ({ ...s, acted: 1, ended: 1, landings: lands(5, [2, 2, 2, 2]), used: 0, endTick: 0, ...o });
    ok(part(won({}), "precision") === 60 && part(won({ landings: lands(5, [1, 1, 1, 1]) }), "precision") === 40 && part(won({ landings: lands(5, [0, 0, 0, 0]) }), "precision") === 20, "touchdown: precision 3 perfect, 2 good, 1 rough for each of four grades a pad");
    ok(part(won({ landings: [landing([2, 1, 0, 2])] }), "precision") === 9, "touchdown: a landing's four grades add up");
    ok(part(won({ used: lv.parUsed! }), "efficiency") === 20 && part(won({ used: touchdown2Supply(lv) }), "efficiency") === 0, "touchdown: efficiency is full at the fuel par and 0 with every tank burnt");
    ok(part(won({ endTick: lv.parTick! }), "speed") === 20 && part(won({ endTick: TD_RUN_TICKS }), "speed") === 0, "touchdown: speed is full at the time par and 0 at the buzzer");
    const four = won({ ended: 2, landings: lands(4, [2, 2, 2, 2]) });
    ok(part(four, "efficiency") === 0 && part(four, "speed") === 0, "touchdown: efficiency and speed need all five pads");
  },
};
