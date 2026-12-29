import type { Cb2State } from "../../../src/lib/arcade/chargebank2";
import type { Play } from "../lib";

/** The example's own deal: a false alarm to tick 870, real surges on ticks 1767 and 2103. The rings come from the round. */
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
  await till(58);
  await d.clip("Tap as the ring meets the mark", async () => {
    await charge(75, 255);
    await till(278);
  });
  await charge(280, 420);
  await press(BANK, 436);
  // Charge gathered before the alarm is still there after it.
  await charge(500, 690);
  await till(692);
  await d.clip("Arrows out: hold on", async () => {
    await charge(695, 875);
    await till(888);
  }, { place: 3 });
  // A tick unseen: these two are shown the other way round.
  await d.step();
  await d.clip("Hold for more, Bank to keep it", async () => {
    await charge(890, 935);
    await press(BANK, 992);
    await till(1036);
  }, { place: 2 });
  await charge(1040, 1100);
  await press(BANK, 1130);
  await charge(1250, 1600);
  await till(1612);
  await d.clip("Arrows in: bank in time", async () => {
    await charge(1614, 1690);
    await press(BANK, 1748);
    await till(1806);
  }, { place: 4 });
  await charge(1840, 1950);
  await till(1956);
  await d.clip("Too late, and it is gone", async () => {
    await charge(1960, 2040);
    await till(2190);
  }, { place: 5 });
}) satisfies Play;
