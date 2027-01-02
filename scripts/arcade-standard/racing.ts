/**
 * arcade-standard-check's entry for `racing` (Apex, racingRev 7 since 2 Jan 2027, the difficulty pass: the same parts, each circuit's
 * own target time; racingRev 6 since 22 Dec 2026, the agreed gameplay decisions: the race
 * 150 and its finish time 50; the perfect runs are the oracle's on the same proved deal, the core's straight line is course
 * progress; racingRev 4 and 5's own lines are kept in `extra`). Before it: racingRev 4, the dealt revision since 15 Nov 2026: racingRev 3's
 * pace and clean sectors on three named circuits, the pace against each circuit's own par, RACING_V4_PACE; racingRev 1 and 2 were born on the standard too, so there is no older revision without parts; see ./entry.ts
 * and docs/arcade-standard/racing.md). Perfect runs are the oracle's (scripts/racing-oracle.ts) on the rev-4 proved deal
 * seeds, replayed through the server path: 24 of the 300 at quick depth (spread through the deal), all with
 * CHECKS_FULL=1. The core's straight line is checked in tenths of a km/h of average speed above the zero (the state
 * whose pace is exactly the zero + v: a part race to the buzzer, or a finish).
 */
import { ARCADE_STANDARD } from "../../src/lib/arcade/standard";
import { recordInput, type ArcadeInputEvent } from "../../src/lib/arcade/engine";
import {
  racingGameFor,
  racingPace10,
  racingStdParts,
  RACING_INPUT_RANGES,
  RACING_INPUT_STICK,
  RACING_REV_4,
  RACING_REV_5,
  RACING_V4_PACE,
  RACING_V4_STD_SPEC,
  RACING_V5_PACE,
  RACING_V5_STD_SPEC,
  RACING_REV_6,
  RACING_V6_STD_SPEC,
  RACING_REV_7,
  RACING_V7_STD_SPEC,
  RACING_V7_LEVELS,
  RACING_V6_TRIAL,
  racingCircuitOf,
  RACING_RUN_TICKS,
  RACING_TOTAL,
  RACING_V2_GO,
  RACING_V3_PACE_FULL,
  RACING_V3_PACE_OF,
  RACING_V3_PACE_ZERO,
  type RacingState,
} from "../../src/lib/arcade/racing";
import { replayRacingRun } from "../../src/lib/duel/racing";
import { RACING_DEAL_V4 } from "../../src/lib/duel/racingDealV4.server";
import { oracleRun } from "../racing-oracle";
import { racingSubmission } from "../racing-deal";
import type { StdEntry, StdRun } from "./entry";

// Changed with Joe's approval, 23 Nov 2026 (D6's Normal scoring stamp: racingRev 5, rev 4's play with pace full at the realistic elite's par and clean sectors full at 4).
// 22 Dec 2026 (the agreed gameplay decisions): racingRev 6. 2 Jan 2027 (the difficulty pass): racingRev 7.
const REV = RACING_REV_7;
const RACING_DEAL_V3 = RACING_DEAL_V4;
/** A Sunset Park seed (its pace range is racingRev 3's: zero RACING_V3_PACE_ZERO, full RACING_V3_PACE_FULL). */
const SUNSET = RACING_DEAL_V4.find((s) => racingCircuitOf(s) === 0)!;
const FULL = process.env["CHECKS_FULL"] === "1";
const seeds = FULL
  ? [...RACING_DEAL_V3]
  : RACING_DEAL_V3.filter((_, i) => i % Math.ceil(RACING_DEAL_V3.length / 24) === 0);

function replayed(seed: number, events: ArcadeInputEvent[], label: string): StdRun {
  const r = replayRacingRun(seed, racingSubmission(seed, events, REV), REV);
  return {
    label,
    score: r.score,
    parts: Object.fromEntries(r.parts.map((p) => [p.key, p.points])),
    partMaxes: Object.fromEntries(r.parts.map((p) => [p.key, p.max])),
  };
}

const base = (over: Partial<RacingState>): RacingState => ({
  ...racingGameFor(RACING_REV_4).init(SUNSET),
  acted: 1,
  ...over,
});
// Changed with Joe's approval, 23 Nov 2026 (D6's Normal scoring stamp: racingRev 5, rev 4's play with pace full at the realistic elite's par and clean sectors full at 4).
const base5 = (over: Partial<RacingState>): RacingState => ({ ...base(over), rev: RACING_REV_5 });
/** The race over at the buzzer (no finish). */
const END = RACING_V2_GO + RACING_RUN_TICKS;

