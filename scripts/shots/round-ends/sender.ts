/**
 * Return to Sender beside its pictures, by real play on senderRev 3: mid-play and the win are the dealt seed's own winning run;
 * for the lost city that run stops part way and nobody defends it. The clock loss is the first middling player whose city still
 * stands when the time runs out with ships left.
 */
import { senderLevelOf, senderVolleyGameFor } from "../../../src/lib/arcade/sender";
import { volleyInit, type VolleyState } from "../../../src/lib/arcade/senderVolley";
import { Human } from "../../arcade-skill-bands/human";
import { VOLLEY_HANDS, volleyPlayFrom } from "../../sender-volley-bots";
import { volleyWin } from "../../sender-volley-runs";
import { type Deal, endOf } from "./arcadeLog";
import { mid } from "./play";
import type { Recipes } from "./recipe";

const run = (d: Deal) => volleyWin(d.seed, senderLevelOf(d.level as never)).events;
const letGo = (d: Deal) => {
  const events = run(d).filter((e) => e.t < 900);
  return [...events, { t: 900, k: 2, a: 0, b: 0, c: 0, d: 0 }];
};

const outOfTime = (d: Deal) => {
  const level = senderLevelOf(d.level as never);
  for (let n = 1; n <= 60; n++) {
    const played = volleyPlayFrom(volleyInit(d.seed, level), VOLLEY_HANDS.weak, new Human("sender", n, "weak"), 0.4);
    if (played.state.ended === 3) return played.events;
  }
  throw new Error(`sender: no middling run of deal ${d.seed} ends on the clock`);
};

/** The signed moment: a well open with missiles swinging round it, and ships still firing. */
const swinging = (lv: "easy" | "expert", wave: number, held: number) =>
  mid<VolleyState>(
    () => senderVolleyGameFor(lv),
    (seed) => run({ seed, level: lv }),
    (s) => s.wave >= wave && s.ships.length >= 2 && !!s.well && !s.well.off && s.held.length >= held && s.held.every((m) => m.swept > 3_000_000),
  );

const recipes: Recipes = { easy: { level: "easy", play: swinging("easy", 2, 2) }, expert: { level: "expert", play: swinging("expert", 3, 3) }, win: endOf(run), "loss-city": endOf(letGo), "loss-clock": endOf(outOfTime) };
export default recipes;
