/** The Divide's pictures by real play (recipe.ts): the paced player's run for the win, a spark left out for the cut wire. */
import { divideGameFor, DIVIDE_INPUT, DIVIDE_REV_DEEP } from "../../../src/lib/arcade/divide";
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { deepRun } from "../../divide2-lib";
import type { DriverCtx } from "../driver";
import type { Recipes } from "./recipe";

/** The paced player's first loops, then nothing (the clock) or turns at a steady beat until the last life is gone. */
function careless(seed: number, loops: number, cut: boolean): ArcadeInputEvent[] {
  const start = deepRun(seed, "normal").events.slice(0, loops);
  if (!cut) return start;
  const game = divideGameFor("normal", DIVIDE_REV_DEEP);
  const from = start.at(-1)?.t ?? 0;
  const turns = [1, 2, 1, 4, 3, 4, 1, 2];
  // The first beat that loses every life; the sim is integer and seeded, so it is the same one every time.
  for (let beat = 20; beat < 160; beat++) {
    const events = [...start];
    const at = new Map(events.map((e) => [e.t, e]));
    let s = game.init(seed);
    for (let i = 0; !game.isOver(s); ) {
      const t = s.tick + 1;
      if (t > from + 60 && t % beat === 0) {
        const e = { t, k: DIVIDE_INPUT, a: turns[i++ % turns.length]!, b: 0, c: 0, d: 0 };
        events.push(e);
        at.set(t, e);
      }
      s = game.step(s, at.get(t) ?? null);
    }
    if (s.ended === 2 && game.score(s) < 150) return events;
  }
  return start;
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
  win: { audit: (p) => ({ events: deepRun(p.seed as number, "normal").events }) },
  "loss-clock": { audit: (p) => ({ events: careless(p.seed as number, 2, false) }) },
  "loss-lives": { audit: (p) => ({ events: careless(p.seed as number, 2, true) }) },
} satisfies Recipes;
