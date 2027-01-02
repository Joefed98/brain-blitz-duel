/** Hover's pictures by real play: the 200 proof's race, and the same race with the thumbs lifted short of the line. */
import { HK_POP_SKIP, HOVER_REV_LEVELS, hoverSkimGameFor, type HoverSkimState } from "../../../src/lib/arcade/hoverSkim";
import type { Level } from "../../../src/lib/levels/levels";
import { hoverSkimBestRun, hoverSkimProofs } from "../../hoverSkim-proof";
import { kept, mid, playedOut, stoppedAt } from "./play";
import type { Recipes } from "./recipe";

const bestOf = (level: Level, seed: number) => hoverSkimProofs(HOVER_REV_LEVELS)[level].find((p) => p.seed === seed)?.best ?? 60;
const race = (seed: number, level: Level = "normal") => hoverSkimBestRun(seed, level, bestOf(level, seed), HOVER_REV_LEVELS).events;
/** The signed moment: just thrown off a lit ledge, right way up, the third or later of a chain. */
const skipped = (level: "easy" | "expert") =>
  mid<HoverSkimState>(
    (seed) => hoverSkimGameFor(level, bestOf(level, seed), HOVER_REV_LEVELS),
    (seed) => race(seed, level),
    (s) => s.pop === HK_POP_SKIP && s.popSide === 1 && s.tick === s.popAt + 4 && s.chain >= 3,
  );

export default {
  easy: { level: "easy", play: skipped("easy") },
  expert: { level: "expert", play: skipped("expert") },
  win: { audit: kept((seed) => race(seed)) },
  "loss-clock": { audit: kept((seed) => stoppedAt(2600, 120, (until) => playedOut(hoverSkimGameFor("normal", bestOf("normal", seed), HOVER_REV_LEVELS), seed, race(seed), until), (s) => s.ended !== 1)) },
} satisfies Recipes;
