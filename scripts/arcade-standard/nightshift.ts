/**
 * arcade-standard-check's entry for `nightshift` (Night Shift, shiftRev 3, the bank heist with its speed paid tighter, 2 Jan 2027; docs/arcade-standard/nightshift.md).
 * nightshift-check runs the same assertions on it too (parts, perfect runs, played and idle runs, the core's straight line,
 * the extra proofs).
 *
 * Perfect runs are the oracle's logs on deal seeds at every level through the server's replay. Floors is a straight line
 * over 9 steps (1 a gold bar, 2 an escape); Speed 60 only for all three, full by the target; Unseen 15 a floor + 5.
 * The rev 1 lines of `extra` stay on rev 1 states.
 */
import {
  NIGHTSHIFT_STD_SPEC, NIGHTSHIFT_STD_SPEC_PACE, NS_CORE_UNITS, NS_TIME_MAX, NS_UNSEEN_ALL, NS_UNSEEN_FLOOR, NS_UNSEEN_MAX, nightshiftGame, nightshiftGameFor, nightshiftStdParts, nsInit,
  type NsState,
} from "../../src/lib/arcade/nightshift";
import { NIGHTSHIFT_V3_DEAL } from "../../src/lib/duel/nightshiftDealV3.server";
import { LEVELS } from "../../src/lib/levels/levels";
import { nightshiftOracleRun } from "../nightshift-oracle";
import type { StdEntry } from "./entry";

const spec = NIGHTSHIFT_STD_SPEC_PACE;
const game3 = nightshiftGameFor("normal", 3);
const init3 = (seed: number) => nsInit(seed, "normal", 3);
const rec = (s: NsState) => Object.fromEntries(nightshiftStdParts(s).map((p) => [p.key, p.points]));
const maxes = (s: NsState) => Object.fromEntries(nightshiftStdParts(s).map((p) => [p.key, p.max]));

/** A state with `units` floor steps and nothing else earned (not cleared, every floor seen). */
function coreOnly(units: number): NsState {
  return { ...init3(3), units, fi: Math.min(2, Math.floor(units / 3)), unseenFloors: 0, seen: 3, acted: 1, ended: 1 };
}

export const entry: StdEntry = {
  type: "nightshift",
  field: "shiftRev",
  rev: 3,
  parts: spec.parts,
  spec,
  perfect: () =>
    LEVELS.flatMap((level) => {
      const list = NIGHTSHIFT_V3_DEAL[level];
      const picks = level === "normal" ? [0, 1, 100, list.length - 1] : [0, list.length - 1];
      return picks.map((i) => {
        const r = nightshiftOracleRun(list[i]!, level, 3).result;
        return { label: `${level} deal seed ${list[i]}'s oracle run through the server replay`, score: r.flagged ? -1 : r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
      });
    }),
  played: () => [
    { label: "one tap and nothing else", score: game3.score({ ...init3(4), acted: 1, ended: 1 }), want: 1 },
    { label: "seen every time, nothing carried out", score: game3.score({ ...init3(4), seen: 9, acted: 1, ended: 1 }), want: 1 },
  ],
  idle: () => [{ label: "an untouched init(12)", score: game3.score(init3(12)) }],
  core: { fullAt: NS_CORE_UNITS, at: coreOnly, parts: nightshiftStdParts },
  extra(ok) {
    const done = { ...nsInit(5), units: NS_CORE_UNITS, fi: 3, acted: 1, ended: 1 };
    const part = (st: NsState, key: string) => nightshiftStdParts(st).find((p) => p.key === key)!.points;
    ok(part({ ...done, finishTick: done.parTicks }, "time") === NS_TIME_MAX && part({ ...done, finishTick: done.lv.runTicks }, "time") === 0,
      "nightshift: Time is full at par and 0 at the buzzer");
    const mid = Math.trunc((done.parTicks + done.lv.runTicks) / 2);
    ok(part({ ...done, finishTick: mid }, "time") > 0 && part({ ...done, finishTick: mid }, "time") < NS_TIME_MAX, "nightshift: Time falls on a straight line between");
    ok(part({ ...done, fi: 2, units: 8, finishTick: 60 }, "time") === 0, "nightshift: no Time without clearing all three floors");
    ok(part({ ...done, unseenFloors: 1 }, "unseen") === NS_UNSEEN_FLOOR && part({ ...done, unseenFloors: 3 }, "unseen") === NS_UNSEEN_MAX && part({ ...done, unseenFloors: 3, fi: 2 }, "unseen") === 3 * NS_UNSEEN_FLOOR,
      `nightshift: Unseen ${NS_UNSEEN_FLOOR} a floor, ${NS_UNSEEN_ALL} more only when all three are cleared unseen`);
    ok(nightshiftGame.score({ ...nsInit(4), acted: 1, ended: 1 }) === 1 && nightshiftGame.score(nsInit(12)) === 0 && nightshiftStdParts(done)[0]!.max === NIGHTSHIFT_STD_SPEC.parts[0]!.max, "nightshift: a rev 1 state still scores on rev 1's parts");
    const got = { ...init3(5), units: NS_CORE_UNITS, fi: 3, acted: 1, ended: 1, unseenFloors: 3 };
    ok(game3.score({ ...got, finishTick: got.parTicks }) === 200 && game3.score({ ...got, finishTick: got.lv.runTicks }) === 140, "nightshift: rev 3 is 200 at the target and 140 at the buzzer, unseen");
    const none = Math.trunc((got.parTicks * got.lv.nonePct!) / got.lv.parPct);
    ok(part({ ...got, finishTick: none }, "time") === 0 && part({ ...got, finishTick: Math.trunc((none + got.parTicks) / 2) }, "time") >= NS_TIME_MAX / 2, "nightshift: rev 3's Speed falls on a straight line to nothing at twice the quickest way through");
    ok(part({ ...got, fi: 2, units: 7, battery: 1 }, "core") === 70 && part({ ...got, fi: 2, units: 7, battery: 1 }, "time") === 0, "nightshift: rev 3 pays 10 a bar and 20 an escape, and no Speed without all three");
  },
};
