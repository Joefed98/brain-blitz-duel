/** Focused regression probe. Run with bun scripts/speed-review.tsx. Uses the tap-log driver's isolated DOM. */
import "./tap-log-driver";
import assert from "node:assert/strict";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { gradeRoomAnswer } from "../src/lib/duel/roomGrade.server";
import { withSeededRandom } from "../src/lib/duel/random";
import {
  flashTrapMs,
  flashWindowMs,
  REACTION_MISS_MS,
  REACTION_ROUND_MS,
  type PuzzleData,
} from "../src/lib/duel/types";
import { encodeTapTimes, replayFlash } from "../src/lib/duel/tapLog";
import { calibrateServerClock, serverNow, setClockSourcesForCheck } from "../src/lib/duel/clock";
import { chainRequiredAt, chainWindowMs, decodeChainAnswer } from "../src/lib/duel/chain";
import { reactionPuzzle } from "../src/puzzles/reaction";
import { chainTapPuzzle } from "../src/puzzles/chainTap";
import { resultColumns } from "../src/lib/round/result";

Object.assign(globalThis, { Event: window.Event, CustomEvent: window.CustomEvent });
const start = 1000000;
let time = 0;
let serial = 0;
let nextFrame = 0;
const callbacks = new Map<number, FrameRequestCallback>();
globalThis.requestAnimationFrame = (fn) => {
  callbacks.set(++nextFrame, fn);
  return nextFrame;
};
globalThis.cancelAnimationFrame = (id) => {
  callbacks.delete(id);
};
Date.now = () => start + time;

async function mount(puzzle: PuzzleData, local = false) {
  const Stage = puzzle.type === "chain" ? chainTapPuzzle.Stage : reactionPuzzle.Stage;
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const key = String(++serial);
  let answer = "";
  const submissions: string[] = [];
  const render = (locked: boolean) =>
    act(() => {
      root.render(
        <Stage
          puzzle={puzzle}
          phaseStartedAt={local ? Date.now() - time : start}
          stateKey={key}
          now={start + time}
          {...(local ? { roundNow: Date.now } : {})}
          locked={locked}
          onDraftAnswer={(a) => {
            answer = a;
          }}
          onSubmit={(a) => {
            submissions.push(a);
          }}
        />,
      );
    });
  await render(false);
  return {
    host,
    submissions,
    answer: () => answer,
    lock: () => render(true),
    frame: async (ms: number) => {
      time = ms;
      await act(() => {
        const batch = [...callbacks.values()];
        callbacks.clear();
        for (const fn of batch) fn(ms);
      });
    },
    tap: async (ms: number, selector = "[data-flash-cue]") => {
      time = ms;
      const target = host.querySelector(selector);
      assert(target, selector);
      await act(() => {
        target.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
      });
    },
    close: async () => {
      await act(() => root.unmount());
      host.remove();
    },
  };
}

for (const level of ["easy", "normal", "hard", "expert"] as const) {
  const p = withSeededRandom(5, () =>
    generatePuzzle("reaction", level === "normal" ? {} : { level }),
  );
  assert(p.type === "reaction");
  const at = p.flashes[0]!;
  const w = flashWindowMs(p);
  if (level === "expert") assert.deepEqual([at, w], [4690, 600]);
  for (const offset of [-1, 0, 99, 100, 1199, 1200, w - 1, w, w + 1, 750]) {
    time = 0;
    const ui = await mount(p);
    const t = at + offset;
    await ui.frame(t);
    await ui.tap(t);
    const g = gradeAnswer(p, ui.answer(), 0);
    assert.equal(ui.answer(), encodeTapTimes([t]));
    assert.equal(g.errors, offset >= 100 && offset < w ? 0 : 1);
    const hit = offset >= 100 && offset < Math.min(w, REACTION_MISS_MS);
    assert.equal(
      ui.host.querySelector("[data-flash-cue]")?.getAttribute("data-flash-cue") === "hit",
      hit,
      level + " " + offset,
    );
    assert.equal((g.extra?.times as number[])[0], hit ? offset : REACTION_MISS_MS);
    await ui.close();
  }
  const trap = p.decoys[0]!.at;
  for (const delta of [0, flashTrapMs(p) - 1, flashTrapMs(p)]) {
    const t = trap + delta;
    const times = [t, ...p.flashes.map((f) => f + 200)].sort((a, b) => a - b);
    const replay = replayFlash(p, times, REACTION_ROUND_MS);
    assert.equal(replay.decoysTapped, delta < flashTrapMs(p) ? 1 : 0);
    const g = gradeAnswer(p, encodeTapTimes(times), 0);
    assert.deepEqual(g.extra?.times, replay.times);
    assert.equal(g.errors, replay.falseStarts);
  }
  time = 0;
  const empty = await mount(p);
  await empty.frame(p.flashes.at(-1)! + w);
  assert.equal(
    empty.host.querySelector("[data-flash-finish]")?.getAttribute("data-flash-finish"),
    "loss",
  );
  assert.equal(empty.submissions.length, 1);
  await empty.close();
  time = 0;
  const clean = await mount(p);
  for (const f of p.flashes) await clean.tap(f + 250);
  assert.deepEqual(clean.submissions, [encodeTapTimes(p.flashes.map((f) => f + 250))]);
  await clean.tap(p.flashes.at(-1)! + 251);
  assert.equal(clean.submissions.length, 1);
  await clean.close();
  console.log("Flash", level, at, w, "passed");
}

