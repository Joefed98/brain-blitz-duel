// Fresh runs from the original skill policy. Never edit the deal or revision 16 fixture.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import {
  burstGameFor,
  burstCheckpoint,
  BURST_CHECKPOINT_INTERVAL,
  BURST_INPUT_FIRE,
} from "../src/lib/arcade/burst";
import { burstControls } from "../src/lib/arcade/burstControls";
import { encodeBurstRun, decodeBurstRun, replayBurstRun } from "../src/lib/duel/burst";
import { retroSeeds } from "../src/lib/duel/retroDeals.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { withSeededRandom } from "../src/lib/duel/random";
import { LEVELS } from "../src/lib/levels/levels";
import { bot } from "./arcade-skill-bands/bots/burst";
import { Human } from "./arcade-skill-bands/human";
const file = "scripts/fixtures/burst17-wins.json.gz";
const record = process.argv.includes("--record");
type Win = { level: string; seed: number; jitter: number; raw: string };
const wins: Win[] = record ? [] : JSON.parse(gunzipSync(readFileSync(file)).toString());
const original = JSON.parse(
  gunzipSync(readFileSync("scripts/fixtures/retro-b-wins.json.gz")).toString(),
).burst;
let count = 0;
console.log("level,seed,reactionMs,endTick,events,shots,score,flagged");
for (const level of LEVELS) {
  const deal = () => withSeededRandom(2026, () => generatePuzzle("burst", { level }));
  const current = deal(),
    old = withDealOptions({ pins: ["burstPreDirectional"] }, deal);
  assert(
    current.type === "burst" &&
      current.burstRev === 17 &&
      old.type === "burst" &&
      old.burstRev === 16,
  );
  assert.deepEqual({ ...current, burstRev: 16 }, old);
  const game = burstGameFor(17, level);
  const seeds = retroSeeds.burst[level];
  assert.deepEqual(
    original[level].map((r: Win) => r.seed),
    seeds,
  );
  for (const [i, seed] of seeds.entries()) {
    const legacy = original[level][i].raw;
    const g16 = gradeAnswer({ ...old, seed }, legacy, 0);
    assert(g16.score === 200 && g16.extra?.["flagged"] === false);
    if (record) {
      for (const jitter of [0, 17, 33, 50]) {
        const events = bot({
          game,
          seed,
          rev: 17,
          human: new Human("burst", seed, "perfect", { reactMs: 250 + jitter, moveMs: 150 }),
          fixes: true,
        }).events!;
        const inputs = new Map(events.map((e) => [e.t, e]));
        let s = game.init(seed);
        const checkpoints = [];
        while (!game.isOver(s) && s.tick < game.runTicks) {
          s = game.step(s, inputs.get(s.tick + 1) ?? null);
          assert(!s.invalidInput);
          if (s.tick % BURST_CHECKPOINT_INTERVAL === 0) checkpoints.push(burstCheckpoint(s));
        }
        if (game.score(s) === 200) {
          const raw = encodeBurstRun({
            seed,
            claimedScore: 200,
            events,
            endTick: s.tick,
            checkpoints,
          });
          wins.push({ seed, level, jitter, raw });
          break;
        }
      }
    }
    const win = wins[count++];
    assert(win && win.level === level && win.seed === seed, level + " missing " + seed);
    const { events, endTick } = decodeBurstRun(win.raw);
    const controls = burstControls();
    let s = game.init(seed),
      at = 0,
      shots = 0;
    const checkpoints = [];
    while (!game.isOver(s) && s.tick < game.runTicks) {
      const e = events[at];
      if (e?.t === s.tick + 1) {
        at++;
        if (e.k === BURST_INPUT_FIRE) {
          controls.shoot("tap");
          shots++;
        } else {
          controls.release("left");
          controls.release("right");
          if (e.a === 0) controls.press("left", -1);
          else if (e.a === 390) controls.press("right", 1);
        }
      }
      const move = controls.tick(s);
      if (move) assert.deepEqual(move, e);
      else assert(e?.t !== s.tick + 1);
      const x = s.x;
      s = game.step(s, move);
      assert(!s.invalidInput && Math.abs(s.x - x) <= 4 * 256);
      if (s.tick % BURST_CHECKPOINT_INTERVAL === 0) checkpoints.push(burstCheckpoint(s));
    }
    assert(at === events.length && s.tick === endTick && game.score(s) === 200);
    const r = replayBurstRun(seed, win.raw, 17, level),
      g = gradeAnswer({ ...current, seed }, win.raw, 0);
    assert.deepEqual(r.checkpoints, checkpoints);
    assert.deepEqual(r.state, s);
    assert(!r.flagged && r.score === 200 && g.score === 200 && g.extra?.["flagged"] === false);
    // An otherwise perfect submission with an impossible snap must earn zero.
    const tampered = decodeBurstRun(win.raw);
    const first = tampered.events.find((e) => e.k !== BURST_INPUT_FIRE);
    assert(first);
    first.c = 1;
    const rejected = gradeAnswer({ ...current, seed }, encodeBurstRun(tampered), 0);
    assert(rejected.score === 0 && !rejected.isCorrect && rejected.extra?.["flagged"] === true);
    const before = replayBurstRun(seed, legacy, 16, level);
    const { heldDir, fireBit, ...unchanged } = s;
    assert.deepEqual(unchanged, before.state);
    console.log(
      [level, seed, 250 + win.jitter, s.tick, events.length, shots, g.score, r.flagged].join(","),
    );
  }
}
assert.equal(count, 358);
assert.equal(wins.length, count);
if (record) writeFileSync(file, gzipSync(JSON.stringify(wins)), { flag: "wx" });
