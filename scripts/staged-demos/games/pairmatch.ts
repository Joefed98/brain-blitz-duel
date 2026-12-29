import type { Play } from "../lib";

export default (async (d) => {
  const card = (i: number) => d.page.locator("[data-game-region] [data-pair-card]").nth(i);
  const clock = () =>
    d.page.evaluate(() => {
      const p = (window as never as { __sd: { props(): { phaseStartedAt: number } } }).__sd.props();
      return Date.now() - p.phaseStartedAt;
    });
  const over = d.puzzle.play.previewMs as number;
  await d.wait(Math.max(0, over - 2950 - (await clock())));
  await d.clip("Learn where the pairs are", async () => {
    await d.wait(over + 1000 - (await clock()));
  });
  await d.clip("Tap two that match", async () => {
    await d.wait(600);
    await d.tap(card(12), { after: 900 });
    await d.tap(card(17), { after: 1700 });
  });
  await d.clip("Two that differ turn back", async () => {
    await d.wait(500);
    await d.tap(card(8), { after: 900 });
    await d.tap(card(13), { after: 2300 });
  });
  await d.clip("Remember what you have seen", async () => {
    await d.wait(500);
    await d.tap(card(2), { after: 900 });
    await d.tap(card(13), { after: 1900 });
  });
}) satisfies Play;
