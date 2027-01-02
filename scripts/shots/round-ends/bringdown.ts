/** Bring It Down's pictures by real play on the dealt revision (2): the 200 proof's run, a city left standing and one the clock beat. */
import { bringdownGameFor, type BringdownState } from "../../../src/lib/arcade/bringdown";
import { bringdownOutcome } from "../../../src/lib/arcade/bringdown.renderer";
import type { Level } from "../../../src/lib/levels/levels";
import { bringdownOracle, bringdownPlay, type BringdownPlayer } from "../../bringdown-player";
import { kept, mid, playedOut, quietToTheEnd } from "./play";
import type { Recipes } from "./recipe";

/** The first run of these players on a normal deal that ends for this cause. */
const lost = (cause: "clock" | "charges", players: readonly BringdownPlayer[]) =>
  kept((seed) => {
    for (const player of players)
      for (let salt = 1; salt <= 24; salt++) {
        const run = bringdownPlay(seed, "normal", player, salt, 0, 2, 2);
        const end = bringdownOutcome(run.state);
        if (end.result !== "loss" || end.cause !== cause) continue;
        if (cause === "clock" || run.state.towers.some((t) => t.st === 0)) return run.events;
      }
    return null;
  });
/** The signed moment: a chain part way through its block, a tower falling and the next one rocking. */
const falling = (level: Level) =>
  mid<BringdownState>(
    () => bringdownGameFor(level, 2),
    (seed) => bringdownOracle(seed, level, 2)?.events ?? null,
    (s, before) => s.block >= 1 && s.chain >= (level === "expert" ? 5 : 3) && s.towers.some((t) => t.st === 1) && before.chain === s.chain && s.towers.some((t) => t.st === 2),
  );
/** The proof's run let go half way: the clock takes the rest. */
const halfWay = kept((seed) => {
  const log = bringdownOracle(seed, "normal", 2)?.events ?? [];
  for (let until = 900; until > 0; until -= 60) {
    const run = playedOut(bringdownGameFor("normal", 2), seed, log, until);
    const end = bringdownOutcome(run.state);
    if (end.result === "loss" && end.cause === "clock") return run.events;
  }
  return null;
});

const toTheEnd = quietToTheEnd("bringdown");

export default {
  easy: { level: "easy", play: falling("easy") },
  expert: { level: "expert", play: falling("expert") },
  win: { audit: kept((seed) => bringdownOracle(seed, "normal", 2)?.events ?? null), play: toTheEnd },
  "loss-clock": { audit: halfWay, play: toTheEnd },
  "loss-charges": { audit: lost("charges", ["good", "beginner", "random"]), play: toTheEnd },
} satisfies Recipes;
