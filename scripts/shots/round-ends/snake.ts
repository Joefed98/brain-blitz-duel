/** Meteor's pictures by real play: the 200 proof's run, and the same run let go of at a moment that ends in each loss. */
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { SNAKE_INPUT_TURN, type SnakeState } from "../../../src/lib/arcade/snake";
import { snakeLoopsFor, snakeLoopsScore, type SnakeLoopsState } from "../../../src/lib/arcade/snakeLoops";
import { loopsProof } from "../../meteor-loops-oracle";
import { kept, mid, playedOut, press } from "./play";
import type { Recipes } from "./recipe";

const game = snakeLoopsFor("normal");
const proofs = new Map<number, readonly ArcadeInputEvent[]>();
const proof = (seed: number) => {
  if (!proofs.has(seed)) proofs.set(seed, loopsProof("normal", seed)?.events ?? []);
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
      if (endOf(run.state) === cause && fits(snakeLoopsScore(run.state))) return run.events;
    }
  return null;
}
/** The signed moment: a loop just closed round a gold star, some way into the run. */
const looped = (level: "easy" | "expert") =>
  mid<SnakeState>(
    () => snakeLoopsFor(level),
    (seed) => loopsProof(level, seed)?.events ?? null,
    (state) => {
      const s = state as SnakeLoopsState;
      const mark = s.lp.mark;
      return mark?.kind === "capture" && mark.golds.length > 0 && s.tick > 600 && s.tick === mark.tick + 10;
    },
  );

export default {
  easy: { level: "easy", play: looped("easy") },
  expert: { level: "expert", play: looped("expert") },
  win: { audit: kept(proof) },
  "loss-clock": { audit: kept((seed) => lost(seed, "clock", (n) => n < 150)) },
  "loss-rock": { audit: kept((seed) => lost(seed, "rock", (n) => n < 150)) },
  "loss-tail": { audit: kept((seed) => lost(seed, "tail", (n) => n < 150)) },
} satisfies Recipes;
