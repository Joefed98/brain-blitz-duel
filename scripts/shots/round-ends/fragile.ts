/** Fragile's pictures by real play: the 200 proof's run, a hall that ran out of time and one that ran out of shields. */
import { fragileFull, fragileGameFor, FRAGILE_LEVELS, fragileRingX, type FragileState } from "../../../src/lib/arcade/fragile";
import { fragileOutcome } from "../../../src/lib/arcade/fragile.renderer";
import type { Level } from "../../../src/lib/levels/levels";
import { fragileOracle, fragilePlay, type FragilePlayer } from "../../fragile-player";
import { kept, mid, quietToTheEnd } from "./play";
import type { Recipes } from "./recipe";

/** The first run of these players on a normal deal that ends for this cause. */
const lost = (cause: "clock" | "broken", players: readonly FragilePlayer[]) =>
  kept((seed) => {
    for (const player of players)
      for (let salt = 1; salt <= 24; salt++) {
        const run = fragilePlay(seed, "normal", player, { salt, extra: 0 });
        const end = fragileOutcome(run.state);
        if (end.result === "loss" && end.cause === cause) return run.events;
      }
    return null;
  });
/** The signed moment: the hall's own number up at once with some already home, none about to land. */
const juggling = (level: Level) =>
  mid<FragileState>(
    () => fragileGameFor(level),
    (seed) => fragileOracle(seed, level)?.events ?? null,
    (s) => s.banked >= 4 && s.up.length >= FRAGILE_LEVELS[s.level].up && s.up.every((g) => g.y < 520 * 256 || g.vy < 0),
  );

/** The tile's moment: a gold globe on its way up to the ring, the middle of the hall, others in the air under it. */
const nearlyHome = mid<FragileState>(
  () => fragileGameFor("normal"),
  (seed) => fragileOracle(seed, "normal")?.events ?? null,
  (s) => {
    const ring = fragileRingX(s, s.tick) / 256;
    const gold = s.up.find((g) => g.f >= fragileFull(s) && g.y > 165 * 256 && g.y < 270 * 256 && Math.abs(g.x / 256 - ring) < 80);
    return !!gold && ring > 130 && ring < 260 && s.up.filter((g) => g !== gold && g.y > 200 * 256 && g.y < 400 * 256).length >= 2;
  },
);

/** Speed is a puzzle category, so the tool would jump the clock past the run's end: it is played out here. */
const toTheEnd = quietToTheEnd("fragile");

const ends = {
  easy: { level: "easy", play: juggling("easy") },
  expert: { level: "expert", play: juggling("expert") },
  win: { audit: kept((seed) => fragileOracle(seed, "normal")?.events ?? null), play: toTheEnd },
  "loss-clock": { audit: lost("clock", ["good", "beginner"]), play: toTheEnd },
  "loss-broken": { audit: lost("broken", ["beginner", "random"]), play: toTheEnd },
} satisfies Recipes;

export default { ...ends, tile: { play: nearlyHome } };
