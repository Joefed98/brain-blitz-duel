/**
 * Summit. A beginner and a good player are the skill-band ones: they take the longest run they can see, a few plays ahead for the good
 * one, and park when nothing plays. The master plans (summitPlanner.ts): the skill-band elite only takes the same runs faster, so it
 * scored no more than the good player on any stamp; a strong person weighs the run against the cards it opens, the one park and the
 * stock cards on show.
 */
import { TP_INPUT_PARK, TP_STOCK_PILE, summitSeen, type TpState } from "../../../src/lib/arcade/cards/tripeaks";
import { driveEvents } from "../../arcade-skill-bands/bot";
import { bot } from "../../arcade-skill-bands/bots/tripeaks";
import { bandPlayer, gameOf, play } from "../bands";
import { personFor, type Player } from "../lib";
import { summitPlan } from "../summitPlanner";

const band = bandPlayer("tripeaks", bot);
/** To take a new stock card in and plan again, and to play the next card of a plan (ms, before the strength's own pace). */
const PLAN_MS = 3000;
const NEXT_MS = 1000;

export const player: Player = (puzzle, strength, level) => {
  if (strength !== "master") return band(puzzle, strength, level);
  const game = gameOf(puzzle);
  const human = personFor("tripeaks", puzzle.seed, strength);
  let due = human.thinkTicks(PLAN_MS) + 60;
  const { events } = driveEvents<TpState>(game, (s, t) => {
    if (t < due) return null;
    const act = summitPlan(s, { width: 60, seen: summitSeen(s), run: 5 });
    due = t + human.moveTicks() + human.thinkTicks(!act || act.k === TP_INPUT_PARK || act.a === TP_STOCK_PILE ? PLAN_MS : NEXT_MS);
    return act ? { ...act, b: 0, c: 0, d: 0 } : null;
  }, game.init(puzzle.seed));
  return play(puzzle, { events });
};

export { summitNoSkill as noSkill } from "../summitTap";
/** A tapper's score hangs on the deal (60 to 141), so six deals say little: the bar's own twenty. */
export const noSkillDeals = 20;
