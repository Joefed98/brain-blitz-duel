/** Run with bun scripts/ascend-independent.tsx. Compare identical assisted and independent deals. */
import "./tap-log-driver";
import assert from "node:assert/strict";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { stampSignature, dealtSignature } from "../src/lib/duel/dealSignature";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { encodeNumberTaps, replayAscend } from "../src/lib/duel/tapLog";
import { numberHuntPuzzle } from "../src/puzzles/numberHunt";
import { resultColumns } from "../src/lib/round/result";

const Stage = numberHuntPuzzle.Stage;
for (const level of ["easy", "normal", "hard", "expert"] as const) {
  for (let seed = 1; seed <= 20; seed++) {
    const p = withSeededRandom(seed, () =>
      generatePuzzle("numhunt", level === "normal" ? {} : { level }),
    );
    assert(p.type === "numhunt");
    const { ascendRev, ...assisted } = p;
    assert.equal(ascendRev, 1);
    assert.equal(stampSignature(splitPuzzle(p).pub), dealtSignature("numhunt"));
    assert.equal(stampSignature(assisted), "layoutRev=1 puzzleScoreRev=3 speedPar=1 tapRev=6");
    const taps = p.spots.map(({ n }, i) => ({ n, t: 750 * (i + 1) }));
    assert.equal(replayAscend(p, taps).reached, taps.length);
    for (const log of [[], taps.slice(0, 3), [taps[1]!, ...taps.slice(2)], taps]) {
      const answer = encodeNumberTaps(log);
      assert.deepEqual(replayAscend(p, log), replayAscend(assisted, log));
      assert.deepEqual(
        resultColumns(gradeAnswer(p, answer, 0)),
        resultColumns(gradeAnswer(assisted, answer, 0)),
      );
    }
    if (seed !== 5) continue;
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    let now = 0;
    let answer = "";
    const render = () =>
      act(() => {
        root.render(
          <Stage
            puzzle={p}
            now={now}
            roundNow={() => now}
            phaseStartedAt={0}
            locked={false}
            onSubmit={(a) => {
              answer = a;
            }}
          />,
        );
      });
    await render();
    for (const [i, tap] of taps.entries()) {
      now = tap.t;
      await render();
      assert.equal(host.querySelector(".speed-count")?.textContent, `Found ${i}/${taps.length}`);
      const circles = [
        ...host.querySelectorAll<HTMLButtonElement>("button[aria-label^='Circle ']"),
      ];
      assert.notDeepEqual(
        circles.map((b) => b.textContent),
        taps.map((t) => String(t.n)),
      );
      assert.equal(host.querySelectorAll('[data-disc="todo"]').length, taps.length - i);
      const button = circles.find((b) => b.textContent === String(tap.n))!;
      await act(() => {
        button.click();
      });
    }
    assert.equal(answer, encodeNumberTaps(taps));
    await act(() => root.unmount());
    host.remove();
  }
  console.log(level, "20 deals, 80 replay/grade comparisons and full client solve passed");
}
