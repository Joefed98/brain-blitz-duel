/** Contact timing, cancellation and the two sides of each gold strip.
 * bun scripts/audit/perfect/sprint-boundary.ts [seeds per level]
 * Frame rates here are event schedules, not a device performance measurement. */
import { deepStrictEqual, equal, ok } from "node:assert/strict";
import { TIMELINE_MARK } from "../../../src/lib/duel/standard/timeline";
import { SPRINT_LEVEL_NAMES } from "../../../src/lib/duel/sprintLevels";
import { encodeSprintLog, replaySprint, type SprintInput } from "../../../src/lib/duel/sprint";
import { SprintContacts } from "../../../src/puzzles/sprintContacts";
import { readTakeoffs } from "../../../src/puzzles/sprintTakeoffs";
import { paceRace, sprintFromSeed } from "./sprint";

const contacts = new SprintContacts();
deepStrictEqual(contacts.down(1, 0, 0, "L", 5), []);
deepStrictEqual(contacts.down(2, 40, 0, "R", 24), []);
deepStrictEqual(contacts.move(2, 45, 6, 26, true), []);
deepStrictEqual(contacts.key("L", 29), []);
deepStrictEqual(contacts.move(1, 7, -14, 34, true), [
  { k: "J", t: 5 },
  { k: "R", t: 24 },
  { k: "L", t: 29 },
]);
equal(contacts.pending, false);
contacts.down(1, 0, 0, "L", 50);
contacts.key("R", 62);
deepStrictEqual(contacts.cancel(1), [{ k: "R", t: 62 }]);
contacts.down(1, 0, 0, "R", 80);
deepStrictEqual(contacts.move(1, 70, 14, 110, true), [{ k: "R", t: 80 }]);
contacts.down(2, 0, 0, "L", 125);
deepStrictEqual(contacts.plant(2), [{ k: "L", t: 125 }]);
deepStrictEqual(contacts.move(2, 0, 14, 225), [{ k: "D", t: 225 }]);
deepStrictEqual(contacts.move(2, 0, -34, 250, true), []);
contacts.down(2, 0, 0, "L", 370);
deepStrictEqual(contacts.move(2, 14, -14, 450, true), [
  { k: "L", t: 370 },
  { k: "J", t: 450 },
]);
contacts.down(2, 0, 0, "L", 500);
deepStrictEqual(contacts.move(2, 14, 14, 579, true), [{ k: "D", t: 500 }]);
equal(contacts.pending, false);
console.log(
  "Two hands, keyboard between presses, cancel, horizontal drift, hold, reversal, 79/80 ms and release-only flicks passed.",
);

const n = Number(process.argv[2] ?? 30);
let frames = 0,
  dips = 0,
  bars = 0;
for (const level of SPRINT_LEVEL_NAMES) {
  for (let i = 0; i < n; i++) {
    const p = sprintFromSeed(41030 + 7919 * i, level);
    const plan = paceRace(p, 170);
    const r = replaySprint(p, plan);
    const marks = readTakeoffs(p, encodeSprintLog(plan), r);
    equal(marks.length, p.hurdles.length);
    const verdict = {
      raceMs: r.raceMs,
      distanceMm: r.distanceMm,
      hurdles: r.hurdles,
      mistimed: r.mistimed,
    };
    deepStrictEqual(readTakeoffs(p, encodeSprintLog(plan) + TIMELINE_MARK + "[]", verdict), marks);
    deepStrictEqual(readTakeoffs(p, null, r), marks);
    ok(readTakeoffs(p, null, verdict).every((m) => m.detail === "Clear"));
    ok(marks.every((m) => m.crossed && m.detail.startsWith("Clear at ")));
    for (let index = 0; index < plan.length; index++) {
      const action = plan[index]!;
      if (action.k === "D") {
        const line = p.goMs + r.splits[9]!;
        const before = plan.slice(0, index);
        const t = line - 1;
        const late = contacts.down(5, 0, 0, "L", t);
        equal(contacts.pending, true);
        ok(!late.length);
        const v = replaySprint(p, [...before, ...contacts.move(5, 0, 17, t + 29, true)]);
        equal(v.dip?.savedMs, 500);
        equal(v.raceMs, r.raceMs);
        equal(contacts.pending, false);
        dips++;
        continue;
      }
      if (action.k !== "J") continue;
      const before = plan.slice(0, index);
      const attempt = (t: number): SprintInput[] => [...before, { k: "J", t }];
      const legal = (t: number) => replaySprint(p, attempt(t), t + 10).outcomes.at(-1) === "jump";
      ok(legal(action.t));
      let last = action.t;
      while (legal(last + 10)) last += 10;
      while (legal(last + 1)) last++;
      const miss = attempt(last + 1);
      const knocked = replaySprint(p, miss);
      equal(knocked.outcomes.at(-1), "mistimed");
      ok(readTakeoffs(p, encodeSprintLog(miss), knocked).at(-1)?.detail.includes("late"));
      for (const hz of [60, 120]) {
        const t = p.goMs + Math.round((Math.floor(((last - p.goMs) * hz) / 1000) * 1000) / hz);
        const list = [...before, ...contacts.down(1, 0, 0, "L", t)];
        for (let step = 1; step <= Math.ceil((34 * hz) / 600); step++) {
          list.push(
            ...contacts.move(
              1,
              0,
              -Math.min(34, Math.round((600 * step) / hz)),
              t + Math.round((step * 1000) / hz),
            ),
          );
        }
        list.push(...contacts.move(1, 0, -34, t + 67, true));
        deepStrictEqual(list, attempt(t));
        equal(replaySprint(p, list, t + 100).outcomes.at(-1), "jump");
        frames++;
      }
      bars++;
    }
  }
  console.log(level, n, "courses");
}
console.log({ bars, frames, dips });
