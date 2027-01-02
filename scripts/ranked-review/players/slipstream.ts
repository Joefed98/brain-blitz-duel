/** Slipstream (slipstreamRev 3): the repo's riders at three strengths, and riders with one rule. */
import { popcount, SS_INPUT_RIDE, type SlipstreamState } from "../../../src/lib/arcade/slipstream";
import { Human, type SkillLevel } from "../../arcade-skill-bands/human";
import { slipstreamBotEvents } from "../../slipstream-bots";
import { eventsOf, fromEvents, type Level, type Players, type Who } from "../lib";
import { endOf, live } from "../sports-kit";

const facts = (s: SlipstreamState) => ({ finished: s.ended === 1 ? 1 : 0, beaten: popcount(s.beaten), seconds: Math.round(s.tick / 60) });
const rider = (skill: SkillLevel): Who => (puzzle, rng, level: Level) => {
  const { events } = slipstreamBotEvents(puzzle.seed, level, skill, new Human("slipstream", rng.int(1, 1e6), skill), puzzle.slipstreamRev);
  const run = fromEvents(puzzle, events);
  return { ...run, facts: facts(endOf(puzzle, eventsOf(run.answer).events)) };
};
/** Holds Sprint whenever `when` says so; nothing else, ever. */
export const hold = (when: (s: SlipstreamState, t: number) => boolean) => live(() => {
  let on = 0;
  return (t, s: SlipstreamState) => {
    const want = when(s, t) ? 1 : 0;
    if (want === on) return null;
    on = want;
    return { t, k: SS_INPUT_RIDE, a: want, b: 0, c: 0, d: 0 };
  };
}, facts);
export default {
  beginner: rider("weak"),
  good: rider("good"),
  master: rider("elite"),
  rules: {
    "touch the screen once, then put the phone down": hold((_s, t) => t >= 60 && t < 66),
    "hold Sprint the whole race": hold(() => true),
    "sit in the line, then hold Sprint for the last lap": hold((s) => s.pos >= 500 * 256),
  },
  about: "The repo's riders. Beginner: sits in the line, goes for home too early or too late, never climbs the banking or covers an attack. Good: moves up from lap two, dives and covers, 0.23 s. Master: 0.15 s, moves up from the start, dives from the top, times the last jump to 45 to 90 m.",
} satisfies Players;
