import { readFileSync } from "node:fs";

import { btlBoard, btlHome, btlSimulate } from "../../../src/lib/duel/ballTrackLogic";
import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";

/** The two paddles turned and one Go, twice: told as the controls, then worked out from the queue as the last step. */
export default (async (d, notes) => {
  const { start, solution, colours } = d.puzzle as { start: number[]; solution: number[]; colours: number[] };
  const board = btlBoard("normal");
  const [first, second] = start.flatMap((s, i) => (s === solution[i] ? [] : [i])) as [number, number];
  const paddle = (i: number) => `[data-bt-target="${i}"]`;
  const run = colours.length * 600 + 250;
  const runs = btlSimulate(board, solution);
  for (const [k, r] of runs.entries()) d.log(`marble ${k + 1} (${["red", "blue", "green"][colours[k]!]}): ${r.path.map((p) => `paddle ${p.i} ${p.d ? "right" : "left"}`).join(", ")}, cup ${r.cup}`);
  const through = (i: number) => runs.flatMap((r, k) => (r.path.some((p) => p.i === i) ? [k + 1] : []));
  d.log(`paddle ${first} gets marbles ${through(first).join(", ")}, paddle ${second} gets ${through(second).join(", ")}; home ${btlHome(board, solution, colours)}`);
  await d.wait(600);
  for (let i = 0; i < start.length; i++) notes[`p.${i}`] = await pageBox(d, [paddle(i)]);
  await d.clip("control", async () => {
    await d.wait(500);
    await d.tap(paddle(first), { after: 800 });
    await d.tap(paddle(second), { after: 800 });
    await d.tap(".bt-go", { after: 120 });
  });
  await d.clip("run", async () => d.wait(run + 1500));
  await d.open();
  await d.wait(600);
  await d.clip("plan", async () => {
    await d.wait(600);
    await d.tap(paddle(first), { after: 1000 });
    await d.tap(paddle(second), { after: 700 });
    await d.tap(".bt-go", { after: run + 1400 });
  });
  // The demo's play screen can measure a px or two taller: the same boards, told as the demo's so the two can be in one guide.
  const { h } = (JSON.parse(readFileSync("scripts/fixtures/staged-demos/balltrack.json", "utf8")) as { log: { h: number } }).log;
  return (log) => {
    if (Math.abs(log.h - h) > 3) throw new Error(`the play screen is ${log.h} px tall, the demo's ${h}`);
    log.h = h;
  };
}) satisfies GuidePlay;
