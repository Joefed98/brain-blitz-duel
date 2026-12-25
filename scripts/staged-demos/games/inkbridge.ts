import type { InkState } from "../../../src/lib/arcade/inkBridge";
import { bowLayout } from "../../../src/lib/arcade/inkRainbow.renderer";
import type { Play, Pt } from "../lib";

type Line = [x0: number, y0: number, x1: number, y1: number];
/** One line a level of the example: the course's own proved lines, and on level 4 one across the middle anchor. */
const RAMP: Line = [335, 284, 157, 312];
const SPRING: Line = [92, 330, 300, 450];
const THIRD: Line = [38, 284, 216, 312];
const ACROSS: Line = [360, 356, 162, 384];
const DROP = '[aria-label="Release"]';

export default (async (d) => {
  const box = (await d.page.locator("[data-game-region] [data-game-arena]").boundingBox())!;
  const at = bowLayout(box);
  const pt = (x: number, y: number): Pt => [box.x + at.x + x * at.k, box.y + y * at.k];
  const draw = async ([x0, y0, x1, y1]: Line, ms: number, after: number) => d.drag([pt(x0, y0), pt(x1, y1)], ms, { hold: 150, end: 120, after });
  const potted = async (level: number) => {
    if (!(await d.skipTo((s: InkState) => s.level > level || s.fails > 0, 400)) || (await d.state<InkState>()).fails) throw new Error(`inkbridge: level ${level + 1} was not potted`);
  };
  await d.clip("Draw a line to the pot", async () => {
    await d.wait(600);
    await draw(RAMP, 1500, 900);
  });
  await d.clip("Tap the gold button to drop", async () => {
    await d.wait(500);
    await d.tap(DROP, { hold: 130, after: 100 });
    await potted(0);
    await d.wait(900);
  });
  await d.wait(1200);
  await d.clip("A long line bounces the coin", async () => {
    await d.wait(400);
    await draw(SPRING, 1400, 700);
    await d.tap(DROP, { hold: 130, after: 100 });
    await potted(1);
    await d.wait(700);
  });
  await d.wait(600);
  await draw(THIRD, 400, 200);
  await d.tap(DROP, { after: 100 });
  await potted(2);
  await d.wait(1600);
  await d.clip("An anchor holds the line stiff", async () => {
    await d.wait(400);
    await draw(ACROSS, 1300, 700);
    await d.tap(DROP, { hold: 130, after: 100 });
    await potted(3);
    await d.wait(700);
  });
}) satisfies Play;
