/** Meteor's pictures by real play: the 200 proof's run, and the same run let go of at a moment that ends in each loss. */
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { SNAKE_INPUT_TURN, type SnakeState } from "../../../src/lib/arcade/snake";
import { meteorRushFor, meteorRushScore, type SnakeRushState } from "../../../src/lib/arcade/meteorRush";
import { readRushWitnesses } from "../../meteor-rush-deal";
import { rushProof } from "../../meteor-rush-oracle";
import type { Level } from "../../../src/lib/levels/levels";
import { kept, mid, playedOut, press } from "./play";
import type { Recipes } from "./recipe";

const game = meteorRushFor("normal");
/** The dealt seed's stored proof, or a fresh one for a seed the pictures bring themselves. */
const proved = (level: Level, seed: number) => readRushWitnesses().witnesses.find((w) => w.level === level && w.seed === seed)?.events ?? rushProof(level, seed)?.events ?? null;
const proofs = new Map<number, readonly ArcadeInputEvent[]>();
const proof = (seed: number) => {
  if (!proofs.has(seed)) proofs.set(seed, proved("normal", seed) ?? []);
  return proofs.get(seed)!;
};
const endOf = (s: SnakeState) => (!s.dead ? "clock" : s.rockHit ? "rock" : "tail");

/** The first way of letting go (straight on, or round and round) that ends by `cause` with a score `fits` takes. */
export function lost(seed: number, cause: string, fits: (score: number) => boolean): ArcadeInputEvent[] | null {
  const log = proof(seed);
  const ways = [0, 40, 60, 90, 140, 220];
  for (let until = cause === "clock" ? 900 : 2700; until > 200; until -= 60)
    for (const every of ways) {
      const run = playedOut(game, seed, log, until, (s, t) => (every && t % every === 0 ? press(t, SNAKE_INPUT_TURN, (s.dir + 1) % 4) : null));
      if (endOf(run.state) === cause && fits(meteorRushScore(run.state))) return run.events;
    }
  return null;
}
/** The moment: a gold star just taken in a skim's burst, some way into the run. */
const rushed = (level: "easy" | "expert") =>
  mid<SnakeState>(
    () => meteorRushFor(level),
    (seed) => proved(level, seed),
    (state) => {
      const s = state as SnakeRushState;
      const mark = s.ru.mark;
      return mark?.kind === "gold" && s.ru.burst > 0 && s.tick > 600 && s.tick === mark.tick + 6;
    },
  );

export default {
  easy: { level: "easy", play: rushed("easy") },
  expert: { level: "expert", play: rushed("expert") },
  win: { audit: kept(proof) },
  "loss-clock": { audit: kept((seed) => lost(seed, "clock", (n) => n < 150)) },
  "loss-rock": { audit: kept((seed) => lost(seed, "rock", (n) => n < 150)) },
  "loss-tail": { audit: kept((seed) => lost(seed, "tail", (n) => n < 150)) },
} satisfies Recipes;
