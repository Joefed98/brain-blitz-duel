/** Spacewalk's pictures by real play: the 200 proof's five deliveries, then the last trip ended three ways. */
import { CROSS_INPUT_MOVE, crossGameFor, type CrossState } from "../../../src/lib/arcade/cross";
import { CROSS_REV_CARGO } from "../../../src/lib/arcade/crossCargo";
import { decodeCrossRun } from "../../../src/lib/duel/cross";
import type { Level } from "../../../src/lib/levels/levels";
import { readWins } from "../../cross18-deal";
import { played, rawOf } from "./liveDeal";
import { kept, playedOut, press } from "./play";
import type { Recipes } from "./recipe";

const UP = 0, LEFT = 2;
const wins = readWins();
const run = (seed: number, level: Level = "normal") => [...decodeCrossRun(rawOf(wins, level, seed))!.events];
const game = crossGameFor(CROSS_REV_CARGO, "normal");
const lastTrip = (row: number) => (s: CrossState) => s.crossings === 4 && s.lane >= row && s.hop === 0;
/** On up the lanes without a look. */
const blind = (s: CrossState, t: number) => (s.lane < 11 && s.hop === 0 && t % 9 === 0 ? press(t, CROSS_INPUT_MOVE, UP) : null);
/** Off the side of a ship, again and again. */
const sideways = (s: CrossState, t: number) => (s.hop === 0 && t % 4 === 0 ? press(t, CROSS_INPUT_MOVE, s.lane >= 5 && s.lane < 9 ? LEFT : UP) : null);

const mid = (seed: number, level: Level) => {
  const events = run(seed, level);
  const at = playedOut(crossGameFor(CROSS_REV_CARGO, level), seed, events, (s) => s.crossings === 2 && s.lane === 6).events.filter((e) => e.t > 0);
  return { events, at: Math.max(...at.map((e) => e.t)) };
};

export default {
  easy: { level: "easy", play: played("cross", "easy", mid) },
  expert: { level: "expert", play: played("cross", "expert", mid) },
  win: { audit: kept(run) },
  // Stood on the second deck with the last cargo until the clock ran out.
  "loss-clock": { audit: kept((seed) => playedOut(game, seed, run(seed), lastTrip(9)).events) },
  "loss-gap": { audit: kept((seed) => playedOut(game, seed, run(seed), lastTrip(4), sideways).events) },
  "loss-traffic": { audit: kept((seed) => playedOut(game, seed, run(seed), lastTrip(9), blind).events) },
} satisfies Recipes;
