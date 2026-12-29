import { BT2_RELOAD_TICKS } from "../../../src/lib/arcade/bastionTank";
import { valleyFlight, valleyStep, valleyTankRects, VALLEY_LEVELS, type ValleyState } from "../../../src/lib/arcade/bastionValley";
import type { Driver, Play, Pt } from "../lib";

type Part = "tracks" | "hull" | "turret";
/** The crosshair floats this far above the thumb (bastion.tsx). */
const LIFT = 120;

/** Where the middle of a tank's part will be when a shell let go on tick `t` lands. */
function lead(s: ValleyState, i: number, part: Part, t: number): Pt {
  let ahead = s;
  let y = 300;
  let x = 195;
  for (let k = 0; k < 3; k++) {
    ahead = s;
    while (ahead.tick < t + valleyFlight(y)) ahead = valleyStep(ahead, null);
    const tank = ahead.tanks.find((q) => q.i === i);
    if (!tank) throw new Error(`bastion: tank ${i} is gone by tick ${ahead.tick}`);
    const r = valleyTankRects(tank)[part];
    x = Math.round((r[0] + r[2]) / 2);
    y = Math.round((r[1] + r[3]) / 2);
  }
  return [x, y];
}

/** Drags the crosshair on to a tank's part and lifts on tick `lift`: the thumb lands `from` away (world px), 120 below. */
async function shoot(d: Driver, i: number, part: Part, lift: number, from: Pt = [0, 0]): Promise<void> {
  const s = await d.state<ValleyState>();
  const [x, y] = lead(s, i, part, lift);
  let thumb: Pt = [x + from[0], y + LIFT + from[1]];
  await d.press(await d.world(...thumb));
  await d.step(4);
  const steps = lift - 7 - (await d.tick());
  // A slow drag moves the crosshair less than the thumb (bastion.tsx), so each step goes by where the crosshair is.
  while ((await d.tick()) < lift - 1) {
    const now = await d.state<ValleyState>();
    const left = Math.max(1, lift - 5 - now.tick);
    const [dx, dy] = [x - now.aimX, y - now.aimY];
    if (dx || dy) {
      const f = left > steps * 0.8 ? 0.6 / left : Math.min(1, 1.9 / left);
      thumb = [thumb[0] + dx * f, thumb[1] + dy * f];
      await d.move(await d.world(...thumb));
    }
    await d.step(1);
  }
  await d.release();
  await d.step(2);
}

/** The tap that halves a reload, in the middle of the green. */
async function fast(d: Driver, at: Pt): Promise<void> {
  const s = await d.state<ValleyState>();
  const good = s.reloadAt + Math.round(((s.zone + VALLEY_LEVELS.normal.zoneW / 2) * BT2_RELOAD_TICKS) / 1000);
  // It counts as the thumb lifts: the last ticks go one at a time.
  await d.step(good - 9 - s.tick);
  while ((await d.tick()) < good - 5) await d.step();
  await d.press(await d.world(...at));
  while ((await d.tick()) < good - 1) await d.step();
  await d.release();
  await d.step();
  if ((await d.state<ValleyState>()).reloadTap === 2) d.log(`missed the green at ${await d.tick()}, not ${good}`);
}
const loaded = (s: ValleyState) => s.reloadAt < 0;
const till = async (d: Driver, t: number) => {
  const n = t - (await d.tick());
  if (n > 0) await d.step(n);
};
/** A quick swipe down with the thumb. */
async function swipe(d: Driver, x: number, y: number): Promise<void> {
  await d.press(await d.world(x, y));
  await d.step(2);
  await d.glide(await d.world(x, y + 130), 170);
  await d.release();
  await d.step(2);
}

export default (async (d) => {
  await till(d, 306);
  await d.clip("Drag to aim, lift to fire", async () => {
    await d.step(20);
    await shoot(d, 0, "hull", 432, [-66, 80]);
    await d.wait(1500);
  });
  // Unseen: the way is cleared for the column on the bridge road.
  await till(d, 560);
  for (const i of [2, 2, 2, 1]) await shoot(d, i, "hull", (await d.tick()) + 26);
  await fast(d, [195, 560]);
  await d.skipTo(loaded, 140);
  await till(d, 776);
  await shoot(d, 5, "hull", 803);
  await till(d, 834);
  await swipe(d, 195, 480);
  await fast(d, [195, 560]);
  await d.skipTo(loaded, 140);
  await till(d, 948);
  await d.clip("Tracks: stop a tank", async () => {
    await d.step(8);
    await shoot(d, 3, "tracks", 1010, [80, 70]);
    await till(d, 1102);
  });
  await d.clip("Turret: silence its gun", async () => {
    await d.step(8);
    await shoot(d, 3, "turret", 1158, [70, 60]);
    await till(d, 1284);
  });
  await d.clip("Hull: destroy it", async () => {
    let t = 1284;
    for (const by of [36, 36, 36]) await shoot(d, 3, "hull", (t += by), [50, 50]);
    await till(d, t + 58);
  });
  await d.skipTo(loaded, 140);
  await shoot(d, 4, "hull", (await d.tick()) + 28);
  await shoot(d, 6, "turret", (await d.tick()) + 28);
  await d.step(40);
  await d.clip("Swipe down, tap in the green", async () => {
    await d.wait(500);
    await swipe(d, 290, 430);
    await fast(d, [290, 520]);
    await d.skipTo(loaded, 90);
    await d.wait(1500);
  });
}) satisfies Play;
