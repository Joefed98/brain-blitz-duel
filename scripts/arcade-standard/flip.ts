/**
 * arcade-standard-check's entry for `flip` (Roofbound, flipRev 16, the cave of forty gates, Action;
 * docs/arcade-standard/flip.md "flipRev 16"). Perfect runs are the planner's (flip-cave-oracle.ts) through the server's grade
 * on dealt seeds at every level; the core is 4 a clean gate on a straight line, gold landings 4 each and ten pay. The older
 * stamps' entries (flipRev 13 and 15) are proved beside it (scripts/arcade-standard-archive/flip.ts, release-standard.ts).
 */
import { flipGameFor } from "../../src/lib/arcade/flip";
import { CAVE_LEVELS_LIST, CAVE_STD_SPEC, caveGames, caveInit, caveStdParts, CV, FLIP_REV_CAVE, type CaveState } from "../../src/lib/arcade/flipCave";
import { revealStdParts } from "../../src/lib/arcade/revealStdParts";
import { FLIP_V16_DEAL } from "../../src/lib/duel/flipDealV16.server";
import { caveProof } from "../flip-cave-deal";
import { caveSolve } from "../flip-cave-oracle";
import type { StdEntry } from "./entry";

const rec = (s: CaveState) => Object.fromEntries(caveStdParts(s).map((p) => [p.key, p.points]));
const maxes = (s: CaveState) => Object.fromEntries(caveStdParts(s).map((p) => [p.key, p.max]));
/** Normal's cave with so many clean gates and gold landings. */
const run = (clean: number, golds = 0): CaveState => {
  const s = caveInit(1, "normal");
  return { ...s, acted: 1, tick: CV.runTicks, ended: 1, cave: { ...s.cave, clean, golds } };
};

export const entry: StdEntry = {
  type: "flip",
  field: "flipRev",
  rev: FLIP_REV_CAVE,
  before: 15,
  parts: CAVE_STD_SPEC.parts,
  spec: CAVE_STD_SPEC,
  liveSpec: true,
  perfect: () =>
    CAVE_LEVELS_LIST.flatMap((level) =>
      FLIP_V16_DEAL[level].slice(0, 3).map((seed) => {
        const r = caveProof(seed, level, caveSolve(seed, level)!.events);
        return { label: `${level} seed ${seed}'s planned run through the server's grade`, score: r.flagged ? -1 : r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
      }),
    ),
  played: () => [{ label: "a tap that won nothing", score: caveGames.normal.score(run(0)), want: 1 }],
  idle: () => [{ label: "an untouched init(12)", score: caveGames.normal.score(caveInit(12, "normal")) }],
  help: { terms: ["Clean gates", "Gold landings"] },
  core: { fullAt: CV.gates, at: (v: number) => run(v), parts: (s: CaveState) => caveStdParts(s) },
  extra(ok) {
    ok(rec(run(40, 10)).gold === 40 && rec(run(40, 12)).gold === 40 && rec(run(40, 9)).gold === 36, "flip: gold landings 4 each, ten of the twelve pay");
    // flipRev 15 (its stored rounds) keeps its own parts.
    const old = revealStdParts("flip", { ...flipGameFor(15).init(1), acted: 1 });
    ok(old?.map((p) => `${p.key} ${p.max}`).join() === "core 100,sweets 60,doubles 20,flow 20", "flip: a flipRev 15 state scores on flipRev 15's parts");
  },
};
