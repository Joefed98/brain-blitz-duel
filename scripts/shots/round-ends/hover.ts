/** Hover's pictures by real play: the 200 proof's race, and the same race with the taps stopped short of the line. */
import { hoverRaceGameFor, HR_POP_RIGHT, HR_RISE, HR_WORLD_W, type HoverRaceState } from "../../../src/lib/arcade/hoverRace";
import { hoverRaceOracleRun } from "../../hoverRace-oracle";
import { kept, mid, playedOut, stoppedAt } from "./play";
import type { Recipes } from "./recipe";

const game = hoverRaceGameFor("normal");
const race = (seed: number) => hoverRaceOracleRun(seed, "normal")?.events ?? null;
/** No current in sight, as in the picture. */
const clear = (s: HoverRaceState) => !s.course.currents.some((c) => c.x < s.distance + HR_WORLD_W && c.x + c.w > s.distance - HR_WORLD_W / 2);
/** The signed moment: just through a rising gate the right way, in a run of them, with the next gates in sight. */
const passed = (level: "easy" | "expert") =>
  mid<HoverRaceState>(
    () => hoverRaceGameFor(level),
    (seed) => hoverRaceOracleRun(seed, level)?.events ?? null,
    (s) => s.pop === HR_POP_RIGHT && s.tick === s.popAt + 4 && s.next > 8 && s.charge > 1 && s.course.items[s.next - 1]?.ask === HR_RISE && clear(s),
  );

export default {
  easy: { level: "easy", play: passed("easy") },
  expert: { level: "expert", play: passed("expert") },
  win: { audit: kept(race) },
  "loss-clock": { audit: kept((seed) => {
      const events = race(seed) ?? [];
      return stoppedAt(2600, 120, (until) => playedOut(game, seed, events, until), (s) => s.ended !== 1);
    }) },
} satisfies Recipes;
