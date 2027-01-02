import { decodeInputEvents } from "../../../src/lib/arcade/engine";
import {
  PLAN, VY_BRIDGE, VY_BUILD, VY_FOES, VY_GO, VY_SELL, VY_UPGRADE, vyAdvance, vyCopy, vyDealOf, vyPrice, vyUpPrice, type VyState,
} from "../../../src/lib/arcade/outpostValleys";
import { vySpotAt } from "../../../src/lib/arcade/outpostValleys.renderer";
import { OUTPOST_VALLEYS_BANK } from "../../outpost-valleys-deal";
import type { Play, Pt } from "../lib";

/**
 * Outpost outpostRev 3: the example's own proving run, played by touch: each build, upgrade, Go and bridge as its tick comes.
 * Cut to a build, a wave sent, the bridge raised with troops or bikes still short of it, and an upgrade.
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
    const s = await state(), deal = vyDealOf(s);
    if (e.a === VY_BUILD) {
      if (vyPrice(deal, s, e.c) > s.coins) throw new Error(`outpost: no coins for a ${e.c} at ${s.tick}`);
      if (sel !== e.b) await d.tap(await spot(e.b));
      await d.step(look);
      await d.tap(`.vy-cards button:nth-child(${deal.shop.indexOf(e.c) + 1})`);
      sel = e.b;
    } else if (e.a === VY_UPGRADE) {
      if (vyUpPrice(deal, s.guns[e.b]!, e.c) > s.coins) throw new Error(`outpost: no coins for an upgrade at ${s.tick}`);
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
  /** The light ones of this wave still short of the turn to the ford. */
  const short = (s: VyState): number =>
    s.foes.filter((f) => {
      const w = vyDealOf(s).map.ways[vyDealOf(s).way[f.k]!]!;
      return VY_FOES[f.k]!.light && !f.up && w.up && f.d < w.turn;
    }).length;

  // 1. The second build, with a good look at its card.
  const builds = plan.flatMap((e, i) => (e.a === VY_BUILD ? [i] : []));
  await play(builds[1]!);
  await d.clip("Tap a spot, then a tower", async () => {
    await d.wait(700);
    await move(plan[next++]!, 40);
    await d.wait(1900);
  });
  // 2. The first wave sent.
  const go = plan.findIndex((e) => e.a === VY_GO);
  if (go >= next) await play(go);
  await d.clip("Each colour shows a way in", async () => {
    await d.wait(600);
    if ((await state()).phase === PLAN) await move({ a: VY_GO, b: 0, c: 0 } as never);
    if (go >= next) next = go + 1;
    await d.wait(3600);
  });
  // 3. A raise of the plan's with troops or bikes still short of the turn.
  const turns: number[] = [];
  {
    const s = vyCopy(await state());
    const deal = vyDealOf(s), at = new Map(plan.slice(next).map((e) => [e.t, e]));
    while (!s.ended) {
      const e = at.get(s.tick + 1) ?? null;
      if (e?.a === VY_BRIDGE && e.c === 1 && short(s) >= 3) turns.push(plan.indexOf(e));
      vyAdvance(deal, s, e);
    }
  }
  if (!turns.length) throw new Error("outpost: no raise in the plan turns a pack");
  await play(turns[0]!);
  await till(plan[next]!.t - 60);
  await d.clip("Raise the bridge: they turn back", async () => {
    await till(plan[next]!.t - 4);
    await move(plan[next++]!);
    await d.wait(3800);
  });
  // 4. An upgrade.
  const up = plan.findIndex((e, i) => i >= next && e.a === VY_UPGRADE);
  await play(up);
  await d.clip("Tap a tower to upgrade it", async () => {
    await d.wait(600);
    await move(plan[next++]!, 50);
    await d.wait(2400);
  });
  d.log(`ends at ${(await state()).tick}, ${(await state()).hp} health`);
}) satisfies Play;
