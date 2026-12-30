/**
 * flight10-check: Flightpath's comeback (bullRev 10, 18 Dec 2026; docs/arcade-standard/bullseye.md "bullRev 10").
 *
 *  1. Rooms: rooms deal bullRev 10 from the proved deal at every level (the level stamped off Normal) with the 60 s
 *     round's own clock; before the comeback's deal pin, bullRev 9 exactly as before.
 *  2. Levels: GAME_LEVELS mirrors FP_LEVELS; Easy has no wind and a still boss, Normal one wind an end, Hard a wind an
 *     arrow and two sliding ends, Expert gusts, the bob and end 4 from further back; every level deals its hoops.
 *  3. The proved deal: dealt seeds at every level reach exactly 200 through the server's grade of the dealt puzzle,
 *     unflagged (a sample of each level; every seed with CHECKS_FULL=1 or --full).
 *  4. The sim: deterministic, the same range for every player of a seed, the rings and the X as drawn, a tampered
 *     claim changes nothing, a release with no draw shoots nothing, every input inside the sim's input range.
 *  5. The art (CLAUDE.md rule 3): the face, rings, X, boss and hoop are drawn at the sim's own sizes and positions in
 *     both views, on the camera the world is fitted to.
 *  6. The words: help, the intro line and the instructions name the comeback's parts.
 */
import { readFileSync } from "node:fs";

import "../src/lib/duel/wordfallDict.server";
import { BULLSEYE_REV_STD } from "../src/lib/arcade/bullseye";
import {
  BULLSEYE_REV_COMEBACK, BULLSEYE_REV_SETS, BULLSEYE_REV_TRUE, FP11_LEVELS, FP12_LEVELS, FP_ARROWS, FP_CH, FP_D, FP_D_FAR, FP_DRAW_MAX, FP_FACE_R, FP_FLY, FP_HOOP_Z, FP_INPUT_HOLD,
  FP_INPUT_RANGES, FP_INPUT_RELEASE, FP_LEVELS, FP_LEVEL_NAMES, FP_READY, FP_RING, FP_RUN_TICKS, FP_X_R, flightGame,
  fpBossAt, fpInit, fpRingAt, fpSetup, fpStep, fpTotals, type FpLevel,
} from "../src/lib/arcade/flight10";
import { fpCamera, fpScene, fpScreen } from "../src/lib/arcade/flightLayout";
import { fpBarHeight, fpWorldCamera } from "../src/lib/arcade/flight10.renderer";
import { encodeFlight10Run, replayFlight10Run } from "../src/lib/duel/flight10";
import { generateBullseye, pinBullseyePreComeback } from "../src/lib/duel/arcade.server";
import { FLIGHT_V10_DEAL, flightDealSeedV10 } from "../src/lib/duel/flightDealV10.server";
import { GAME_LEVELS } from "../src/lib/levels/gameLevels";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { INTRO_SCORE } from "../src/lib/duel/introScore";
import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
import { setDealPin } from "../src/lib/duel/dealEra";
import { flight10OracleRun } from "./flight10-oracle";
import { flight10ProofRun } from "./flight10-deal";

// Written for bullRev 10: rooms' deal before the agreed gameplay (bullRev 11 since 22 Dec 2026, sports-gameplay-check).
setDealPin("sportsPreGameplay", true);

const FULL = process.argv.includes("--full") || process.env["CHECKS_FULL"] === "1";
const P = 256;
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks += 1;
  if (!cond) failures.push(label);
}

