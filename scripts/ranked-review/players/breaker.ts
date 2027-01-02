/** Breaker brkRev 17: the repo's own charged-return player (arcade-skill-bands/bots/breakerCharge.ts) at three skills, plus one-rule players. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { breakerGameFor, type BrkState } from "../../../src/lib/arcade/breaker";
import { ARCADE_INPUT_BUTTON, ARCADE_INPUT_DRAG } from "../../../src/lib/arcade/engine";
import { breakerChargeBot } from "../../arcade-skill-bands/bots/breakerCharge";
import { Human, type SkillLevel } from "../../arcade-skill-bands/human";
import { arcade, fromEvents, type Players, type Who } from "../lib";

const facts = (s: BrkState) => ({ cleared: s.cleared ? 1 : 0, lives: s.losses, ends: s.tick / 60, charged: Math.round((100 * (s.rode ?? 0)) / s.maxHp.reduce((a, b) => a + b, 0)) });
const bot = (skill: SkillLevel, style: "plays" | "returns" = "plays"): Who => (p, rng, level) => {
  const r = breakerChargeBot({ game: breakerGameFor(p.brkRev, level) as any, seed: p.seed, rev: p.brkRev, human: new Human("review", rng.below(1e6), skill) }, { style });
  return { ...fromEvents(p, r.events!), facts: facts(r.state) };
};
/** Under the lowest ball, seen `lag` ticks late; a tap launches. */
const follow = (lag: number, off = 0): Who => arcade(() => {
  const was: BrkState[] = [];
  return (t, s: any) => {
    was.push(s);
    const o: any = was[Math.max(0, was.length - 1 - lag)];
    if (s.pause > 0) return t % 40 === 20 ? { t, k: ARCADE_INPUT_BUTTON, a: 0, b: 0, c: 0, d: 0 } : null;
    const b = [...o.balls].sort((a: any, c: any) => (c.vy > 0 ? 1e6 : 0) + c.y - (a.vy > 0 ? 1e6 : 0) - a.y)[0];
    return b && t % 2 ? { t, k: ARCADE_INPUT_DRAG, a: Math.max(0, Math.min(420, Math.round(b.x / 256 + off * Math.sin(t / 47)))), b: 0, c: 0, d: 0 } : null;
  };
});
export default {
  about: "Beginner: reacts in 0.38 s, reads the landing late and 20 px out, never steers a return, charges only by luck. Good: 0.23 s, 11 px out, works the ball toward bricks two times in five. Master: 0.16 s, 6 px out, steers nearly every return and always charges.",
  beginner: bot("weak"),
  good: bot("good"),
  master: bot("near"),
  rules: {
    "stay dead centre under the ball": follow(6),
    "stay under the ball, a little off centre": follow(6, 14),
    "launch and never move": arcade(() => (t, s: any) => (s.pause > 0 && t % 40 === 20 ? { t, k: ARCADE_INPUT_BUTTON, a: 0, b: 0, c: 0, d: 0 } : null)),
    "good hands, never stands still (no charge)": bot("good", "returns"),
  },
} satisfies Players;
