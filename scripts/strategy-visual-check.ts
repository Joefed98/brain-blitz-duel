import assert from "node:assert/strict";
import { gunzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import { digest, legacyPath } from "./strategy-redesign-legacy-record";
import { legacyPath as visualPath } from "./strategy-visual-legacy-record";
import { strategyDeals, visualDeals } from "../src/lib/duel/strategyDeals.server";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import {
  bubbleGameFor,
  bubCheckpoint,
  bubDangerLine,
  bubFastLevel,
} from "../src/lib/arcade/bubble";
import { inkBridgeGameFor, inkCheckpoint, inkWorldH } from "../src/lib/arcade/inkBridge";
import { encodeInkBridgeRun, replayInkBridgeRun } from "../src/lib/duel/inkBridge";
import { encodeBubbleRun, replayBubbleRun } from "../src/lib/duel/bubble";
import { gemLayout, matchupCellAtShown } from "../src/lib/arcade/matchup.renderer";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";

const read = (path: string) => JSON.parse(gunzipSync(readFileSync(path)).toString());
const legacy = read(legacyPath);
const previous = read(visualPath);
assert.equal(previous.length, 8);
for (const { type, rev, level, seed, raw, score, sha } of [...legacy, ...previous]) {
  const run = (type === "bubble" ? replayBubbleRun : replayInkBridgeRun)(seed, raw, rev, level);
  assert(
    !run.flagged && run.score === score && digest(run.state) === sha,
    `${type} rev ${rev} ${level}`,
  );
}
assert.equal(legacy.length, 41);
console.log("Base replay scores and state hashes", legacy.length + previous.length);
for (const visual of [false, true]) {
  const bank = visual ? visualDeals : strategyDeals;
  const witnesses = read(
    visual
      ? "scripts/fixtures/strategy-visual-proofs.json.gz"
      : "scripts/fixtures/strategy-redesign-proofs.json.gz",
  );
  let tested = 0;
  for (const type of ["bubble", "inkbridge"] as const) {
    const bubble = type === "bubble",
      rev = (bubble ? 14 : 17) + Number(visual);
    for (const name of ["easy", "normal", "hard", "expert"] as const) {
      const level = name === "normal" ? null : name;
      const deal = bank[type][name];
      const game = bubble ? bubbleGameFor(rev, level) : inkBridgeGameFor(rev, level);
      for (const seed of deal) {
        const witness = witnesses.find(
          (w: { seed: number; type: string; level: string | null }) =>
            w.type === type && w.level === level && w.seed === seed,
        );
        assert(witness);
        tested++;
        const events: ArcadeInputEvent[] = witness.events;
        const byTick = new Map(events.map((e) => [e.t, e]));
        let s = game.init(seed);
        if ("grid" in s) assert.equal(bubDangerLine(s), visual ? 528 : 576);
        else {
          assert.equal(inkWorldH(s), 730);
          assert(
            s.list.every(
              (l) =>
                l.worldH === 730 &&
                l.inkPar &&
                l.ref.length === 0 &&
                (visual
                  ? l.ballR === 18 &&
                    l.potW &&
                    [58, 64, 110].includes(l.potW) &&
                    l.bucketX - l.slideAmp - l.potW / 2 >= 4 &&
                    l.bucketX + l.slideAmp + l.potW / 2 <= 386 &&
                    l.blocks.every(
                      (b) =>
                        b.h === 32 * 256 &&
                        b.x1 > b.x0 &&
                        (b.x1 - b.x0) % 52 === 0 &&
                        b.x0 - (b.sway?.amp ?? 0) >= 0 &&
                        b.x1 + (b.sway?.amp ?? 0) <= 390 &&
                        b.y >= 0 &&
                        b.y + 32 < 730,
                    )
                  : l.blocks.every((b) => b.h === 14 * 256)),
            ),
          );
        }
        const checkpoints = [];
        while (!game.isOver(s as never) && s.tick < game.runTicks) {
          s = game.step(s as never, byTick.get(s.tick + 1) ?? null);
          if (s.tick % 300 === 0)
            checkpoints.push((bubble ? bubCheckpoint : inkCheckpoint)(s as never));
        }
        const raw = (bubble ? encodeBubbleRun : encodeInkBridgeRun)({
          seed,
          events,
          checkpoints,
          endTick: s.tick,
          claimedScore: game.score(s as never),
        } as never);
        const r = (bubble ? replayBubbleRun : replayInkBridgeRun)(seed, raw, rev, level);
        assert(
          !r.flagged && r.score === 200 && digest(s) === digest(r.state),
          `${type} ${name} ${seed} score ${r.score}`,
        );
      }
      assert(deal.length && new Set(deal).size === deal.length);
      const p = generatePuzzle(
        type,
        { level: name as never, bankSeed: 37 },
        visual ? { pins: [bubble ? "bubblePreRoots" : "inkPreFlex"] } : { pins: ["strategyPreVisual"] }, // Changed 22 Dec 2026 (routine consequence of bubbleRev 16 and inkRev 19): bubblePreRoots deals bubbleRev 15 and inkPreFlex inkRev 18, as rooms did
      );
      assert(
        p.type === type &&
          deal.includes(p.seed) &&
          (p.type === "bubble" ? p.bubbleRev : p.inkRev) === rev,
      );
      const old = generatePuzzle(
        type,
        { level: name as never, bankSeed: 37 },
        { pins: ["strategyPreRedesign"] },
      );
      assert(
        old.type === type &&
          (old.type === "bubble" ? old.bubbleRev : old.inkRev) === (bubble ? 13 : 16),
      );
      console.log(type, name, deal.length, "of", deal.length, "score 200");
    }
  }
  assert.equal(tested, witnesses.length);
}
assert.deepEqual([109, 110, 189, 190].map(bubFastLevel), [0, 1, 1, 2]);
for (const size of [
  { width: 390, height: 760 },
  { width: 307, height: 599 },
  { width: 375, height: 599 },
]) {
  const g = gemLayout(size);
  for (let row = 0; row < 10; row++)
    for (let col = 0; col < 7; col++)
      for (const d of [0.01, 0.99])
        assert.deepEqual(
          matchupCellAtShown(size, g.x + g.w * (col + d), g.y + g.h * (row + d), 10, 760, true),
          { row, col },
        );
}
console.log("PASS strategy-visual-check");
