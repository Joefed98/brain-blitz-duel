/** Curl Champ, curlRev 8: four stones in about 80 s (Arcade B, 26 Dec 2026; docs/arcade-standard/curling.md "Four stones"). */
import { readFileSync } from "node:fs";
import {
  cm, CURL6_EDGE, CURL7_SLIDE_TICKS, CURL8_CLOCK_TICKS, CURL8_PAUSE_MS, CURL8_RED_AFTER, CURL8_RUN_TICKS, CURL8_STONES, CURL_AIM, CURL_INPUT_THROW, CURL_OPP_SHOW, CURL_OPP_TRAVEL, CURL_REDS_V6, CURL_REDS_V8,
  CURL_SLIDE, CURLING_REV, CURLING_REV_V7, CURLING_STD_SPEC_V7, CURLING_STD_SPEC_V8, curlRedIntent, curlStonePointsFor, curlStonesFor, curlingCheckpoint, curlingGameFor, curlingStdParts, type CurlingState,
} from "../../src/lib/arcade/curling";
import { SPORTS_CHECKPOINT_INTERVAL } from "../../src/lib/arcade/sportsKit";
import { puzzleDurationMs, puzzleRunMs, puzzleTimeLimitMs, shownTimeLimitMs } from "../../src/lib/duel/catalogue";
import * as dealt from "../../src/lib/duel/curlingDealV8.server";
import { CURLING8_TIME_MS, type PuzzleData } from "../../src/lib/duel/types";
import { curl7Play } from "../sports-controls/curling";
import type { Plans } from "../sports-gameplay-curling-plans";
import { LEVELS, type GameplayProof, type Level } from "../sports-gameplay/proof";

/** The perfect plans (bun scripts/sports-gameplay-curling-plans.ts --rev=8), each throw played as a finger does. */
const plans = JSON.parse(readFileSync(new URL("../fixtures/curling-witness-v8.json", import.meta.url), "utf8")) as Plans;
type Throw = readonly [bx: number, by: number, weight: number, turn: number, startX: number, strokes: number];
const plan = (level: Level, seed: number): Throw[] | null => plans[level][seed]?.map(([bx, weight, turn]) => [bx, 0, weight, turn, 0, 0] as const) ?? null;
const part = (s: CurlingState, key: string) => curlingStdParts(s)!.find((p) => p.key === key)!.points;

