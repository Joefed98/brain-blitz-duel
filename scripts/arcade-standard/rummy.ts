/**
 * arcade-standard-check's entry for `rummy` (Rummy Rush rummyRev 1, Cards & Board; docs/arcade-standard/rummy.md):
 * born on the standard. Perfect runs are bank deals' witness lines played as the phone records them, through the
 * server's replay, at every level (rummy-check replays every witness line at every level).
 */
import { ARCADE_STANDARD } from "../../src/lib/arcade/standard";
import { RUMMY_BUZZER, RUMMY_HAND, RUMMY_OUT, rummyGameAt, rummyStdParts, type RummyState } from "../../src/lib/arcade/cards/rummy";
import { RUMMY_LEVELS } from "../../src/lib/arcade/cards/rummyLevels";
import { replayRummyRun } from "../../src/lib/duel/rummy";
import { playRummyKit } from "../rummy-kits";
import type { StdEntry } from "./entry";

const spec = ARCADE_STANDARD.rummy!.spec!;
const rec = (s: RummyState) => Object.fromEntries((rummyStdParts(s) ?? []).map((p) => [p.key, p.points]));
const maxes = (s: RummyState) => Object.fromEntries((rummyStdParts(s) ?? []).map((p) => [p.key, p.max]));
const base = rummyGameAt(null).init(5);
/** A state whose final seven hold `v` melded cards (a hand built from card ids; never out below seven). */
const meldedHand = (v: number): number[] => {
  // Clubs A-7 is a run of seven; break it into v melded cards plus scattered leftovers of other suits and ranks.
  const run = [0, 1, 2, 3, 4, 5, 6];
  const loose = [13 + 9, 26 + 11, 39 + 7, 13 + 12, 26 + 4, 39 + 1, 13 + 6];
  if (v >= 7) return run;
  if (v < 3) return loose;
  return [...run.slice(0, v), ...loose.slice(0, 7 - v)];
};
const at = (over: Partial<RummyState>): RummyState => ({ ...base, acted: 1, ...over });
const ended = (v: number): RummyState => at({ ended: v >= RUMMY_HAND ? RUMMY_OUT : RUMMY_BUZZER, rest: meldedHand(v), finishTick: v >= RUMMY_HAND ? 600 : 0, turns: v >= RUMMY_HAND ? 5 : 20 });

export const entry: StdEntry = {
  type: "rummy",
  field: "rummyRev",
  rev: 1,
  parts: spec.parts,
  spec,
  liveSpec: true,
  perfect: () =>
    (["normal", "easy", "hard", "expert"] as const).flatMap((level) =>
      [0, 1, 17].map((seed) => {
        const run = playRummyKit("witness", seed, level);
        const r = replayRummyRun(seed, run.answer, 1, level);
        return { label: `${level} deal ${seed}'s witness line through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
      }),
    ),
  played: () => [{ label: "one draw from the stock, nothing melded at the buzzer", score: rummyGameAt(null).score(at({ ended: RUMMY_BUZZER, rest: meldedHand(0) })), want: 1 }],
  idle: () => [{ label: "an untouched init(12)", score: rummyGameAt(null).score(rummyGameAt(null).init(12)) }],
  help: { terms: ["seven", "turns"] },
  // No `core` field: a meld holds at least three cards, so 1 and 2 melded cards can't be built; the straight line is
  // proved below on every count a hand can hold (0, 3, 4, 5, 6 and 7).
  extra(ok) {
    const part = (s: RummyState, key: string) => rummyStdParts(s)!.find((p) => p.key === key)!.points;
    const out = (turns: number, tick: number) => at({ ended: RUMMY_OUT, rest: meldedHand(7), turns, finishTick: tick });
    const lv = RUMMY_LEVELS.normal;
    for (const v of [0, 3, 4, 5, 6, 7]) {
      const parts = rummyStdParts(ended(v))!;
      const want = Math.floor((110 * v) / RUMMY_HAND);
      const features = v < RUMMY_HAND ? parts.filter((p) => p.key !== "core").reduce((a, p) => a + p.points, 0) : 0;
      ok(parts[0]!.points === want && features === 0, `rummy: ${v} melded earns ${want} on the core's straight line (got ${parts[0]!.points}) and nothing else short of out`);
    }
    ok(part(out(lv.quickFull, 600), "quick") === 40 && part(out(lv.quickZero, 600), "quick") === 0, `rummy: quick out full within ${lv.quickFull} turns, 0 at ${lv.quickZero}`);
    ok(part(out(5, lv.speedFullS * 60), "speed") === 30 && part(out(5, lv.runS * 60), "speed") === 0, `rummy: speed full by ${lv.speedFullS} s, 0 at the buzzer`);
    ok(part(ended(6), "out") === 0 && part(ended(6), "quick") === 0 && part(ended(6), "speed") === 0, "rummy: no out, quick or speed points short of going out");
    ok(rummyGameAt(null).score(ended(6)) < rummyGameAt(null).score(out(lv.quickZero, lv.runS * 60 - 1)), "rummy: going out always beats six melded at the buzzer");
  },
};
