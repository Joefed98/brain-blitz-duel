import { opCanSend, opCanUpgrade, opDealOf, opMapOf, opOrbXY, opStep, OP_BOLT, OP_CHAIN_REACH, OP_RANGE, type OpState } from "../../../src/lib/arcade/outpost";
import { opOverlap } from "../../../src/lib/arcade/outpostCrossing";
import { valleyTapCentres } from "../../../src/lib/arcade/outpostValley.renderer";
import type { Play, Pt } from "../lib";

/** The example's sockets, as the map lists them: 1 is above the crossing of the two roads, 6 near the core. */
export default (async (d) => {
  const box = (await d.page.locator("[data-game-region] [data-game-arena]").boundingBox())!;
  const state = () => d.state<OpState>();
  const socket = async (p: number): Promise<Pt> => {
    const [x, y] = valleyTapCentres(await state(), { width: box.width, height: box.height })[p]!;
    return [box.x + x, box.y + y];
  };
  const deal = opDealOf(await state());
  const map = opMapOf(deal);
  /** The raiders in a Bolt's Chain reach. */
  const near = (s: OpState, p: number): number => {
    const r = (OP_RANGE[OP_BOLT] * OP_CHAIN_REACH) / 100;
    return deal.orbs.filter((_, i) => {
      if (s.st[i] !== 1) return false;
      const [x, y] = opOrbXY(deal, s, i);
      return Math.hypot(x - map.pads[p]![0], y - map.pads[p]![1]) < r;
    }).length;
  };
  const chain = (s: OpState) => s.tw.findIndex((t, p) => t === OP_BOLT && s.cd[p] === 0 && near(s, p) >= 3);
  const till = async (t: number) => {
    const now = await d.tick();
    if (t > now) await d.step(t - now);
  };
  /** Taps a socket or a tower: a press shorter than the hold that opens its upgrades. */
  const touch = async (p: number) => {
    await d.press(await socket(p));
    await d.step(7);
    await d.release();
  };
  const bolt = async (p: number, look = 8) => {
    await touch(p);
    await d.step(look);
    await d.tap('[data-outpost-card="t0"]');
    await d.step(4);
    if ((await state()).tw[p] !== OP_BOLT) d.log(`socket ${p} has no Bolt`);
  };
  /** Out of sight: builds the sockets in turn as the coins allow and fires full towers, until `until` says so. */
  const play = async (queue: number[], until: (s: OpState) => boolean, max = 1800) => {
    const end = (await d.tick()) + max;
    for (;;) {
      const s = await state();
      if (until(s)) return;
      if (s.ended || s.tick > end) throw new Error(`outpost: waited too long, at ${s.tick}`);
      const p = chain(s);
      if (p >= 0) await touch(p);
      else if (queue.length && s.coins >= 60) await bolt(queue.shift()!);
      await d.step(5);
    }
  };
  await till(100);
  await bolt(6);
  await till(560);
  await d.clip("Tap a socket, then a tower", async () => {
    await d.wait(700);
    await bolt(1, 36);
    await d.wait(2900);
  });
  await d.skipTo((s: OpState) => s.cd[1] === 0 && near(s, 1) >= 3, 1200);
  await d.clip("Tap a glowing tower", async () => {
    await d.wait(600);
    await touch(1);
    await d.wait(2300);
  });
  await play([], (s) => opCanUpgrade(s, 1) && s.coins >= 80);
  await d.clip("Hold a tower to upgrade it", async () => {
    await d.wait(600);
    await d.press(await socket(1));
    await d.wait(1000);
    await d.release();
    await d.wait(600);
    await d.tap('[data-outpost-card="p0"]');
    await d.wait(1700);
  });
  await play([], (s) => s.wv === 3 && opCanSend(deal, s) && opOverlap(deal, s));
  await d.clip("Send early and beat it to score", async () => {
    await d.wait(800);
    await d.tap("[data-outpost-send]");
    await d.wait(2400);
  });
  /** How long the wave sent early (the fourth) still stands if nothing more is touched. */
  const left = (s: OpState): number => {
    let n = s;
    while (n.tick < s.tick + 400 && deal.orbs.some((o, i) => o.wave === 3 && n.st[i] !== 2)) n = opStep(n, null);
    return n.tick - s.tick;
  };
  await play([0, 3, 2, 5], (s) => left(s) <= 130);
  await d.clip("Wave beaten: a gem lights", async () => {
    const s = await state();
    await d.step(left(s));
    await d.wait(1700);
  });
}) satisfies Play;
