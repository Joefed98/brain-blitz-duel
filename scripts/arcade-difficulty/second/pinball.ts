/**
 * Pinball's second pair of hands (2 Jan 2027): the skill-band player (arcade-skill-bands/bots/pinball.ts), which sees the table a
 * moment late, plans one flip at a time from where the ball is heading, and starts again when a bumper turns it. It is told only
 * what the screen tells a person: how many of the 200 a shot would add, in place of the old table's points it was written for.
 */
import type { PinState } from "../../../src/lib/arcade/pinball";
import { bot } from "../../arcade-skill-bands/bots/pinball";
import { gameOf, play, stampOf } from "../bands";
import { personFor, type Player } from "../lib";

export const player: Player = (p, strength) => {
  const real = gameOf(p);
  const seen = (s: PinState): PinState => ({ ...s, points: 100 * real.score(s) });
  const game = { ...real, init: (seed: number) => seen(real.init(seed)), step: (s: PinState, e: never) => seen(real.step(s, e)) };
  return play(p, bot({ game, seed: p.seed, rev: stampOf(p), human: personFor("pinball2", p.seed, strength), fixes: true }));
};
