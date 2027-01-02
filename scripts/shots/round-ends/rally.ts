/** Rally's pictures by real play: the 200 proof's run, then the same run with the paddle taken off the blue ball, or kept to safe returns. */
import { ARCADE_INPUT_DRAG } from "../../../src/lib/arcade/engine";
import { rallyGameFor, type RallyState } from "../../../src/lib/arcade/rally";
import { RALLY_REV_BUILD } from "../../../src/lib/arcade/rallyAttack";
import { decodeRallyRun } from "../../../src/lib/duel/rally";
import type { Level } from "../../../src/lib/levels/levels";
import { readWins18 as readWins } from "../../rally18-deal";
import { played, rawOf } from "./liveDeal";
import { kept, playedOut, press } from "./play";
import type { Recipes } from "./recipe";

const wins = readWins();
const run = (seed: number, level: Level = "normal") => [...decodeRallyRun(rawOf(wins, level, seed))!.events];
const game = rallyGameFor(RALLY_REV_BUILD, "normal");
const away = (s: RallyState, t: number) => (t % 6 ? null : press(t, ARCADE_INPUT_DRAG, s.x / 256 > 210 ? 90 : 330));
const under = (s: RallyState, t: number) => (t % 3 ? null : press(t, ARCADE_INPUT_DRAG, Math.max(40, Math.min(380, Math.round(s.x / 256)))));
/** Mid-play: a gold ball called on the wall and the blue one on its way. */
const mid = played("rally", "easy", (seed, level) => ({ events: run(seed, level), at: 1300 }));

export default {
  easy: { level: "easy", play: mid },
  expert: { level: "expert", play: played("rally", "expert", (seed, level) => ({ events: run(seed, level), at: 1300 })) },
  win: { audit: kept(run) },
  "loss-drain": { audit: kept((seed) => playedOut(game, seed, run(seed), 1400, away).events) },
  "loss-clock": { audit: kept((seed) => playedOut(game, seed, run(seed), 1000, under).events) },
} satisfies Recipes;
