import type { Play } from "../lib";

export default (async (d) => {
  const { pattern } = d.puzzle as { pattern: boolean[] };
  const at = (r: number, c: number) => `[data-nono-index="${r * 8 + c}"]`;
  const button = (name: string) => d.text(new RegExp(`^${name}$`));
  await d.clip("8 means eight in a row", async () => {
    await d.wait(700);
    await d.drag([at(0, 1), at(7, 1)], 1900, { hold: 150, end: 150, after: 1500 });
  });
  await d.clip("2 1: two, a gap, then one", async () => {
    await d.wait(600);
    await d.tap(at(0, 2), { after: 1200 });
    await d.tap(at(0, 7), { after: 1700 });
  });
  await d.clip("Cross marks the gaps", async () => {
    await d.wait(500);
    await d.tap(button("Cross"), { after: 700 });
    await d.drag([at(0, 3), at(0, 6)], 900, { hold: 100, end: 100, after: 500 });
    await d.tap(at(0, 0), { after: 1000 });
  });
  await d.tap(button("Fill"), { hold: 20, after: 60 });
  // The last tile: the picture's middle, so its row and its column both finish.
  const last = 3 * 8 + 4;
  for (let i = 0; i < 64; i++) if (pattern[i] && i % 8 !== 1 && i !== 2 && i !== 7 && i !== last) await d.tap(at(Math.floor(i / 8), i % 8), { hold: 20, after: 25 });
  await d.wait(800);
  await d.clip("Match every line to finish", async () => {
    await d.wait(900);
    await d.tap(at(3, 4), { after: 3300 });
  });
}) satisfies Play;
