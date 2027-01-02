import type { Cb4State } from "../../../src/lib/arcade/chargebank4";
import type { Play } from "../lib";

/**
 * The example's own deal (bankRev 4): a false alarm to tick 467, a real surge whose bolts meet on 898, another on 1506 and a
 * third on 2450. The beats come from the round, each a little quicker than the last as the multiplier climbs.
 */
const CHARGE = '[data-chargebank-pad="charge"]';
const BANK = '[data-chargebank-pad="bank"]';
const UNIT = 16;

export default (async (d) => {
  const till = async (t: number) => {
    const n = t - 3 - (await d.tick());
    if (n > 0) await d.step(n);
    while ((await d.tick()) < t) await d.step();
  };
  const press = async (key: string, t: number) => {
    await till(t - 1);
    await d.tap(key, { hold: 90, after: 0 });
  };
  /** Meets every beat to tick `to`, and lets go by the one numbered `skip` (from 1). */
  const beats = async (to: number, skip = 0) => {
    for (let n = 1; ; n++) {
      const s = await d.state<Cb4State>();
      // No beat falls while the bolts run; after a bank the first tap starts it again.
      if (s.beatU < 0 && s.charge > 0) return;
      const at = s.beatU < 0 ? s.tick + 1 : Math.round(s.beatU / UNIT);
      if (at > to) return;
      if (n === skip) await till(at + 22);
      else await press(CHARGE, at);
    }
  };
  await till(24);
  await d.clip("Tap Charge on every beat", async () => {
    await beats(236);
    await till(240);
  });
  await beats(352);
  await till(374);
  await d.clip("Arrows out: a false alarm", async () => {
    await beats(478);
    await till(482);
  }, { place: 3 });
  await d.step();
  await d.clip("Miss a beat, lose a step", async () => {
    await beats(610, 2);
    await till(614);
  }, { place: 2 });
  await beats(752);
  await till(762);
  await d.clip("Arrows in: bank in time", async () => {
    await beats(850);
    await press(BANK, 884);
    await till(934);
  }, { place: 4 });
  await till(940);
  await beats(1330);
  await till(1340);
  await d.clip("Or tap as the bolts meet: doubled", async () => {
    await beats(1450);
    await press(CHARGE, 1506);
    await beats(1545);
    await press(BANK, 1556);
    await till(1584);
  }, { place: 5 });
  await till(1590);
  await beats(2310);
  await till(2316);
  await d.clip("Miss the catch, and it is gone", async () => {
    await beats(2402);
    await press(CHARGE, 2436);
    await till(2492);
  }, { place: 6 });
}) satisfies Play;
