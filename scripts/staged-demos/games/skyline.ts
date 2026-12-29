import { skylineAimOf, skylinePlanAt, skylineSpeedOf, SKYLINE_PLAN_FLOOR, SKYLINE_PLAN_NARROW_L, type SkylineState } from "../../../src/lib/arcade/skyline";
import type { Play, Pt } from "../lib";

/** The game is one tap anywhere: the thumb taps low at the right, off the tower and the crane. */
export default (async (d) => {
  const box = (await d.page.locator("[data-game-region] [data-game-arena]").boundingBox())!;
  const thumb: Pt = [box.x + box.width * 0.84, box.y + box.height * 0.8];
  /** Taps as the sliding floor's left edge comes `off` px beside its best place, after at least `after` ticks. */
  const drop = async (off: number, after = 0) => {
    await d.step(after);
    await d.skipTo((s: SkylineState) => Math.abs(s.x - skylineAimOf(s) - off * 256) <= Math.max(200, skylineSpeedOf(s) / 2 + 4), 400);
    await d.press(thumb);
    await d.step(6);
    await d.release();
  };
  const next = async () => d.state<SkylineState>();
  await d.step(20);
  await d.clip("Tap to drop the floor", async () => {
    await drop(34, 100);
    await d.wait(1500);
  });
  // Straight drops up to the first narrow floor with its steel on the left.
  while (skylinePlanAt(await next(), (await next()).placed) !== SKYLINE_PLAN_NARROW_L) await drop(0, 12);
  // The last one has landed before the cut.
  await d.step(45);
  await d.clip("Land away from the steel", async () => {
    await drop(0, 50);
    await d.wait(1500);
  });
  await d.clip("Steel holds the next floor", async () => {
    await drop(0, 60);
    await d.wait(1500);
  });
  // A slimmer tower to the right, which a floor let go at the left edge misses altogether.
  await drop(80, 12);
  while (skylinePlanAt(await next(), (await next()).placed) !== SKYLINE_PLAN_FLOOR) await drop(0, 12);
  await d.step(45);
  await d.skipTo((s: SkylineState) => s.dir < 0 && s.x < skylineAimOf(s) + 9000, 400);
  await d.clip("Miss and a lamp goes out", async () => {
    await d.skipTo((s: SkylineState) => s.dir > 0 && s.x >= 6 * 256, 200);
    await d.press(thumb);
    await d.step(6);
    await d.release();
    await d.wait(1900);
    await drop(0);
    await d.wait(900);
  });
}) satisfies Play;
