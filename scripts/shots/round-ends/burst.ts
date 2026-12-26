/**
 * Fission's pictures by real play. Its cannon follows held keys, not a log, so each run is played on the keyboard: the page's
 * clock is stopped and stepped, and every press lands on the tick the run has it (the 200 proof's, then cut short).
 */
import { burstEdge, BURST_INPUT_FIRE, BURST_WORLD_W, type BurstDirection, type BurstState } from "../../../src/lib/arcade/burst";
import { burstArtGameFor } from "../../../src/lib/arcade/burst.renderer";
import { BURST_REV_FUSION } from "../../../src/lib/arcade/burstFusion";
import { TICK_MS, type ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { decodeBurstRun } from "../../../src/lib/duel/burst";
import type { Level } from "../../../src/lib/levels/levels";
import { readWins } from "../../burst18-deal";
import type { DriverCtx } from "../driver";
import { again, rawOf, tickOnScreen } from "./liveDeal";
import { playedOut } from "./play";
import type { Recipes } from "./recipe";

const wins = readWins();
const run = (seed: number, level: Level = "normal") => [...decodeBurstRun(rawOf(wins, level, seed))!.events] as ArcadeInputEvent[];
const game = burstArtGameFor(BURST_REV_FUSION, "normal");
const idle = (s: BurstState) => burstEdge(s, 0, false);
/** Never fires: eight looks a second, 110 ticks ahead, for the way that stays clear longest. */
const dodge = () => {
  let dir: BurstDirection = 0;
  return (s: BurstState, t: number) => {
    if (t % 8 === 0) {
      let best = -Infinity, to = dir;
      for (const d of [0, -1, 1] as const)
        for (const hold of [16, 40]) {
          let q = s, k = 0;
          for (; k < 110 && !game.isOver(q) && q.lives >= s.lives; k++) q = game.step(q, burstEdge(q, k < hold ? d : 0, false));
          const worth = k * 10 - (d === dir ? 0 : 1) - Math.abs(q.x / 256 - 195) / 100;
          if (worth > best) (best = worth), (to = d);
        }
      dir = to;
    }
    return burstEdge(s, dir, false);
  };
};

/** The log on the keys, with the page's clock stepped from press to press; then on to `end` ticks. */
async function type({ page }: Pick<DriverCtx, "page">, log: (seed: number) => { events: readonly ArcadeInputEvent[]; end: number }, hold = false): Promise<void> {
  // The tool hands over a second in, past the first presses: a round from its first tick.
  let events: readonly ArcadeInputEvent[] = [], end = 0;
  await again(page, "burst", async (seed) => {
    ({ events, end } = log(seed));
    // Stopped before Ready, so no press is late.
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 500));
  });
  let held: string | null = null;
  const to = async (tick: number) => {
    for (let now = await tickOnScreen(page); now < tick; now = await tickOnScreen(page)) await page.clock.runFor(tick - now > 3 ? Math.floor((tick - now - 2) * TICK_MS) : 8);
  };
  for (const e of events) {
    if (e.t > end) break;
    await to(e.t - 1);
    if (e.k === BURST_INPUT_FIRE) await page.keyboard.press("Space");
    else {
      const next = e.a === 0 ? "ArrowLeft" : e.a === BURST_WORLD_W ? "ArrowRight" : null;
      if (held && held !== next) await page.keyboard.up(held);
      if (next && held !== next) await page.keyboard.down(next);
      held = next;
    }
  }
  await to(end);
  if (held) await page.keyboard.up(held);
  if (!hold) await page.clock.resume();
}
const end = (log: (seed: number) => { events: ArcadeInputEvent[]; state: BurstState }) => async (ctx: DriverCtx) => {
  await type(ctx, (seed) => {
    const { events, state } = log(seed);
    return { events, end: state.tick - 1 };
  });
};
/** Mid-play in a level's own run: a beam just gone up, at the run's busiest moment. */
type Worth = (s: BurstState) => number;
const crowd: Worth = (s) => s.balls.length + new Set(s.balls.map((b) => b.size)).size;
/** For the game's tile: a crowd low enough to stand in one picture with the cannon and its beam, none cut at its top. */
export const low: Worth = (s) => {
  const x = s.x / 256, balls = s.balls.map((b) => ({ x: b.x / 256, y: b.y / 256 - (s.worldH ?? 650), size: b.size }));
  const near = balls.filter((b) => b.y > -225 && b.y < -25 && b.x > 30 && b.x < 360);
  const cut = balls.filter((b) => b.y <= -225 && b.y > -270).length;
  const beam = s.shots.some((q) => q.top / 256 < (s.worldH ?? 650) - 150);
  return !beam || x < 80 || x > 310 ? 0 : near.reduce((n, b) => n + 1 + b.size * 0.6, 0) - cut * 2;
};
const mid = (level: Level, worthOf: Worth = crowd) => async (ctx: DriverCtx) => {
  const own = burstArtGameFor(BURST_REV_FUSION, level);
  // Its clock stays stopped there: the tool waits a second and a half before its picture.
  await ctx.page.clock.install();
  await type(ctx, (seed) => {
    const events = run(seed, level);
    let at = 0, most = 0;
    playedOut(own, seed, events, (s) => {
      const worth = worthOf(s);
      if (s.shots.length > 0 && worth > most) (most = worth), (at = s.tick);
      return false;
    });
    return { events, end: at };
  }, true);
};

export default {
  easy: { level: "easy", play: mid("easy") },
  expert: { level: "expert", play: mid("expert") },
  tile: { play: mid("normal", low) },
  "tile-expert": { level: "expert", play: mid("expert", low) },
  "tile-easy": { level: "easy", play: mid("easy", low) },
  win: { play: end((seed) => playedOut(game, seed, run(seed))) },
  "loss-impact": { play: end((seed) => playedOut(game, seed, run(seed), 1600, idle)) },
  "loss-clock": { play: end((seed) => playedOut(game, seed, run(seed), 1600, dodge())) },
} satisfies Recipes;
