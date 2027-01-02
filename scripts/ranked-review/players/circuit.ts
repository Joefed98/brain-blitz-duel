import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { circuit3Run, PLAYERS, type Skill } from "../../circuit3-bots";
import { arcade, fromEvents, type Players, type Who } from "../lib";

const who = (skill: Skill): Who => (puzzle, _rng, level) => {
  const r = circuit3Run(skill, puzzle.seed, level), s = r.state;
  return { ...fromEvents(puzzle, r.events), facts: { charge: s.charge, loops: s.loops, loopTiles: s.loopTiles, golds: s.golds, lost: s.broken, burns: s.burns, seconds: s.tick / 60 } };
};
export default {
  beginner: who(PLAYERS.beginner), good: who(PLAYERS.good), master: who(PLAYERS.master),
  rules: {
    "good player who only keeps the wire going, no loops": who({ ...PLAYERS.good, loops: false }),
    "good player, smallest loops only": who({ ...PLAYERS.good, loopMax: 2 }),
    "master who never makes a loop": who({ ...PLAYERS.master, loops: false }),
    "good player who never holds Overdrive": who({ ...PLAYERS.good, od: false }),
    "touch nothing": arcade(() => () => null as ArcadeInputEvent | null),
  },
  about: "The rebuild's own Circuit Duel computer players: each looks ahead along the wire, turns tiles one tap at a time and slips. Beginner 26 ticks a tap, sees 3 tiles ahead, misses a third of the loops it could make; good 15 ticks, 6 tiles; master 9 ticks, 9 tiles, sizes its loops.",
} satisfies Players;
