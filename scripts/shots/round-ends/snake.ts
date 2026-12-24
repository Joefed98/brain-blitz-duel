/** Meteor's pictures by real play: the 200 proof's run, and the same run let go of at a moment that ends in each loss. */
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { SNAKE_INPUT_TURN, type SnakeState } from "../../../src/lib/arcade/snake";
import { snakeLoopsFor, snakeLoopsScore } from "../../../src/lib/arcade/snakeLoops";
import { loopsProof } from "../../meteor-loops-oracle";
import { kept, playedOut, press } from "./play";
import type { DriverCtx } from "../driver";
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
const turns = (keys: number) => async ({ page, wait }: DriverCtx) => {
  for (const key of ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "ArrowRight", "ArrowUp"].slice(0, keys)) {
    await page.keyboard.press(key);
    await wait(900);
  }
};

export default {
  easy: { level: "easy", play: turns(6) },
  // One turn: every picture is a fresh expert deal, and one left to six keys can crash before it is taken.
  expert: { level: "expert", play: turns(1) },
  win: { audit: kept(proof) },
  "loss-clock": { audit: kept((seed) => lost(seed, "clock", (n) => n < 150)) },
  "loss-rock": { audit: kept((seed) => lost(seed, "rock", (n) => n < 150)) },
  "loss-tail": { audit: kept((seed) => lost(seed, "tail", (n) => n < 150)) },
} satisfies Recipes;
