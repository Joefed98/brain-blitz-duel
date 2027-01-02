import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";

export default (async (d, notes) => {
  const tile = (i: number) => `[data-sw-tile="${i}"]`;
  const { start, solution } = d.puzzle as { start: string; solution: string };
  const b = [...start];
  const swap = (x: number, y: number) => ([b[x], b[y]] = [b[y]!, b[x]!]);
  const gold = () => b.filter((c, i) => c === solution[i]).length;
  const look = () => d.page.evaluate(() => [...document.querySelectorAll("[data-sw-tile]")].map((el) => `${el.getAttribute("data-sw-tile")}${el.textContent?.trim().slice(0, 1)} ${[...el.attributes].filter((a) => /data-|aria-label/.test(a.name) && a.name !== "data-sw-tile").map((a) => `${a.name}=${a.value}`).join(" ")}`));
  await d.wait(600);
  for (let i = 0; i < b.length; i++) notes[`tile.${i}`] = await pageBox(d, [tile(i)]);
  notes.board = await pageBox(d, b.map((_, i) => tile(i)));
  // One swap, one gold: the W goes home, the U is only moved.
  await d.clip("control", async () => {
    await d.wait(500);
    await d.drag([tile(5), tile(1)], 1000, { hold: 200, end: 350, after: 1300 });
  });
  const before = gold();
  swap(1, 5);
  d.log(`control: ${before} to ${gold()} gold`);
  d.log((await look()).join("\n      "));
  await d.wait(50);
  await d.clip("colours", async () => d.wait(300));
  await d.wait(50);
  // One swap, two golds: each of the two is the letter the other's square wants.
  if (b[2] !== solution[13] || b[13] !== solution[2]) throw new Error("the pair do not want each other's squares");
  await d.clip("pair", async () => {
    await d.wait(400);
    await d.drag([tile(2), tile(13)], 1000, { hold: 200, end: 350, after: 1500 });
  });
  swap(2, 13);
  d.log(`pair: ${gold()} gold`);
  const plan: [number, number][] = [];
  const want = () => b.findIndex((c, i) => c !== solution[i]);
  for (const [x, y] of "3-0 14-17 6-18 15-3 16-19 4-18 5-7".split(" ").map((s) => s.split("-").map(Number) as [number, number])) plan.push([x, y]);
  for (const [x, y] of plan) {
    await d.tap(tile(x), { hold: 30, after: 60 });
    await d.tap(tile(y), { hold: 30, after: 450 });
    swap(x, y);
  }
  d.log(`left: ${b.join("")} against ${solution}, ${gold()} gold, first wrong ${want()}`);
  await d.wait(1000);
  await d.clip("goal", async () => {
    await d.wait(400);
    await d.drag([tile(19), tile(17)], 600, { hold: 120, end: 200, after: 900 });
    await d.drag([tile(20), tile(19)], 600, { hold: 120, end: 200, after: 1900 });
  });
}) satisfies GuidePlay;
