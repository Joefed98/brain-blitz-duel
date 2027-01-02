import { rallyGameFor, type RallyState } from "../../../src/lib/arcade/rally";
import { RALLY_REV_BUILD } from "../../../src/lib/arcade/rallyAttack";
import { playAttack } from "../../rally-attack-player";
import type { Play } from "../lib";

/** The finger rides under the paddle, clear of it. */
const PAD_Y = 730;

/** The proof's own planner plays the example's round (rally-attack-player.ts); the finger follows its slides. */
export default (async (d) => {
  const seed = d.puzzle.seed as number;
  const plan = playAttack(seed, "normal", 6, RALLY_REV_BUILD);
  const game = rallyGameFor(RALLY_REV_BUILD, "normal");
  const by = new Map(plan.events.map((e) => [e.t, e]));
  const trace: RallyState[] = [game.init(seed)];
  while (!game.isOver(trace[trace.length - 1]!)) {
    const s = trace[trace.length - 1]!;
    trace.push(game.step(s, by.get(s.tick + 1) ?? null));
  }
  const first = (from: number, test: (a: RallyState, b: RallyState) => boolean) => {
    for (let t = Math.max(1, from); t < trace.length; t++) if (test(trace[t]!, trace[t - 1]!)) return t;
    return -1;
  };
  // A return the finger really had to go for.
  const slid = (t: number) => Math.abs(trace[t]!.paddleX - trace[Math.max(0, t - 60)]!.paddleX);
  const hit = first(1, (a, b) => a.hits > b.hits && slid(a.tick) > 50);
  const goldReturn = (t: number) => {
    for (let i = t; i > 0; i--) if (trace[i]!.goldHits > trace[i - 1]!.goldHits) return i;
    return t;
  };
  const setup = first(hit + 60, (a, b) => a.atk!.setups > b.atk!.setups && goldReturn(a.tick) - 110 > hit + 60);
  const difficult = first(setup + 1, (a, b) => a.atk!.difficults > b.atk!.difficults);
  const wide = first(difficult + 100, (a, b) => a.hits > b.hits && Math.abs(a.vx) > Math.abs(a.vy) * 0.5);
  d.log({ hit, wide, setup, difficult, end: trace.length });
  await d.press(await d.world(trace[1]!.paddleX, PAD_Y));
  const slides = new Map(plan.events.map((e) => [e.t, async () => d.move(await d.world(e.a, PAD_Y))]));
  const to = (tick: number) => d.follow(slides, tick);
  await to(Math.max(1, hit - 110));
  await d.clip("Keep the blue ball alive", () => to(hit + 60));
  await to(goldReturn(setup) - 110);
  await d.clip("Gold onto pink lights a finish", () => to(setup + 70));
  await to(goldReturn(difficult) - 110);
  await d.clip("Then hit a finish panel", () => to(difficult + 70));
  await to(wide - 80);
  await d.clip("The paddle’s edge sends it wide", () => to(wide + 100), { place: 1.5 });
  // Now blue is let past: the finger stays where it is not wanted.
  await d.skipTo((s) => s.vy > 0 && s.y > 330 * 256 && Math.abs(s.x / 256 - s.paddleX) > 90, 900, async (s) => {
    if (s.vy > 0) await d.move(await d.world(s.x / 256 > 210 ? 70 : 350, PAD_Y));
  });
  const lives = (await d.state()).lives;
  await d.clip("Missing blue costs a life", async () => {
    await d.skipTo((s) => s.lives < lives, 200);
    await d.wait(2000);
  });
  await d.release();
}) satisfies Play;
