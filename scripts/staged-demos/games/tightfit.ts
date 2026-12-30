import type { TightFitState } from "../../../src/lib/arcade/tightfit";
import type { Play } from "../lib";

/** The Normal intro starts with one roll, one spin, another roll and the first linked pair. */
export default (async (d) => {
  const arena = d.page.locator("[data-slot-touch]").last();
  const down = [await d.pt(arena, 0.35, 0.46), await d.pt(arena, 0.35, 0.64)];
  const left = [await d.pt(arena, 0.64, 0.64), await d.pt(arena, 0.36, 0.64)];
  const right = await d.pt(arena, 0.75, 0.58);
  const charge = async (wall: number) => {
    await d.press(d.text("Hold to charge"));
    if (!(await d.skipTo((s: TightFitState) => s.done.length >= wall, 115))) throw new Error("Charge did not reach the wall");
    await d.release();
    await d.wait(600);
    const s = await d.state<TightFitState>();
    if (s.passed !== wall || s.charge) throw new Error(`Missed wall ${wall}`);
  };
  await d.clip("Swipe to roll the crystal", async () => {
    await d.wait(950);
    await d.drag(down, 460, { after: 1480 });
  });
  await d.clip("Hold to charge through the gap", async () => {
    await d.wait(700);
    await charge(1);
    await d.wait(550);
  });
  await d.clip("Tap either side to spin", async () => {
    await d.wait(980);
    await d.tap(right, { after: 1160 });
    await charge(2);
  });
  await d.clip("Check the outline before you go", async () => {
    await d.wait(690);
    await d.drag(left, 420, { after: 880 });
    await charge(3);
  });
  await d.clip("Two walls share one crystal", async () => {
    await d.wait(780);
    await d.tap(right, { after: 830 });
    await charge(4);
    await d.drag(left, 390, { after: 580 });
    await charge(5);
  });
}) satisfies Play;
