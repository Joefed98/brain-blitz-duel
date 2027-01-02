/**
 * Hover under the arcade scoring standard (hoverRev 10, docs/arcade-standard/hover.md).
 *
 * perfect(): a stored witness run (scripts/fixtures/hover-x200-witness.json.gz: every barrier, gold star, tight gate on
 * its centre line and star chain, found by the course solver on hoverRev 9, whose play hoverRev 10 keeps exactly) played
 * on hoverRev 10 the way the phone plays it, encoded, and scored by the server's replay (replayHoverRun).
 *
 * hoverRev 16 (22 Dec 2026, the gameplay record's flight race) is `earlierToo` below: distance 150, speed 50.
 * hoverRev 17 (31 Dec 2026, the agreed race) is `earlierThree`: distance 150, speed 50 against the course's own best run.
 * hoverRev 18 (2 Jan 2027, its levels made real) is `entry`: the same parts, the speed all paid a few seconds behind the best run.
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import {
  HOVER_CHECKPOINT_INTERVAL,
  HOVER_REV_OVERCHARGE, HOVER_REV_STANDARD, // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
  HOVER_STD_CENTRE,
  HOVER_STD_CHAINS,
  HOVER_STD_CORE,
  HOVER_STD_GOLD,
  HOVER_STD_TIGHT,
  hoverCheckpoint,
  hoverGameFor,
  hoverStandardParts,
  type HoverState,
} from "../../src/lib/arcade/hover";
import { encodeHoverRun, replayHoverRun } from "../../src/lib/duel/hover";
import { HOVER_RACE_STD_SPEC, HOVER_REV_RACE, HR_FULL_TIME_S, HR_RACE_TICKS, HR_RUN_TICKS, HR_START_TICKS, hoverRaceGameFor, hoverRaceStdParts, type HoverRaceState } from "../../src/lib/arcade/hoverRace";
import { HOVER16_DEAL_NORMAL } from "../../src/lib/duel/hoverDealV16.server";
import { hoverRaceOracleRun } from "../hoverRace-oracle";
import {
  HK_COURSE_START_X, HK_RACE_TICKS, HK_RUN_TICKS, HK_START_TICKS, HOVER_LEVELS_STD_SPEC, HOVER_REV_LEVELS, HOVER_REV_SKIM, HOVER_SKIM_STD_SPEC, hoverSkimGameFor, hoverSkimLength, hoverSkimStdParts, type HoverSkimState,
} from "../../src/lib/arcade/hoverSkim";
import { hoverSkimProofRun, hoverSkimProofs } from "../hoverSkim-proof";
import type { StdEntry, StdRun } from "./entry";

const WITNESS = new URL("../fixtures/hover-x200-witness.json.gz", import.meta.url);

/** Plays a tap log on hoverRev 10 as the phone does and returns the server replay of the encoded answer. */
export function replayStandard(seed: number, taps: number[]) {
  const game = hoverGameFor(HOVER_REV_OVERCHARGE); // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
  const set = new Set(taps);
  let s = game.init(seed) as HoverState;
  const checkpoints = [];
  while (!game.isOver(s)) {
    s = game.step(s, set.has(s.tick + 1)) as HoverState;
    if (s.tick % HOVER_CHECKPOINT_INTERVAL === 0) checkpoints.push(hoverCheckpoint(s));
  }
  const raw = encodeHoverRun({ seed, claimedScore: game.score(s), inputs: [...set].sort((a, b) => a - b), endTick: s.tick, checkpoints });
  return replayHoverRun(seed, raw, HOVER_REV_OVERCHARGE); // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
}

