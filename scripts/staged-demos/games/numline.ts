import type { Play } from "../lib";

export default (async (d) => {
  const place = d.text(/^Place$/);
  const name = (value: number) => `[data-numline-name="${value}"]`;
  const box = (await d.page.locator("[data-game-region] [data-ballpark-look] [data-game-arena]").boundingBox())!;
  const { ballparkLayout } = await import("../../../src/components/puzzles/number/ballparkLook");
  const g = ballparkLayout(box.width, box.height);
  const { lo, hi } = d.puzzle.stages[0] as { lo: number; hi: number };
  /** The point of the ruler for a value of the first line. */
  const at = (value: number): [number, number] => [box.x + g.left + g.width * 0.5, box.y + g.zero - ((value - lo) / (hi - lo)) * (g.zero - g.one)];
  await d.wait(700);
  await d.clip("Drag to the spot, tap Place", async () => {
    await d.wait(700);
    await d.drag([at(0.3), at(0.8)], 1400, { hold: 200, end: 300, after: 600 });
    await d.tap(place, { after: 900 });
  });
  await d.clip("Then name the marked spot", async () => {
    await d.wait(1500);
    await d.tap(name(0.73), { after: 1900 });
  });
  // 22%, a little out, and the next name.
  await d.tap(at(0.25), { hold: 40, after: 150 });
  await d.tap(place, { hold: 40, after: 900 });
  await d.tap(name(0.32), { after: 900 });
  await d.clip("See how close you were", async () => {
    await d.wait(500);
    await d.drag([at(0.3), at(0.13)], 600, { hold: 100, end: 150, after: 400 });
    // The true spots stay up 1.5 s in play: the clip ends just before they go.
    await d.tap(place, { after: 1430 });
  });
  await d.wait(900);
  await d.clip("New line, new scale", async () => {
    await d.wait(3000);
  });
}) satisfies Play;
