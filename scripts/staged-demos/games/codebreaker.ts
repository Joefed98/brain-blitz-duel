import type { Play } from "../lib";

const [RED, BLUE, YELLOW, GREEN] = [0, 1, 2, 3];

/** Rows on the board: 0 and 1 are the free rows, then the player's tries. */
export default (async (d) => {
  const { code } = d.puzzle as { code: number[] };
  const key = (c: number) => `[data-cb-key="${c}"]`;
  const note = (c: number) => `[data-cb-note="${c}"]`;
  const check = "[data-cb-check]";
  const peg = (row: number, i: number) => d.page.locator(`[data-game-region] [data-cb-row="${row}"] [data-cb-peg]`).nth(i);
  const mark = (row: number, i: number) => d.page.locator(`[data-game-region] [data-cb-row="${row}"] [data-cb-mark]`).nth(i);
  const marked = (n: number) => d.page.locator(`[data-game-region] [data-cb-marks="${n}"]`).waitFor({ timeout: 15_000 });
  await d.clip("Two rows are already marked", async () => {
    await d.wait(400);
    await d.light("pulse", ['[data-cb-row="0"]'], 1200, { pad: 2 });
    await d.wait(1300);
    await d.light("pulse", ['[data-cb-row="1"]'], 1200, { pad: 2 });
    await d.wait(1400);
  });
  await d.clip("No marks: cross both colours out", async () => {
    await d.wait(300);
    await d.light("glow", ['[data-cb-row="0"]'], 1300, { pad: 2 });
    await d.wait(1400);
    await d.tap(note(RED), { after: 700 });
    await d.tap(note(BLUE), { after: 1100 });
  });
  await d.clip("Fill the row, press Check", async () => {
    await d.wait(400);
    for (const c of [GREEN, GREEN, YELLOW, YELLOW]) await d.tap(key(c), { after: 480 });
    await d.wait(200);
    await d.tap(check, { after: 400 });
  });
  // The code is yellow, green, green, yellow: the second green and the last yellow are in place, the other two are not.
  await d.clip("Red: right place. Yellow: wrong", async () => {
    await marked(1);
    await d.wait(700);
    await d.light("glow", [mark(2, 0), peg(2, 1)], 1500, { pad: 4, round: true });
    await d.wait(1700);
    await d.light("glow", [mark(2, 2), peg(2, 0)], 1500, { pad: 4, round: true });
    await d.wait(1700);
  });
  await d.clip("All red pins: cracked", async () => {
    await d.wait(400);
    for (const c of code) await d.tap(key(c), { after: 330 });
    await d.wait(200);
    await d.tap(check, { after: 3000 });
  });
}) satisfies Play;