const p = withSeededRandom(7, () => generatePuzzle("chain", {}));
assert(p.type === "chain" && p.chainClockRev === 1);
const selectors = [0, 1, 2].map((index) => {
  const need = chainRequiredAt(p, index)!;
  const node = p.boards[0]!.findIndex((n) => n.shape === need.shape && n.colour === need.colour);
  return '[data-pointer-index="' + node + '"]';
});
let baseline = "";
for (const offset of [-2000, -400, 0, 400, 2000]) {
  Date.now = () => start + time + offset;
  for (const latency of [40, 400]) {
    time = 0;
    setClockSourcesForCheck({
      deviceNow: () => Date.now(),
      serverTime: async () => {
        time += latency;
        return { now: start + time - latency / 2 };
      },
    });
    await calibrateServerClock();
    assert.equal(serverNow(), start + time);
    for (const local of [false, true]) {
      time = 1300;
      const ui = await mount(p, local);
      await ui.tap(1550, selectors[0]);
      const limit = 1550 + chainWindowMs(2, p);
      await ui.frame(limit);
      await ui.tap(limit, selectors[1]);
      await ui.tap(limit - 120, selectors[2]);
      const a = ui.answer();
      assert.deepEqual(
        decodeChainAnswer(a).taps.map((t) => t.t),
        [1550, limit, limit],
      );
      const room = gradeRoomAnswer(
        p,
        {
          phase: "puzzle",
          phaseStartedAt: new Date(start).toISOString(),
          nowMs: start + limit + latency,
        },
        a,
        0,
      );
      assert.deepEqual(resultColumns(room.graded), resultColumns(gradeAnswer(p, a, 0)));
      if (!baseline) baseline = a;
      assert.equal(a, baseline);
      await ui.lock();
      await ui.tap(limit + 10, selectors[0]);
      assert.equal(ui.answer(), a);
      await ui.close();
    }
  }
}
console.log("Chain clock, inclusive deadline, lock and grading passed", baseline);

// Compare legal targets, not just column numbers. Include partially visible tiles at both ends.
const { tenDropGame, tenDropInit } = await import("../src/lib/arcade/tenDrop");
const { tenStagesOf } = await import("../src/lib/duel/tenDrop");
const { tdLaneMap, tdLaneKeyTarget, tdLaneTileAt } =
  await import("../src/lib/arcade/tenDrop.renderer");
const { lawnLayout, lawnHoleAt } = await import("../src/lib/arcade/whackLawn.renderer");
const { whackLawnFor } = await import("../src/lib/arcade/whack");

let targets = 0;
for (const level of ["easy", "normal", "hard", "expert"] as const) {
  const opts = level === "normal" ? {} : { level };
  const td = withSeededRandom(5, () => generatePuzzle("tendrop", opts));
  const bonk = withSeededRandom(5, () => generatePuzzle("whack", opts));
  assert(td.type === "tendrop" && bonk.type === "whack");
  const lawn = whackLawnFor(bonk.whackRev, bonk.bonkLevel);
  for (const [width, height] of [
    [375, 543],
    [390, 720],
  ] as const) {
    const layout = lawnLayout(width, height - 44, lawn.cols, lawn.rows);
    layout.holes.forEach((h, i) => assert.equal(lawnHoleAt(layout, h.x, h.y), i));
    const size = { width, height };
    const map = tdLaneMap(size);
    let state = tenDropInit(td.seed, td.tenRev, tenStagesOf(td));
    for (let tick = 0; tick < 1200; tick++) {
      state = tenDropGame.step(state, null);
      if (tick % 17 !== 0) continue;
      for (let col = 0; col < 4; col++) {
        const touch = new Set<number>();
        for (const tile of state.tiles) {
          if (tile.col !== col) continue;
          const y = map.y(tile.y / 256);
          const middle = Math.max(0, Math.min(height - 0.001, y + map.tileH / 2));
          const hit = tdLaneTileAt(state, size, ((col + 0.5) * width) / 4, middle);
          if (hit) touch.add(hit.id);
        }
        const keys = new Set<number>();
        for (let i = 0; i < 8; i++) {
          const hit = tdLaneKeyTarget(state, size, col, i);
          if (hit) keys.add(hit.id);
        }
        assert.deepEqual(keys, touch);
        targets += keys.size;
      }
    }
  }
}
console.log("Tenfall reachable tile IDs", targets, "and all Bonk hole centres passed");
