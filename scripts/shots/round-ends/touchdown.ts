/** Touchdown's pictures by real play: the 200 proof's five pads, then its first four with the last one hovered or dropped. */
import { ARCADE_INPUT_BUTTON } from "../../../src/lib/arcade/engine";
import { TD_SLIDER_LEVEL, touchdownGameFor, TOUCHDOWN_REV2, type TouchdownState } from "../../../src/lib/arcade/touchdown";
import { touchdown2OracleRun } from "../../touchdown2-oracle";
import { kept, playedOut, press } from "./play";
import type { DriverCtx } from "../driver";
import type { Recipes } from "./recipe";

const game = touchdownGameFor("normal", TOUCHDOWN_REV2);
const pads = (seed: number) => touchdown2OracleRun(seed, "normal").events;
const last = (s: TouchdownState) => s.pad === 4 && s.phase === 0 && s.tick - s.padStart > 60;
/** Level and burning, off the ground whenever it comes down: the tank runs dry over the pad. */
const hover = (s: TouchdownState, t: number) => {
  const b = s.phase === 0 ? 1 : 0;
  return b !== s.thrust || s.slider !== TD_SLIDER_LEVEL ? press(t, ARCADE_INPUT_BUTTON, TD_SLIDER_LEVEL, b) : null;
};
/** Hands off until the approach left is `short` ticks from the clock, then level and in short burns: time runs out in the air. */
const waited = (short: number) => (s: TouchdownState, t: number) => {
  const b = s.phase === 0 && game.runTicks! - t < short && s.vy > 0 ? 1 : 0;
  return b !== s.thrust || s.slider !== TD_SLIDER_LEVEL ? press(t, ARCADE_INPUT_BUTTON, TD_SLIDER_LEVEL, b) : null;
};
const inTheAir = (seed: number) => {
  for (let short = 300; short > 60; short -= 20) {
    const run = playedOut(game, seed, pads(seed), last, waited(short));
    if (run.state.phase === 0 && run.state.pad === 4 && run.state.fuel > 0 && run.state.tick - run.state.padStart > 60) return run.events;
  }
  return null;
};
const burns = (times: number) => async ({ page, wait }: DriverCtx) => {
  for (let i = 0; i < times; i++) {
    await page.keyboard.down("ArrowUp");
    await wait(420);
    await page.keyboard.up("ArrowUp");
    await wait(380);
  }
};

export default {
  easy: { level: "easy", play: burns(4) },
  // One burn: every picture is a fresh expert deal, and one left to four can end on a tower before it is taken.
  expert: { level: "expert", play: burns(1) },
  win: { audit: kept(pads) },
  "loss-clock": { audit: kept(inTheAir) },
  "loss-fuel": { audit: kept((seed) => playedOut(game, seed, pads(seed), last, hover).events) },
} satisfies Recipes;
