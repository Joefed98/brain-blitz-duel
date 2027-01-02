/**
 * alleyRollRev 4 (22 Dec 2026, the agreed gameplay) is the dealt stamp: one 200-point sum of the balls' values
 * (scripts/sports-gameplay/alleyroll.ts). Everything below about rev 3 is still asserted on rev 3. What it said:
 *
 * arcade-standard-check's entry for `alleyroll` (Ringer). Since 18 Dec 2026 the standard revision is the comeback,
 * alleyRollRev 3 (docs/arcade-standard/alleyroll.md): perfect runs are the oracle's five called cups and four bank shots
 * on dealt seeds at every level, through the server's replay; the core is ring points on a straight line, full at
 * AR3_CORE_FULL; called cups 8 each up to 5; bank shots 5 each up to 4; hot streak 4 a ball up to 5. Rev 2's and rev 1's
 * rounds keep their parts exactly (asserted in `extra`). What rev 2's entry said:
 *
 * (Ringer, alleyRollRev 2, Sports):
 * on the standard since rev 1 (Alley Roll). Perfect runs are the oracle's three gold cups, two pockets and four 50s
 * through the server's replay (the gold cup's path from each seed); the core is ring points on a straight line, full at
 * AR2_CORE_FULL (the near-perfect median); gold cup 10 a hit up to 3; roll streak 4 a ball up to 5; pocket hits 5 each
 * up to 2. Rev 1's rounds keep their three parts exactly (asserted in `extra`).
 */
import {
  AR2_CORE_FULL, AR_CORE_FULL, alleyRollGameFor, alleyRollStdParts, arInit, arInitV2, type ArBall, type ArState,
} from "../../src/lib/arcade/alleyroll";
import { ringerOracleRun } from "../ringer-oracle";
import { ringer3OracleRun } from "../ringer3-oracle";
import {
  AR3_CORE_FULL, AR3_CORE_MAX, AR3_F_BANK, AR3_F_CALLED, AR3_LEVEL_NAMES, arInitV3, ringer3Game,
} from "../../src/lib/arcade/ringer3";
import { RINGER_V3_DEAL } from "../../src/lib/duel/ringerDealV3.server";
import { AR3_STD_SPEC } from "../../src/lib/arcade/ringer3";
import { gameplayEntry } from "../sports-gameplay/entry";
import { proof } from "../sports-gameplay/alleyroll";
import { proof as feel } from "../sports-feel/alleyroll";
import type { StdEntry } from "./entry";

const spec = AR3_STD_SPEC;
const rec = (s: ArState) => Object.fromEntries((alleyRollStdParts(s) ?? []).map((p) => [p.key, p.points]));
const maxes = (s: ArState) => Object.fromEntries((alleyRollStdParts(s) ?? []).map((p) => [p.key, p.max]));
const ball = (points: number): ArBall => ({ release: 0, points, x: 0, y: 0 });
const ringer = (pts: number[]): ArState => ({ ...arInitV2(1), acted: 1, ended: 1, balls: pts.map(ball) });

/** `v` ring points from 10s and 20s with a 0 between each, so no streak, no pocket and no gold cup. */
function coreOnly(v: number): ArState {
  const balls: ArBall[] = [];
  let left = v;
  while (left > 0) {
    const p = left >= 20 ? 20 : 10;
    balls.push(ball(p), ball(0));
    left -= p;
  }
  return { ...arInitV2(1), balls, acted: 1, ended: 1 };
}

const ball3 = (points: number, f = 0): ArBall => ({ release: 0, points, x: 0, y: 0, f });
const ringer3 = (balls: ArBall[]): ArState => ({ ...arInitV3(1), acted: 1, ended: 1, balls });

/** `v` ring points from 10s and 20s with a 0 between each (rev 3): no called cup, no bank, no streak. */
function coreOnly3(v: number): ArState {
  const balls: ArBall[] = [];
  let left = v;
  while (left > 0) {
    const p = left >= 20 ? 20 : 10;
    balls.push(ball3(p), ball3(0));
    left -= p;
  }
  return ringer3(balls);
}

