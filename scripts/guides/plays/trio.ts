import { readFileSync } from "node:fs";

import { findTrios, isTrio, trioClaim, trioFailedFeatures, trioStart, trioValues, type TrioPuzzleData, type TrioState } from "../../../src/lib/duel/trio";
import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";

/** Trios that lie in two rows next to each other, so the picture can stay close: the tables follow from the trios taken. */
export default (async (d, notes) => {
  const tile = (i: number) => `[data-trio-card="${i}"]`;
  let state: TrioState = trioStart(d.puzzle as TrioPuzzleData);
  const quick = async (slots: readonly number[]) => {
    for (const [k, i] of slots.entries()) await d.tap(tile(i), { hold: 20, after: k === 2 ? 750 : 60 });
    state = trioClaim(state, slots)!;
  };
  const values = (slots: readonly number[]) => slots.map((i) => trioValues(state.table[i]!).join("")).join(" ");
  const want = (slots: readonly number[], is: string) => {
    if (!isTrio(...(slots.map((i) => state.table[i]!) as [number, number, number])) || values(slots) !== is) throw new Error(`${slots.join()} is ${values(slots)}`);
  };
  for (let i = 0; i < 12; i++) notes[`tile.${i}`] = await pageBox(d, [tile(i)], -2);
  for (const t of [[7, 9, 11], [7, 8, 11], [1, 3, 8]]) await quick(t);
  await d.wait(500);
  // (Shape, colour, count, fill.) Three shapes; the same colour, count and fill.
  want([8, 9, 10], "0010 1010 2010");
  await d.clip("control", async () => {
    await d.wait(400);
    for (const i of [9, 10, 8]) await d.tap(tile(i), { after: i === 8 ? 1400 : 420 });
  });
  state = trioClaim(state, [8, 9, 10])!;
  // Two solid and one outlined; everything else fits.
  if (trioFailedFeatures([6, 7, 9].map((i) => state.table[i]!)).join() !== "3") throw new Error(`6, 7, 9 is ${values([6, 7, 9])}`);
  d.log("wrong", values([6, 7, 9]));
  await d.clip("wrong", async () => {
    await d.wait(400);
    for (const i of [6, 7, 9]) await d.tap(tile(i), { after: i === 9 ? 1700 : 380 });
  });
  await quick([1, 2, 6]);
  await d.wait(500);
  // One red and two green bolts, outlined: only three purple ones can go with them.
  want([6, 9, 10], "0001 0211 0121");
  const fits = state.table.flatMap((c, i) => (i !== 6 && i !== 9 && isTrio(state.table[6]!, state.table[9]!, c) ? [i] : []));
  if (fits.join() !== "10") throw new Error(`they go with ${fits.join()}`);
  await d.clip("third", async () => {
    await d.wait(400);
    for (const i of [6, 9, 10]) await d.tap(tile(i), { after: i === 10 ? 1400 : 400 });
  });
  state = trioClaim(state, [6, 9, 10])!;
  // The tenth in the two rows at the top, under the count.
  const path = (s: TrioState, left: number): number[][] | null => {
    for (const t of findTrios(s.table)) {
      if (!left) {
        if (Math.max(...t) < 6) return [[...t]];
        continue;
      }
      const rest = path(trioClaim(s, t)!, left - 1);
      if (rest) return [[...t], ...rest];
    }
    return null;
  };
  const way = path(state, 3)!;
  d.log("way", JSON.stringify(way));
  for (const t of way.slice(0, -1)) await quick(t);
  await d.wait(500);
  const last = way.at(-1)!;
  await d.clip("goal", async () => {
    await d.wait(600);
    for (const [k, i] of last.entries()) await d.tap(tile(i), { after: k === 2 ? 1900 : 300 });
  });
  // The stage keeps its claims under the round's start. The guide runs on the demo's clock, so they are kept under that one.
  return (log) => {
    const { epoch } = (JSON.parse(readFileSync("scripts/fixtures/staged-demos/trio.json", "utf8")) as { log: { epoch: number } }).log;
    const from = `:${log.epoch}:`;
    for (const clip of log.clips)
      if (clip.state) clip.state = JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(clip.state) as Record<string, unknown>).flatMap(([k, v]) => (k.includes(from) ? [[k.replace(from, `:${epoch}:`), v]] : []))));
    log.epoch = epoch;
  };
}) satisfies GuidePlay;
