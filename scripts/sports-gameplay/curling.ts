/** Curl Champ, curlRev 6 (docs/gameplay/games/curling.md). */
import { readFileSync } from "node:fs";
import {
  CU, CURL6_EDGE, CURL6_PAUSE_MS, CURL6_RUN_TICKS, CURL_AIM, CURL_INPUT_THROW, CURL_OPP_SHOW, CURL_OPP_TRAVEL, CURL_REDS_V6, CURL_TRAVEL, CURLING_REV_V6 as CURLING_REV, CURLING_RUN_TICKS,
  CURLING_STD_SPEC_V6, HOUSE_R, cm, curlDist, curlHouseStones, curlRedIntent, curlStonePointsFor, curlingCheckpoint, curlingGameFor, curlingStdParts, type CurlingState,
} from "../../src/lib/arcade/curling";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { SPORTS_CHECKPOINT_INTERVAL } from "../../src/lib/arcade/sportsKit";
import { puzzleDurationMs, puzzleRunMs, puzzleTimeLimitMs } from "../../src/lib/duel/catalogue";
import * as dealt from "../../src/lib/duel/curlingDealV6.server";
import type { PuzzleData } from "../../src/lib/duel/types";
import { planEvents } from "../curling-oracle";
import type { Plans } from "../sports-gameplay-curling-plans";
import { LEVELS, type GameplayProof } from "./proof";

/** The perfect plans (scripts/sports-gameplay-curling-plans.ts); each throw is played this long after the sheet is ready. */
const plans = JSON.parse(readFileSync(new URL("../fixtures/curling-witness-v6.json", import.meta.url), "utf8")) as Plans;
const AIM_TICKS = 150;

const throwOf = (s: CurlingState, bx: number, w: number, turn = 0): ArcadeInputEvent => ({ t: s.tick + 1, k: CURL_INPUT_THROW, a: bx, b: 0, c: w * 2 + turn, d: 0 });
const part = (s: CurlingState, key: string) => curlingStdParts(s)!.find((p) => p.key === key)!.points;

