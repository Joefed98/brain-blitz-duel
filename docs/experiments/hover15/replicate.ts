// Repeat the previous profile experiment against the prototype with the same random streams.
import { configureSearch, hoverProofTaps, setNoiseSeed } from "../survival/player";
import { diagnosis } from "../survival/diagnosis";
import { hoverGameFor } from "../../../src/lib/arcade/hover";
import { courses, grade } from "./trials";
const policy = process.argv[2]!;
for (let rep = 1; rep <= (policy === "fixed" ? 1 : 3); rep++) {
  for (const c of courses) {
    const game = hoverGameFor(14, c.level);
    setNoiseSeed(c.seed ^ Math.imul(0x9e3779b1, rep));
    configureSearch(14, 11, 64);
    const { taps, state } = hoverProofTaps(game, game.init(c.seed), 64, 0, 359);
    const at = new Set(taps),
      states = [game.init(c.seed)];
    for (let i = 1; i <= state.tick; i++) states.push(game.step(states[i - 1]!, at.has(i)));
    const r = grade(c, taps);
    console.log(
      [
        policy,
        rep,
        c.level,
        c.seed,
        +c.current,
        game.score(state),
        r.score,
        r.end,
        r.gates,
        +r.alive,
        +r.perfect,
        r.breaks,
        diagnosis(states, taps),
      ].join(","),
    );
  }
}
