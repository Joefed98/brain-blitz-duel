/**
 * Ringer's simulated hands, alleyRollRev 4 against 5 (a tuning tool, not a check): `bun scripts/sports-feel/alleyroll-hands.ts`.
 * The same hand plays the same seeds on both stamps through each one's own swipe reading. It lines the ball up with where it
 * believes the gold cup will be and swipes straight; it is off by a few lane px, a couple of degrees, a share of its speed and
 * a natural bow. On rev 4 it must judge the wheel's lead itself; on rev 5 it follows the gold ring (Expert judges it on both),
 * and after each ball it takes back half of what the reach line showed it was off.
 */
import { AR_WAIT } from "../../src/lib/arcade/alleyroll";
import { AR2_VMAX, AR2_VMIN } from "../../src/lib/arcade/alleyroll";
import { AR_SWIPE_FAST, AR_SWIPE_SLOW, ringer3SwipeInput, ringer5SpeedFor, ringer5SwipeInput } from "../../src/lib/arcade/alleyrollSwipe";
import { ringer3Game, type Ar3State } from "../../src/lib/arcade/ringer3";
import { ar5Lead } from "../../src/lib/arcade/ringerAim";
import { ALLEYROLL_DEAL } from "../../src/lib/duel/alleyrollDealV4.server";

const HANDS = { new: { px: 6, deg: 3, speed: 0.14, judge: 0.45, bow: 0.12 }, steady: { px: 4, deg: 2, speed: 0.09, judge: 0.25, bow: 0.08 }, good: { px: 2.5, deg: 1.3, speed: 0.06, judge: 0.12, bow: 0.05 } };
const rng = (n: number) => () => {
  n = (n + 0x6d2b79f5) | 0;
  let t = Math.imul(n ^ (n >>> 15), 1 | n);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
for (const level of ["easy", "normal", "hard", "expert"] as const)
  for (const [name, h] of Object.entries(HANDS)) {
    const row: string[] = [];
    for (const rev of [4, 5]) {
      const scores: number[] = [];
      let gold = 0;
      for (let n = 0; n < 40; n++) {
        const r = rng(n * 7919 + 13);
        const g = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
        const game = ringer3Game(level, rev);
        let s = game.init(ALLEYROLL_DEAL[level][n % 40]!) as Ar3State;
        let bias = g() * h.speed;
        let think = 0;
        while (!s.ended) {
          let input = null;
          if (s.phase === AR_WAIT && ++think > 45) {
            const lead = ar5Lead(s);
            const late = s.tick - s.phaseTick > 260;
            if (lead.y < (rev >= 5 ? 290 : 268) && (Math.abs(lead.x) < 28 || late)) {
              think = 0;
              // Without the ring the hand guesses the wheel's turn: a share of its lead over or under.
              const guess = rev >= 5 && level !== "expert" ? lead : ar5Lead({ ...s, tick: s.tick + Math.round(70 * h.judge * g()) });
              const want = rev >= 5 ? ringer5SpeedFor(guess.c) : AR_SWIPE_SLOW + ((guess.c - AR2_VMIN) / (AR2_VMAX - AR2_VMIN)) * (AR_SWIPE_FAST - AR_SWIPE_SLOW);
              const speed = want * Math.max(0.4, 1 + bias + g() * h.speed);
              bias *= rev >= 5 ? 0.5 : 0.7;
              const a = Math.tan((g() * h.deg * Math.PI) / 180);
              const bow = (g() * h.bow) / 4;
              const path = Array.from({ length: 11 }, (_, i) => { const u = i / 10; return { x: 200 + (a * u - 4 * u * (1 - u) * bow) * 240, y: 600 - 240 * u }; });
              const x = guess.x + g() * h.px;
              const roll = rev >= 5 ? ringer5SwipeInput(x, path, speed) : ringer3SwipeInput(x, path, (240 * Math.hypot(1, a)) / speed);
              if (roll) { for (let w = 0; w < 8 && !s.ended; w++) s = game.step(s, null) as Ar3State; input = { t: s.tick + 1, ...roll }; }
            }
          }
          s = game.step(s, input) as Ar3State;
        }
        scores.push(game.score(s));
        gold += s.balls.filter((b) => b.points === 24).length;
      }
      scores.sort((p, q) => p - q);
      row.push(`rev ${rev}: median ${scores[20]} (${scores[8]}-${scores[32]}), gold ${(gold / 40).toFixed(1)}`);
    }
    console.log(`${level.padEnd(7)} ${name.padEnd(7)} ${row.join("   ")}`);
  }
