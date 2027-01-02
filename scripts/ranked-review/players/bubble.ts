import { dragLaunch } from "../../../src/lib/arcade/engine";
import { bubRemaining, BUB_INPUT_SHOT, BUB_SPEED, type BubState } from "../../../src/lib/arcade/bubble";
import { bot } from "../../arcade-skill-bands/bots/bubble";
import { band, gameOf } from "../arcade-kit";
import { arcade, type Players, type Who } from "../lib";

const facts = (s: { cleared?: unknown; tick: number; shots?: unknown }) => ({ cleared: s.cleared ? 1 : 0, seconds: s.tick / 60, shots: Number(s.shots ?? 0) });
const shoot = (t: number, deg: number) => { const r = (deg * Math.PI) / 180, v = dragLaunch(Math.cos(r) * 200, -Math.sin(r) * 200, BUB_SPEED)!; return { t, k: BUB_INPUT_SHOT, a: v.vx, b: v.vy, c: 2, d: 0 }; };
/** A shot a second: where `pick` says, from what each straight aim (no wall) would clear. */
const every = (gap: number, pick: (s: BubState, clears: (deg: number) => number) => number): Who => arcade((puzzle) => {
  const game = gameOf(puzzle);
  let next = 40;
  return (t, st) => {
    const s = st as unknown as BubState;
    if (s.flightColour !== 0) { next = t + gap; return null; }
    if (t < next) return null;
    next = t + gap;
    const clears = (deg: number) => {
      const e = shoot(t, deg); let f = game.step(s, e) as BubState; const sign = Math.sign(f.vx);
      while (f.flightColour !== 0 && !game.isOver(f)) { f = game.step(f, null); if (f.flightColour !== 0 && Math.sign(f.vx) !== sign) return -1; }
      return bubRemaining(s) - bubRemaining(f);
    };
    return shoot(t, pick(s, clears));
  };
});
const FAN = Array.from({ length: 47 }, (_, i) => 20 + i * 3);
export default {
  beginner: band(bot, "bubble", "weak", 16, facts),
  good: band(bot, "bubble", "good", 16, facts),
  master: band(bot, "bubble", "near", 16, facts),
  rules: {
    "straight up, one a second": every(60, () => 90),
    "always the straight shot that clears the most now, one a second": every(60, (_s, clears) => FAN.map((d) => [clears(d), d] as const).sort((a, b) => b[0] - a[0])[0]![1]),
  },
  about: "The repo's own Coral Pop computer player on the dealt reef: it looks over the field, reads where each aim would land, weighs what it clears and lets go with a shaky thumb. Beginner sees a quarter of the bank shots and ignores the chests; good two thirds and half minds them; master nearly all.",
} satisfies Players;
