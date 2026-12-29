/** bun scripts/logic-deadline-check.tsx
 * Drive the two real stages with independent route clocks and a stale React tick. */
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import { setDealPin } from "../src/lib/duel/dealEra";

setDealPin("floodPreAgreed", true); // Colour Flood floodRev 4 (22 Dec 2026) is flood-agreed-check's

const win = new Window({ url: "http://localhost/" });
const globals = globalThis as Record<string, unknown>;
for (const k of ["document", "navigator", "HTMLElement", "SVGElement", "Node", "Element", "getComputedStyle", "MutationObserver", "PointerEvent", "ResizeObserver"]) {
  globals[k] ??= Reflect.get(win, k);
}
Object.assign(globals, { window: win, CustomEvent: win.CustomEvent, IS_REACT_ACT_ENVIRONMENT: true });
for (const [key, value] of [["clientWidth", 360], ["clientHeight", 480]] as const) {
  Object.defineProperty(win.HTMLElement.prototype, key, { get: () => value });
}
const React = await import("react");
const { act } = React;
const { createRoot } = await import("react-dom/client");
const { GoalLineContext } = await import("../src/components/duel/GameFrame");
const { generatePuzzle } = await import("../src/lib/duel/generate.server");
const { withSeededRandom } = await import("../src/lib/duel/random");
const { gradeRoomAnswer } = await import("../src/lib/duel/roomGrade.server");
const { splitPuzzle } = await import("../src/lib/duel/secrets");
const { puzzlePrepMs, puzzleTimeLimitMs } = await import("../src/lib/duel/catalogue");
const { setClockSourcesForCheck } = await import("../src/lib/duel/clock");
const { colourFloodPuzzle } = await import("../src/puzzles/colourFlood");
const { nonogramPuzzle } = await import("../src/puzzles/nonogram");

const start = Date.now();
let device = start;
let server = start;
Date.now = () => device;
setClockSourcesForCheck({ deviceNow: () => server });
let count = 0;
for (const type of ["flood", "nonogram"] as const) {
  for (const level of ["easy", "normal", "hard", "expert"] as const) {
    const deal = (legacy: boolean) => withSeededRandom(41, () =>
      generatePuzzle(type, { level, bankSeed: 41 }, legacy ? { pins: ["preLogicDeadline"] } : {}));
    const current = deal(false);
    const historical = deal(true);
    assert.deepEqual(current, { ...historical, [type + "DeadlineRev"]: 1 });
    for (const room of [false, true]) for (const reduced of [false, true]) for (const old of [false, true]) {
      win.happyDOM.settings.device.prefersReducedMotion = reduced ? "reduce" : "no-preference";
      const full = old ? historical : current;
      const puzzle = splitPuzzle(full).pub;
      const end = start + puzzlePrepMs(puzzle) + puzzleTimeLimitMs(puzzle);
      const at = (delta: number) => {
        // The wrong clock is already past expiry.
        device = end + (room ? 2500 : delta);
        server = end + (room ? delta : 2500);
      };
      const node = document.createElement("div");
      document.body.append(node);
      const root = createRoot(node);
      const Stage = (type === "flood" ? colourFloodPuzzle : nonogramPuzzle).Stage!;
      const sends: string[] = [];
      const drafts: string[] = [];
      const props = {
        puzzle, phaseStartedAt: start, locked: false, stateKey: (room ? "room-" : "practice-") + ++count,
        onSubmit: (answer: string) => { sends.push(answer); },
        onDraftAnswer: (answer: string) => { drafts.push(answer); },
      };
      const render = async (delta: number) => {
        at(delta);
        await act(async () => root.render(
          <GoalLineContext.Provider value={() => {}}><Stage {...props} now={end + delta} /></GoalLineContext.Provider>,
        ));
      };
      const cell = (i: number) => type === "flood"
        ? node.querySelectorAll(".fw-pot")[(i + (puzzle.type === "flood" ? puzzle.grid[0]! : 0) + 1) % 4]!
        : node.querySelector(`[data-nono-index="${i}"]`)!;
      const press = (i: number) => cell(i).dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
      await render(-401);
      await act(async () => { press(0); });
      assert.equal(sends.length, 0);
      await render(-400);
      if (!old) {
        assert.equal(sends.length, 0);
        await act(async () => { press(1); });
        await render(-200);
        await act(async () => { press(2); });
        assert.equal(sends.length, 0);
        await act(async () => {
          at(-1);
          if (type === "nonogram") {
            Object.defineProperty(document, "elementFromPoint", { configurable: true, value: () => cell(3) });
            cell(2).dispatchEvent(new PointerEvent("pointermove", { bubbles: true }));
          } else press(3);
          assert.equal(drafts.at(-1)?.split(",").length, 4, JSON.stringify({count,type,drafts,sends}));
          for (const delta of [0, 1]) {
            at(delta);
            press(4);
            node.querySelector<HTMLButtonElement>('[aria-label="Undo"]')?.click();
            node.querySelector<HTMLButtonElement>('[aria-label="Reset"]')?.click();
          }
          assert.equal(drafts.at(-1)?.split(",").length, 4, JSON.stringify({count,type,drafts,sends}));
        });
      } else assert.equal(sends.length, 1);
      await render(0);
      await render(2000);
      assert.deepEqual(sends, [drafts.at(-1)]);
      const answer = sends[0]!;
      assert.equal(answer.split(",").length, old ? 1 : 4);
      const grade = (p: typeof full) => gradeRoomAnswer(p, { phase: "puzzle", phaseStartedAt: new Date(start).toISOString(), nowMs: end + 250 }, answer, 0);
      assert.deepEqual(grade(current), grade(historical));
      assert.equal(grade(current).msLeft, 0);
      assert.equal(grade(current).graded.answer, answer);
      await act(async () => root.unmount());
      node.remove();
    }
  }
}
console.log(`PASS ${count} deadline cases`);

// Establish the exact delta for historical recordings without changing a fixture.
const { gunzipSync } = await import("node:zlib");
const { floodLegacyDeal } = await import("./flood-wide-legacy-record");
const legacy: import("./flood-wide-legacy-record").FloodLegacyDeal[] = JSON.parse(
  gunzipSync(await Bun.file(new URL("./fixtures/flood-wide-legacy.json.gz", import.meta.url)).arrayBuffer()).toString(),
);
const easy = legacy.filter(({ level }) => level === "easy");
assert.equal(easy.length, 16);
for (const entry of easy) {
  const { floodDeadlineRev, ...rest } = floodLegacyDeal(entry.level, entry.seed);
  assert.equal(floodDeadlineRev, 1);
  assert.equal(JSON.stringify(rest), JSON.stringify(entry.puzzle));
}
const { exampleFor } = await import("./shots/examples");
// 22 Dec 2026: the bundled Mosaic demo is on today's board now; the recorded one is read from its frozen copy, against the
// example as it was dealt before the Logic gameplay build.
const before = JSON.parse(await Bun.file(new URL("./fixtures/logic-demos-before-dec22.json", import.meta.url)).text()) as { nonogram: { puzzle: unknown } };
const { withDealOptions } = await import("../src/lib/duel/dealEra");
const example = splitPuzzle(withDealOptions({ pins: ["preLogicDec22"] }, () => exampleFor("nonogram"))).pub;
assert.ok(example.type === "nonogram");
const { nonogramDeadlineRev, ...recorded } = example;
assert.equal(nonogramDeadlineRev, 1);
assert.equal(JSON.stringify(recorded), JSON.stringify(before.nonogram.puzzle));
console.log("PASS 16 Easy Flood deals and recorded Mosaic intro differ only by timing stamp");
