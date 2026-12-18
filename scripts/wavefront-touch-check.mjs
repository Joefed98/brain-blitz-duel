// Run separately with Bun. Render the real wavefront puzzle and capture only
// its canvas props. Check world-coordinate touch samples independently of the
// controller and require both checkpoint replay and the production grader for A.
import { mock } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { gunzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { experiment } from "./wavefront-touch";
import { retroSeeds } from "../src/lib/duel/retroDeals.server";
import { recordInput, ARCADE_INPUT_DRAG } from "../src/lib/arcade/engine";
import {
  wavCheckpoint,
  WAV_CHECKPOINT_KEYS,
  WAV_CHECKPOINT_INTERVAL,
  WAV_V14_CHARGE_TICKS,
} from "../src/lib/arcade/wavefront";
import { makeArcadeRun } from "../src/lib/duel/arcadeRun";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { dealAt } from "./level-tune";
let stage;
mock.module("../src/components/puzzles/ArcadeCanvasStage", () => ({
  ArcadeCanvasStage: (props) => {
    stage = props;
    return null;
  },
}));
const { wavefrontPuzzle } = await import("../src/puzzles/wavefront");
const read = (path) =>
  JSON.parse(gunzipSync(readFileSync("scripts/fixtures/" + path + ".json.gz")).toString());
const old = read("retro-b-wins").wavefront;
console.log(
  "variant,level,seed,events,holds,moves,lifts,heavyShots,peakStep,shieldBlocks,endTick,score,flagged",
);
for (const version of ["A", "C"])
  for (const level of version === "A" ? ["easy", "normal", "hard", "expert"] : ["expert"]) {
    const rows = read("wavefront-" + level + "-" + version),
      seeds = retroSeeds.wavefront[level];
    assert.deepEqual(
      rows.map((r) => r.seed),
      seeds,
    );
    const game = experiment(version, level);
    const codec = makeArcadeRun({
      game,
      tag: "wavefront",
      checkpoint: wavCheckpoint,
      keys: WAV_CHECKPOINT_KEYS,
      interval: WAV_CHECKPOINT_INTERVAL,
    });
    const puzzle = dealAt("wavefront", level, 0);
    assert.equal(puzzle.wavRev, 18);
    for (const { seed, raw } of rows) {
      if (version === "A") {
        const legacy = old[level].find((r) => r.seed === seed).raw;
        assert(codec.decode(legacy).events.every((e) => e.c === 0));
        const g = gradeAnswer({ ...puzzle, seed }, legacy, 0);
        assert(g.score === 200 && g.extra.flagged === false);
      }
      renderToStaticMarkup(
        createElement(wavefrontPuzzle.Stage, {
          puzzle: { ...puzzle, seed },
          locked: false,
          onSubmit: () => {},
          now: 0,
          phaseStartedAt: 0,
        }),
      );
      assert.equal(stage.pointer("down", 195, 10), null);
      const run = codec.decode(raw),
        events = [];
      let down = 0,
        up = 0,
        x = 195,
        holds = 0,
        moves = 0,
        lifts = 0,
        max = 0;
      for (const e of run.events) {
        const kind = ["move", "down", "up"][e.c];
        const payload = stage.pointer(kind, e.a, stage.worldH - 30);
        const prev = events.at(-1);
        assert(!prev || prev.c !== payload.c || prev.a !== payload.a);
        assert.deepEqual(
          recordInput(
            events,
            { t: e.t, k: payload.k ?? ARCADE_INPUT_DRAG, ...payload, d: 0 },
            game.inputRanges,
          ),
          e,
        );
        if (kind === "down") {
          assert(!down && (!up || e.t - up >= 6) && e.a === x);
          holds++;
          down = e.t;
        } else if (kind === "up") {
          assert(down && e.t - down >= WAV_V14_CHARGE_TICKS && e.a === x);
          lifts++;
          up = e.t;
          down = 0;
        } else {
          assert(down);
          moves++;
        }
        max = Math.max(max, Math.abs(e.a - x));
        x = e.a;
      }
      assert(max <= 16 && moves > 0 && lifts > 0 && events.at(-1).t <= run.endTick);
      const r = codec.replay(seed, raw);
      assert.equal(codec.encode({ ...run, events, checkpoints: r.checkpoints }), raw);
      assert(
        !r.flagged &&
          r.score === 200 &&
          r.state.heavies === lifts &&
          r.state.bossKilled &&
          r.state.chargeAt === down &&
          r.state.tick === run.endTick,
      );
      assert.equal(r.state.lives, game.init(seed).lives);
      if (version === "A") {
        const g = gradeAnswer({ ...puzzle, seed }, raw, 0);
        assert(g.score === 200 && g.extra.flagged === false);
      }
      console.log(
        [
          version,
          level,
          seed,
          events.length,
          holds,
          moves,
          lifts,
          r.state.heavies,
          max,
          r.state.shieldBlocks ?? 0,
          r.state.tick,
          r.score,
          r.flagged,
        ].join(","),
      );
    }
  }
