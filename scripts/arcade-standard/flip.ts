/**
 * arcade-standard-check's entries for `flip` (Roofbound, Action): flipRev 19, the lava sprint (`entry`; docs/arcade-standard/flip.md
 * "flipRev 19"), Distance 150 and Time 50, proved by each cave's stored best run; and, archived (`earlier`), flipRev 18 (flipRev 17's paired gates
 * standing still), 3 a clean gate and 4 a gold landing, twenty of the twenty-four paying, and flipRev 16, the cave of forty gates before it. Perfect runs are the planner's (flip-cave-oracle.ts) through the server's grade
 * on dealt seeds at every level; the core is 4 a clean gate on a straight line, gold landings 4 each and ten pay. The older
 * stamps' entries (flipRev 13 and 15) are proved beside it (scripts/arcade-standard-archive/flip.ts, release-standard.ts).
 */
import { feelPerfect } from "../feel-standard";
import { flipGameFor } from "../../src/lib/arcade/flip";
import { CAVE_LEVELS_LIST, CAVE_STD_SPEC, caveGameFor, caveGames, caveInit, caveStdParts, CV, CVP, FLIP_REV_CAVE, FLIP_REV_STEADY, STEADY_STD_SPEC, type CaveState } from "../../src/lib/arcade/flipCave";
import { revealStdParts } from "../../src/lib/arcade/revealStdParts";
import { FLIP_V16_DEAL } from "../../src/lib/duel/flipDealV16.server";
import { FLIP_V17_DEAL } from "../../src/lib/duel/flipDealV17.server";
import { caveProof } from "../flip-cave-deal";
import { caveSolve } from "../flip-cave-oracle";
import { pairsProof } from "../flip-pairs-deal";
import { FLIP_REV_RACE, FR_RUN_TICKS, FR_STD_SPEC, frInit, frScore, frStdParts, type FrState } from "../../src/lib/arcade/flipRace";
import { FR_LEVEL_NAMES, frCourse } from "../../src/lib/arcade/flipRaceCourse";
import { FLIP_V19_DEAL } from "../../src/lib/duel/flipDealV19.server";
import { replayFlipRaceRun } from "../../src/lib/duel/flipRace";
import { bestRun } from "../flip-race/best";
import { raceAnswer } from "../flip-race/log";
import type { StdEntry } from "./entry";

const rec = (s: CaveState) => Object.fromEntries(caveStdParts(s).map((p) => [p.key, p.points]));
const maxes = (s: CaveState) => Object.fromEntries(caveStdParts(s).map((p) => [p.key, p.max]));
/** Normal's cave with so many clean gates and gold landings. */
const run = (clean: number, golds = 0, rev = FLIP_REV_CAVE): CaveState => {
  const s = caveInit(1, "normal", rev);
  return { ...s, acted: 1, tick: CV.runTicks, ended: 1, cave: { ...s.cave, clean, golds } };
};

/* ---- flipRev 19, the lava sprint (1 Jan 2027): Distance 150, Time 50. ---- */
const SEED19 = FLIP_V19_DEAL.normal[0]![0], LEN19 = frCourse(SEED19, "normal").len;
/** A state built by hand on a dealt cave: a finger has touched, `z` of the way run, not home unless `done` is given. */
const sprint = (over: Partial<FrState>): FrState => ({ ...frInit(SEED19, "normal", 4300), acted: 1, tick: FR_RUN_TICKS, z: 0, ...over });
const rec19 = (s: FrState) => Object.fromEntries(frStdParts(s).map((p) => [p.key, p.points]));
const max19 = (s: FrState) => Object.fromEntries(frStdParts(s).map((p) => [p.key, p.max]));
export const entry: StdEntry = {
  type: "flip",
  field: "flipRev",
  rev: FLIP_REV_RACE,
  before: 18,
  parts: FR_STD_SPEC.parts,
  spec: FR_STD_SPEC,
  liveSpec: true,
  perfect: () =>
    FR_LEVEL_NAMES.flatMap((level) =>
      FLIP_V19_DEAL[level].slice(0, 3).map(([seed, best]) => {
        const r = replayFlipRaceRun(seed, raceAnswer(seed, level, best, bestRun(level, seed)), level, best);
        return { label: `rev 19 ${level} cave ${seed}'s proved run through the server replay`, score: r.flagged ? -1 : r.score, parts: rec19(r.state), partMaxes: max19(r.state) };
      }),
    ),
  played: () => [{ label: "a run that never left the gun", score: frScore(sprint({})), want: 1 }],
  idle: () => [{ label: "an untouched init(12)", score: frScore(frInit(12, "normal", 4300)) }],
  help: { terms: ["running out of the cave", "90 seconds"] },
  // Getting out is itself the last point of 150: the whole way run and not out is 149.
  core: { fullAt: 150, at: (v: number) => (v >= 150 ? sprint({ z: LEN19, done: FR_RUN_TICKS }) : sprint({ z: Math.ceil((v * LEN19) / 149) })), parts: (s: FrState) => frStdParts(s) },
  extra(ok) {
    const time = (done: number) => rec19(sprint({ z: LEN19, done })).time!;
    ok(time(4300) === 50 && time(4000) === 50 && time(4850) === 25 && time(FR_RUN_TICKS) === 0, "flip: all 50 at the best run's time or faster, half of it half way to the clock, none at 90 s");
    ok(rec19(sprint({ z: LEN19 })).core === 149 && rec19(sprint({ z: LEN19 })).time === 0, "flip: short of the way out the distance stays under 150 and pays no time");
    ok(frScore(sprint({ z: LEN19, done: 4300, hits: 4 })) === 200, "flip: a stumble costs time, never points");
    ok(revealStdParts("flip", sprint({}))?.map((p) => `${p.key} ${p.max}`).join() === "core 150,time 50", "flip: the reveal reads flipRev 19's parts off its state");
  },
};

/** flipRev 18's entry: its proofs still run as an archived one. */
const steady: StdEntry = {
  type: "flip",
  field: "flipRev",
  rev: FLIP_REV_STEADY,
  before: 17,
  parts: STEADY_STD_SPEC.parts,
  spec: STEADY_STD_SPEC,
  perfect: () => feelPerfect("flip", FLIP_REV_STEADY, "flip18"),
  played: () => [{ label: "a tap that won nothing", score: caveGameFor("normal", FLIP_REV_STEADY).score(run(0, 0, FLIP_REV_STEADY)), want: 1 }],
  idle: () => [{ label: "an untouched init(12)", score: caveGameFor("normal", FLIP_REV_STEADY).score(caveInit(12, "normal", FLIP_REV_STEADY)) }],
  core: { fullAt: CV.gates, at: (v: number) => run(v, 0, FLIP_REV_STEADY), parts: (s: CaveState) => caveStdParts(s) },
  extra(ok) {
    const gold = (n: number) => rec(run(40, n, FLIP_REV_STEADY)).gold;
    ok(gold(CVP.hardCap) === 80 && gold(CVP.golds) === 80 && gold(19) === 76, "flip: gold landings 4 each, twenty of the twenty-four pay");
    ok(revealStdParts("flip", run(40, 20, FLIP_REV_STEADY))?.map((p) => `${p.key} ${p.max}`).join() === "core 120,gold 80", "flip: the reveal reads flipRev 18's parts off its state");
  },
};

/** flipRev 16's entry: its proofs still run as an archived one. */
const gates: StdEntry = {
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
export const earlier: StdEntry[] = [steady, gates];
