/**
 * arcade-standard-check's entry for `allrounder` (All-Rounder, rounderRev 1, Sports, 2 Jan 2027; docs/arcade-standard/allrounder.md):
 * born on the standard. Five events, 40 points each: a mark's distance from the event's zero to its full, in whole points. Perfect
 * runs are the proved deals' own logs through the server replay.
 */
import { AR_EVENTS, AR_HAMMER, AR_HIGH, AR_LONG, AR_RUN_TICKS, AR_SPRINT, AR_VAULT, arPoints, ROUNDER_STD_SPEC, rounderGameFor, rounderInit, rounderStdParts, type ArState } from "../../src/lib/arcade/allrounder";
import { LEVELS } from "../../src/lib/levels/levels";
import { throughServer } from "../allrounder-lib";
import { readFeelWitness, unpackEvents } from "../feel-deal-lib";
import type { StdEntry } from "./entry";

const game = rounderGameFor("normal");
/** A finished meeting with these best marks (-1 none). */
const ended = (best: readonly number[], seed = 3): ArState => ({ ...rounderInit(seed, "normal"), tick: AR_RUN_TICKS, ended: 1, endTick: AR_RUN_TICKS, acted: 1, at: AR_EVENTS - 1, best: [...best], pts: best.map((m, ev) => arPoints(ev, m)) });
const NONE = [-1, -1, -1, -1, -1];
const only = (ev: number, mark: number) => NONE.map((v, i) => (i === ev ? mark : v));

export const entry: StdEntry = {
  type: "allrounder",
  field: "rounderRev",
  rev: 1,
  parts: ROUNDER_STD_SPEC.parts,
  spec: ROUNDER_STD_SPEC,
  perfect: () => {
    const all = readFeelWitness("scripts/fixtures/allrounder-deal-witness.json.gz");
    return LEVELS.flatMap((level) =>
      all[level].slice(0, 2).map((w) => {
        const { result } = throughServer(w.seed, level, unpackEvents(w.log));
        return { label: `${level} seed ${w.seed}'s proved run through the server`, score: result.flagged ? -1 : result.score, parts: Object.fromEntries(result.parts.map((p) => [p.key, p.points])), partMaxes: Object.fromEntries(result.parts.map((p) => [p.key, p.max])) };
      }),
    );
  },
  played: () => [
    { label: "a touch, then no mark in any event", score: game.score(ended(NONE)), want: 1 },
    { label: "the slowest sprint and nothing else", score: game.score(ended(only(AR_SPRINT, 1400))), want: 1 },
  ],
  idle: () => [
    { label: "an untouched init(12)", score: game.score(rounderInit(12, "normal")) },
    { label: "no input, the meeting over", score: game.score({ ...ended(NONE), acted: 0 }) },
  ],
  help: { terms: ["10.00 s", "8.40 m", "2.40 m", "84 m", "6.00 m"] },
  // The core's measure: tenths of a second under 14.00 s.
  core: { fullAt: 40, at: (v) => ended(only(AR_SPRINT, 1400 - 10 * v)), parts: rounderStdParts },
  extra(ok) {
    const pts = (ev: number, mark: number) => rounderStdParts(ended(only(ev, mark)))![ev]!.points;
    for (const [ev, name, zero, full, step] of [
      [AR_LONG, "Long jump", 440, 840, 10], [AR_HIGH, "High jump", 160, 240, 2], [AR_HAMMER, "Hammer", 4400, 8400, 100], [AR_VAULT, "Pole vault", 400, 600, 5],
    ] as const) {
      ok(pts(ev, zero) === 0 && pts(ev, full) === 40 && pts(ev, full + 10 * step) === 40, `allrounder: ${name} is 0 at ${zero / 100} m and 40 from ${full / 100} m`);
      ok(pts(ev, zero + step) === 1 && pts(ev, full - 1) === 39 && pts(ev, zero + 2 * step - 1) === 1, `allrounder: ${name} is a point for each ${step} cm`);
    }
    ok(pts(AR_SPRINT, 1001) === 39 && pts(AR_SPRINT, 1000) === 40 && pts(AR_SPRINT, 950) === 40, "allrounder: the sprint is full from 10.00 s");
  },
};
