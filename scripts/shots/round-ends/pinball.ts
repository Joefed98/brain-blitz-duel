/** Pinball's pictures by real play: the 200 proof's run, then the same run with the flippers put down, or held up to cradle the ball. */
import { PIN_INPUT_FLIPPERS, PIN_INPUT_PLUNGER } from "../../../src/lib/arcade/pinball";
import { PIN_REV_PLUNGER, pinballGameForAny, type Pin4State } from "../../../src/lib/arcade/pinball4";
import type { ArcadeGame, ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { decodePinballRun } from "../../../src/lib/duel/pinball";
import type { Level } from "../../../src/lib/levels/levels";
import { readWins } from "../../pinball13-deal";
import { played, rawOf } from "./liveDeal";
import { kept, playedOut, press } from "./play";
import type { Recipes } from "./recipe";

const wins = readWins();
const run = (seed: number, level: Level = "normal") => [...decodePinballRun(rawOf(wins, level, seed))!.events] as ArcadeInputEvent[];
const game = pinballGameForAny(PIN_REV_PLUNGER, "normal") as unknown as ArcadeGame<Pin4State, ArcadeInputEvent | null>;
/** Each ball pulled up as it comes; the flippers then up for good, or up past the ball save and let go. */
const hands = (cradle: boolean) => (s: Pin4State, t: number) => {
  const pull = s.plunge!.pull;
  const held = cradle || (s.live && s.tick - s.launchTick < 330) ? 3 : 0;
  if (s.held !== held) return press(t, PIN_INPUT_FLIPPERS, held);
  return !s.live && s.charge > 20 ? { ...press(t, PIN_INPUT_PLUNGER, pull || 40, 1), c: pull ? 1 : 0 } : null;
};

export default {
  easy: { level: "easy", play: played("pinball", "easy", (seed, level) => ({ events: run(seed, level), at: 1500 })) },
  expert: { level: "expert", play: played("pinball", "expert", (seed, level) => ({ events: run(seed, level), at: 1500 })) },
  win: { audit: kept(run) },
  "loss-drain": { audit: kept((seed) => playedOut(game, seed, run(seed), 1500, hands(false)).events) },
  "loss-clock": { audit: kept((seed) => playedOut(game, seed, run(seed), 1500, hands(true)).events) },
} satisfies Recipes;