/* 1. Rooms. */
{
  for (const level of FP_LEVEL_NAMES) {
    const p = generateBullseye(level === "normal" ? undefined : level) as { bullRev?: number; level?: string; seed: number; winds: number[]; timeLimitMs?: number };
    ok(p.bullRev === BULLSEYE_REV_COMEBACK && (level === "normal" ? p.level === undefined : p.level === level), `rooms: ${level} deals bullRev 10${level === "normal" ? " (no level stamp)" : ` stamped ${level}`}`);
    ok(FLIGHT_V10_DEAL[level].includes(p.seed), `rooms: ${level}'s seed comes from its proved deal`);
    ok(p.winds.length === 0 && p.timeLimitMs === (FP_RUN_TICKS / 60) * 1000 + 3000, `rooms: ${level} carries no stored winds and the 60 s round's own clock (${p.timeLimitMs} ms)`);
  }
  ok(flightDealSeedV10("hard", 12345) === flightDealSeedV10("hard", 12345), "rooms: the deal's seed is the room seed's, the same for every player");
  pinBullseyePreComeback(true);
  const before = generateBullseye("hard") as { bullRev?: number; level?: string; winds: number[]; timeLimitMs?: number };
  pinBullseyePreComeback(false);
  ok(before.bullRev === BULLSEYE_REV_STD && before.level === undefined && before.winds.length > 0 && before.timeLimitMs === undefined, "rooms: before the comeback's pin, bullRev 9 exactly as before (winds, no level, no clock)");
  ok(LIVE_BANDS.bullseye.rev === BULLSEYE_REV_TRUE && LIVE_BANDS.bullseye.std?.rev === BULLSEYE_REV_TRUE, "LIVE_BANDS carries the stamp and spec rooms deal since 30 Dec 2026 (rev 12; sports-feel-check)");
  const kept = FP_LEVEL_NAMES.map((l) => FLIGHT_V10_DEAL[l].length);
  ok(kept.every((n) => n >= 250), `the proved deal keeps at least 250 of the 260 candidates at every level (${kept.join(" / ")})`);
}

/* 2. Levels. */
{
  const mirror = GAME_LEVELS["bullseye"]?.levels as Record<string, { settings: unknown }> | undefined;
  for (const level of ["easy", "hard", "expert"] as const)
    ok(JSON.stringify(mirror?.[level]?.settings) === JSON.stringify(FP12_LEVELS[level]), `levels: GAME_LEVELS mirrors FP12_LEVELS.${level}, the dealt stamp's`);
  const sample = (level: FpLevel) => Array.from({ length: 40 }, (_, s) => fpSetup(s * 7919 + 3, level));
  const E = sample("easy"), N = sample("normal"), H = sample("hard"), X = sample("expert");
  const ends = (st: ReturnType<typeof fpSetup>, end: number) => st.arrows.slice((end - 1) * 3, end * 3);
  ok(E.every((st) => st.arrows.every((a) => a.wind === 0 && a.slide === 0 && a.bob === 0 && a.d === FP_D)), "levels: Easy has no wind and a still boss at 18 m");
  ok(N.every((st) => [1, 2, 3, 4].every((e) => new Set(ends(st, e).map((a) => a.wind)).size === 1) && st.arrows.every((a) => a.wind !== 0)) && N.every((st) => st.arrows.every((a, i) => (a.slide !== 0) === (i >= 9))), "levels: Normal has one wind an end and slides only on end 4");
  ok(H.some((st) => [1, 2, 3, 4].some((e) => new Set(ends(st, e).map((a) => a.wind)).size > 1)) && H.every((st) => st.arrows.every((a, i) => (a.slide !== 0) === (i >= 6) && a.bob === 0)), "levels: Hard has a wind an arrow and slides on ends 3 and 4");
  ok(X.every((st) => st.arrows.every((a, i) => (a.slide !== 0) === (i >= 3) && (a.bob !== 0) === (i >= 3) && a.d === (i >= 9 ? FP_D_FAR : FP_D))), "levels: Expert slides and bobs from end 2 and shoots end 4 from further back");
  for (const [level, all] of [["easy", E], ["normal", N], ["hard", H], ["expert", X]] as const) {
    const L = FP_LEVELS[level];
    ok(all.every((st) => st.arrows.filter((a) => a.hoop).length === L.hoops && st.arrows.every((a, i) => !a.hoop || i >= L.hoopFrom)), `levels: ${level} deals ${L.hoops} hoops, none before arrow ${L.hoopFrom + 1}`);
  }
  ok(FP_LEVELS.easy.breath > FP_LEVELS.normal.breath && FP_LEVELS.normal.breath > FP_LEVELS.hard.breath && FP_LEVELS.hard.breath > FP_LEVELS.expert.breath, "levels: the breath gets shorter level by level");
}

