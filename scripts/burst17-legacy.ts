// Recorded on 937d43e24 before introducing burstRev 17. Include absent,
// unused/fallback and explicit historical stamps and their snap behaviour.
import assert from "node:assert/strict";
import { gzipSync, gunzipSync } from "node:zlib";
import { readFileSync, writeFileSync } from "node:fs";
import { burstGameFor, burstCheckpoint } from "../src/lib/arcade/burst";
import { encodeBurstRun, replayBurstRun } from "../src/lib/duel/burst";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { LEVELS } from "../src/lib/levels/levels";
const file = "scripts/fixtures/burst16-base.json.gz";
const record = process.argv.includes("--record");
const cases = [];
for (const level of LEVELS) {
  const deal = () => withSeededRandom(8829, () => generatePuzzle("burst", { level }));
  const puzzle = record ? deal() : withDealOptions({ pins: ["burstPreDirectional"] }, deal);
  assert(puzzle.type === "burst" && puzzle.burstRev === 16);
  const seed = 1453580015;
  for (let rev = 0; rev <= 16; rev++) {
    const { burstRev, ...base } = puzzle;
    const p = { ...base, seed, ...(rev ? { burstRev: rev } : {}) };
    const game = burstGameFor(p.burstRev, level);
    let s = game.init(seed);
    const events = [],
      checkpoints = [];
    while (!game.isOver(s) && s.tick < game.runTicks) {
      const t = s.tick + 1,
        e =
          t % 61 === 1
            ? { t, k: 7, a: t % 390, b: 0, c: 1, d: 0 }
            : t % 11 === 0
              ? { t, k: 0, a: 0, b: Math.floor(t / 11) % 2, c: 0, d: 0 }
              : null;
      if (e) events.push(e);
      s = game.step(s, e);
      if (s.tick % 300 === 0) checkpoints.push(burstCheckpoint(s));
    }
    const raw = encodeBurstRun({
      seed,
      claimedScore: game.score(s),
      endTick: s.tick,
      events,
      checkpoints,
    });
    const replay = replayBurstRun(seed, raw, p.burstRev, level);
    assert(!replay.flagged);
    const grade = gradeAnswer(p, raw, 0);
    cases.push({ puzzle, p, raw, replay, grade });
  }
}
const stable = JSON.stringify(cases, (key, value) => (key === "replayMs" ? undefined : value));
if (record) writeFileSync(file, gzipSync(stable), { flag: "wx" });
else assert.deepEqual(JSON.parse(stable), JSON.parse(gunzipSync(readFileSync(file)).toString()));
console.log(cases.length, "historical cases", record ? "recorded" : "matched");
