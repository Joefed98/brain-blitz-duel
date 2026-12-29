import type { Play } from "../lib";

export default (async (d) => {
  const cell = (i: number) => `[data-cell="${i}"]`;
  const path = (word: string) => (d.puzzle.words as { word: string; path: number[] }[]).find((w) => w.word === word)!.path.map(cell);
  const trace = (word: string, ms: number, after: number) => d.drag(path(word), ms, { hold: 150, end: 350, after });
  await d.wait(500);
  await d.clip("Drag through touching letters", async () => {
    await d.wait(800);
    await trace("DINE", 1300, 1500);
  });
  await d.clip("Or tap them, then tap the word", async () => {
    await d.wait(300);
    for (const at of path("DOOR")) await d.tap(at, { after: 480 });
    await d.wait(300);
    await d.tap("[data-fg-submit]", { after: 1500 });
  });
  await d.clip("The gold tile doubles a word", async () => {
    await d.wait(400);
    const cells = path("GOING");
    await d.press(cells[0]!);
    await d.wait(150);
    for (const at of cells.slice(1, -1)) await d.glide(at, 360);
    await d.wait(500);
    await d.glide(cells[cells.length - 1]!, 360);
    await d.wait(850);
    await d.release();
    await d.wait(1200);
  });
  // 24 of the 75 so far; ROWED is worth the last 9.
  for (const word of ["VALID", "DANCES", "WOOER", "ROGERS"]) await d.drag(path(word), 260, { after: 350 });
  await d.wait(1200);
  await d.clip("Target met? Light dark tiles", async () => {
    await d.wait(700);
    await trace("ROWED", 1200, 1500);
    await trace("MOAN", 1000, 1500);
  });
}) satisfies Play;