const before: StdEntry = {
  type: "alleyroll",
  field: "alleyRollRev",
  rev: 3,
  before: 2,
  parts: spec.parts,
  spec,
  liveSpec: true,
  perfect: () =>
    AR3_LEVEL_NAMES.flatMap((level) =>
      RINGER_V3_DEAL[level].slice(0, 3).map((seed) => {
        const r = ringer3OracleRun(seed, level).result!;
        return { label: `${level} dealt seed ${seed}'s oracle run through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
      }),
    ),
  played: () => [{ label: "nine balls in the gutter", score: ringer3Game("normal").score(ringer3(Array.from({ length: 9 }, () => ball3(0)))), want: 1 }],
  idle: () => [{ label: "an untouched init(12)", score: ringer3Game("normal").score(arInitV3(12)) }],
  help: { terms: ["called cup", "30 or more"] },
  extra(ok) {
    // Rev 3: the core's straight line on ring points (10s and 20s between 0s: no feature).
    let straight3 = true;
    for (let v = 0; v <= AR3_CORE_FULL + 40; v += 10) {
      const parts = alleyRollStdParts(coreOnly3(v))!;
      if (parts[0]!.points !== Math.floor((AR3_CORE_MAX * Math.min(v, AR3_CORE_FULL)) / AR3_CORE_FULL) || parts.slice(1).some((p) => p.points !== 0)) straight3 = false;
    }
    ok(straight3, `alleyroll rev 3: the core is floor(${AR3_CORE_MAX} × min(ring points, ${AR3_CORE_FULL}) ÷ ${AR3_CORE_FULL}), no feature from 10s and 20s`);
    const pts3 = (list: ArBall[]) => Object.fromEntries(alleyRollStdParts(ringer3(list))!.map((p) => [p.key, p.points]));
    const called = (n: number) => Array.from({ length: n }, () => [ball3(120, AR3_F_CALLED), ball3(0)]).flat();
    ok(pts3(called(1)).called === 8 && pts3(called(5)).called === 40 && pts3(called(7)).called === 40, "alleyroll rev 3: called cups 8 each, held to 40");
    const banks = (n: number) => Array.from({ length: n }, () => [ball3(100, AR3_F_BANK), ball3(0)]).flat();
    ok(pts3(banks(1)).banks === 5 && pts3(banks(4)).banks === 20 && pts3(banks(6)).banks === 20, "alleyroll rev 3: bank shots 5 each, held to 20");
    ok(pts3([ball3(0, AR3_F_BANK)]).banks === 0, "alleyroll rev 3: a bank that scores nothing is no bank shot");
    ok(pts3([30, 30, 0, 40, 50].map((p) => ball3(p))).streak === 8 && pts3(Array.from({ length: 9 }, () => ball3(50))).streak === 20, "alleyroll rev 3: hot streak 4 for each 30+ ball after a 30+ ball, held to 20");
    ok(pts3([ball3(120, AR3_F_CALLED), ball3(100, AR3_F_BANK)]).core === Math.floor((AR3_CORE_MAX * 220) / AR3_CORE_FULL), "alleyroll rev 3: a called cup and a bank count their points in the core as well");
    // Rev 2 (stored rounds): its four parts exactly as before.
    ok(alleyRollGameFor(2).score(ringer([150, 0, 150, 0, 150, 100, 100, 50, 50])) > 0 && alleyRollStdParts(ringer([150]))!.map((p) => p.key).join() === "core,gold,streak,pockets", "alleyroll: rev 2's rounds keep their four parts (core, gold cup, roll streak, pocket hits)");
    // The core's straight line on rev 2's ring points (10s and 20s between 0s: no feature).
    let straight = true;
    for (let v = 0; v <= AR2_CORE_FULL + 40; v += 10) {
      const parts = alleyRollStdParts(coreOnly(v))!;
      if (parts[0]!.points !== Math.floor((140 * Math.min(v, AR2_CORE_FULL)) / AR2_CORE_FULL) || parts.slice(1).some((p) => p.points !== 0)) straight = false;
    }
    ok(straight, `alleyroll rev 2: the core is floor(140 × min(ring points, ${AR2_CORE_FULL}) ÷ ${AR2_CORE_FULL}), no feature from 10s and 20s`);
    const pts = (list: number[]) => Object.fromEntries(alleyRollStdParts(ringer(list))!.map((p) => [p.key, p.points]));
    ok(pts([150, 0, 150, 0, 150, 0, 150]).gold === 30 && pts([150]).gold === 10, "alleyroll rev 2: gold cup 10 a hit, held to 30");
    ok(pts([100, 0, 100, 0, 100]).pockets === 10 && pts([100]).pockets === 5, "alleyroll rev 2: pocket hits 5 each, held to 10");
    ok(pts([30, 30, 0, 40, 50]).streak === 8 && pts([50, 50, 50, 50, 50, 50, 50, 50, 50]).streak === 20 && pts([20, 30, 50]).streak === 4, "alleyroll rev 2: roll streak 4 for each 30+ ball after a 30+ ball, held to 20");
    ok(pts([150, 100]).core === Math.floor((140 * 250) / AR2_CORE_FULL), "alleyroll rev 2: a gold cup and a pocket count in the core as well");
    // Rev 2's oracle still reaches 200 on its own stamp.
    ok([1, 77].every((seed) => ringerOracleRun(seed).result.score === 200), "alleyroll rev 2: its oracle's runs still score 200 on rev 2");
    // Rev 1 (stored rounds): its three parts exactly as before.
    const v1 = alleyRollStdParts({ ...arInit(1), acted: 1, ended: 1, balls: [100, 50, 40, 100].map(ball) })!;
    ok(v1.map((p) => p.key).join() === "core,pockets,streak" && v1[0]!.points === Math.floor((150 * 290) / AR_CORE_FULL) && v1[1]!.points === 20 && v1[2]!.points === 12, "alleyroll: rev 1's rounds keep their three parts (core 150, pockets 30, hot streak 20)");
  },
};

export const entry: StdEntry = gameplayEntry(feel, gameplayEntry(proof, before));