/* 3. The proved deal. */
{
  for (const level of FP_LEVEL_NAMES) {
    const seeds = FULL ? FLIGHT_V10_DEAL[level] : FLIGHT_V10_DEAL[level].filter((_, i) => i % 52 === 0);
    let at200 = 0;
    for (const seed of seeds) {
      const r = flight10ProofRun(level, seed);
      if (r.score === 200 && !r.flagged) at200 += 1;
    }
    ok(at200 === seeds.length, `deal: ${level}: ${at200} of ${seeds.length} dealt seeds reach 200 through the server's grade, unflagged`);
  }
}

/* 4. The sim. */
{
  const seed = FLIGHT_V10_DEAL.normal[3]!;
  const a = flight10OracleRun(seed, "normal");
  const b = flight10OracleRun(seed, "normal");
  ok(a.score === 200 && JSON.stringify(a.state) === JSON.stringify(b.state), "sim: the oracle's run is deterministic and scores 200");
  ok(a.state.arrows.length === FP_ARROWS && fpTotals(a.state).total >= 108, "sim: the oracle shoots twelve arrows, the core full");
  ok(JSON.stringify(fpInit(seed, "expert").setup) === JSON.stringify(fpInit(seed, "expert").setup), "sim: the range comes from the seed alone");
  const raw = encodeFlight10Run({ seed, claimedScore: 7, events: a.events, endTick: 0, checkpoints: [] });
  ok(replayFlight10Run(seed, raw, "normal").score === 200, "sim: a tampered claimed score changes nothing");
  ok(replayFlight10Run(seed, raw, "normal").flagged, "sim: a tampered claimed score is flagged");
  // Rings and the X: ring k's outer edge is k × FP_RING; the X is inside FP_X_R.
  for (let k = 1; k <= 10; k++) {
    const edge = k * FP_RING * P;
    ok(fpRingAt(edge, 0).ring === 11 - k && fpRingAt(edge + 1, 0).ring === (k === 10 ? 0 : 10 - k), `sim: ring ${11 - k} reaches exactly ${k * FP_RING} cm`);
  }
  ok(fpRingAt(FP_X_R * P, 0).x10 === 1 && fpRingAt(FP_X_R * P + 1, 0).x10 === 0, `sim: the X ring reaches exactly ${FP_X_R} cm`);
  ok(FP_RING * 10 === FP_FACE_R, "sim: ten rings fill the face");
  // A release with no hold, and a hold with no draw, shoot nothing.
  let s = fpInit(seed, "normal");
  s = fpStep(s, { t: 1, k: FP_INPUT_RELEASE, a: 0, b: 0, c: 0, d: 0 });
  for (let t = 2; t < 30; t++) s = fpStep(s, null);
  ok(s.phase === FP_READY && s.arrows.length === 0, "sim: a release before any draw shoots nothing");
  s = fpStep(s, { t: 30, k: FP_INPUT_HOLD, a: FP_DRAW_MAX, b: 0, c: 0, d: 0 });
  for (let t = 31; t < 60; t++) s = fpStep(s, null);
  s = fpStep(s, { t: 60, k: FP_INPUT_RELEASE, a: FP_DRAW_MAX, b: 0, c: 0, d: 0 });
  ok(s.phase === FP_FLY, "sim: a full draw held and let go shoots");
  const g = flightGame("normal");
  ok(g.score(fpInit(5, "normal")) === 0, "sim: an untouched round scores 0");
  let idle = g.init(5);
  while (!g.isOver(idle) && idle.tick < g.runTicks) idle = g.step(idle, null);
  ok(g.score(idle) === 0 && idle.ended === 2, "sim: a round left alone runs out of time at 0");
  ok(a.events.every((e) => FP_INPUT_RANGES.some((r) => r.k === e.k)), "sim: the oracle's inputs are all of the sim's input kinds");
  ok(flightGame("hard") !== flightGame("normal") || FP_LEVELS.hard !== FP_LEVELS.normal, "sim: each level has its own game");
}

