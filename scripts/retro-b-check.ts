import { crossingBank } from "./retro-b-cross";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import assert from "node:assert/strict";
import { retroSeeds } from "../src/lib/duel/retroDeals.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { replayCrossRun } from "../src/lib/duel/cross";
import { replayWavefrontRun } from "../src/lib/duel/wavefront";
import { replayBurstRun } from "../src/lib/duel/burst";
import { dealAt } from "./level-tune";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { ALL_LEVELS } from "./d5-ladder-lib";
const wins = JSON.parse(
  gunzipSync(readFileSync("scripts/fixtures/retro-b-wins.json.gz")).toString(),
);
for (const game of ["cross", "wavefront", "burst"] as const)
  for (const level of ALL_LEVELS) {
    const puzzle = withDealOptions({ pins: ["crossPreFast", "wavPreFleet", "burstPreDirectional"] }, () => dealAt(game, level, 2026));
    const list = retroSeeds[game][level];
    assert(list.length && "seed" in puzzle && list.includes(puzzle.seed as number));
    assert.deepEqual(
      wins[game][level].map((w: { seed: number }) => w.seed),
      list,
    );
    for (const { seed, raw } of wins[game][level]) {
      const r =
        game === "cross"
          ? replayCrossRun(seed, raw, 16, level)
          : game === "burst"
            ? replayBurstRun(seed, raw, 16, level)
            : replayWavefrontRun(seed, raw, 18, level);
      assert(!r.flagged && r.score === 200);
      assert.equal(gradeAnswer({ ...puzzle, seed }, raw, 0).score, 200);
    }
    console.log(game, level, list.length, "deals replayed at 200");
  }

for (const level of ALL_LEVELS) {
  const w = crossingBank(level, true).find((w) => retroSeeds.cross[level].includes(w.seed));
  assert(w);
  const score = gradeAnswer({ ...withDealOptions({ pins: ["crossPreFast"] }, () => dealAt("cross", level, 2026)), seed: w.seed }, w.raw, 0).score;
  assert(score >= 190 && score < 200);
  console.log("Six seconds late", level, score);
}
