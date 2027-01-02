import { divide3Init, divide3Step, type Divide3State } from "../../../src/lib/arcade/divide3";
import { DIVIDE3_BOTS, playDivide3 } from "../../divide3-bots";
import type { Play, Pt } from "../lib";

/** The computer player's run of the example board that shows the five things in order: a cut, a cage, lightning, a burnt wire, the win. */
const SALT = 42;
const FROM = 75;
const BY: Pt[] = [[0, 0], [0, -1], [1, 0], [0, 1], [-1, 0]];
/** A swipe's thumb, px along its way on each tick from LEAD before it counts: a slow start, then the flick. */
const STROKE = [0, 2, 4, 6, 8, 10, 34, 56, 74, 86, 92];
const LEAD = 6;

export default (async (d) => {
  const { seed } = d.puzzle as { seed: number };
  const game = { init: () => divide3Init(seed, "normal"), step: divide3Step };
  // A way asked for twice running asks for nothing new.
  const turns = playDivide3(seed, "normal", DIVIDE3_BOTS.master, SALT, FROM).events.filter((e, i, all) => e.a !== all[i - 1]?.a);
  const by = new Map(turns.map((e) => [e.t, e]));
  const plan: Divide3State[] = [game.init()];
  while (!plan.at(-1)!.ended) plan.push(game.step(plan.at(-1)!, by.get(plan.length) ?? null));

  const box = (await d.page.locator("[data-game-region] [data-game-arena]").boundingBox())!;
  const at = new Map<number, () => Promise<void>>();
  turns.forEach((e, n) => {
    // The thumb keeps low on the right, clear of the play; a stroke is centred on its place.
    const mid: Pt = [box.x + box.width * 0.66, box.y + box.height * 0.8];
    const way = BY[e.a];
    if (!way) {
      // A tap stops you on your own land: it counts as the thumb lifts.
      at.set(e.t - 4, () => d.press(mid));
      at.set(e.t, () => d.release());
      return;
    }
    const place = (px: number): Pt => [mid[0] + way[0] * (px - 46), mid[1] + way[1] * (px - 46)];
    const end = Math.min(STROKE.length, (turns[n + 1]?.t ?? 1e9) - LEAD - 1 - (e.t - LEAD));
    STROKE.slice(0, end).forEach((px, i) => at.set(e.t - LEAD + i, () => (i ? d.move(place(px)) : d.press(place(px)))));
    at.set(e.t - LEAD + end, () => d.release());
  });
  /** Each tick's touch once, just before it, and on until the sim has ticked. */
  const to = async (until: number) => {
    for (let now = await d.tick(); now < until; ) {
      await at.get(now + 1)?.();
      const was = now;
      for (let i = 0; i < 160 && now === was; i++) {
        // Less than a frame at a time, so never two ticks at once.
        await d.step(0.3);
        now = await d.tick();
      }
      // The round is over: its finish plays on.
      if (now === was) return;
      const [s, p] = [await d.state<Divide3State>(), plan[now]];
      if (p && (s.cell !== p.cell || s.dir !== p.dir || s.lives !== p.lives)) throw new Error(`off the plan on tick ${now}: cell ${s.cell} for ${p.cell}, way ${s.dir} for ${p.dir}`);
    }
  };
  await to(44);
  await d.clip("Swipe out, cut back to an edge", () => to(262));
  await d.clip("Shut a spark in to cage it", () => to(430));
  await d.clip("Charged: swipe for lightning", () => to(540));
  await d.clip("A touched wire burns: get home", () => to(745));
  await d.clip("Claim 75% to win", () => to(plan.length + 60));
  const s = await d.state<Divide3State>();
  const want = plan.at(-1)!;
  if (s.land !== want.land || s.lives !== want.lives || s.cages !== want.cages) throw new Error(`the thumb's run is not the plan's: ${s.land}/${want.land} land, ${s.lives}/${want.lives} lives, ${s.cages}/${want.cages} cages, tick ${s.tick}/${want.tick}`);
}) satisfies Play;
