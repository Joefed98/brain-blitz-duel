/**
 * Try Blockzone versus by hand, and tune it (docs/live/games/blockzone.md):
 *
 *   bun scripts/live-blockzone-play.ts                      two phones on the same Wi-Fi, at the address it prints
 *   bun scripts/live-blockzone-play.ts --warn=2000 --four=5 the same with other numbers; stop it and start again to change
 *
 * Add `?bot=1` to the address for a scripted player, `?lag=80` for a slower line. The numbers' home is
 * src/lib/live/games/blockzone/tuning.ts: tell the live session which ones to keep.
 */
import { blockzoneLiveWith } from "../src/lib/live/games/blockzone/game";
import { BLOCKZONE_LIVE_TUNING, type BlockzoneLiveTuning } from "../src/lib/live/games/blockzone/tuning";
import { BlockzoneBot, BOT_SHARP, BOT_SLOW, BOT_STEADY } from "./live-blockzone-bot";
import { playOptions, serveFieldPlay } from "./live-play-server";

const T = BLOCKZONE_LIVE_TUNING;
const ms = (ticks: number): number => Math.round((ticks * 1000) / 60);
const o = playOptions({
  one: `rows sent by clearing 1 (now ${T.sends[1]})`,
  two: `rows sent by clearing 2 at once (now ${T.sends[2]})`,
  three: `rows sent by clearing 3 at once (now ${T.sends[3]})`,
  four: `rows sent by clearing 4 at once (now ${T.sends[4]})`,
  "cancel-one": `waiting rows a single cancels (now ${T.cancels[1]}); 2, 3 and 4 cancel as many as they send`,
  cascade: `rows sent, and cancelled, by each row a cascade clears (now ${T.cascadeSends})`,
  warn: `the warning before rows land, in ms (now ${ms(T.warnTicks)}; at least ${ms(2 * T.delayTicks)})`,
  seconds: `the match's length (now ${T.seconds}, 90 at most)`,
  fall: `ticks a row as a per cent of Blockzone Normal's (now ${T.gravityPct}; higher is slower)`,
  lock: `ms a resting piece waits before it locks (now ${ms(T.lockTicks)})`,
  stack: "the buzzer goes to the lower stack, whatever the points",
  "must-win": "play each match as a ranked or knockout one: level on points and stacks plays on to the next row cleared",
  bot: "the scripted player: 1 slow, 2 steady (as set), 3 sharp",
});
const within = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, Math.round(value)));
const ticks = (value: number): number => (value * 60) / 1000;
const rows = (value: number | undefined, now: number): number => within(value ?? now, 0, 10);
const sends = [0, rows(o.one, T.sends[1]), rows(o.two, T.sends[2]), rows(o.three, T.sends[3]), rows(o.four, T.sends[4])] as const;
const tuning: BlockzoneLiveTuning = {
  ...T,
  sends,
  cancels: [0, rows(o["cancel-one"], T.cancels[1]), sends[2], sends[3], sends[4]],
  cascadeSends: rows(o.cascade, T.cascadeSends),
  cascadeCancels: rows(o.cascade, T.cascadeCancels),
  warnTicks: o.warn === undefined ? T.warnTicks : within(ticks(o.warn), 2 * T.delayTicks, 1200),
  seconds: within(o.seconds ?? T.seconds, 5, 90),
  gravityPct: within(o.fall ?? T.gravityPct, 20, 400),
  lockTicks: o.lock === undefined ? T.lockTicks : within(ticks(o.lock), 5, 120),
  buzzer: o.stack ? "stack" : T.buzzer,
};
const skill = [BOT_SLOW, BOT_STEADY, BOT_SHARP][within(o.bot ?? 2, 1, 3) - 1]!;
await serveFieldPlay({ title: "Blockzone versus prototype", game: blockzoneLiveWith(tuning), client: `${import.meta.dir}/live-blockzone-play.client.ts`, bot: (seed) => new BlockzoneBot(seed, skill, tuning), data: tuning, mustWin: !!o["must-win"] });
console.log(`Playing with: 1, 2, 3 and 4 rows send ${tuning.sends.slice(1).join(", ")} and cancel ${tuning.cancels.slice(1).join(", ")}, a ${ms(tuning.warnTicks) / 1000} s warning, ${tuning.seconds} s, the buzzer to the ${tuning.buzzer === "points" ? "most points, then the lower stack" : "lower stack"}.`);
