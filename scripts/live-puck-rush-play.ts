/**
 * Try Puck Rush live by hand, and tune it (docs/live/puck-rush.md):
 *
 *   bun scripts/live-puck-rush-play.ts                       two phones on the same Wi-Fi, at the address it prints
 *   bun scripts/live-puck-rush-play.ts --puck=0.12 --goals=3  the same with other numbers; stop it and start again to change
 *
 * Add `?bot=1` to the address for a scripted player, `?lag=80` for a slower line. The numbers' home is
 * src/lib/live/games/puckrush/tuning.ts: tell the live session which ones to keep.
 */
import { puckRushLiveWith } from "../src/lib/live/games/puckrush/game";
import { PUCK_RUSH_LIVE_TUNING as T } from "../src/lib/live/games/puckrush/tuning";
import { playOptions, serveFieldPlay } from "./live-play-server";
import { PuckRushBot } from "./live-puck-rush-bot";

const ms = (ticks: number): number => Math.round((ticks * 1000) / 60);
const o = playOptions({
  puck: `the puck's top speed, table units a tick (now ${T.puckMax}; solo is 0.15, and the table is 3.6 long)`,
  stick: `the stick's top speed (now ${T.stickMax})`,
  bounce: `how hard the puck leaves the stick, sixteenths on top of the stick's own speed (now ${T.bounce})`,
  drag: `how long the puck glides: it loses one part in this many of its speed a tick (now ${T.drag}; lower stops it sooner)`,
  goal: `the goals' width, table units (now ${T.goalHalf * 2}; the table is 2 wide)`,
  goals: `goals to win (now ${T.winGoals})`,
  seconds: `the match's length (now ${T.seconds})`,
  pause: `ms from a goal to the next puck dropping (now ${ms(T.goalTicks)})`,
  hold: `seconds a player may keep the puck in their half (now ${T.holdTicks / 60})`,
  delay: `the settling delay in ms (now ${ms(T.delayTicks)})`,
  decider: "play each match as a decider: level at the end plays on to the next goal",
});
const within = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));
const whole = (value: number, low: number, high: number): number => Math.round(within(value, low, high));
const ticks = (value: number | undefined, now: number, low: number, high: number): number => (value === undefined ? now : whole((value * 60) / 1000, low, high));
const tuning = {
  ...T,
  puckMax: within(o.puck ?? T.puckMax, 0.02, 0.2),
  stickMax: within(o.stick ?? T.stickMax, 0.02, 0.2),
  bounce: whole(o.bounce ?? T.bounce, 0, 16),
  drag: whole(o.drag ?? T.drag, 20, 5000),
  goalHalf: within((o.goal ?? T.goalHalf * 2) / 2, 0.15, 0.8),
  winGoals: whole(o.goals ?? T.winGoals, 1, 50),
  seconds: whole(o.seconds ?? T.seconds, 5, 600),
  goalTicks: ticks(o.pause, T.goalTicks, 1, 600),
  holdTicks: ticks(o.hold === undefined ? undefined : o.hold * 1000, T.holdTicks, 60, 36_000),
  delayTicks: ticks(o.delay, T.delayTicks, 0, 60),
};
await serveFieldPlay({
  title: "Puck Rush live prototype", game: puckRushLiveWith(tuning), client: `${import.meta.dir}/live-puck-rush-play.client.ts`,
  bot: (seed) => new PuckRushBot(seed, undefined, tuning), data: tuning, decider: !!o.decider,
});
console.log(
  `Playing with: puck ${tuning.puckMax}, stick ${tuning.stickMax}, bounce ${tuning.bounce}, drag ${tuning.drag}, goals ${tuning.goalHalf * 2} wide, first to ${tuning.winGoals} or ${tuning.seconds} s, ${ms(tuning.goalTicks)} ms after a goal, ${tuning.holdTicks / 60} s to shoot, delay ${ms(tuning.delayTicks)} ms.`,
);
