/**
 * Past Lives beside its pictures, by real play: mid-play and the win are the oracle's own run on the deal the page was given;
 * the loss is a careless simulated player's run that uses up its shields.
 */
import { PAST_REV, pastGameFor, pastGhostAt, pastLevelOf, type PastState } from "../../../src/lib/arcade/pastlives";
import { Human } from "../../arcade-skill-bands/human";
import { pastBotEvents } from "../../pastlives-bots";
import { pastOracleEvents } from "../../pastlives-oracle";
import { type Deal, endOf } from "./arcadeLog";
import { mid, playedOut, stoppedAt } from "./play";
import type { Recipes } from "./recipe";

const level = (d: Deal) => pastLevelOf(d.level as never);
const run = (d: Deal) => pastOracleEvents(d.seed, level(d), 6, PAST_REV).events;
const careless = (d: Deal) => {
  for (let n = 1; n < 200; n++) {
    const r = pastBotEvents(d.seed, level(d), "weak", new Human("pastlives", n, "weak"), PAST_REV);
    if (r.state.ended === 2 && r.state.life >= 6) return r.events;
  }
  throw new Error("no careless run ends on its shields");
};

/** The proof's run stopped part way, somewhere no old self finds him four times: the clock beats him. */
const stands = (d: Deal) => {
  const events = run(d);
  const game = pastGameFor(level(d), PAST_REV);
  const got = stoppedAt(2300, 20, (until) => playedOut(game, d.seed, events, until), (s) => s.ended === 3 && s.life >= 6);
  if (!got) throw new Error("no such run");
  return got;
};
/** The signed moment: past the middle of the run, his old selves all out and about, a cell or two of this life lit. */
const among = (lv: "easy" | "expert", life: number, close: number) =>
  mid<PastState>(
    () => pastGameFor(lv, PAST_REV),
    (seed) => pastOracleEvents(seed, lv, 6, PAST_REV).events,
    (s) => {
      if (s.life < life || s.lt < 70 || !s.got) return false;
      const near = s.ghosts.map((g) => pastGhostAt(g, s.lt, lv === "expert")).filter((p) => p && Math.hypot(p.x - s.x, p.y - s.y) < 100 * 256);
      return near.length >= close;
    },
  );

const recipes: Recipes = { easy: { level: "easy", play: among("easy", 6, 1) }, expert: { level: "expert", play: among("expert", 10, 2) }, win: endOf(run), "loss-touched": endOf(careless), "loss-clock": endOf(stands) };
export default recipes;
