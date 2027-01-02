/** Stampede by real play, as the input log: the perfect squad (the win), one that never splits (short at a wall), and mid-road. */
import { ST_GATE, STAMPEDE_REV_DEALT, stampedeGameFor, stRoad, type StState } from "../../../src/lib/arcade/stampede";
import { stampedeProof } from "../../stampede-players";
import { kept, mid, playedOut, press, stoppedAt } from "./play";
import type { Recipes } from "./recipe";

const best = (level: "easy" | "normal" | "expert") => (seed: number) => stampedeProof(seed, level, STAMPEDE_REV_DEALT);
const game = stampedeGameFor("normal", STAMPEDE_REV_DEALT);
/** The signed moment: a wide squad a stride short of a gate with a limit, some of them each side of the line. */
const atGates = (level: "easy" | "expert") =>
  mid<StState>(() => stampedeGameFor(level, STAMPEDE_REV_DEALT), best(level), (s) => {
    const row = stRoad(s.seed, s.level).rows[s.ri];
    return s.passed >= 6 && s.n >= 30 && !s.climb && row?.t === ST_GATE && row.gates!.some((g) => g.cap) && row.z - s.z < 256 * 170;
  });

export default {
  easy: { level: "easy", play: atGates("easy") },
  expert: { level: "expert", play: atGates("expert") },
  win: { audit: kept(best("normal")) },
  // Splits well up to the second stretch, then holds the thumb down in the middle and falls short of a wall.
  "loss-crash": {
    audit: kept((seed) => stoppedAt(2600, 60, (until) => playedOut(game, seed, best("normal")(seed), until, (_, t) => (t === until + 1 ? press(t, 1, 0, 1) : null)), (s) => s.ended === 2)),
  },
} satisfies Recipes;
