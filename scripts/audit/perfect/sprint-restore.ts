/** Happy DOM. Replay on a room clock, unmount between two steps, then
 * discard every in-memory bucket and read back only persisted inputs. */
import { equal, deepStrictEqual } from "node:assert/strict";
import { act, React, mount, settle } from "../../new-games-dom";
import {
  clearAllStageStateForReload,
  persistStageState,
  stageStateRestored,
} from "../../../src/lib/duel/stageState";
import { generateSprintLive } from "../../../src/lib/duel/sprint.server";
import { SprintStage } from "../../../src/puzzles/sprint";

const puzzle = generateSprintLive(41030);
const start = 7000000;
let t = puzzle.goMs + 160;
const stateKey = "sprint-test:4";
const drafts: string[] = [];
const answers: string[] = [];
function open(key: string, locked = false) {
  persistStageState(key);
  return mount(
    React.createElement(SprintStage, {
      puzzle: puzzle as never,
      locked,
      phaseStartedAt: start,
      stateKey: key,
      now: start + t,
      roundNow: () => start + t,
      onSubmit: (s: string) => void answers.push(s),
      onDraftAnswer: (s: string) => void drafts.push(s),
    }),
  );
}
let stage = await open(stateKey);
const input = async (side: "L" | "R", id: number, kind: string, y = 140) => {
  const el = stage.container.querySelector(`[data-sprint-pad="${side}"]`)!;
  await act(async () => {
    el.dispatchEvent(
      new PointerEvent(kind, { bubbles: true, clientY: y, pointerId: id, button: 0 }),
    );
  });
};
const key = async (k: string, repeat = false) => {
  await act(async () => {
    window.dispatchEvent(new KeyboardEvent("keydown", { key: k, repeat, bubbles: true }));
  });
};
await input("L", 1, "pointerdown");
await input("L", 1, "pointerup");
equal(drafts.at(-1), "run1:L1010");
t += 170;
await key("ArrowRight");
await key("ArrowRight", true);
equal(drafts.at(-1), "run1:L1010,R1180");
t += 170;
await input("L", 2, "pointerdown");
await input("L", 2, "pointercancel");
await stage.unmount();
clearAllStageStateForReload();
stage = await open(stateKey);
equal(stageStateRestored(stateKey), true);
equal(drafts.at(-1), "run1:L1010,R1180");
await input("L", 1, "pointerdown");
t += 30;
await input("L", 1, "pointerup", 115);
equal(drafts.at(-1), "run1:L1010,R1180,J1350");
const saved = drafts.at(-1);
const modal = document.createElement("dialog");
modal.setAttribute("open", "");
document.body.append(modal);
await key("f");
modal.remove();
equal(drafts.at(-1), saved);
t = 25001;
await settle(65);
await settle(30);
deepStrictEqual(answers, [saved]);
await stage.unmount();
t = 1000;
stage = await open("sprint-test:5", true);
await key("ArrowUp");
await input("L", 1, "pointerdown");
await input("L", 1, "pointerup");
equal(drafts.at(-1), "run1:");
await stage.unmount();
console.log(
  "Round clock, cancel, repeat, storage reload, final pointer-up, modal, one submission, locked and next round passed",
);
process.exit(0);
