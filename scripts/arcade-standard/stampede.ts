/**
 * arcade-standard-check's entry for `stampede` (Stampede, stampedeRev 1, 27 Dec 2026; docs/arcade-standard/stampede.md): born
 * on the standard. The perfect runs are the perfect player's on the dealt seeds at every level, through the server replay
 * (stampede-check proves the whole deal).
 */
import { ST_RUN_TICKS, ST_STD_SPEC_V2, STAMPEDE_REV_DEALT, stampedeGameFor, stInit, stRoad, stStdParts, type StState } from "../../src/lib/arcade/stampede";
import { replayStampedeRun } from "../../src/lib/duel/stampede";
import { STAMPEDE_DEAL } from "../../src/lib/duel/stampedeDeal.server";
import { stampedeBest } from "../stampede-players";
import type { StdEntry } from "./entry";

const rec = (s: StState) => Object.fromEntries((stStdParts(s) ?? []).map((p) => [p.key, p.points]));
const maxes = (s: StState) => Object.fromEntries((stStdParts(s) ?? []).map((p) => [p.key, p.max]));
const SEED = STAMPEDE_DEAL.normal[0]!;
const road = stRoad(SEED, "normal");
const game = stampedeGameFor("normal");
/** Out of time with `v` in a hundred of the gates' pay and nothing else. */
const gatesOnly = (v: number): StState => ({ ...stInit(SEED), tick: ST_RUN_TICKS, ended: 4, endTick: ST_RUN_TICKS, acted: 1, pay: v * road.gates });

export const entry: StdEntry = {
  type: "stampede",
  field: "stampedeRev",
  rev: STAMPEDE_REV_DEALT,
  parts: ST_STD_SPEC_V2.parts,
  spec: ST_STD_SPEC_V2,
  perfect: () =>
    (["easy", "normal", "hard", "expert"] as const).flatMap((level) =>
      STAMPEDE_DEAL[level].slice(0, 3).map((seed) => {
        const r = replayStampedeRun(seed, stampedeBest(seed, level, STAMPEDE_REV_DEALT).raw, level, STAMPEDE_REV_DEALT);
        return { label: `${level} deal seed ${seed}'s perfect player through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
      }),
    ),
  played: () => [
    { label: "a touch, then nobody left at once", score: game.score({ ...stInit(SEED), tick: 60, ended: 3, endTick: 60, acted: 1 }), want: 1 },
    { label: "half the gates' pay, short at the first wall", score: game.score({ ...gatesOnly(50), ended: 2 }), want: 50 },
  ],
  idle: () => [
    { label: "an untouched init", score: game.score(stInit(SEED)) },
    { label: "no input, run on into the gates", score: game.score({ ...gatesOnly(40), acted: 0 }) },
  ],
  help: { terms: ["best split", "wall", "saw and mob", "steered"] },
  core: { fullAt: 100, at: gatesOnly, parts: stStdParts },
  older: () => stStdParts({ ...stInit(SEED), rev: 0, acted: 1 }) === null,
  extra(ok) {
    const at = (over: Partial<StState>) => rec({ ...gatesOnly(0), ...over });
    ok([0, 1, 2, 3].map((walls) => at({ own: walls, walls }).walls).join() === "0,16,33,50", "stampede: 16 or 17 for each wall, 50 for all three");
    ok(at({ walls: 3 }).walls === 0, "stampede: a wall nobody steered to pays nothing");
    ok(at({ clean: road.traps }).traps === 30 && at({ clean: road.traps - 1 }).traps! < 30, "stampede: clean passes are full only with every trap passed clean");
    const need = Math.floor((road.men * 80) / 100);
    ok(at({ men: need }).men === 20 && at({ men: need - 1 }).men! < 20 && at({ men: road.men }).men === 20, "stampede: the men are full at 80 in 100 of those waiting");
  },
};
