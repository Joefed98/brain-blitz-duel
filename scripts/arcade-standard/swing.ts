/**
 * swingRev 24 (the race through the forest, 2 Jan 2027, `entry`) is the dealt stamp: Course 150 and Time 50, proved by each course's stored
 * best run. swingRev 23's entry (`earlier`) is kept and still proved, as below.
 *
 * arcade-standard-check's entry for `swing` (swingRev 21, the race through the jungle, Action; docs/arcade-standard/swing.md
 * "swingRev 21"). Perfect runs are the planner's (swing-race-oracle.ts) through the server's grade on dealt courses at every
 * level; the core is the furthest vine or platform held on a straight line, and speed falls from 50 at the level's target to
 * 0 at the buzzer. The older stamps' entry (swingRev 19 and 20) is proved beside it (scripts/arcade-standard-archive/swing.ts,
 * release-standard.ts).
 */
import { feelPerfect } from "../feel-standard";
import { swingGameFor, type SwingState } from "../../src/lib/arcade/swing";
import { SR, SWING_FLOW_LEVELS, SWING_RACE_OF, SWING_FLOW_STD_SPEC, SWING_REV_FLOW, swingRaceInit, type SwingRaceState } from "../../src/lib/arcade/swingRace";
import { revealStdParts } from "../../src/lib/arcade/revealStdParts";
import { SWING23_DEALS } from "../../src/lib/duel/swingDeal23.server";
import { ACTION_LEVELS } from "../action-gameplay-lib";
import { swingRaceProof } from "../swing-race-deal";
import { swingRacePlan } from "../swing-race-oracle";
import type { StdEntry } from "./entry";
import { GR_LEVEL_NAMES } from "../../src/lib/arcade/grapplerLevels";
import { grCourse } from "../../src/lib/arcade/grapplerCourse";
import { GR_RUN_TICKS, GR_STD_SPEC, grInit, grScore, grStdParts, SWING_REV_FOREST, type GrState } from "../../src/lib/arcade/grapplerRace";
import { replayGrapplerRun } from "../../src/lib/duel/grapplerRace";
import { SWING24_DEAL } from "../../src/lib/duel/swingDeal24.server";
import { runAnswer } from "../grappler/log";
import { proofRun } from "../grappler/proofs";

/* ---- swingRev 24, the race through the forest (2 Jan 2027): Course 150, Time 50. ---- */
const rec24 = (s: GrState) => Object.fromEntries(grStdParts(s).map((p) => [p.key, p.points]));
const max24 = (s: GrState) => Object.fromEntries(grStdParts(s).map((p) => [p.key, p.max]));
const SEED24 = SWING24_DEAL.normal[0]![0], LEN24 = grCourse(SEED24, "normal").finish;
/** A state built by hand on a dealt course: a thumb has touched, `far` of the way gone, over the line only if `done` is given. */
const forest = (over: Partial<GrState>): GrState => ({ ...grInit(SEED24, "normal", 3900), acted: 1, tick: GR_RUN_TICKS, far: 0, ...over });
export const entry: StdEntry = {
  type: "swing",
  field: "swingRev",
  rev: SWING_REV_FOREST,
  before: SWING_REV_FLOW,
  parts: GR_STD_SPEC.parts,
  spec: GR_STD_SPEC,
  liveSpec: true,
  perfect: () =>
    GR_LEVEL_NAMES.flatMap((level) =>
      SWING24_DEAL[level].slice(0, 3).map(([seed, best]) => {
        const r = replayGrapplerRun(seed, runAnswer(seed, level, best, proofRun(level, seed)), level, best);
        return { label: `rev 24 ${level} course ${seed}'s proved run through the server replay`, score: r.flagged ? -1 : r.score, parts: rec24(r.state), partMaxes: max24(r.state) };
      }),
    ),
  played: () => [{ label: "a race that never left the start", score: grScore(forest({})), want: 1 }],
  idle: () => [{ label: "an untouched init(12)", score: grScore(grInit(12, "normal", 3900)) }],
  help: { terms: ["flag", "90 seconds"] },
  // The flag itself is the last point of 150: the whole way and not over the line is 149.
  core: { fullAt: 150, at: (v: number) => (v >= 150 ? forest({ far: LEN24, done: GR_RUN_TICKS }) : forest({ far: Math.ceil((v * LEN24) / 149) })), parts: (s: GrState) => grStdParts(s) },
  extra(ok) {
    const time = (done: number) => rec24(forest({ far: LEN24, done }))["time"]!;
    ok(time(3900) === 50 && time(3600) === 50 && time(4650) === 25 && time(GR_RUN_TICKS) === 0, "swing rev 24: all 50 at the best run's time or faster, half of it half way to the clock, none at 90 s");
    ok(rec24(forest({ far: LEN24 }))["core"] === 149 && rec24(forest({ far: LEN24 }))["time"] === 0, "swing rev 24: short of the flag the course stays under 150 and pays no time");
    ok(grScore(forest({ far: LEN24, done: 3900, falls: 4, birds: 2 })) === 200, "swing rev 24: a fall costs time, never points");
  },
};

