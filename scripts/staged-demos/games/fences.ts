import type { Play, Pt } from "../lib";

/** Edges are numbered as fences.ts numbers them: 7 rows of 6 across, then 6 rows of 7 down. */
export default (async (d) => {
  const { solution } = d.puzzle as { solution: number[] };
  const dot = (r: number, c: number) => d.pt(`[data-dot="${r * 7 + c}"]`);
  const edge = async (e: number): Promise<Pt> => {
    const [r, c] = e < 42 ? [Math.floor(e / 6), e % 6] : [Math.floor((e - 42) / 7), (e - 42) % 7];
    const [a, b] = [await dot(r, c), e < 42 ? await dot(r, c + 1) : await dot(r + 1, c)];
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  };
  await d.clip("A number counts its lines", async () => {
    await d.wait(700);
    await d.tap(await edge(47), { after: 700 });
    await d.tap(await edge(5), { after: 700 });
    await d.tap(await edge(48), { after: 1400 });
  });
  await d.clip("Drag to draw several", async () => {
    await d.wait(500);
    await d.drag([await dot(1, 6), await dot(6, 6)], 1700, { hold: 200, end: 150, after: 900 });
  });
  await d.clip("Tap twice for a ✕, no line", async () => {
    await d.wait(700);
    await d.tap(await edge(30), { after: 480 });
    await d.tap(await edge(30), { after: 1800 });
  });
  await d.clip("Same tag: both on or both off", async () => {
    await d.wait(600);
    await d.tap(await edge(41), { after: 1500 });
    await d.tap(await edge(72), { after: 1600 });
  });
  const last = 33;
  for (const e of solution) if (![47, 5, 48, 55, 62, 69, 76, 83, 41, 72, last].includes(e)) await d.tap(await edge(e), { hold: 20, after: 40 });
  await d.wait(700);
  await d.clip("Close one loop to win", async () => {
    await d.wait(900);
    await d.tap(await edge(last), { after: 3000 });
  });
}) satisfies Play;
