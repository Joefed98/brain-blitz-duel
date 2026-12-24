import type { Play } from "../lib";

export default (async (d) => {
  const place = d.text(/^Place$/);
  const line = async (stage: number) => {
    const box = (await d.page.locator("[data-game-region] [data-ballpark-look] [data-game-arena]").boundingBox())!;
    const { ballparkLayout } = await import("../../../src/components/puzzles/number/ballparkLook");
    const at = ballparkLayout(box.width, box.height);
    const { lo, hi } = d.puzzle.stages[stage] as { lo: number; hi: number };
    /** The point of the ruler for a value of this line. */
    return (value: number): [number, number] => [box.x + at.left + at.width * 0.5, box.y + at.zero - ((value - lo) / (hi - lo)) * (at.zero - at.one)];
  };
  await d.wait(700);
  const at = await line(0);
  await d.clip("Drag to the spot, tap Place", async () => {
    await d.wait(700);
    await d.drag([at(0.3), at(0.8)], 1400, { hold: 200, end: 300, after: 600 });
    await d.tap(place, { after: 1500 });
  });
  // 7/9 and 22%, a little out.
  for (const value of [0.76, 0.25]) {
    await d.tap(at(value), { hold: 40, after: 150 });
    await d.tap(place, { hold: 40, after: 350 });
  }
  await d.wait(700);
  await d.clip("The long dash is halfway", async () => {
    await d.wait(600);
    await d.press(at(0.2));
    await d.wait(150);
    await d.glide(at(0.5), 900);
    await d.wait(600);
    await d.glide(at(0.53), 500);
    await d.wait(250);
    await d.release();
    await d.wait(500);
    await d.tap(place, { after: 1100 });
  });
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