/** The entry as it stood on hoverRev 13 (hoverRev 14 its rules and score); kept for the rounds stored on it. */
export const earlier: StdEntry = {
  type: "hover",
  field: "hoverRev",
  // hoverRev 11 since 16 Nov 2026 (the Retro overhaul, stage 3): hoverRev 10 starting shielded; the same parts.
  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul).
  rev: HOVER_REV_OVERCHARGE, // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
  parts: [
    { key: "core", label: "Barriers passed", max: HOVER_STD_CORE },
    { key: "chains", label: "Star chains", max: HOVER_STD_CHAINS },
    { key: "gold", label: "Gold stars", max: HOVER_STD_GOLD },
    { key: "tight", label: "Tight gates", max: HOVER_STD_TIGHT },
    { key: "centre", label: "Centre line", max: HOVER_STD_CENTRE },
  ],
  /** The first stored witness run (room seed index 0), replayed by the server on hoverRev 10. */
  perfect(): StdRun[] {
    const witnesses = JSON.parse(gunzipSync(readFileSync(WITNESS)).toString()) as { n: number; seed: number; taps: number[] }[];
    const w = witnesses.find((x) => x.n === 0)!;
    const r = replayStandard(w.seed, w.taps);
    const p = hoverStandardParts(r.state);
    return [{ label: "the stored witness run, server replay", score: r.score, parts: { core: p.core, chains: p.chains, gold: p.gold, tight: p.tight, centre: p.centre } }];
  },
};

const live = hoverRaceGameFor("normal");
const rec = (s: HoverRaceState) => Object.fromEntries(hoverRaceStdParts(s)!.map((p) => [p.key, p.points]));
const maxes = (s: HoverRaceState) => Object.fromEntries(hoverRaceStdParts(s)!.map((p) => [p.key, p.max]));
/** A race stopped by the clock at `v` per cent of the course; at 100 it crosses the line as the clock runs out. */
const flown = (v: number): HoverRaceState => {
  const s = live.init(1);
  return { ...s, acted: 1, tick: HR_RUN_TICKS, distance: Math.ceil((s.course.len * v) / 100), ended: v >= 100 ? 1 : 2 };
};

