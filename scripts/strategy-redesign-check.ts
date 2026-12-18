import assert from "node:assert/strict";
import { gunzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import { digest, legacyPath } from "./strategy-redesign-legacy-record";
import { strategyDeals } from "../src/lib/duel/strategyDeals.server";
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
for (const { type, rev, level, seed, raw, score, sha } of legacy) {
  const run = (type === "bubble" ? replayBubbleRun : replayInkBridgeRun)(seed, raw, rev, level);
  assert(
    !run.flagged && run.score === score && digest(run.state) === sha,
    `${type} rev ${rev} ${level}`,
  );
}
assert.equal(legacy.length, 41);
console.log("Base replay scores and state hashes", legacy.length);
const witnesses = read("scripts/fixtures/strategy-redesign-proofs.json.gz");
for (const type of ["bubble", "inkbridge"] as const) {
  const bubble = type === "bubble",
    rev = bubble ? 14 : 17;
  for (const name of ["easy", "normal", "hard", "expert"] as const) {
    const level = name === "normal" ? null : name;
    const deal = strategyDeals[type][name];
    const game = bubble ? bubbleGameFor(rev, level) : inkBridgeGameFor(rev, level);
    for (const seed of deal) {
      const witness = witnesses.find(
        (w: { seed: number; type: string; level: string | null }) =>
          w.type === type && w.level === level && w.seed === seed,
      );
      assert(witness);
      const events: ArcadeInputEvent[] = witness.events;
      const byTick = new Map(events.map((e) => [e.t, e]));
      let s = game.init(seed);
      if ("grid" in s) assert.equal(bubDangerLine(s), 576);
      else {
        assert.equal(inkWorldH(s), 730);
        assert(
          s.list.every(
            (l) =>
              l.worldH === 730 &&
              l.inkPar &&
              l.ref.length === 0 &&
              l.blocks.every((b) => b.h === 14 * 256),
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
    const p = generatePuzzle(type, { level: name as never, bankSeed: 37 }, { pins: ["strategyPreVisual"] });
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
    assert(old.type === type && (old.type === "bubble" ? old.bubbleRev : old.inkRev) === rev - 1);
    console.log(type, name, deal.length, "of", deal.length, "score 200");
  }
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
console.log("PASS strategy-redesign-check");
