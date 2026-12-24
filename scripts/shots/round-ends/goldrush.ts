/** Gold Rush's pictures by real play: the 200 proof's mine, and the same dig stopped with a load still aboard. */
import { ARCADE_INPUT_BUTTON } from "../../../src/lib/arcade/engine";
import { goldrush2GameFor, GOLDRUSH_REV_DEEP, type Goldrush2State } from "../../../src/lib/arcade/goldrush2";
import { goldrushDigger } from "../../../src/lib/arcade/goldrushDeep.renderer";
import { goldrush2OracleRun } from "../../goldrush2-oracle";
import { kept, mid, playedOut, press, stoppedAt } from "./play";
import type { Recipes } from "./recipe";

const mine = (seed: number) => goldrush2OracleRun(seed, "normal", GOLDRUSH_REV_DEEP).events;
const game = goldrush2GameFor("normal", GOLDRUSH_REV_DEEP);
/** The signed moment: a load aboard, driving sideways off the shaft with the drill in a find. */
const digging = (level: "easy" | "expert") =>
  mid<Goldrush2State>(
    () => goldrush2GameFor(level, GOLDRUSH_REV_DEEP),
    (seed) => goldrush2OracleRun(seed, level, GOLDRUSH_REV_DEEP).events,
    (s) => {
      const p = goldrushDigger(s);
      return p.digging && p.dx !== 0 && s.load >= 20 && p.p > 0.3 && p.p < 0.5 && s.pops.some((q) => q.k === 1 && q.c === s.at);
    },
  );

export default {
  easy: { level: "easy", play: digging("easy") },
  expert: { level: "expert", play: digging("expert") },
  win: { audit: kept(mine) },
  "loss-clock": {
    audit: kept((seed) => {
      const events = mine(seed);
      const stop = (until: number) => playedOut(game, seed, events, until, (_, t) => (t === until + 1 ? press(t, ARCADE_INPUT_BUTTON, 0) : null));
      return stoppedAt(3400, 60, stop, (s) => game.score(s) < 150 && s.load > 10);
    }),
  },
} satisfies Recipes;
