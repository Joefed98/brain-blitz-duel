import { OM_UNIT, type OneMatchState } from "../../../src/lib/arcade/onematch";
import { restPoint } from "../../../src/lib/arcade/onematch.renderer";
import { omScreenPoint, oneMatchView } from "../../../src/lib/arcade/onematchView";
import type { Play, Pt } from "../lib";

/** Three Normal boards. The middle one shows why a blast cannot jump over an unlit bomb. */
export default (async (d) => {
  const box = (await d.page.locator("[data-slot-touch]").last().boundingBox())!;
  const aim = async (board: number, i: number) => {
    const s = await d.state<OneMatchState>();
    if (s.i !== board || s.burn) throw new Error(`Expected an unlit board ${board + 1}`);
    const { w, h } = s.boards[board]!;
    const v = oneMatchView(box.width, box.height, w, h);
    const at = ({ x, y }: { x: number; y: number }): Pt => [box.x + v.ox + x * v.k, box.y + v.oy + y * v.k];
    return {
      match: at(restPoint(v, h)),
      bomb: at(omScreenPoint(v, w, h, ((i % w) + 0.5) * OM_UNIT, (Math.floor(i / w) + 0.5) * OM_UNIT)),
    };
  };
  const first = await aim(0, 23);
  await d.clip("Tap to see the first hit", async () => {
    await d.wait(850);
    await d.tap(first.bomb, { after: 2350 });
  });
  await d.clip("Tap again to light the chain", async () => {
    await d.wait(900);
    await d.tap(first.bomb, { after: 2190 });
  });
  const second = await aim(1, 23);
  await d.clip("Follow each arm to the next bomb", async () => {
    await d.wait(650);
    await d.tap(second.bomb, { after: 2320 });
  });
  await d.clip("A bomb stops the blast", async () => {
    await d.wait(950);
    await d.tap(second.bomb, { after: 2380 });
  });
  const third = await aim(2, 7);
  await d.clip("Or drag the match straight there", async () => {
    await d.wait(700);
    await d.drag([third.match, third.bomb], 980, { hold: 220, end: 300, after: 2200 });
  });
  const { done } = await d.state<OneMatchState>();
  if (done.map((b) => b.blown).join() !== "9,5,11") throw new Error("Check both clears and the stopped blast");
}) satisfies Play;
