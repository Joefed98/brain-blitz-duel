import type { Play, Pt } from "../lib";

/** The example: 1 is in a nine-square region that needs one crossing, so the path must fill it before it leaves. */
export default (async (d) => {
  const { solution } = d.puzzle as { solution: number[] };
  const at = (i: number) => d.pt(`[data-trail-cell="${i}"]`);
  const undo = d.text(/^Undo$/);
  await d.clip("Drag from 1, slants count too", async () => {
    await d.wait(600);
    const first: Pt[] = [];
    for (const c of solution.slice(0, 8)) first.push(await at(c));
    await d.drag(first, 2100, { hold: 250, end: 150, after: 800 });
  });
  await d.clip("A crossing counts for both regions", async () => {
    await d.wait(400);
    const [from, to] = [await at(13), await at(18)];
    // Just past the dashed line, short of the square's middle: both counts show what they would be.
    const over: Pt = [to[0], to[1] + (from[1] - to[1]) * 0.44];
    await d.press(from);
    await d.wait(150);
    await d.glide(over, 450);
    await d.wait(1300);
    await d.glide(to, 300);
    await d.wait(100);
    await d.release();
    await d.wait(800);
  });
  await d.clip("Red: one crossing too many", async () => {
    await d.wait(400);
    await d.drag([await at(18), await at(12)], 600, { hold: 150, end: 100, after: 1700 });
  });
  await d.clip("Going back costs once, however far", async () => {
    await d.wait(400);
    await d.tap(undo, { after: 700 });
    await d.tap(undo, { after: 1300 });
  });
  const cut = solution.indexOf(16);
  for (const c of solution.slice(8, cut + 1)) await d.tap(await at(c), { hold: 20, after: 40 });
  await d.wait(1000);
  await d.clip("Fill it all, every count green", async () => {
    await d.wait(700);
    const rest: Pt[] = [];
    for (const c of solution.slice(cut)) rest.push(await at(c));
    await d.drag(rest, 2000, { hold: 200, end: 150, after: 2600 });
  });
}) satisfies Play;
