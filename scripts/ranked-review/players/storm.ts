import { STORM_INPUT_TARGET, STORM_REV_THREE } from "../../../src/lib/arcade/storm";
import { Human, type SkillLevel } from "../../arcade-skill-bands/human";
import { stormBotEvents } from "../../storm-bots";
import { arcade, fromEvents, type Players, type Who } from "../lib";

const who = (skill: SkillLevel, opt: { cells?: boolean } = {}): Who => (puzzle, rng, level) => {
  const r = stormBotEvents(puzzle.seed, level, skill, new Human("storm", rng.below(1e9), skill), opt, STORM_REV_THREE), s = r.state;
  return { ...fromEvents(puzzle, r.events), facts: { hits: s.hits, gold: s.cells, secondsLasted: (s.lived ?? []).reduce((a, b) => a + b, 0) / 60, stormsOutlasted: (s.lived ?? []).filter((v) => v >= 1799).length } };
};
const to = (t: number, x: number, y: number) => ({ t, k: STORM_INPUT_TARGET, a: x, b: y, c: 0, d: 0 });
export default {
  beginner: who("weak"), good: who("good"), master: who("near"),
  rules: {
    "stay where you start": arcade(() => (t) => (t === 5 ? to(t, 195, 540) : null)),
    "sit in the bottom corner": arcade(() => (t) => (t === 5 ? to(t, 20, 760) : null)),
    "go round and round the middle": arcade(() => (t) => (t % 6 === 0 ? to(t, Math.round(195 + 110 * Math.cos(t / 28)), Math.round(440 + 150 * Math.sin(t / 28))) : null)),
    "good player who never goes for gold": who("good", { cells: false }),
  },
  about: "The repo's own Storm computer player on the dealt storm: it sees a strike only once its warning shows and it has reacted, plans a short way ahead and its finger lands with error and lag. Beginner 0.38 s, 0.19 s finger lag, looks 0.4 s ahead; good 0.23 s, 0.1 s, 0.6 s; master 0.16 s, 0.055 s, 0.8 s.",
} satisfies Players;
