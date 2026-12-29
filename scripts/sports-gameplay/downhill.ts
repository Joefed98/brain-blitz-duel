/** Downhill, downhillRev 2 (22 Dec 2026; dealt under the sportsPreControls pin since downhillRev 3, scripts/sports-controls/downhill.ts). */
import {
  DH2_MISS_TICKS, DH2_SPLITS, DH2_TIME_GAP, DH_CHECKPOINT_INTERVAL, DH_CHECKPOINT_KEYS, DH_GATES, DH_INPUT_LEAN, DOWNHILL_LEVELS_V2, DOWNHILL_REV_V2, DOWNHILL_REV_V1, DOWNHILL_STD_SPEC_V2,
  downhillCheckpoint, downhillGameFor, downhillInit, downhillPlanV2, downhillScore, downhillStdParts, downhillStep, downhillTime, type DownhillState,
} from "../../src/lib/arcade/downhill";
import * as dealt from "../../src/lib/duel/downhillDealV2.server";
import type { PuzzleData } from "../../src/lib/duel/types";
import { downhillOracleEvents, ORACLE_MOVES } from "../downhill-oracle";
import { LEVELS, type GameplayProof } from "./proof";

const part = (s: DownhillState, key: string) => downhillStdParts(s)!.find((p) => p.key === key)!.points;

export const proof: GameplayProof = {
  type: "downhill",
  field: "downhillRev",
  rev: DOWNHILL_REV_V2,
  laterPin: "sportsPreControls",
  spec: DOWNHILL_STD_SPEC_V2,
  game: (level) => downhillGameFor(level, DOWNHILL_REV_V2),
  checkpoint: downhillCheckpoint,
  keys: DH_CHECKPOINT_KEYS,
  interval: DH_CHECKPOINT_INTERVAL,
  parts: downhillStdParts,
  puzzle: (level, seed) => ({ type: "downhill", seed, downhillRev: DOWNHILL_REV_V2, ...(level === "normal" ? {} : { level }) }) as PuzzleData,
  oracle: (level, seed) => {
    for (const moves of ORACLE_MOVES) {
      const run = downhillOracleEvents(seed, level, 2, moves, DOWNHILL_REV_V2);
      if (downhillScore(run.state) === 200) return run.events;
    }
    return null;
  },
  seeds: (level) => dealt.DOWNHILL_DEAL[level],
  dealFile: "src/lib/duel/downhillDealV2.server.ts",
  dealName: "downhill",
  candidates: 60,
  rules(ok) {
    for (const level of LEVELS) {
      const lv = DOWNHILL_LEVELS_V2[level];
      const s = downhillInit(77, level, DOWNHILL_REV_V2);
      ok(s.plan.gates.length === DH_GATES && s.plan.gold.length === 0, `${level}: ${DH_GATES} gates and no gold flags`);
      // The page's open detail: a gate missed on purpose never pays. Leaving a gate out changes only the way down to it
      // and on from it; even at the fastest the skis go for the whole of both, against the pace of par, it saves less
      // than the second it costs. Leaving out a run of gates saves less still for each.
      const fastest = lv.tuckTop + lv.push;
      let worst = 0;
      for (const seed of dealt.DOWNHILL_DEAL[level]) {
        const g = downhillPlanV2(seed, level).gates;
        for (let i = 0; i < DH_GATES; i++) {
          const from = i ? g[i - 1]!.y : 0;
          const to = i < DH_GATES - 1 ? g[i + 1]!.y : g[i]!.y + 320;
          if (i > 0 && i < DH_GATES - 1) worst = Math.max(worst, ((to - from) * 256) / lv.parSpeed - ((to - from) * 256) / fastest);
        }
      }
      ok(worst < DH2_MISS_TICKS, `${level}: a gate left out saves at most ${worst.toFixed(1)} of the ${DH2_MISS_TICKS} ticks it costs`);
    }
    const spread = LEVELS.map((l) => DOWNHILL_LEVELS_V2[l]);
    ok(spread.every((l, i) => i === 0 || (l.spacing[0] < spread[i - 1]!.spacing[0] && l.links > spread[i - 1]!.links)), "each level spaces its gates closer and links more turns than the one before");

    // Built finishes: the time is the run's plus a second a missed gate.
    const seed = dealt.DOWNHILL_DEAL.normal[0]!;
    const start = downhillInit(seed, "normal", DOWNHILL_REV_V2);
    const done = (tick: number, missed: number): DownhillState => ({ ...start, tick, endTick: tick, ended: 1, acted: 1, missed, passed: DH_GATES - missed, py: start.plan.finish * 256 });
    const par = start.plan.par;
    ok(downhillScore(done(par, 0)) === 200, "a finish at par is 200");
    ok(downhillTime(done(par - 60, 1)) === par && downhillScore(done(par - 60, 1)) === 200 && downhillScore(done(par, 1)) === 195, "a missed gate adds one second, and nothing else");
    ok(part(done(par + DH2_TIME_GAP, 0), "time") === 0 && downhillScore(done(par + DH2_TIME_GAP + 900, 5)) === 150, "any finish is at least 150");
    const far = (share: number): DownhillState => ({ ...start, tick: 3600, endTick: 3600, ended: 2, acted: 1, py: Math.floor(start.plan.finish * share) * 256 });
    ok(downhillScore(far(0.999)) <= 149 && downhillScore(far(0.5)) === 74 && part(far(0.9), "time") === 0, "short of the finish the score is how far down, 149 at the most");
    ok(downhillScore({ ...far(0.5), acted: 0 }) === 0, "an untouched run scores 0");

    // A real run: the splits as gates 8 and 16 go by, and a gate left out on purpose is slower on the adjusted time.
    const full = downhillOracleEvents(seed, "normal", 2, ORACLE_MOVES[0]!, DOWNHILL_REV_V2).state;
    const skipped = downhillOracleEvents(seed, "normal", 2, ORACLE_MOVES[0]!, DOWNHILL_REV_V2, (g) => g === 9 || g === 14).state;
    ok(full.splits!.length === DH2_SPLITS.length && full.splits![0]! < full.splits![1]! && full.splits![1]! < downhillTime(full), "two splits, in order, before the finish");
    ok(skipped.ended === 1 && downhillTime(skipped) > downhillTime(full), `leaving gates out is slower (${downhillTime(skipped)} with ${skipped.missed} missed, ${downhillTime(full)} with none)`);

    // The first tick on each stamp: downhillRev 1 still has its flags.
    ok(downhillGameFor("normal").init(seed).rev === DOWNHILL_REV_V1 && downhillGameFor("normal").init(seed).plan.gold.length === 10, "downhillRev 1 still deals its gold flags");
    const s1 = downhillStep(start, { t: 1, k: DH_INPUT_LEAN, a: 20, b: 0, c: 0, d: 0 });
    ok(s1.tick === 1 && s1.acted === 1, "an input counts from the first tick");
  },
};
