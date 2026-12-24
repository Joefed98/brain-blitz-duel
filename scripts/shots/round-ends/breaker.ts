/** Breaker's pictures by real play: the 200 proof's wall, a paddle that only keeps the ball up, and one that stops. */
import { breakerGameFor, BRK_REV_CHARGE, type BrkState } from "../../../src/lib/arcade/breaker";
import { ARCADE_INPUT_DRAG } from "../../../src/lib/arcade/engine";
import { breaker16Oracle } from "../../breaker16-oracle";
import { kept, playedOut, press } from "./play";
import type { DriverCtx } from "../driver";
import type { Recipes } from "./recipe";

const game = breakerGameFor(BRK_REV_CHARGE, "normal");
/** Under the lowest falling ball, a little to one side and the other so it does not climb one lane for ever. */
const follow = (s: BrkState, t: number) => {
  if (t % 2) return null;
  const ball = s.balls.filter((b) => b.vy > 0).sort((a, b) => b.y - a.y)[0] ?? s.balls[0];
  return ball ? press(t, ARCADE_INPUT_DRAG, Math.round(ball.x / 256 + 9 * Math.sin(t / 47))) : null;
};
/** Whichever side the ball is not coming down on. */
const aside = (s: BrkState, t: number) => (t % 6 ? null : press(t, ARCADE_INPUT_DRAG, (s.balls[0]?.x ?? 0) / 256 > 180 ? 40 : 320));
const slides = async ({ page, wait }: DriverCtx) => {
  for (let i = 0; i < 8; i++) {
    await page.keyboard.down(i % 2 ? "ArrowLeft" : "ArrowRight");
    await wait(420);
    await page.keyboard.up(i % 2 ? "ArrowLeft" : "ArrowRight");
  }
};

export default {
  easy: { level: "easy", play: slides },
  expert: { level: "expert", play: slides },
  win: { audit: kept((seed) => breaker16Oracle(seed, "normal").events) },
  "loss-clock": { audit: kept((seed) => playedOut(game, seed, [], 0, follow).events) },
  "loss-drain": { audit: kept((seed) => playedOut(game, seed, [], 0, (s, t) => (t < 1500 ? follow(s, t) : aside(s, t))).events) },
} satisfies Recipes;
