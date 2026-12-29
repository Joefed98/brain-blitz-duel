import type { Play } from "../lib";

/** DAMAGING from start to finish, straight through: G twice, a miss, its A's, a shared R, then I and N by Solve. */
export default (async (d) => {
  const key = (letter: string) => `[data-key="${letter}"]`;
  const share = "[data-so-share]";
  const solve = '[data-key-action][aria-label="Solve"]';
  await d.wait(500);
  await d.clip("Tap a word, then a letter", async () => {
    await d.wait(800);
    await d.tap('[data-so-row="1"]', { after: 900 });
    await d.tap(key("G"), { after: 1700 });
  });
  await d.clip("A miss is a strike", async () => {
    await d.wait(400);
    await d.tap(key("L"), { after: 2400 });
  });
  await d.clip("Each vowel tried uses a dot", async () => {
    await d.wait(500);
    await d.tap(key("A"), { after: 2100 });
  });
  await d.clip("Share tries every open word once", async () => {
    await d.wait(400);
    await d.tap(share, { after: 900 });
    await d.tap(key("R"), { after: 1200 });
    await d.tap(share, { after: 2100 });
  });
  await d.clip("Know it? Tap Solve and type it", async () => {
    await d.wait(400);
    await d.tap(solve, { after: 750 });
    await d.tap(key("I"), { after: 550 });
    await d.tap(key("N"), { after: 700 });
    await d.tap(solve, { after: 1900 });
  });
}) satisfies Play;
