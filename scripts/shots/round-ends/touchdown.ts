/** Touchdown's pictures by real play: the 200 proof's five pads, then its first four with the last one waited out or missed. */
import { ARCADE_INPUT_BUTTON } from "../../../src/lib/arcade/engine";
import { TD_FP, TD_SLIDER_LEVEL, touchdownGameFor, touchdownPadSpan, TOUCHDOWN_REV2, type TouchdownState } from "../../../src/lib/arcade/touchdown";
import { touchdown2OracleRun } from "../../touchdown2-oracle";
import { kept, mid, playedOut, press } from "./play";
import type { Recipes } from "./recipe";

const game = touchdownGameFor("normal", TOUCHDOWN_REV2);
const pads = (seed: number) => touchdown2OracleRun(seed, "normal").events;
const last = (s: TouchdownState) => s.pad === 4 && s.phase === 0 && s.tick - s.padStart > 60;
/** Hovered `aside` px off the pad's middle until `left` of the tank is there, then let down on the last of it. */
const aground = (aside: number, left: number) => (s: TouchdownState, t: number) => {
  const pad = touchdownPadSpan(s.deal, s.tick - s.padStart);
  const x = ((pad.l + pad.r) / 2 + aside) * TD_FP;
  const goal = Math.max(-900, Math.min(900, (x - s.x) / 48));
  const most = s.y < 200 * TD_FP ? 50 : 22;
  const lean = Math.max(-most, Math.min(most, (goal - s.vx) / 24));
  const turn = s.ang < lean - 3 ? 1 : s.ang > lean + 3 ? -1 : 0;
  const sink = s.fuel <= left ? 1700 : -9999;
  const a = TD_SLIDER_LEVEL + turn * TD_SLIDER_LEVEL;
  const b = s.phase === 0 && s.vy > sink ? 1 : 0;
  return b !== s.thrust || a !== s.slider ? press(t, ARCADE_INPUT_BUTTON, a, b) : null;
};
/** The tank runs dry as the craft comes down whole beside the pad. */
const stranded = (seed: number) => {
  const flown = pads(seed);
  for (const aside of [150, -150, 170, -170, 130, -130, 190, -190, 110, -110, 210, -210])
    for (let left = 180; left < 480; left += 3) {
      const run = playedOut(game, seed, flown, last, aground(aside, left));
      if (run.state.why === 2 && run.state.phase === 2) return run.events;
    }
  // No soft end on this deal: burnt dry high up, it falls and breaks.
  return playedOut(game, seed, flown, last, aground(110, 0)).events;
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
/** The signed moment: two pads down, the third being flown, the engine burning and the craft leant into it. */
const flying = (level: "easy" | "expert") =>
  mid<TouchdownState>(
    () => touchdownGameFor(level, TOUCHDOWN_REV2),
    (seed) => touchdown2OracleRun(seed, level).events,
    (s) => s.pad >= 1 && s.phase === 0 && Boolean(s.burning) && Math.abs(s.ang) >= 12 && s.tick - s.padStart > 30 && s.y < 230 * TD_FP,
  );

export default {
  easy: { level: "easy", play: flying("easy") },
  expert: { level: "expert", play: flying("expert") },
  win: { audit: kept(pads) },
  "loss-clock": { audit: kept(inTheAir) },
  "loss-fuel": { audit: kept(stranded) },
} satisfies Recipes;
