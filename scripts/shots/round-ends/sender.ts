/**
 * Return to Sender beside its pictures, by real play: mid-play and the win are the oracle's own run on the deal the page was given;
 * for the lost city that run stops part way and nobody defends it. The clock loss is the first middling player whose city still
 * stands when the time runs out with ships left.
 */
import { SENDER_REV, senderGameFor, senderLevelOf, type SenderState } from "../../../src/lib/arcade/sender";
import { decodeSenderRun } from "../../../src/lib/duel/sender";
import { Human } from "../../arcade-skill-bands/human";
import { senderBotEvents } from "../../sender-bots";
import { senderOracleRun } from "../../sender-oracle";
import { type Deal, endOf } from "./arcadeLog";
import { mid } from "./play";
import type { Recipes } from "./recipe";

const run = (d: Deal) => decodeSenderRun(senderOracleRun(d.seed, senderLevelOf(d.level as never), 3, 260, SENDER_REV).answer).events;
const letGo = (d: Deal) => {
  const events = run(d).filter((e) => e.t < 900);
  return [...events, { t: 900, k: 2, a: 0, b: 0, c: 0, d: 0 }];
};

const outOfTime = (d: Deal) => {
  const level = senderLevelOf(d.level as never);
  for (let n = 1; n <= 60; n++) {
    const played = senderBotEvents(d.seed, level, "average", new Human("sender", n, "average"), SENDER_REV);
    if (played.state.ended === 3) return played.events;
  }
  throw new Error(`sender: no middling run of deal ${d.seed} ends on the clock`);
};

/** The signed moment: a well open with missiles swinging round it, and ships still firing. */
const swinging = (lv: "easy" | "expert", wave: number, held: number) =>
  mid<SenderState>(
    () => senderGameFor(lv, SENDER_REV),
    (seed) => run({ seed, level: lv }),
    (s) => s.wave >= wave && s.ships.length >= 2 && !!s.well && s.well.t > 26 && s.missiles.filter((m) => m.caught).length >= held && s.missiles.length > held,
  );

const recipes: Recipes = { easy: { level: "easy", play: swinging("easy", 2, 1) }, expert: { level: "expert", play: swinging("expert", 3, 1) }, win: endOf(run), "loss-city": endOf(letGo), "loss-clock": endOf(outOfTime) };
export default recipes;
