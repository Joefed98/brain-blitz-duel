import { decodeInputEvents } from "../../../src/lib/arcade/engine";
import {
  FIGHT, FOOT, HELI, PLAN, TANK, VY_BRIDGE, VY_BUILD, VY_FOES, VY_GO, VY_SELL, VY_UPGRADE, vyDealOf, vyPrice, vyUpPrice, type VyState,
} from "../../../src/lib/arcade/outpostValleys";
import { vySpotAt } from "../../../src/lib/arcade/outpostValleys.renderer";
import { OUTPOST_VALLEYS_BANK } from "../../outpost-valleys-deal";
import type { Play, Pt } from "../lib";

/**
 * Outpost outpostRev 3: the example's own proving run, played by touch: each build, upgrade, Go and bridge as its tick comes.
 * Cut to a build, its upgrade, a wave sent, the bridge turning troops to the ford, and the bridge tipping tanks.
 */
export default (async (d) => {
  const box = (await d.page.locator("[data-game-region] canvas").first().boundingBox())!;
  const seed = (d.puzzle as { seed: number }).seed;
  const plan = decodeInputEvents(OUTPOST_VALLEYS_BANK.solve(seed, "normal")!);
  const state = () => d.state<VyState>();
  const spot = async (i: number): Promise<Pt> => {
    const [x, y] = vySpotAt(await state(), { width: box.width, height: box.height }, i);
    return [box.x + x, box.y + y];
  };
  const till = async (t: number) => {
    for (let now = await d.tick(); now < t; now = await d.tick()) await d.step(Math.min(20, t - now));
  };
  let sel = -1, next = 0;
  /** One of the plan's moves by touch, `look` ticks between a tap and the next. */
  const move = async (e: (typeof plan)[number], look = 6) => {
    // A touch lands a tick or two off the plan's, so a coin can come a moment later.
    const dear = (s: VyState) => (e.a === VY_BUILD ? vyPrice(vyDealOf(s), s, e.c) : e.a === VY_UPGRADE ? vyUpPrice(vyDealOf(s), s.guns[e.b]!, e.c) : 0) > s.coins;
    for (let n = 0; dear(await state()); n++) {
      if (n > 90) throw new Error(`outpost: no coins for move ${JSON.stringify(e)} at ${(await state()).tick}`);
      await d.step(4);
    }
    const s = await state(), deal = vyDealOf(s);
    if (e.a === VY_BUILD) {
      if (sel !== e.b) await d.tap(await spot(e.b));
      await d.step(look);
      await d.tap(`.vy-cards button:nth-child(${deal.shop.indexOf(e.c) + 1})`);
      sel = e.b;
    } else if (e.a === VY_UPGRADE) {
      if (sel !== e.b) await d.tap(await spot(e.b));
      await d.step(look);
      await d.tap(`.vy-cards button:nth-child(${e.c + 1})`);
      sel = e.b;
    } else if (e.a === VY_SELL) {
      if (sel !== e.b) await d.tap(await spot(e.b));
      await d.step(look);
      await d.tap(".vy-sell");
      sel = -1;
    } else {
      // The button is Go only between waves, and the bridge's only in one.
      for (let n = 0; (await state()).phase !== (e.a === VY_GO ? PLAN : FIGHT); n++) {
        if (n > 300) throw new Error(`outpost: waited too long for ${JSON.stringify(e)}`);
        await d.step(2);
      }
      await d.tap(".vy-big");
      if (e.a === VY_GO) sel = -1;
    }
    await d.step(3);
  };
  /** Plays the plan up to (not counting) move `n`. */
  const play = async (n: number) => {
    for (; next < n; next++) {
      await till(plan[next]!.t - 8);
      await move(plan[next]!);
    }
  };
  /** How many heavy ones stand on the bridge. */
  const on = (s: VyState): number =>
    s.foes.filter((f) => {
      if (f.k === HELI) return false;
      const w = vyDealOf(s).map.ways[vyDealOf(s).way[f.k]!]!;
      return !VY_FOES[f.k]!.light && !f.up && w.gate >= 0 && f.d > w.gate && f.d < w.over;
    }).length;
  /** The plan's first move from here on that `is`. */
  const find = (is: (e: (typeof plan)[number]) => boolean): number => {
    const i = plan.findIndex((e, n) => n >= next && is(e));
    if (i < 0) throw new Error("outpost: the plan has no such move");
    return i;
  };
  const raise = (e: (typeof plan)[number]) => e.a === VY_BRIDGE && e.c === 1;

  // 1 and 2. The first build, with a good look at its card, and the upgrade that follows it.
  await d.clip("Tap a spot, then a tower", async () => {
    await d.wait(700);
    await move(plan[next++]!, 36);
    await d.wait(1500);
  });
  if (plan[next]?.a !== VY_UPGRADE) throw new Error("outpost: the plan's second move is no upgrade");
  await d.clip("Pick one of two upgrades", async () => {
    await d.wait(700);
    await move(plan[next++]!, 30);
    await d.wait(1500);
  });
  // 3. The first wave sent, down its coloured line.
  await play(find((e) => e.a === VY_GO));
  await d.clip("Each colour is a kind’s way in", async () => {
    await d.wait(600);
    await move(plan[next++]!);
    await d.wait(3200);
  });
  // 4. The raise of the wave that brings troops: they turn off to the ford.
  while (vyDealOf(await state()).waves[(await state()).wave]!.mix.every(([k]) => k !== FOOT) || (await state()).wave === 0) await play(find((e) => e.a === VY_GO) + 1);
  await play(find(raise));
  await d.clip("Raise the bridge: they go round", async () => {
    await till(plan[next]!.t - 4);
    await d.wait(400);
    await move(plan[next++]!);
    await d.wait(3600);
  });
  // 5. Tanks on the bridge as it rises.
  while (vyDealOf(await state()).waves[(await state()).wave]!.mix.every(([k]) => k !== TANK)) await play(find((e) => e.a === VY_GO) + 1);
  await play(find(raise) + 2);
  for (let n = 0; on(await state()) < 2; n++) {
    if (n > 200) throw new Error("outpost: no tanks came on to the bridge");
    await d.step(1);
  }
  await d.clip("Raise it under tanks to tip them", async () => {
    await d.step(12);
    await move(plan[next++]!);
    await d.wait(2200);
  });
  d.log(`ends at ${(await state()).tick}, ${(await state()).hp} health, ${(await state()).rejects} refused`);
}) satisfies Play;
