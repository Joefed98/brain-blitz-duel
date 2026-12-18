/**
 * arcade-standard-check's entry for `goldrush` (Gold Rush, goldrushRev 1, Retro, Dec 2026; docs/arcade-standard/goldrush.md):
 * born on the standard, on STANDARD_ROSTER since the game was registered.
 *
 * Perfect runs are the oracle's logs on Normal's own deal seeds through the server replay (every gem of all three depths
 * carried out, no life lost, the par lamp left). The core is the gems' value carried out on a straight line, full at
 * every gem of all three depths; escape 40 by the lamp left; lives 25; depth 5 a depth.
 */
import {
  GOLDRUSH_STD_SPEC, goldrushFullValue, goldrushGameFor, goldrushInit, goldrushStdParts, GR_LIVES, type GoldrushState,
} from "../../src/lib/arcade/goldrush";
import { GOLDRUSH_DEAL_NORMAL } from "../../src/lib/duel/goldrushDeal.server";
import { goldrushOracleRun } from "../goldrush-oracle";
import type { StdEntry } from "./entry";

const game = goldrushGameFor("normal");
const rec = (s: GoldrushState) => Object.fromEntries((goldrushStdParts(s) ?? []).map((p) => [p.key, p.points]));
const maxes = (s: GoldrushState) => Object.fromEntries((goldrushStdParts(s) ?? []).map((p) => [p.key, p.max]));

let base: GoldrushState | null = null;
const init = () => (base ??= goldrushInit(3, "normal"));
/** An escape carrying `value` worth of gems with nothing else earned (one life, no lamp left, no depth counted). */
function coreOnly(value: number): GoldrushState {
  const s = init();
  return { ...s, acted: 1, ended: 1, why: 0, endTick: 600, tick: 600, lampLeft: 0, lives: 1, reached: 0, banked: Math.ceil(value / 4), bankedValue: value };
}

/** The deal seeds the perfect runs replay (Normal's first two; goldrush-check proves every list at every level). */
export const GOLDRUSH_ENTRY_SEEDS = [0, 1] as const;

export const entry: StdEntry = {
  type: "goldrush",
  field: "goldrushRev",
  rev: 1,
  parts: GOLDRUSH_STD_SPEC.parts,
  spec: GOLDRUSH_STD_SPEC,
  perfect: () =>
    GOLDRUSH_ENTRY_SEEDS.map((i) => {
      const seed = GOLDRUSH_DEAL_NORMAL[i]!;
      const r = goldrushOracleRun(seed, "normal").result;
      return { label: `Normal deal seed ${seed}'s oracle run through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
    }),
  played: () => [
    { label: "a move, then crushed with an empty pack", score: game.score({ ...init(), acted: 1, ended: 2, why: 1, endTick: 200, tick: 200, reached: 0 }), want: 1 },
    { label: "a move, a pack of 5 lost at depth 2", score: game.score({ ...init(), acted: 1, ended: 2, why: 3, endTick: 900, tick: 900, pack: 5, packValue: 26, reached: 2 }) },
  ],
  idle: () => [
    { label: "an untouched init(12)", score: game.score(goldrushInit(12, "normal")) },
    { label: "no input, the lamp out at depth 1", score: game.score({ ...goldrushInit(12, "normal"), ended: 2, why: 3, lamp: 0, tick: 1500, endTick: 1500 }) },
  ],
  help: { terms: ["gem", "lamp", "depth"] },
  core: { fullAt: goldrushFullValue(init().lv), at: coreOnly, parts: goldrushStdParts },
  older: () => goldrushStdParts({ ...init(), rev: 0, acted: 1 }) === null,
  extra(ok) {
    const s = init();
    const part = (st: GoldrushState, key: string) => goldrushStdParts(st)!.find((p) => p.key === key)!.points;
    const out = { ...s, acted: 1, ended: 1, why: 0, endTick: 900, tick: 900, banked: 3, bankedValue: 12, lives: GR_LIVES, reached: 1 };
    ok(part({ ...s, acted: 1, ended: 2, why: 1, pack: 20, packValue: 120 }, "core") === 0, "goldrush: a pack not carried out scores no gems");
    ok(part({ ...out, lampLeft: s.lv.parLamp }, "escape") === 40 && part({ ...out, lampLeft: s.lv.parLamp + 600 }, "escape") === 40, "goldrush: escape is full with the par lamp left or more");
    ok(part({ ...out, lampLeft: 0 }, "escape") === 0 && part({ ...out, lampLeft: s.lv.parLamp / 2 }, "escape") === 20, "goldrush: escape falls on a straight line to 0 with the lamp out");
    ok(part({ ...s, acted: 1, ended: 2, why: 3, lampLeft: 999 }, "escape") === 0, "goldrush: no escape points without climbing out");
    ok(part(out, "lives") === 25 && part({ ...out, lives: 2 }, "lives") === 12 && part({ ...out, lives: 1 }, "lives") === 0, "goldrush: lives 25 with three kept, 12 with two, 0 with one");
    ok(part({ ...out, lives: 3, ended: 2, why: 2 }, "lives") === 0, "goldrush: no lives points without climbing out");
    ok(part({ ...out, reached: 1 }, "depth") === 5 && part({ ...out, reached: 3 }, "depth") === 15 && part({ ...out, ended: 2, why: 1, reached: 2 }, "depth") === 10, "goldrush: 5 a depth reached, escape or not");
    ok(goldrushFullValue(s.lv) === 8 * 19, "goldrush: Normal's core is full at every gem of three depths (8 × (4 + 6 + 9))");
  },
};