export const proof: GameplayProof = {
  type: "curling",
  field: "curlRev",
  rev: CURLING_REV,
  laterPin: "sportsPreControls",
  spec: CURLING_STD_SPEC_V6,
  game: (level) => curlingGameFor(CURLING_REV, level),
  checkpoint: curlingCheckpoint,
  keys: ["tick", "checksum"],
  interval: SPORTS_CHECKPOINT_INTERVAL,
  parts: curlingStdParts,
  puzzle: (level, seed) => ({ type: "curling", seed, curlRev: CURLING_REV, pauseMs: CURL6_PAUSE_MS, ...(level === "normal" ? {} : { level }) }) as PuzzleData,
  oracle: (level, seed) => {
    const plan = plans[level][seed];
    return plan ? planEvents(seed, plan.map(([bx, weight, turn]) => ({ bx, by: 0, weight, turn })), AIM_TICKS, CURLING_REV, level).events : null;
  },
  seeds: (level) => dealt.CURLING_DEAL[level],
  dealFile: "src/lib/duel/curlingDealV6.server.ts",
  dealName: "curling",
  candidates: 60,
  rules(ok) {
    const seed = dealt.CURLING_DEAL.normal[0]!;
    for (const level of LEVELS) {
      const s = curlingGameFor(CURLING_REV, level).init(seed);
      ok(s.live.filter((v) => v).length === 2 && s.redPlan!.map((r) => r[1]).join() === "2,4,6", `${level}: two reds in the house, then one after stones 2, 4 and 6`);
      ok(JSON.stringify(s.redPlan) === JSON.stringify(curlingGameFor(CURLING_REV, level).init(seed).redPlan), `${level}: the red throws come from the seed alone`);
    }
    ok(CURL_REDS_V6.easy.maxCm > CURL_REDS_V6.normal.maxCm && CURL_REDS_V6.normal.maxCm > CURL_REDS_V6.hard.maxCm && CURL_REDS_V6.hard.maxCm > CURL_REDS_V6.expert.maxCm, "each level's reds sit closer than the level before");

    // The deliveries' line, and the final house's rule on built sheets.
    ok(curlStonePointsFor(6, 0, 0) === 20 && curlStonePointsFor(6, cm(29), 0) === 20 && curlStonePointsFor(6, cm(CURL6_EDGE), 0) === 0, "a delivery is worth 20 on the button and nothing from the 8-foot's edge");
    const game = curlingGameFor(CURLING_REV, "normal");
    const start = game.init(seed);
    const built = (reds: number[], mine: number[], pts: number[] = mine.map(() => 0)): CurlingState => {
      const n = start.theirs;
      const at = [...Array.from({ length: n }, (_, i) => reds[i] ?? 0), ...mine];
      return { ...start, x: at.map((d) => cm(d)), y: at.map(() => 0), team: at.map((_, i) => (i < n ? 1 : 0)), live: at.map((_, i) => (i < n && reds[i] === undefined ? 0 : 1)), pts, thrown: mine.length, acted: 1, over: 1, phase: 2 };
    };
    ok(part(built([100], [20, 50, 99, 101]), "house") === 60, "20 for each stone nearer than the nearest red");
    ok(part(built([100], [100, 20]), "house") === 20, "a stone exactly as near as the red does not count");
    ok(part(built([], [20, 90, 150, HOUSE_R + 40]), "house") === 60, "with no red in the house every stone of yours in it counts, and none outside it");
    ok(part(built([HOUSE_R + 60], [150]), "house") === 20, "a red outside the house stops nothing");
    ok(part(built([], [20, 40, 60, 80, 100, 120]), "house") === 80, "no more than four count");
    ok(part(built([5], [90], [20, 20, 20, 20, 20, 20, 20, 9]), "core") === 120, "the best six deliveries count, whatever the reds do");
    ok(game.score(built([], [], [])) <= 1, "an empty house scores nothing");

    // The clock: it stands still for the red team, and a stone thrown at the end still comes to rest.
    let s = game.init(seed);
    let shown = 0;
    let bad = 0;
    let intent = true;
    while (!game.isOver(s)) {
      const before = s.clock!;
      if (s.phase === CURL_AIM && (s.redNext ?? 0) < 3 && !curlRedIntent(s)) intent = false;
      const red = s.phase === CURL_OPP_SHOW || s.phase === CURL_OPP_TRAVEL;
      if (red) shown++;
      s = game.step(s, s.phase === CURL_AIM && s.thrown < 6 ? throwOf(s, -30 + s.thrown * 12, 330) : null);
      if (s.clock! - before !== (red ? 0 : 1) && !s.late) bad++;
    }
    ok(bad === 0 && shown > 180 && s.clock === CURLING_RUN_TICKS && s.tick === CURLING_RUN_TICKS + shown, `the player's 120 s stand still while the red team throws (${shown} ticks)`);
    ok(intent, "the next red's path shows for the whole of the pair before it");
    ok(s.redNext === 3, "all three reds come after six stones");
    s = game.init(seed);
    while (s.clock! < CURLING_RUN_TICKS - 30) s = game.step(s, null);
    s = game.step(s, throwOf(s, 0, 316));
    while (!game.isOver(s)) {
      s = game.step(s, s.late && s.phase === CURL_TRAVEL ? { t: s.tick + 1, k: 3, a: 1, b: 0, c: 0 } : null);
      if (s.tick > CURL6_RUN_TICKS) break;
    }
    ok(s.over === 1 && s.pts.length === 1 && s.sweeps === 0 && s.vx.every((v) => v === 0) && s.y[s.theirs]! / CU < 640, "a stone thrown before time runs out comes to rest unswept and counts, and no more are thrown");
    // Two throws at the end: the red due after the second still comes.
    s = game.init(seed);
    while (s.clock! < CURLING_RUN_TICKS - 700) s = game.step(s, null);
    s = game.step(s, throwOf(s, 0, 316));
    while (s.phase !== CURL_AIM) s = game.step(s, null);
    s = game.step(s, throwOf(s, 20, 316));
    while (!game.isOver(s)) s = game.step(s, null);
    ok(s.redNext === 1 && s.thrown === 2, "running out of time never dodges the red due after a pair");
    ok(curlHouseStones(s).every((i) => curlDist(s.x[i]!, s.y[i]!) <= cm(HOUSE_R + 15)), "the final house reads settled stones");

    const p = proof.puzzle("normal", seed);
    ok(puzzleRunMs(p) === 120_000 && puzzleTimeLimitMs(p) === 123_000, "the shown clock is 120 s");
    ok(puzzleDurationMs(p) >= (CURL6_RUN_TICKS / 60) * 1000 + 3000, "the round lasts as long as the longest run");
  },
};
