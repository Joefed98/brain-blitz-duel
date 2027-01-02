/** Coral Pop's ends by real play: the deal's own proved run for the win, its first shots for the clock, wasted shots for the rope. */
import { bubbleShotsGame, BUB_INPUT_SHOT } from "../../../src/lib/arcade/bubble";
import { decodeInputEvents } from "../../../src/lib/arcade/engine";
import { SHOTS_BANK } from "../../coral-shots-deal";
import type { AuditInput } from "../driver";
import type { Recipes } from "./recipe";

const plan = (seed: number, share: number): AuditInput => {
  const all = decodeInputEvents(SHOTS_BANK.solve(seed, "normal") ?? "");
  return { events: all.slice(0, Math.ceil(all.length * share)).map((e) => ({ ...e, d: e.d ?? 0 })) };
};
/** The same shot over and over, until the reef reaches the rope. */
const wasted = (seed: number): AuditInput => {
  const game = bubbleShotsGame("normal");
  const events: NonNullable<AuditInput["events"]> = [];
  for (let s = game.init(seed); !game.isOver(s); ) {
    const e = !s.flightColour && !s.busy && s.tick % 60 === 59 ? { t: s.tick + 1, k: BUB_INPUT_SHOT, a: 0, b: -900, c: 0, d: 0 } : null;
    if (e) events.push(e);
    s = game.step(s, e);
  }
  return { events };
};
const recipes: Recipes = {
  win: { audit: (p) => plan(Number(p.seed), 1) },
  "loss-clock": { audit: (p) => plan(Number(p.seed), 0.35) },
  "loss-line": { audit: (p) => wasted(Number(p.seed)) },
};
export default recipes;
