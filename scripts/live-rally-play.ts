/**
 * Try Rally live by hand, and tune it (docs/live/server-plan.md section 5):
 *
 *   bun scripts/live-rally-play.ts                          two phones on the same Wi-Fi, at the address it prints
 *   bun scripts/live-rally-play.ts --cap=5200 --paddle=72   the same with other numbers; stop it and start again to change
 *
 * Add `?bot=1` to the address for a scripted player, `?lag=80` for a slower line. The numbers' home is
 * src/lib/live/games/rally/tuning.ts: tell the live session which ones to keep.
 */
import { rallyLiveWith } from "../src/lib/live/games/rally/game";
import { RALLY_LIVE_TUNING } from "../src/lib/live/games/rally/tuning";
import { playOptions, serveFieldPlay } from "./live-play-server";
import { RallyBot } from "./live-rally-bot";

const T = RALLY_LIVE_TUNING;
const o = playOptions({
  cap: `the ball's top speed (now ${T.capSpeed}; 256 is one px a tick)`,
  start: `its speed at a serve (now ${T.startSpeed})`,
  grow: `per cent faster at each return (now ${T.growPct - 100})`,
  paddle: `the paddle's width in px (now ${T.paddleW}; the court is 420)`,
  delay: `the settling delay in ms (now ${Math.round((T.delayTicks * 1000) / 60)})`,
  points: `points to win (now ${T.winPoints})`,
  seconds: `the match's length (now ${T.seconds})`,
  serve: `ms between a point and the next serve (now ${Math.round((T.serveTicks * 1000) / 60)})`,
  decider: "play each match as a decider: level at the end plays on to the next point",
});
const within = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, Math.round(value)));
const ticks = (ms: number): number => (ms * 60) / 1000;
const start = within(o.start ?? T.startSpeed, 400, 6000);
const tuning = {
  ...T,
  startSpeed: start,
  capSpeed: within(o.cap ?? T.capSpeed, start, 8000),
  growPct: within(100 + (o.grow ?? T.growPct - 100), 100, 150),
  paddleW: 2 * within((o.paddle ?? T.paddleW) / 2, 10, 100),
  delayTicks: o.delay === undefined ? T.delayTicks : within(ticks(o.delay), 0, 60),
  winPoints: within(o.points ?? T.winPoints, 1, 50),
  seconds: within(o.seconds ?? T.seconds, 5, 600),
  serveTicks: o.serve === undefined ? T.serveTicks : within(ticks(o.serve), 1, 600),
};
await serveFieldPlay({ title: "Rally live prototype", game: rallyLiveWith(tuning), client: `${import.meta.dir}/live-rally-play.client.ts`, bot: (seed) => new RallyBot(seed, { speed: 9, error: 55 }, tuning), data: tuning, decider: !!o.decider });
console.log(`Playing with: top speed ${tuning.capSpeed}, serve speed ${tuning.startSpeed}, ${tuning.growPct - 100}% faster a return, paddle ${tuning.paddleW} px, delay ${Math.round((tuning.delayTicks * 1000) / 60)} ms, first to ${tuning.winPoints} or ${tuning.seconds} s.`);
