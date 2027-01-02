import type { GuidePlay } from "../record";
import type { Box } from "../plays-lib/kit";

/** The first two lines, every mark true: 4/5 placed, 0.73 named, then 1/10 judged from the 0.32 that was named before it. */
export default (async (d, notes) => {
  const { ballparkLayout } = await import("../../../src/components/puzzles/number/ballparkLook");
  const region = (await d.page.locator("[data-game-region]").last().boundingBox())!;
  const box = (await d.page.locator("[data-game-region] [data-ballpark-look] [data-game-arena]").boundingBox())!;
  const g = ballparkLayout(box.width, box.height);
  /** The point of the ruler `f` of the way up it. */
  const at = (f: number): [number, number] => [box.x + g.left + g.width * 0.5, box.y + g.zero - f * (g.zero - g.one)];
  const band = (from: number, to: number, pad: number): Box => [Math.round(box.x - region.x + g.left), Math.round(at(to)[1] - region.y - pad), Math.round(g.width), Math.round(at(from)[1] - at(to)[1] + pad * 2)];
  const place = d.text(/^Place$/);
  const name = (value: number) => d.tap(`[data-numline-name="${value}"]`, { after: 800 });
  const put = async (f: number) => {
    await d.tap(at(f), { hold: 40, after: 150 });
    await d.tap(place, { hold: 40, after: 800 });
  };
  notes.half = band(0.5, 0.5, 14);
  notes.named = band(0.73, 0.73, 14);
  notes.third = band(0, 0.32, 6);
  notes.sure = band(0.32, 0.32, 14);
  notes.tenth = band(0.1, 0.1, 14);
  await d.wait(700);
  await d.clip("control", async () => {
    await d.wait(600);
    await d.drag([at(0.3), at(0.8)], 1200, { hold: 150, end: 250, after: 550 });
    await d.tap(place, { after: 900 });
  });
  await d.clip("name", async () => {
    await d.wait(900);
    await d.tap('[data-numline-name="0.73"]', { after: 1500 });
  });
  await put(0.22);
  await name(0.32);
  await d.clip("sure", async () => {
    await d.wait(600);
    await d.drag([at(0.3), at(0.1)], 900, { hold: 100, end: 200, after: 450 });
    // The true spots stay up 1.5 s in play: the clip ends just before they go.
    await d.tap(place, { after: 1430 });
  });
  await d.wait(900);
  await name(17);
  await put(0.54);
  await name(45);
  await d.clip("goal", async () => {
    await d.wait(400);
    await d.drag([at(0.6), at(0.805)], 700, { hold: 100, end: 200, after: 350 });
    await d.tap(place, { after: 700 });
    await d.tap('[data-numline-name="33"]', { after: 1430 });
  });
}) satisfies GuidePlay;
