import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { SVR_RUN_TICKS } from "../../../src/lib/arcade/swerveRace";
import { svrCourse, svrRevOf } from "../../../src/lib/arcade/swerveRaceCourse";
import { raceAnswer } from "../../swerve-race/log";
import { ALL, fly, type Player } from "../../swerve-race/pilot";
import { PLAYERS } from "../../swerve-race/players";
import { arcade, type Players, type Who } from "../lib";

const who = (p: Player): Who => (puzzle, rng, level) => {
  const r = fly(puzzle.seed, level, p, 1 + rng.below(1e6), {}, puzzle.swerveRev), s = r.state;
  return { answer: raceAnswer(puzzle.seed, level, puzzle.best, r.events, puzzle.swerveRev), facts: { finished: s.done ? 1 : 0, seconds: (s.done || SVR_RUN_TICKS) / 60, way: (100 * s.far) / svrCourse(puzzle.seed, level, svrRevOf(puzzle.swerveRev)).len, hits: s.crashes, burns: s.burns, rolls: s.rolls, flips: s.flips, boosts: s.boosts } };
};
const held = (a: number, b: number, c: number) => arcade(() => (t) => (t === 30 ? ({ t, k: 1, a, b, c, d: 0 } as ArcadeInputEvent) : null));
/** Points straight at the way ahead with the engine on, and nothing else: no burn, roll, flip or boost, one plain aim. */
const plain: Player = { ...PLAYERS.beginner, slip: 0.05, lapse: 0, late: 3, width: 1, ahead: 24, commit: 12, k: { burn: false, roll: false, flip: false, boost: false } };
export default {
  beginner: who(PLAYERS.beginner), good: who(PLAYERS.good), master: who(PLAYERS.master),
  rules: { "engine on, just point at the next ring, no tricks": who(plain), "the good player who never burns": who({ ...PLAYERS.good, k: { ...ALL, burn: false } }), "engine held, no steering": held(0, 0, 1) },
  about: "The rebuild's own computer players through the real two-thumb controls. Beginner looks 0.8 s ahead, commits for 0.6 s, thumbs slip a quarter of the stick, never flips; good looks 1.6 s ahead and slips 5 in 100; master 1.8 s, 3 in 100, uses everything.",
} satisfies Players;
