import { CT_P_ONE, ctIndex, type CtState } from "../../../src/lib/arcade/circuit";
import { ctLayout } from "../../../src/lib/arcade/circuit.renderer";
import type { Play, Pt } from "../lib";

/**
 * The example's own board. The pulse comes in on (0, 1) and, once these are turned, runs (0,0) (1,0) (1,1) (1,2) (0,2) (0,3)
 * (1,3) (1,4) (2,4) (3,4) (3,3) (3,2) (2,2) (2,1) (3,1) (4,1) (5,1) and into (5, 2), which is left the wrong way.
 */
const OVERDRIVE = '[data-game-controls="overdrive"]';

export default (async (d) => {
  const box = (await d.page.locator("[data-game-region] [data-game-arena]").boundingBox())!;
  const L = ctLayout(box.width, box.height, 2);
  const tile = (x: number, y: number): Pt => [box.x + L.bx + (x + 0.5) * L.cw, box.y + L.by + (y + 0.5) * L.ch];
  const state = () => d.state<CtState>();
  const till = async (t: number) => {
    const n = t - (await d.tick());
    if (n > 0) await d.step(n);
  };
  const turn = async (x: number, y: number, times: number, after: number) => {
    for (let i = 0; i < times; i++) await d.tap(tile(x, y), { hold: 80, after: i < times - 1 ? 150 : after });
  };
  /** Waits until the pulse is `part` of the way through a tile. */
  const pulseIn = (x: number, y: number, part = 0) =>
    d.skipTo((s: CtState) => s.pulse?.x === x && s.pulse.y === y && s.pulse.p >= part * CT_P_ONE, 1500);

  await till(54);
  await d.clip("Tap a tile to turn it", async () => {
    await till(104);
    await turn(0, 0, 1, 900);
    await turn(1, 0, 2, 300);
    await pulseIn(1, 1, 0.3);
  });
  await pulseIn(1, 2, 0.7);
  await d.clip("Gold is next, then blue", async () => {
    await pulseIn(0, 2, 0.05);
    await turn(0, 3, 2, 170);
    await turn(1, 3, 1, 200);
    await turn(1, 4, 2, 200);
    await pulseIn(1, 4, 0.2);
  });
  await d.clip("Hold Overdrive to go faster", async () => {
    await pulseIn(1, 4, 0.75);
    await d.press(OVERDRIVE);
    await pulseIn(2, 2, 0.6);
    await d.release();
    await d.wait(700);
  });
  await pulseIn(4, 1, 0.1);
  await d.clip("A break costs a spark", async () => {
    await d.skipTo((s: CtState) => s.burns > 0, 400);
    await d.wait(2600);
  });
  d.log(`mask of (5,2): ${(await state()).grid[ctIndex(5, 2)]}`);
}) satisfies Play;
