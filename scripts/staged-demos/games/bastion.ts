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
  const now = () => d.state<ValleyState>();
  const tank = async (i: number) => (await now()).tanks.find((t) => t.i === i);
  const check = async (what: string, ok: (s: ValleyState) => boolean) => {
    const s = await now();
    d.log(what, `tick ${s.tick} shells ${s.mag} base ${s.health} tanks ${s.tanks.map((t) => `${t.i}:${t.hp}${t.tracks ? "" : "t"}${t.gun ? "" : "g"}`).join(" ")}`);
    if (!ok(s)) throw new Error(`off the plan: ${what}`);
  };
  /** A shell at a tank's part, sent about as soon as it can be. */
  const quick = async (i: number, part: Part) => shoot(d, i, part, (await d.tick()) + 28);

  // A scout goes in one, wherever it is hit.
  await till(d, 306);
  await d.clip("Drag to aim, lift to fire", async () => {
    await d.step(16);
    await shoot(d, 1, "hull", 424, [66, 80]);
    await till(d, 486);
  });
  await check("the scout is gone", (s) => !s.tanks.some((t) => t.i === 1));
  await d.clip("Tracks: stop a tank", async () => {
    await shoot(d, 0, "tracks", 548, [80, 70]);
    await till(d, 624);
  });
  await check("its tracks are cut", (s) => s.tanks.some((t) => t.i === 0 && t.tracks === 0));
  await d.clip("Broken parts glow: double damage", async () => {
    await d.step(10);
    while ((await tank(0)) && (await d.tick()) < 760) {
      await shoot(d, 0, "tracks", (await d.tick()) + 42, [60, 60]);
      await d.step(34);
    }
    await d.step(44);
  });
  await check("and it is destroyed", (s) => !s.tanks.some((t) => t.i === 0) && s.health > 80);
  // Unseen: the scouts, and the gun filled again.
  const clear = async (until: (s: ValleyState) => boolean) => {
    for (let k = 0; k < 40; k++) {
      const s = await now();
      if (until(s)) return;
      const scout = s.tanks.find((t) => t.kind === 0 && t.d > 40_000);
      if (s.reloadAt >= 0) {
        await fast(d, [195, 560]);
        await d.skipTo(loaded, 140);
      } else if (scout && s.mag > 0) {
        await quick(scout.i, "hull");
        await d.step(30);
      } else if (s.mag < 3) {
        await swipe(d, 195, 480);
      } else await d.step(10);
    }
  };
  await clear((s) => s.tick >= 960 && s.reloadAt < 0 && s.mag >= 2);
  const gunner = (await now()).tanks.find((t) => t.gun)!.i;
  await d.clip("Cannon: stop it firing", async () => {
    await d.step(10);
    await shoot(d, gunner, "turret", (await d.tick()) + 62, [70, 60]);
    await d.step(86);
  });
  await check("its gun is out", (s) => s.tanks.some((t) => t.i === gunner && t.gun === 0));
  await quick(gunner, "turret");
  await d.step(20);
  await d.clip("Swipe down, tap in the green", async () => {
    await d.wait(400);
    await swipe(d, 290, 430);
    await fast(d, [290, 520]);
    await d.skipTo(loaded, 90);
    await d.wait(1000);
  });
}) satisfies Play;
