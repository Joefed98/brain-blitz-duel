import type { Play } from "../lib";

const [RED, BLUE, GREEN, PURPLE, ORANGE] = [0, 1, 3, 4, 5];

export default (async (d) => {
  const { code } = d.puzzle as { code: number[] };
  const key = (c: number) => `[data-cb-key="${c}"]`;
  const check = "[data-cb-check]";
  const peg = (row: number, i: number) => d.page.locator(`[data-game-region] [data-cb-row="${row}"] [data-cb-peg]`).nth(i);
  const mark = (row: number, i: number) => d.page.locator(`[data-game-region] [data-cb-row="${row}"] [data-cb-mark]`).nth(i);
  const marked = (n: number) => d.page.locator(`[data-game-region] [data-cb-marks="${n}"]`).waitFor({ timeout: 15_000 });
  await d.clip("A free clue to start from", async () => {
    await d.wait(400);
    await d.light("pulse", ['[data-cb-row="0"]'], 2200, { pad: 2 });
    await d.wait(2700);
  });
  await d.clip("Fill the row, press Check", async () => {
    await d.wait(500);
    for (const c of [GREEN, RED, BLUE, RED]) await d.tap(key(c), { after: 600 });
    await d.wait(200);
    await d.tap(check, { after: 400 });
  });
  await d.clip("Red: right place. Yellow: wrong", async () => {
    await marked(1);
    await d.wait(700);
    await d.light("glow", [mark(1, 0), peg(1, 2)], 1500, { pad: 4, round: true });
    await d.wait(1700);
    await d.light("glow", [mark(1, 1), peg(1, 0)], 1500, { pad: 4, round: true });
    await d.wait(1700);
  });
  // The second try's marks leave one code: its three colours, and no purple.
  for (const c of [GREEN, BLUE, ORANGE, ORANGE]) await d.tap(key(c), { hold: 20, after: 60 });
  await d.tap(check, { after: 100 });
  await marked(2);
  await d.wait(1200);
  await d.clip("Cross out what can’t be in it", async () => {
    await d.wait(700);
    await d.tap(`[data-cb-note="${PURPLE}"]`, { after: 1700 });
  });
  await d.clip("All red pins: cracked", async () => {
    await d.wait(400);
    for (const c of code) await d.tap(key(c), { after: 330 });
    await d.wait(200);
    await d.tap(check, { after: 3000 });
  });
}) satisfies Play;
