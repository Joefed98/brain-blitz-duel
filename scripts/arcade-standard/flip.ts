/**
 * arcade-standard-check's entries for `flip` (Roofbound, Action): flipRev 17, the paired gates (`entry`; docs/arcade-standard/flip.md
 * "flipRev 17"), 3 a clean gate and 4 a gold landing, twenty of the twenty-four paying; and flipRev 16, the cave of forty gates
 * before it (`earlier`). Perfect runs are the planner's (flip-cave-oracle.ts) through the server's grade
 * on dealt seeds at every level; the core is 4 a clean gate on a straight line, gold landings 4 each and ten pay. The older
 * stamps' entries (flipRev 13 and 15) are proved beside it (scripts/arcade-standard-archive/flip.ts, release-standard.ts).
 */
import { flipGameFor } from "../../src/lib/arcade/flip";
import { CAVE_LEVELS_LIST, CAVE_STD_SPEC, caveGameFor, caveGames, caveInit, caveStdParts, CV, CVP, FLIP_REV_CAVE, FLIP_REV_PAIRS, PAIRS_STD_SPEC, type CaveState } from "../../src/lib/arcade/flipCave";
import { revealStdParts } from "../../src/lib/arcade/revealStdParts";
import { FLIP_V16_DEAL } from "../../src/lib/duel/flipDealV16.server";
import { FLIP_V17_DEAL } from "../../src/lib/duel/flipDealV17.server";
import { caveProof } from "../flip-cave-deal";
import { caveSolve } from "../flip-cave-oracle";
import { pairsProof } from "../flip-pairs-deal";
import type { StdEntry } from "./entry";

const rec = (s: CaveState) => Object.fromEntries(caveStdParts(s).map((p) => [p.key, p.points]));
const maxes = (s: CaveState) => Object.fromEntries(caveStdParts(s).map((p) => [p.key, p.max]));
/** Normal's cave with so many clean gates and gold landings. */
const run = (clean: number, golds = 0, rev = FLIP_REV_CAVE): CaveState => {
  const s = caveInit(1, "normal", rev);
  return { ...s, acted: 1, tick: CV.runTicks, ended: 1, cave: { ...s.cave, clean, golds } };
};

export const entry: StdEntry = {
  type: "flip",
  field: "flipRev",
  rev: FLIP_REV_PAIRS,
  before: FLIP_REV_CAVE,
  parts: PAIRS_STD_SPEC.parts,
  spec: PAIRS_STD_SPEC,
  liveSpec: true,
  perfect: () =>
    CAVE_LEVELS_LIST.flatMap((level) =>
      FLIP_V17_DEAL[level].slice(0, 3).map((seed) => {
        const r = pairsProof(seed, level, caveSolve(seed, level, () => true, FLIP_REV_PAIRS)!.events);
        return { label: `${level} seed ${seed}'s planned run through the server's grade`, score: r.flagged ? -1 : r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
      }),
    ),
  played: () => [{ label: "a tap that won nothing", score: caveGameFor("normal", FLIP_REV_PAIRS).score(run(0, 0, FLIP_REV_PAIRS)), want: 1 }],
  idle: () => [{ label: "an untouched init(12)", score: caveGameFor("normal", FLIP_REV_PAIRS).score(caveInit(12, "normal", FLIP_REV_PAIRS)) }],
  help: { terms: ["Clean gates", "Gold landings"] },
  core: { fullAt: CV.gates, at: (v: number) => run(v, 0, FLIP_REV_PAIRS), parts: (s: CaveState) => caveStdParts(s) },
  extra(ok) {
    const gold = (n: number) => rec(run(40, n, FLIP_REV_PAIRS)).gold;
    ok(gold(CVP.hardCap) === 80 && gold(CVP.golds) === 80 && gold(19) === 76, "flip: gold landings 4 each, twenty of the twenty-four pay");
    ok(revealStdParts("flip", run(40, 20, FLIP_REV_PAIRS))?.map((p) => `${p.key} ${p.max}`).join() === "core 120,gold 80", "flip: the reveal reads flipRev 17's parts off its state");
  },
};

/** flipRev 16's entry: its proofs still run as an archived one. */
export const earlier: StdEntry = {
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
