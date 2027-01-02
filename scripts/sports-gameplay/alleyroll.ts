/** Ringer, alleyRollRev 4 (docs/gameplay/games/alleyroll.md). */
import { AR_CHECKPOINT_INTERVAL, AR_CHECKPOINT_KEYS, AR_FLY, AR_INPUT_ROLL, AR_RUN_TICKS, alleyRollGameFor, alleyRollStdParts, arCheckpoint, type ArBall, type ArState } from "../../src/lib/arcade/alleyroll";
import { ALLEYROLL_REV_SUM, AR3_F_BANK, AR3_F_CALLED, AR4_LEVELS, AR4_STD_SPEC, ar3Layout, ar3RingDir, arInitV3, stepV3, type Ar3State } from "../../src/lib/arcade/ringer3";
import type { PuzzleData } from "../../src/lib/duel/types";
import * as dealt from "../../src/lib/duel/alleyrollDealV4.server";
import { ringer3OracleEvents } from "../ringer3-oracle";
import { LEVELS, type GameplayProof } from "./proof";

const ball = (points: number, f = 0): ArBall => ({ release: 0, points, x: 0, y: 0, f });
const ended = (balls: ArBall[]): ArState => ({ ...arInitV3(1, "normal", ALLEYROLL_REV_SUM), acted: 1, ended: 1, balls });
const score = (pts: number[]) => alleyRollGameFor(ALLEYROLL_REV_SUM, "normal").score(ended(pts.map((p) => ball(p))));

export const proof: GameplayProof = {
  type: "alleyroll",
  field: "alleyRollRev",
  rev: ALLEYROLL_REV_SUM,
  spec: AR4_STD_SPEC,
  game: (level) => alleyRollGameFor(ALLEYROLL_REV_SUM, level),
  checkpoint: arCheckpoint,
  keys: AR_CHECKPOINT_KEYS,
  interval: AR_CHECKPOINT_INTERVAL,
  parts: alleyRollStdParts,
  puzzle: (level, seed) => ({ type: "alleyroll", seed, alleyRollRev: ALLEYROLL_REV_SUM, ...(level === "normal" ? {} : { level }) }) as PuzzleData,
  oracle: (level, seed) => ringer3OracleEvents(seed, level, ALLEYROLL_REV_SUM),
  seeds: (level) => dealt.ALLEYROLL_DEAL[level],
  dealFile: "src/lib/duel/alleyrollDealV4.server.ts",
  dealName: "alleyroll",
  laterPin: "sportsPreFeel",
  candidates: 200,
  levels: AR4_LEVELS,
  rules(ok) {
    ok(score([24, 24, 24, 24, 24, 20, 20, 20, 20]) === 200, "five gold cups and four bank pockets are exactly 200");
    ok(score(Array.from({ length: 9 }, () => 20)) === 180, "nine bank pockets are 180");
    ok(score(Array.from({ length: 9 }, () => 24)) === 200, "nine gold cups (216) are held to 200");
    ok(score([2, 4, 6, 8, 10, 12]) === 42, "the outer ring, tower and cup values add up with nothing on top");
    ok(alleyRollStdParts(ended([ball(24, AR3_F_CALLED), ball(20, AR3_F_BANK)]))!.length === 1, "no streak, bank or called-shot part");
    // Every value the board can pay, over a spread of rolls: only the agreed ones.
    const seen = new Set<number>();
    let early = true;
    for (let n = 0; n < 60; n++) {
      const level = LEVELS[n % 4]!;
      let s = arInitV3(n * 7919 + 1, level, ALLEYROLL_REV_SUM);
      let k = 0;
      while (!s.ended) {
        const go = s.phase === 0 && s.tick - s.phaseTick > 5;
        s = stepV3(s, go ? { t: s.tick + 1, k: AR_INPUT_ROLL, a: ((n * 37 + k * 53) % 140) - 70, b: ((n * 101 + k * 211) % 1200) - 600, c: 2900 + ((n * 61 + k * 97) % 900), d: (k % 13) - 6 } : null);
        if (go) k++;
      }
      for (const b of s.balls) seen.add(b.points);
      if (s.ended === 1 && s.balls.length < 9 && s.balls.reduce((t, b) => t + b.points, 0) < 200) early = false;
    }
    ok([...seen].every((v) => [0, 2, 4, 6, 8, 10, 12, 20, 24].includes(v)), `the board pays only 2, 4, 6, 8, 10, 12, 20 and 24 (seen ${[...seen].sort((a, b) => a - b).join(", ")})`);
    ok(early, "a run stops before the ninth ball only at 200");
    ok(LEVELS.every((l) => [1, 2, 3, 4, 5].every((seed) => ar3Layout(seed, l, ALLEYROLL_REV_SUM).dead === -1)), "no dead cushion panel at any level");
    const N = ar3Layout(9, "normal", ALLEYROLL_REV_SUM);
    const H = ar3Layout(9, "hard", ALLEYROLL_REV_SUM);
    ok(N.rings.length === 2 && N.rev > 0 && N.pulse > 0 && Math.sign(N.rings[0]!.w) === Math.sign(N.rings[1]!.w), "Normal has the second ring, the reversals and the pulsing lanes, both rings turning together");
    ok(H.rings.length === 2 && Math.sign(H.rings[0]!.w) === -Math.sign(H.rings[1]!.w), "Hard's rings turn against each other");
    ok(ar3Layout(9, "easy", ALLEYROLL_REV_SUM).rings.length === 1 && ar3Layout(9, "easy", ALLEYROLL_REV_SUM).pulse === 0, "Easy has one ring and steady lanes");
    let warned = true;
    for (let t = 61; t < AR_RUN_TICKS; t++) if (ar3RingDir(N, t - 1).dir !== ar3RingDir(N, t).dir && !ar3RingDir(N, t - 60).warn) warned = false;
    ok(warned, "every reversal is signalled a second ahead");
    // The clock: a ball already rolled lands, a ball not rolled does not.
    let s: Ar3State = arInitV3(3, "easy", ALLEYROLL_REV_SUM);
    while (s.tick < AR_RUN_TICKS - 40) s = stepV3(s, null);
    s = stepV3(s, { t: s.tick + 1, k: AR_INPUT_ROLL, a: 0, b: 0, c: 3000, d: 0 });
    while (!s.ended) s = stepV3(s, null);
    ok(s.ended === 2 && s.phase !== AR_FLY && s.tick === AR_RUN_TICKS && s.balls.length === 1 && s.balls[0]!.y > 0, "a ball rolled before the clock runs out still lands and counts");
  },
};