/** A state whose pace is exactly `pace` (tenths of a km/h): a part race to the buzzer, or a finish in the right time. */
export function racingStateAtPace(pace: number): RacingState {
  // A part race over the whole 90 s: the shortest distance at that pace.
  const s = Math.ceil((pace * RACING_RUN_TICKS * 3072) / 3000);
  if (s < RACING_TOTAL) return base({ tick: END, s });
  // Faster than two laps in 90 s: a finish, its race time the longest one at that pace.
  for (let t = RACING_RUN_TICKS; t > 0; t--) {
    const st = base({ tick: RACING_V2_GO + t, s: RACING_TOTAL, finishTick: RACING_V2_GO + t });
    const p = racingPace10(st);
    if (p === pace) return st;
    if (p > pace) break;
  }
  throw new Error(`no state at pace ${pace}`);
}

const p6 = (s: RacingState, k: string) => racingStdParts(s)!.find((x) => x.key === k)!.points;

export const entry: StdEntry = {
  type: "racing",
  field: "racingRev",
  rev: REV,
  parts: RACING_V7_STD_SPEC.parts,
  spec: ARCADE_STANDARD.racing.spec!,
  liveSpec: true,
  perfect: () =>
    seeds.map((seed) =>
      replayed(seed, oracleRun(seed, REV), `the oracle on rev-4 deal seed ${seed} replayed on racingRev 7 (circuit ${racingCircuitOf(seed) + 1})`),
    ),
  played: () => {
    const events: ArcadeInputEvent[] = [];
    // A touch of the brake during the lights: an input, no distance.
    recordInput(
      events,
      { t: 5, k: RACING_INPUT_STICK, a: 0, b: -100, c: 0, d: 0 },
      RACING_INPUT_RANGES,
    );
    const after: ArcadeInputEvent[] = [];
    // A touch of the brake after lights out, at a standstill.
    recordInput(
      after,
      { t: RACING_V2_GO + 20, k: RACING_INPUT_STICK, a: 0, b: -100, c: 0, d: 0 },
      RACING_INPUT_RANGES,
    );
    return [
      { ...replayed(RACING_DEAL_V3[0]!, events, "braking on the grid during the lights"), want: 1 },
      {
        ...replayed(RACING_DEAL_V3[0]!, after, "braking at the start line after lights out"),
        want: 1,
      },
    ];
  },
  idle: () => [replayed(RACING_DEAL_V3[1]!, [], "no input at all")],
  core: {
    // racingRev 6: course progress in whole units of 1/149 of the race; the last step is the finish itself.
    fullAt: 150,
    at: (v) => (v >= 150 ? { ...base({ tick: END, s: RACING_TOTAL, finishTick: END }), rev: REV } : { ...base({ tick: END, s: Math.ceil((v * RACING_TOTAL) / 149) }), rev: REV }),
    parts: racingStdParts,
  },
  extra(ok) {
    // racingRev 7: racingRev 6's parts, full at each circuit's own new target; clean exits score nothing by themselves.
    const at7 = (t: number, over: Partial<RacingState> = {}): RacingState => ({ ...base({ tick: RACING_V2_GO + t, s: RACING_TOTAL, finishTick: RACING_V2_GO + t }), ...over, rev: RACING_REV_7 });
    ok(p6(at7(RACING_V7_LEVELS.normal.time[0] * 6), "time") === 50 && p6(at7(RACING_RUN_TICKS), "time") === 0 && p6(at7(RACING_RUN_TICKS), "core") === 150, "racingRev 7: the time part full at the target, none at 90 s, the race 150 at any finish");
    ok(p6({ ...base({ tick: END, s: RACING_TOTAL - 1 }), rev: RACING_REV_7 }, "core") === 148 && p6({ ...base({ tick: END, s: RACING_TOTAL - 1 }), rev: RACING_REV_7 }, "time") === 0, "racingRev 7: short of the flag stays under 150 and earns no time");
    ok(p6(at7(5200, { exits: 12, shorts: 3, clean: 8 }), "time") === p6(at7(5200), "time"), "racingRev 7: clean exits and clean sectors score nothing by themselves");
    // racingRev 6: the finish time, full at each circuit's target, none at the buzzer.
    ok(RACING_V6_STD_SPEC.parts.map((x) => x.key).join(",") === "core,time", "racingRev 6's parts are the race and the finish time");
    const at6 = (t: number): RacingState => ({ ...base({ tick: RACING_V2_GO + t, s: RACING_TOTAL, finishTick: RACING_V2_GO + t }), rev: RACING_REV_6 });
    ok(p6(at6(RACING_V6_TRIAL.time[0]! * 6), "time") === 50 && p6(at6(RACING_RUN_TICKS), "time") === 0 && p6(at6(RACING_RUN_TICKS), "core") === 150, "racingRev 6: the time part full at the target, none at 90 s, the race 150 at any finish");
    ok(p6({ ...base({ tick: END, s: RACING_TOTAL - 1 }), rev: RACING_REV_6 }, "core") === 148 && p6({ ...base({ tick: END, s: RACING_TOTAL - 1 }), rev: RACING_REV_6 }, "time") === 0, "racingRev 6: short of the flag stays under 150 and earns no time");
    ok(p6({ ...at6(5200), clean: 8 }, "time") === p6(at6(5200), "time"), "racingRev 6: clean sectors score nothing");
    // racingRev 4 and 5's own lines, unchanged.
    const p = (s: RacingState, k: string) => racingStdParts(s)!.find((x) => x.key === k)!.points;
    for (let c = 0; c <= 8; c++)
      ok(p(base({ clean: c }), "sectors") === 5 * c, `${c} clean sectors → ${5 * c}`);
    ok(
      RACING_V4_STD_SPEC.parts.map((x) => x.key).join(",") === "core,sectors",
      "racingRev 4's parts are pace and clean sectors (no finish or speed part)",
    );
    ok(
      RACING_V4_PACE.length === 3 && RACING_V4_PACE.every((r) => r.full - r.zero === RACING_V3_PACE_OF) && RACING_V4_PACE[0]!.zero === RACING_V3_PACE_ZERO && RACING_V4_PACE[0]!.full === RACING_V3_PACE_FULL,
      "each circuit's pace runs over racingRev 3's spread; Sunset Park's is racingRev 3's own",
    );
    ok(
      p(racingStateAtPace(RACING_V3_PACE_ZERO - 50), "core") === 0,
      "a pace under the zero earns no pace points",
    );
    ok(
      p(racingStateAtPace(RACING_V3_PACE_FULL), "core") === 160 &&
        p(racingStateAtPace(RACING_V3_PACE_FULL + 40), "core") === 160,
      "the pace is full at the full figure and held there",
    );
    // Changed with Joe's approval, 23 Nov 2026 (D6's Normal scoring stamp: racingRev 5, rev 4's play with pace full at the realistic elite's par and clean sectors full at 4).
    for (let c = 0; c <= 8; c++) ok(p(base5({ clean: c }), "sectors") === Math.min(40, 10 * c), `racingRev 5: ${c} clean sectors → ${Math.min(40, 10 * c)} (full at 4)`);
    ok(RACING_V5_PACE.every((r, c) => r.full - r.zero === RACING_V3_PACE_OF && r.full < RACING_V4_PACE[c]!.full), "racingRev 5: each circuit's pace over rev 4's spread, its full below rev 4's par");
    ok(p({ ...racingStateAtPace(RACING_V5_PACE[0]!.full), rev: RACING_REV_5 }, "core") === 160 && p({ ...racingStateAtPace(RACING_V5_PACE[0]!.zero - 30), rev: RACING_REV_5 }, "core") === 0, "racingRev 5: the pace full at Sunset Park's new par, nothing below its zero");
    const fin = base({
      tick: RACING_V2_GO + 4700,
      s: RACING_TOTAL,
      finishTick: RACING_V2_GO + 4700,
    });
    ok(
      racingPace10(fin) === Math.floor((RACING_TOTAL * 3000) / (4700 * 3072)),
      "a finish's pace is two laps over its race time from lights out",
    );
    const part = base({ tick: END, s: RACING_TOTAL >> 1 });
    ok(
      racingPace10(part) === Math.floor(((RACING_TOTAL >> 1) * 3000) / (RACING_RUN_TICKS * 3072)),
      "an unfinished race's pace is its distance over the whole 90 s",
    );
  },
};
