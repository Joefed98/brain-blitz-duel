import type { Cb2State } from "../../../src/lib/arcade/chargebank2";
import type { Play } from "../lib";

/** The example's own deal (bankRev 3): a false alarm to tick 895, real surges on ticks 351, 1447 and 2314. The rings come from the round. */
const CHARGE = '[data-chargebank-pad="charge"]';
const BANK = '[data-chargebank-pad="bank"]';

export default (async (d) => {
  const { pulses } = await d.state<Cb2State>();
  const till = async (t: number) => {
    const n = t - 3 - (await d.tick());
    if (n > 0) await d.step(n);
    while ((await d.tick()) < t) await d.step();
  };
  const press = async (key: string, t: number) => {
    await till(t - 1);
    await d.tap(key, { hold: 100, after: 0 });
  };
  /** Meets every ring from tick `from` to tick `to`. */
  const charge = async (from: number, to: number) => {
    for (const p of pulses) if (p.hit >= from && p.hit <= to) await press(CHARGE, p.hit);
  };
  await till(30);
  await d.clip("Tap as the ring meets the mark", async () => {
    await charge(45, 213);
    await till(236);
  });
  await charge(250, 300);
  await press(BANK, 334);
  // Charge gathered before the alarm is still there after it.
  await charge(420, 720);
  await till(726);
  await d.clip("Arrows out: hold on", async () => {
    await charge(750, 890);
    await till(900);
  }, { place: 3 });
  // A tick unseen: these two are shown the other way round.
  await d.step();
  await d.clip("Hold for more, Bank to keep it", async () => {
    await charge(915, 1005);
    await press(BANK, 1022);
    await till(1064);
  }, { place: 2 });
  await charge(1080, 1295);
  await till(1300);
  await d.clip("Arrows in: bank in time", async () => {
    await charge(1325, 1415);
    await press(BANK, 1430);
    await till(1490);
  }, { place: 4 });
  await charge(1520, 2140);
  await till(2150);
  await d.clip("Too late, and it is gone", async () => {
    await charge(2165, 2290);
    await till(2401);
  }, { place: 5 });
}) satisfies Play;
