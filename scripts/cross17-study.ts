// One attempt per profile, deal and noise seed. The first argument selects
// the noise stream. 0 also includes the exact and delayed controls.
import assert from "node:assert/strict";
import {
  crossGameFor,
  crossCheckpoint,
  CROSS_CHECKPOINT_INTERVAL,
  crossFlowScore,
} from "../src/lib/arcade/cross";
import { encodeCrossRun, replayCrossRun } from "../src/lib/duel/cross";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { retroSeeds } from "../src/lib/duel/retroDeals.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { Human, HUMAN_LIMITS } from "./arcade-skill-bands/human";
import { bot } from "./arcade-skill-bands/bots/cross";
import { ALL_LEVELS } from "./d5-ladder-lib";
import { dealAt } from "./level-tune";

const noise = Number(process.argv[2] ?? 0);
for (const level of ALL_LEVELS) {
  const game = crossGameFor(17, level);
  const puzzle = withDealOptions({ pins: ["crossPreCargo"] }, () => dealAt("cross", level, 0));
  assert(puzzle.type === "cross" && puzzle.crossRev === 17);
  for (const skill of ["weak", "average", "good", "great", "near", "elite", "perfect"] as const) {
    if (noise && skill === "perfect") continue;
    for (const delay of skill === "perfect" ? [0, 2, 6, 12, 60] : [0])
      for (const seed of retroSeeds.cross[level]) {
        let s = game.init(seed);
        const lateGame = {
          ...game,
          init: (n: number) => {
            let start = game.init(n);
            for (let i = 0; i < delay * 60; i++) start = game.step(start, null);
            return start;
          },
        };
        const events = bot({
          game: lateGame,
          seed,
          rev: 17,
          human: new Human("cross", seed ^ noise, skill, HUMAN_LIMITS),
          fixes: true,
        }).events!;
        const byTick = new Map(events.map((e) => [e.t, e]));
        const checkpoints = [];
        let hits = 0,
          tripHits = 0,
          tripStart = 0,
          pending = 0;
        while (!game.isOver(s) && s.tick < game.runTicks) {
          const prev = s;
          s = game.step(s, byTick.get(s.tick + 1) ?? null);
          if (s.lives < prev.lives) {
            hits++;
            tripHits++;
          }
          if (s.crossings > prev.crossings) {
            pending += Math.max(
              0,
              4 - Math.max(0, Math.ceil((s.tick - tripStart - 60 * tripHits - 480) / 60)),
            );
            tripHits = 0;
            tripStart = s.tick + 60;
            assert(game.score(s) >= game.score(prev));
          }
          if (s.crossings < 5) assert.equal(s.fast, 0);
          if (s.tick % CROSS_CHECKPOINT_INTERVAL === 0) checkpoints.push(crossCheckpoint(s));
        }
        const score = game.score(s);
        const raw = encodeCrossRun({
          seed,
          claimedScore: score,
          events,
          endTick: s.tick,
          checkpoints,
        });
        const r = replayCrossRun(seed, raw, 17, level);
        const grade = gradeAnswer({ ...puzzle, seed }, raw, 0);
        const fast =
          s.crossings === 5
            ? Math.max(0, pending - Math.max(0, Math.ceil((s.tick - 60 * hits - s.fastPar!) / 60)))
            : 0;
        assert(
          !r.flagged && grade.score === score && r.score === score && grade.extra?.["fast"] === fast,
        );
        assert.equal(s.fastPool, pending);
        assert.equal(s.fast, fast);
        const p = crossFlowScore(s);
        assert.equal(score, Math.max(0, p.core + p.features["streak"]! + fast - p.penalty));
        console.log(
          [
            level,
            skill,
            noise,
            delay,
            seed,
            s.tick,
            score,
            s.crossings,
            s.dead ? "death" : s.crossings === 5 ? "finish" : "timeout",
            hits,
            s.ocExtra,
            p.core,
            p.features["streak"],
            p.penalty,
            pending,
            fast,
            s.fastPar,
          ].join(","),
        );
      }
  }
}