export const proof: GameplayProof = {
  type: "curling",
  field: "curlRev",
  rev: CURLING_REV,
  laterPin: "sportsPreFeel",
  spec: CURLING_STD_SPEC_V8,
  game: (level) => curlingGameFor(CURLING_REV, level),
  checkpoint: curlingCheckpoint,
  keys: ["tick", "checksum"],
  interval: SPORTS_CHECKPOINT_INTERVAL,
  parts: curlingStdParts,
  puzzle: (level, seed) => ({ type: "curling", seed, curlRev: CURLING_REV, pauseMs: CURL8_PAUSE_MS, timeLimitMs: CURLING8_TIME_MS, ...(level === "normal" ? {} : { level }) }) as PuzzleData,
  oracle: (level, seed) => {
    const p = plan(level, seed);
    return p ? curl7Play(seed, level, p, CURLING_REV).events : null;
  },
  seeds: (level) => dealt.CURLING8_DEAL[level],
  dealFile: "src/lib/duel/curlingDealV8.server.ts",
  dealName: "curling8",
  candidates: 140,
  rules(ok) {
    ok(CURLING_REV === 8 && curlStonesFor(8) === 4 && curlStonesFor(7) === 8 && curlStonesFor(1) === 8, "curlRev 8 throws four stones and older rounds eight");
    const seed = dealt.CURLING8_DEAL.normal[0]!;
    for (const level of LEVELS) {
      const s = curlingGameFor(CURLING_REV, level).init(seed);
      ok(s.live.filter((v) => v).length === 2 && s.redPlan!.map((r) => r[1]).join() === "2", `${level}: two reds in the house, then one after your 2nd stone`);
      ok(JSON.stringify({ ...CURL_REDS_V8[level], after: 0 }) === JSON.stringify({ ...CURL_REDS_V6[level], after: 0 }), `${level}: the reds' places are curlRev 6's`);
    }

    // The game is kept: the same four throws, starts and strokes leave exactly what they leave on curlRev 7.
    let same = 0;
    let runs = 0;
    for (const level of LEVELS) dealt.CURLING8_DEAL[level].slice(0, 6).forEach((sd, n) => {
      const mixed = Array.from({ length: CURL8_STONES }, (_, i): Throw => [((sd >> i) % 97) - 48, ((n * 31 + i * 17) % 120) - 60, 240 + (((sd >> (i + 3)) + i * 53) % 420), (n + i) & 1, ((sd >> (i + 1)) % 101) - 50, (i * n) % 14]);
      for (const t of [plan(level, sd)!, mixed]) {
        runs++;
        const a = curl7Play(sd, level, t, CURLING_REV).state;
        // curlRev 7 up to the moment its fourth stone has stopped (its next red has not come yet).
        const game = curlingGameFor(CURLING_REV_V7, level);
        const { events } = curl7Play(sd, level, t, CURLING_REV_V7);
        const at = new Map(events.map((e) => [e.t, e]));
        let b = game.init(sd);
        while (b.pts.length < CURL8_STONES) b = game.step(b, at.get(b.tick + 1) ?? null);
        const mine = (s: CurlingState) => [0, 1, 2, ...Array.from({ length: CURL8_STONES }, (_, i) => s.theirs + i)].map((i) => [s.x[i], s.y[i], s.live[i]]);
        if (JSON.stringify(mine(a)) === JSON.stringify(mine(b)) && a.tick === b.tick && a.clock === b.clock) same++;
      }
    });
    ok(same === runs, `the same four throws and strokes leave the same sheet on the same tick as curlRev 7 (${same} of ${runs} rounds)`);

    // The parts.
    const line = Array.from({ length: 130 }, (_, d) => curlStonePointsFor(8, cm(d), 0));
    ok(line[0] === 30 && line[29] === 30 && line[CURL6_EDGE] === 0 && line.every((v, i) => i === 0 || v <= line[i - 1]!), "a stone is worth 30 on the button, less further out and nothing from the 8-foot's edge");
    ok(line.every((v, d) => Math.abs(v * 2 - curlStonePointsFor(7, cm(d), 0) * 3) <= 3), "on curlRev 7's line, half as much again");
    ok(JSON.stringify(CURLING_STD_SPEC_V8.parts[1]) === JSON.stringify(CURLING_STD_SPEC_V7.parts[1]), "the final house is curlRev 7's");
    const start = curlingGameFor(CURLING_REV, "normal").init(seed);
    const built = (reds: number[], mine: number[], pts: number[]): CurlingState => {
      const n = start.theirs;
      const at = [...Array.from({ length: n }, (_, i) => reds[i] ?? 0), ...mine];
      return { ...start, x: at.map((d) => cm(d)), y: at.map(() => 0), team: at.map((_, i) => (i < n ? 1 : 0)), live: at.map((_, i) => (i < n && reds[i] === undefined ? 0 : 1)), pts, thrown: mine.length, acted: 1, over: 1, phase: 2 };
    };
    ok(part(built([100], [20, 50, 99, 101], [30, 17, 4, 0]), "core") === 51 && part(built([100], [20, 50, 99, 101], [30, 17, 4, 0]), "house") === 60, "every one of the four counts, and 20 for each nearer than the nearest red");
    ok(part(built([], [5, 34, 64, 94], [30, 30, 30, 30]), "core") === 120 && part(built([], [5, 34, 64, 94], []), "house") === 80, "four on the button is 120, four holding is 80");

    // The clock, the red's turn and how long it all takes.
    const p = proof.puzzle("normal", seed);
    ok(puzzleRunMs(p) === 70_000 && puzzleTimeLimitMs(p) === 73_000 && shownTimeLimitMs("curling") === 103_000, "its clock is 70 s (curlRev 10, dealt since 2 Jan 2027, shows 100 s)");
    ok(puzzleDurationMs(p) >= (CURL8_RUN_TICKS / 60) * 1000 + 3000, "the round is given as long as the longest run");
    const game = curlingGameFor(CURLING_REV, "normal");
    let least = Infinity;
    let most = 0;
    let bad = 0;
    let intent = true;
    for (const sd of dealt.CURLING8_DEAL.normal.slice(0, 12)) {
      // Every stone taken slowly, the last one still sliding when the clock runs out: the whole of a round that uses all its time.
      let s = game.init(sd);
      let still = 0;
      while (!game.isOver(s)) {
        const before = s.clock!;
        const off = s.phase === CURL_OPP_SHOW || s.phase === CURL_OPP_TRAVEL || s.phase === CURL_SLIDE;
        if (s.phase === CURL_AIM && s.thrown < 2 && !curlRedIntent(s)) intent = false;
        const throwNow = s.phase === CURL_AIM && s.clock! >= [500, 1500, 2500, 3700][s.thrown]!;
        s = game.step(s, throwNow ? { t: s.tick + 1, k: CURL_INPUT_THROW, a: 0, b: 0, c: 316 * 2 + (s.thrown & 1), d: 0 } : null);
        if (off) still++;
        if (s.clock! - before !== (off || s.late ? 0 : 1) && !s.late) bad++;
      }
      const seconds = (CURL8_CLOCK_TICKS + still) / 60;
      least = Math.min(least, seconds);
      most = Math.max(most, seconds);
      if (s.thrown !== CURL8_STONES || s.redNext !== CURL8_RED_AFTER.length) bad++;
    }
    ok(bad === 0, "the player's 70 s stand still for the red's turn and the slides out, and every stone and red is played");
    ok(least >= 75 && most <= 82, `a round that uses all its time lasts about 80 s (${least.toFixed(1)} to ${most.toFixed(1)} s with the red's turn and four ${CURL7_SLIDE_TICKS / 60} s slides out)`);
    ok(intent, "the red's path shows while you play the pair before it");
    let late = game.init(seed);
    while (late.clock! < CURL8_CLOCK_TICKS - 5) late = game.step(late, null);
    late = game.step(late, { t: late.tick + 1, k: CURL_INPUT_THROW, a: 0, b: 0, c: 632, d: 0 });
    while (!game.isOver(late) && late.tick <= CURL8_RUN_TICKS) late = game.step(late, null);
    ok(late.over === 1 && late.pts.length === 1, "a stone let go before time runs out is slid out, thrown and counted");
  },
};
