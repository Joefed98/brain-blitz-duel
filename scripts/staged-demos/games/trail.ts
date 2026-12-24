import type { Play, Pt } from "../lib";

export default (async (d) => {
  const { solution } = d.puzzle as { solution: number[] };
  const at = (i: number) => d.pt(`[data-trail-cell="${i}"]`);
  await d.clip("Drag from 1, slants count too", async () => {
    await d.wait(700);
    await d.drag([await at(16), await at(11), await at(17), await at(10)], 1900, { hold: 250, end: 150, after: 900 });
  });
  await d.clip("A crossing counts for both regions", async () => {
    await d.wait(500);
    const [from, to] = [await at(10), await at(9)];
    // Just past the dashed line, short of the square's middle: both counts show what they would be.
    const over: Pt = [to[0] + (from[0] - to[0]) * 0.44, to[1]];
    await d.press(from);
    await d.wait(150);
    await d.glide(over, 450);
    await d.wait(1300);
    await d.glide(to, 300);
    await d.glide(await at(3), 450);
    await d.wait(100);
    await d.release();
    await d.wait(900);
  });
  await d.clip("Red: one crossing too many", async () => {
    await d.wait(500);
    await d.drag([await at(3), await at(4)], 600, { hold: 150, end: 100, after: 1500 });
    await d.tap(d.text(/^Undo$/), { after: 1200 });
  });
  await d.tap(d.text(/^Reset$/), { hold: 20, after: 100 });
  const cut = solution.indexOf(21);
  for (const c of solution.slice(1, cut + 1)) await d.tap(await at(c), { hold: 20, after: 40 });
  await d.wait(1000);
  await d.clip("Fill it all, every count green", async () => {
    await d.wait(800);
    const rest: Pt[] = [];
    for (const c of solution.slice(cut)) rest.push(await at(c));
    await d.drag(rest, 2000, { hold: 200, end: 150, after: 2600 });
  });
}) satisfies Play;
