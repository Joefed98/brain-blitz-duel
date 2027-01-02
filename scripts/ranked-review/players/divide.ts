import { DIVIDE_INPUT } from "../../../src/lib/arcade/divide";
import { divide3CanGo, divide3Next, DIVIDE3_COLS, type Divide3State } from "../../../src/lib/arcade/divide3";
import { DIVIDE3_BOTS, playDivide3, type Divide3BotName } from "../../divide3-bots";
import { arcade, fromEvents, type Players, type Who } from "../lib";

const who = (name: Divide3BotName): Who => (puzzle, rng, level) => {
  const r = playDivide3(puzzle.seed, level, DIVIDE3_BOTS[name], 1 + rng.below(1e6)), s = r.state as Divide3State & Record<string, unknown>;
  const n = (k: string) => (typeof s[k] === "number" ? (s[k] as number) : 0);
  return { ...fromEvents(puzzle, r.events), facts: { seconds: s.tick / 60, lives: n("lives"), livesLost: n("cuts"), cages: n("cages") } };
};
/** Small square bites, whatever is flying: out `deep`, along `wide`, home. */
const bites = (deep: number, wide: number): Who => arcade(() => {
  let plan: { left: number; dir: number }[] = [], last = -1, home = 0;
  return (t, st) => {
    const s = st as unknown as Divide3State;
    if (t < 30) return null;
    const send = (dir: number) => ({ t, k: DIVIDE_INPUT, a: dir, b: 0, c: 0, d: 0 });
    if (!s.trail.length && plan.length && last !== s.cell && home) { plan = []; }
    if (!plan.length) {
      if (s.trail.length) return null;
      for (const dir of [1, 2, 3, 4]) {
        const n = divide3Next(s.cell, dir);
        if (n >= 0 && !s.owned[n] && divide3CanGo(s, s.cell, dir)) { const side = dir % 2 ? 2 : 1; plan = [{ left: deep, dir }, { left: wide, dir: side }, { left: 40, dir: ((dir + 1) % 4) + 1 }]; home = 0; last = s.cell; return send(dir); }
      }
      if (t % 30 === 0) return send(1 + ((t / 30) % 4));
      return null;
    }
    if (s.cell !== last) { last = s.cell; home = 1; plan[0]!.left--; if (plan[0]!.left <= 0) { plan.shift(); if (plan.length) return send(plan[0]!.dir); } }
    return null;
  };
});
void DIVIDE3_COLS;
const names = Object.keys(DIVIDE3_BOTS);
export default {
  beginner: who("beginner"), good: who("good"), master: who("master"),
  rules: { "small square bites, never look at the sparks": bites(3, 3), "big square bites, never look at the sparks": bites(8, 6), ...Object.fromEntries(names.filter((n) => !["beginner", "good", "master", "best"].includes(n)).map((n) => [`style: ${n}`, who(n as Divide3BotName)])) },
  about: "The rebuild's own Divide computer players: they look at the board, picture a loop, guess where the sparks will be and go. They differ in how fast they decide, how well they guess, how many routes they picture, how exactly they turn and how much they dare.",
} satisfies Players;
