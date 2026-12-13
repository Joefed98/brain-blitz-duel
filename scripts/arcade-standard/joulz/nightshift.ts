/**
 * arcade-standard-check's entry for `nightshift` (Night Shift, shiftRev 1, Dec 2026; docs/arcade-standard/nightshift.md),
 * kept in this subfolder on purpose until the second half registers the game: arcade-standard-check reads only the
 * top-level files and would fail on an entry that is not on STANDARD_ROSTER and dealt in rooms. The second half moves it
 * up a level (its imports then lose one "../") and adds the roster line. nightshift-check runs the same assertions on it
 * meanwhile (parts, perfect runs, played and idle runs, the core's straight line, the extra proofs).
 *
 * Perfect runs are the oracle's logs on deal seeds at every level through the server's replay. Floors is a straight line
 * over 9 steps (1 a battery, 2 an exit); Time 60 only for clearing all three, full by par; Unseen 15 a floor + 5.
 */
import {
  NIGHTSHIFT_STD_SPEC, NS_CORE_UNITS, NS_TIME_MAX, NS_UNSEEN_ALL, NS_UNSEEN_FLOOR, NS_UNSEEN_MAX, nightshiftGame, nightshiftStdParts, nsInit,
  type NsState,
} from "../../../src/lib/arcade/nightshift";
import { NIGHTSHIFT_DEALS } from "../../../src/lib/duel/nightshiftDeal.server";
import { LEVELS } from "../../../src/lib/levels/levels";
import { nightshiftOracleRun } from "../../nightshift-oracle";
import type { StdEntry } from "../entry";

const spec = NIGHTSHIFT_STD_SPEC;
const rec = (s: NsState) => Object.fromEntries(nightshiftStdParts(s).map((p) => [p.key, p.points]));
const maxes = (s: NsState) => Object.fromEntries(nightshiftStdParts(s).map((p) => [p.key, p.max]));

/** A state with `units` floor steps and nothing else earned (not cleared, every floor seen). */
function coreOnly(units: number): NsState {
  return { ...nsInit(3), units, fi: Math.min(2, Math.floor(units / 3)), unseenFloors: 0, seen: 3, acted: 1, ended: 1 };
}

export const entry: StdEntry = {
  type: "nightshift",
  field: "shiftRev",
  rev: 1,
  parts: spec.parts,
  spec,
  perfect: () =>
    LEVELS.flatMap((level) => {
      const list = NIGHTSHIFT_DEALS[level];
      const picks = level === "normal" ? [0, 1, 100, list.length - 1] : [0, list.length - 1];
      return picks.map((i) => {
        const r = nightshiftOracleRun(list[i]!, level).result;
        return { label: `${level} deal seed ${list[i]}'s oracle run through the server replay`, score: r.flagged ? -1 : r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
      });
    }),
  played: () => [
    { label: "one tap and nothing else", score: nightshiftGame.score({ ...nsInit(4), acted: 1, ended: 1 }), want: 1 },
    { label: "seen every time, nothing carried out", score: nightshiftGame.score({ ...nsInit(4), seen: 9, acted: 1, ended: 1 }), want: 1 },
  ],
  idle: () => [{ label: "an untouched init(12)", score: nightshiftGame.score(nsInit(12)) }],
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
  },
};
