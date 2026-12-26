/**
 * Try Cue Ball live by hand, and tune it (docs/live/games/cue-ball.md):
 *
 *   bun scripts/live-cueball-play.ts                            two phones on the same Wi-Fi, at the address it prints
 *   bun scripts/live-cueball-play.ts --shot=15 --balls=5        the same with other numbers; stop it and start again to change
 *
 * Add `?bot=1` to the address for a scripted player, `?lag=80` for a slower line. The numbers' home is
 * src/lib/live/games/cueball/tuning.ts: tell the Cue Ball live session which ones to keep.
 */
import { cueBallLiveWith } from "../src/lib/live/games/cueball/game";
import { CUE_BALL_LIVE_TUNING } from "../src/lib/live/games/cueball/tuning";
import { CUE_SKILLS, CueBallSimBot } from "./live-cueball-bots";
import { playOptions, serveFieldPlay } from "./live-play-server";

const T = CUE_BALL_LIVE_TUNING;
const o = playOptions({
  shot: `the shot clock in seconds (now ${T.shotSeconds})`,
  balls: `how many of your own before the black (now ${T.balls})`,
  seconds: `the whole match, the lag included (now ${T.seconds})`,
  lag: `seconds to play the lag (now ${T.lagSeconds})`,
  break: `the break's speed, per cent of a full shot (now ${T.breakPct})`,
  skill: "the scripted player: 1 casual, 2 club, 3 expert (now 2)",
  decider: "play each match as a decider: it stops half a minute sooner and, if level, plays on to the next lead",
});
const within = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, Math.round(value)));
const tuning = {
  ...T,
  shotSeconds: within(o.shot ?? T.shotSeconds, 5, 60),
  balls: within(o.balls ?? T.balls, 1, 7),
  seconds: within(o.seconds ?? T.seconds, 60, 900),
  lagSeconds: within(o.lag ?? T.lagSeconds, 3, 30),
  breakPct: within(o.break ?? T.breakPct, 100, 250),
};
const skill = [CUE_SKILLS.casual, CUE_SKILLS.club, CUE_SKILLS.expert][within(o.skill ?? 2, 1, 3) - 1]!;
await serveFieldPlay({
  title: "Cue Ball live prototype", game: cueBallLiveWith(tuning), client: `${import.meta.dir}/live-cueball-play.client.ts`,
  bot: (seed) => new CueBallSimBot(1, seed, skill, tuning), data: tuning, decider: !!o.decider,
});
console.log(`Playing with: ${tuning.shotSeconds} s a shot, ${tuning.balls} balls before the black, ${tuning.seconds} s a match, ${tuning.lagSeconds} s for the lag, the break at ${tuning.breakPct}%.`);
