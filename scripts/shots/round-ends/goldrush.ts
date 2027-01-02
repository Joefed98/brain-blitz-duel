/** Gold Rush's pictures by real play: the 200 proof's mine, and the same dig stopped with a load still aboard. */
import { ARCADE_INPUT_BUTTON } from "../../../src/lib/arcade/engine";
import { goldrush2GameFor, GOLDRUSH_REV_SIZE, gr2IsGem, GR2_COLS, GR2_GEM, gr4Body, GR4_CELL, GR4_FIND_HALF, gr4Touches, type Goldrush2State } from "../../../src/lib/arcade/goldrush2";
import { goldrushDigger } from "../../../src/lib/arcade/goldrushDeep.renderer";
import { goldrush2OracleRun } from "../../goldrush2-oracle";
import { kept, mid, playedOut, press, stoppedAt } from "./play";
import type { Recipes } from "./recipe";

const mine = (seed: number) => goldrush2OracleRun(seed, "normal", GOLDRUSH_REV_SIZE).events;
const game = goldrush2GameFor("normal", GOLDRUSH_REV_SIZE);
/** The signed moment: a load aboard, driving sideways off the shaft with the drill in a find. */
const digging = (level: "easy" | "expert") =>
  mid<Goldrush2State>(
    () => goldrush2GameFor(level, GOLDRUSH_REV_SIZE),
    (seed) => goldrush2OracleRun(seed, level, GOLDRUSH_REV_SIZE).events,
    (s) => {
      const p = goldrushDigger(s);
      if (!p.digging || !p.dx || s.load < 20) return false;
      // The drill's tip at the find in its way, a dot or two short of it.
      const body = gr4Body(s);
      return [1, 2, 3].some((n) => {
        const c = s.at + n * p.dx;
        const cell = s.grid[c]!;
        if (Math.floor(c / GR2_COLS) !== Math.floor(s.at / GR2_COLS) || !gr2IsGem(cell)) return false;
        const [hx, hy] = GR4_FIND_HALF[cell - GR2_GEM]!;
        return gr4Touches(body, (c % GR2_COLS) * GR4_CELL + 11, body.y, hx, hy, -3);
      });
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
