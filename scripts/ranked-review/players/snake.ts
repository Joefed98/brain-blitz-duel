/** Meteor snakeRev 19: the repo's own rush players (scripts/meteor-rush-bot.ts), with the review's reaction times for the better two. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { SNAKE_INPUT_TURN } from "../../../src/lib/arcade/snake";
import { BEGINNER, playRush, STEADY, STRONG, type RushPlayer } from "../../meteor-rush-bot";
import { arcade, fromEvents, type Players, type Who } from "../lib";

const rush = (who: RushPlayer): Who => (p, rng, level) => {
  const r = playRush(level, p.seed, who, 1 + rng.below(1e6)), s: any = r.state;
  return { ...fromEvents(p, r.events), facts: { ends: s.tick / 60, died: s.dead ? 1 : 0, stars: s.eaten, golds: s.goldsEaten ?? 0, laneSquares: r.laneSquares, burstSquares: r.burstSquares, tailCrashes: r.tailCrashes, rockCrashes: r.rockCrashes } };
};
const good: RushPlayer = { ...STEADY, react: 14, reactMore: 8 };
const master: RushPlayer = { ...STRONG, react: 10, reactMore: 4, gap: 9, late: 8, blind: 2, swerve: 990 };
export default {
  about: "Beginner: 0.57 to 0.9 s to take in a new star, a turn in six late, no lanes, wormholes or skims. Good: 0.23 to 0.37 s, a turn in 16 late, uses lanes and wormholes. Master: 0.17 to 0.23 s, a turn in 120 late, skims rocks on purpose and weighs up each gold star.",
  beginner: rush(BEGINNER),
  good: rush(good),
  master: rush(master),
  rules: {
    "good hands, straight to the star, no lanes, wormholes or skims": rush({ ...good, lanes: false, warps: false }),
    "master's hands, but never skims on purpose": rush({ ...master, skims: false }),
    "round and round in a square": arcade(() => (t, s: any) => (t % 45 === 0 ? { t, k: SNAKE_INPUT_TURN, a: (s.dir + 1) % 4, b: 0, c: 0, d: 0 } : null)),
  },
} satisfies Players;
