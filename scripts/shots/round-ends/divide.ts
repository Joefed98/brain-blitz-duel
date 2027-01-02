/** The Divide's pictures by real play (recipe.ts): the board's own proving run for the win; its first cuts, then the clock or the fire. */
import { DIVIDE_INPUT } from "../../../src/lib/arcade/divide";
import { divide3GameFor, divide3Score } from "../../../src/lib/arcade/divide3";
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { divide3Proof } from "../../divide3-deal";
import type { DriverCtx } from "../driver";
import type { Recipes } from "./recipe";

/** The proving run's first swipes, then nothing (the clock) or turns at a steady beat until the last life is gone. */
function careless(seed: number, swipes: number, burn: boolean): ArcadeInputEvent[] {
  const game = divide3GameFor("normal");
  const start = divide3Proof(seed, "normal").events.slice(0, swipes);
  const from = start.at(-1)?.t ?? 0;
  const turns = [1, 2, 1, 4, 3, 4, 1, 2];
  let calm = start;
  // The first beat that loses every life; the sim is integer and seeded, so it is the same one every time.
  for (let beat = burn ? 20 : 1e6; beat < (burn ? 160 : 1e6 + 1); beat++) {
    const events = [...start];
    const at = new Map(events.map((e) => [e.t, e]));
    let s = game.init(seed);
    for (let i = 0; !s.ended; ) {
      const t = s.tick + 1;
      if (t > from + 60 && t % beat === 0) {
        const e = { t, k: DIVIDE_INPUT, a: turns[i++ % turns.length]!, b: 0, c: 0, d: 0 };
        events.push(e);
        at.set(t, e);
      }
      s = game.step(s, at.get(t) ?? null);
    }
    if (burn ? s.ended === 2 && divide3Score(s) > 1 : s.ended === 3) return events;
    calm = events;
  }
  return calm;
}

const swipe = async ({ page, wait }: DriverCtx) => {
  await page.keyboard.press("ArrowUp");
  await wait(900);
  await page.keyboard.press("ArrowRight");
  await wait(500);
};

export default {
  easy: { level: "easy", play: swipe },
  expert: { level: "expert", play: swipe },
  win: { audit: (p) => ({ events: divide3Proof(p.seed as number, "normal").events }) },
  "loss-clock": { audit: (p) => ({ events: careless(p.seed as number, 4, false) }) },
  "loss-lives": { audit: (p) => ({ events: careless(p.seed as number, 4, true) }) },
} satisfies Recipes;
