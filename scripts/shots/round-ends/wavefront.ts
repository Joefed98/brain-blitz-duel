/** Wavefront's pictures by real play: the 200 proof's run, then the ship left under fire, or flown clear of the fleet and hardly shooting. */
import { ARCADE_INPUT_DRAG, type ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { wavefrontGameFor, type WavState } from "../../../src/lib/arcade/wavefront";
import { WAV_REV_FLEET } from "../../../src/lib/arcade/wavefrontFleet";
import { decodeWavefrontRun } from "../../../src/lib/duel/wavefront";
import type { Level } from "../../../src/lib/levels/levels";
import { readWins } from "../../wavefront19-deal";
import { played, rawOf } from "./liveDeal";
import { kept, playedOut, press } from "./play";
import type { Recipes } from "./recipe";

const wins = readWins();
const run = (seed: number, level: Level = "normal") => [...decodeWavefrontRun(rawOf(wins, level, seed))!.events];
const game = wavefrontGameFor(WAV_REV_FLEET, "normal");
/** Three looks a second, 80 ticks ahead: the place that keeps every life and scores least. */
const careful = () => {
  let x = 195;
  return (s: WavState, t: number): ArcadeInputEvent | null => {
    if (t % 20) return null;
    let best = -Infinity, to = x;
    for (let a = 24; a <= 366; a += 38) {
      let q = game.step(s, press(t, ARCADE_INPUT_DRAG, a));
      for (let k = 0; k < 80 && !game.isOver(q); k++) q = game.step(q, null);
      const worth = (q.lives - s.lives) * 1000 + (q.fleet!.breached ? 500 : 0) - (game.score(q) - game.score(s)) * 10 - Math.abs(a - x) / 400;
      if (worth > best) (best = worth), (to = a);
    }
    x = to;
    return press(t, ARCADE_INPUT_DRAG, x);
  };
};
/** From the fourth wave, as the signed picture has it, or the first way of the few that ends as asked. */
const ends = (cause: "line" | "clock") => (seed: number) => {
  for (const until of cause === "line" ? [1900, 1300, 700, 60] : [1900, 1300, 700]) {
    const { events, state } = playedOut(game, seed, run(seed), until, careful());
    if (state.lives > 0 && !state.bossKilled && Boolean(state.fleet!.breached) === (cause === "line")) return events;
  }
  return null;
};
const wave4 = (seed: number, level: Level) => {
  const events = run(seed, level);
  const g = wavefrontGameFor(WAV_REV_FLEET, level);
  const log = new Map(events.map((e) => [e.t, e]));
  let s = g.init(seed);
  while (!g.isOver(s) && !(s.fleet!.stage === 4 && s.tick > s.fleet!.from + 110)) s = g.step(s, log.get(s.tick + 1) ?? null);
  return { events, at: s.tick };
};

export default {
  easy: { level: "easy", play: played("wavefront", "easy", wave4) },
  expert: { level: "expert", play: played("wavefront", "expert", wave4) },
  win: { audit: kept(run) },
  "loss-clock": { audit: kept(ends("clock")) },
  "loss-line": { audit: kept(ends("line")) },
  "loss-ship": { audit: kept((seed) => playedOut(game, seed, run(seed), 1800, (_, t) => (t % 30 ? null : press(t, ARCADE_INPUT_DRAG, 195))).events) },
} satisfies Recipes;