const game = swingGameFor(SWING_REV_FLOW);
const parts = (s: SwingRaceState) => revealStdParts("swing", s)!;
const rec = (s: SwingRaceState) => Object.fromEntries(parts(s).map((p) => [p.key, p.points]));
const maxes = (s: SwingRaceState) => Object.fromEntries(parts(s).map((p) => [p.key, p.max]));
/** Normal's race with so many thousandths of the course held, or the line at a tick. */
const at = (units: number, tick: number = SR.runTicks): SwingRaceState => {
  const s = swingRaceInit(SWING23_DEALS.normal[0]!, "normal", SWING_REV_FLOW);
  const { startX, finishX } = s.race;
  const over = units >= SWING_RACE_OF;
  return { ...s, acted: 1, tick, ended: 1, endedTick: tick, race: { ...s.race, best: over ? finishX : startX + Math.ceil(((finishX - startX) * units) / SWING_RACE_OF), finishTick: over ? tick : null } };
};
const target = SWING_FLOW_LEVELS.normal.target;

export const earlier: StdEntry = {
  type: "swing",
  field: "swingRev",
  rev: SWING_REV_FLOW,
  before: 22,
  parts: SWING_FLOW_STD_SPEC.parts,
  spec: SWING_FLOW_STD_SPEC,
  liveSpec: true,
  perfect: () => feelPerfect("swing", SWING_REV_FLOW, "swing23"),
  played: () => [{ label: "a swing that got nowhere", score: game.score(at(0) as SwingState), want: 1 }],
  idle: () => [{ label: "a hero nobody moved", score: swingRaceProof(SWING23_DEALS.normal[0]!, "normal", [], SWING_REV_FLOW).score }],
  help: { terms: ["over the line", "sooner"] },
  core: { fullAt: SWING_RACE_OF, at: (v: number) => at(v), parts: (s: SwingRaceState) => parts(s) },
  extra(ok) {
    ok(rec(at(SWING_RACE_OF, target))["pace"] === 50 && rec(at(SWING_RACE_OF, SR.runTicks))["pace"] === 0, "swing: speed is 50 at the level's target and 0 at the buzzer");
    ok(game.score(at(SWING_RACE_OF) as SwingState) === 150 && game.score(at(SWING_RACE_OF - 1) as SwingState) === 149, "swing: the line is worth at least 150, anything short of it at most 149");
    // swingRev 20 (its stored rounds) keeps its own parts.
    const old = revealStdParts("swing", { ...swingGameFor(20).init(1), acted: 1 });
    ok(old?.map((p) => `${p.key} ${p.max}`).join() === "core 110,par 40,gates 10,streak 40", "swing: a state without the race scores on swingRev 20's parts");
  },
};