/** The flight race as it stood on hoverRev 16; kept for the rounds stored on it. */
const earlierTwo: StdEntry = {
  type: "hover",
  field: "hoverRev",
  rev: HOVER_REV_RACE,
  parts: HOVER_RACE_STD_SPEC.parts,
  spec: HOVER_RACE_STD_SPEC,
  liveSpec: true,
  perfect: () =>
    [0, 1, 77, 119].map((i) => {
      const seed = HOVER16_DEAL_NORMAL[i]!;
      const r = hoverRaceOracleRun(seed, "normal")!.result;
      return { label: `deal seed ${seed}'s oracle run through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
    }),
  played: () => [{ label: "a tap on red and no more", score: live.score({ ...live.init(4), acted: 1 }), want: 1 }],
  idle: () => [{ label: "an untouched init(12)", score: live.score(live.init(12)) }],
  help: { terms: ["finish line", `${HR_FULL_TIME_S} s`, "90 s"] },
  core: { fullAt: 100, at: flown, parts: hoverRaceStdParts },
  extra(ok) {
    const speed = (t: number) => rec({ ...flown(100), tick: HR_START_TICKS + t })["speed"];
    ok(speed(HR_FULL_TIME_S * 60) === 50 && speed(HR_RACE_TICKS) === 0 && speed(HR_FULL_TIME_S * 60 + 60) === 48, "hover: speed 50 by HR_FULL_TIME_S, 0 at the 90 s");
    ok(live.score(flown(99.99)) === 149, "hover: short of the line never pays more than 149");
    ok(live.score({ ...flown(40), right: 30, narrows: 4, boosts: 6, picked: 1, shields: 3 }) === 60, "hover: motions, lanes, boosts and shields pay nothing of their own");
  },
};

const partsOf = (s: HoverSkimState) => Object.fromEntries(hoverSkimStdParts(s)!.map((p) => [p.key, p.points]));
const mostOf = (s: HoverSkimState) => Object.fromEntries(hoverSkimStdParts(s)!.map((p) => [p.key, p.max]));
const skim = hoverSkimGameFor("normal", 60);
/** A race stopped by the clock at `v` per cent of the course; at 100 it crosses the line as the clock runs out. */
const reached = (v: number): HoverSkimState => {
  const s = skim.init(1);
  return { ...s, acted: 1, tick: HK_RUN_TICKS, x: HK_COURSE_START_X + Math.ceil((hoverSkimLength(s.course) * v) / 100), ended: v >= 100 ? 1 : 2 };
};

/** The agreed race on hoverRev 17; kept for the rounds stored on it. */
const earlierThree: StdEntry = {
  type: "hover",
  field: "hoverRev",
  rev: HOVER_REV_SKIM,
  parts: HOVER_SKIM_STD_SPEC.parts,
  spec: HOVER_SKIM_STD_SPEC,
  liveSpec: true,
  perfect: () =>
    [0, 1, 77, 119].map((i) => {
      const p = hoverSkimProofs().normal[i]!;
      const r = hoverSkimProofRun("normal", p).result;
      return { label: `course ${p.seed}'s proof run through the server replay`, score: r.score, parts: partsOf(r.state), partMaxes: mostOf(r.state) };
    }),
  played: () => [{ label: "an engine on red and no more", score: skim.score({ ...skim.init(4), acted: 1 }), want: 1 }],
  idle: () => [{ label: "an untouched init(12)", score: skim.score(skim.init(12)) }],
  help: { terms: ["finish line", "90 s"] },
  core: { fullAt: 100, at: reached, parts: hoverSkimStdParts },
  extra(ok) {
    const speed = (seconds: number) => partsOf({ ...reached(100), tick: HK_START_TICKS + seconds * 60 })["speed"];
    ok(speed(60) === 50 && speed((HK_RACE_TICKS / 60)) === 0 && speed(75) === 25, "hover: speed 50 level with the course's best run (60 s here), 0 at the 90 s, evenly between");
    ok(skim.score(reached(99.99)) === 149, "hover: short of the line never pays more than 149");
    ok(skim.score({ ...reached(40), skips: 30, rolls: 9, powers: 4, bestChain: 12 }) === 60, "hover: skips, rolls and chains pay nothing of their own");
  },
};

export const earlierToo: StdEntry[] = [earlierTwo, earlierThree];

/* hoverRev 18: the same race, its levels made real. */
const live18 = hoverSkimGameFor("normal", 60, HOVER_REV_LEVELS);
/** The same on hoverRev 18. */
const levelled = (v: number): HoverSkimState => {
  const s = live18.init(1);
  return { ...s, acted: 1, tick: HK_RUN_TICKS, x: HK_COURSE_START_X + Math.ceil((hoverSkimLength(s.course) * v) / 100), ended: v >= 100 ? 1 : 2 };
};

export const entry: StdEntry = {
  type: "hover",
  field: "hoverRev",
  rev: HOVER_REV_LEVELS,
  parts: HOVER_LEVELS_STD_SPEC.parts,
  spec: HOVER_LEVELS_STD_SPEC,
  liveSpec: true,
  perfect: () =>
    [0, 1, 77, 119].map((i) => {
      const p = hoverSkimProofs(HOVER_REV_LEVELS).normal[i]!;
      const r = hoverSkimProofRun("normal", p, HOVER_REV_LEVELS).result;
      return { label: `course ${p.seed}'s proof run through the server replay`, score: r.score, parts: partsOf(r.state), partMaxes: mostOf(r.state) };
    }),
  played: () => [{ label: "an engine on red and no more", score: live18.score({ ...live18.init(4), acted: 1 }), want: 1 }],
  idle: () => [{ label: "an untouched init(12)", score: live18.score(live18.init(12)) }],
  help: { terms: ["finish line", "90 s"] },
  core: { fullAt: 100, at: levelled, parts: hoverSkimStdParts },
  extra(ok) {
    const speed = (seconds: number) => partsOf({ ...levelled(100), tick: HK_START_TICKS + seconds * 60 })["speed"];
    ok(speed(65) === 50 && speed(66) < 50 && speed((HK_RACE_TICKS / 60)) === 0 && speed(77.5) === 25, "hover: speed 50 up to 5 s behind the course's best run on Normal (60 s here), 0 at the 90 s, evenly between");
    ok(live18.score(levelled(99.99)) === 149, "hover: short of the line never pays more than 149");
    ok(live18.score({ ...levelled(40), skips: 30, rolls: 9, powers: 4, bestChain: 12 }) === 60, "hover: skips, rolls and chains pay nothing of their own");
  },
};