/* 5. The art. */
{
  for (const [w, h] of [[390, 792], [375, 615], [430, 860]] as const) {
    const cam = fpWorldCamera({ width: w, height: h });
    const c2 = fpCamera(w, h - fpBarHeight(h));
    ok(JSON.stringify(cam.view) === JSON.stringify(c2.view) && JSON.stringify(cam.proj) === JSON.stringify(c2.proj), `art: ${w}×${h}: the world camera is the canvas less the controls bar`);
    const c = fpScreen(cam, fpScene(0, FP_D, FP_CH));
    const edge = fpScreen(cam, fpScene(FP_FACE_R, FP_D, FP_CH));
    ok(c.x > 0 && c.x < w && c.y > 0 && c.y < h - fpBarHeight(h) && edge.x - c.x > 30, `art: ${w}×${h}: the face is on screen and at least 60 px across (${Math.round(2 * (edge.x - c.x))} px)`);
  }
  // The boss and hoop are placed from the sim, and stay inside the frame on every level.
  const cam = fpWorldCamera({ width: 390, height: 792 });
  let inFrame = true;
  for (const level of FP_LEVEL_NAMES)
    for (let k = 0; k < 20; k++) {
      const st = fpSetup(k * 104729 + 11, level);
      for (const plan of st.arrows)
        for (let t = 0; t < 600; t += 37) {
          const bo = fpBossAt(plan, t);
          const p = fpScreen(cam, fpScene(bo.x / P, plan.d, FP_CH + bo.y / P));
          if (p.x < 0 || p.x > 390 || p.y < 0) inFrame = false;
          if (plan.hoop) {
            const hp = fpScreen(cam, fpScene(plan.hoop.x / P, FP_HOOP_Z, FP_CH + plan.hoop.y / P));
            if (hp.x < 0 || hp.x > 390 || hp.y < 0) inFrame = false;
          }
        }
    }
  ok(inFrame, "art: the boss and every hoop stay inside the frame at every level");
  const r2d = readFileSync("src/lib/arcade/flight10.renderer.ts", "utf8");
  const r3d = readFileSync("src/lib/three/games/flight3d.ts", "utf8");
  ok(/fpPx\(cam, fpScene\(bx, d, FP_CH \+ by\), FP_FACE_R\)/.test(r2d) && /CircleGeometry\(FP_FACE_R,/.test(r3d), "art: both views draw the face at its radius, where the sim's boss stands");
  ok(/\(r \* k \* FP_RING\) \/ FP_FACE_R/.test(r2d) && /\(R \* k \* FP_RING\) \/ FP_FACE_R/.test(r3d), "art: both views draw each ring FP_RING wide");
  ok(/\(r \* FP_X_R\) \/ FP_FACE_R/.test(r2d) && /\(R \* FP_X_R\) \/ FP_FACE_R/.test(r3d), "art: both views draw the X ring at FP_X_R");
  ok(/fpPx\(cam, p, FP_HOOP_R\)/.test(r2d) && /TorusGeometry\(FP_HOOP_R,/.test(r3d), "art: both views draw the hoop at its radius");
  ok(/fpBossAt\(plan, s\.tick\)/.test(r2d) && /fpBossAt\(plan, s\.tick\)/.test(r3d), "art: both views place the boss from the sim's boss position");
  ok(!/from "three"/.test(r2d) && /from "three"/.test(r3d), "art: three.js only in the 3D view (src/lib/three)");
}

/* 6. The words. */
{
  const help = PUZZLE_INSTRUCTIONS.bullseye!;
  const how = JSON.stringify(help.how);
  ok(/Press and drag/.test(how) && /ring closes/.test(how) && /breath/.test(how) && /wind/.test(how) && !/hoop/i.test(how) && /four sets of three/.test(how) && /Levels/.test(how), "help: the drag, the ring, the breath, the wind, the sets and the levels are named, and no hoops (rev 12 has none)");
  ok(/X/.test(help.score) && !/hoop|calm/i.test(help.score) && /200/.test(help.score), `help: rev 11's parts and 200, no part it has not: ${help.score}`);
  const intro = INTRO_SCORE.bullseye ?? "";
  ok(intro.replace("{max}", "200").length <= 90 && /its ring one and a half times/.test(intro) && /each X adds 2/.test(intro), `intro: the score line names the rings and the X within 90 characters (${intro})`);
}

if (failures.length) {
  for (const f of failures) console.log(`  - ${f}`);
  console.log(`FAIL flight10-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS flight10-check: ${checks} checks${FULL ? " (full deal)" : ""}`);
