/** Safe Cracker (safeRev 1): spends keys on slips until one code is left, works the code out dial by dial, sets it and tries it. The fairness kit never opens a slip and is out of date. */
import { codesLeft, encodeSlipLog, type SafeMove } from "../../../src/lib/duel/logicDec22/safeRules";
import { puzzleTimeLimitMs } from "../../../src/lib/duel/registry";
import type { Players, Who } from "../lib";

/** `think` ms to choose a slip, chosen well `wise` of the time; `work` ms to work out a dial and `slip` the chance of getting it wrong; 900 ms to set a dial. */
const cracker = (think: number, wise: number, work: number, slip: number, guess = false): Who => (p, rng) => {
  const limit = puzzleTimeLimitMs(p), code: number[] = p.combination, n = code.length, moves: SafeMove[] = [], opened: number[] = [];
  const dials = new Array<number>(n).fill(0);
  let t = 1500;
  const count = (xs: number[]) => codesLeft(p, xs, p.slipValues, 5000);
  const free = () => p.slips.map((_: unknown, i: number) => i).filter((i: number) => !opened.includes(i) && (p.slips[i].needs === undefined || opened.includes(p.slips[i].needs)));
  // The best slip by looking ahead one: the one that leaves fewest codes (what a careful player estimates).
  while (count(opened) > 1 && free().length) {
    t += think * (0.7 + 0.6 * rng.next());
    if (t > limit) break;
    const f = free(), pick = rng.next() < wise ? f.map((i: number) => [count([...opened, i]), i]).sort((a: any, b: any) => a[0] - b[0])[0][1] : f[rng.int(0, f.length - 1)];
    opened.push(pick); moves.push({ open: pick });
  }
  let done = false;
  for (let tries = 0; t < limit && !done; tries++) {
    let wrong = false;
    for (let d = 0; d < n; d++) {
      if (!guess && dials[d] === code[d]) continue; // a guesser is never told which dials are right
      t += (guess ? 200 : work * (0.7 + 0.6 * rng.next())) + 900; if (t > limit) break;
      if (guess) { dials[d] = rng.int(0, p.dialMax); wrong ||= dials[d] !== code[d]; continue; }
      if (rng.next() < slip) { dials[d] = (code[d]! + 1) % (p.dialMax + 1); wrong = true; } else dials[d] = code[d]!;
    }
    if (t > limit) break;
    t += 500; moves.push({ code: [...dials] }); done = !wrong;
  }
  return { answer: encodeSlipLog(moves, dials), msLeft: done ? limit - t : 0, facts: { solved: +done, seconds: Math.min(t, limit) / 1000, extraKeys: Math.max(0, opened.length - p.keys) } };
};
export default {
  beginner: cracker(4000, 0.2, 11_000, 0.2), good: cracker(3200, 0.75, 4500, 0.06), master: cracker(1800, 0.98, 2200, 0.01),
  rules: { "spend keys anywhere, then work it out as the good player": cracker(700, 0, 4500, 0.06), "open everything and try any code": cracker(500, 0, 0, 0, true) },
  about: "A reader of clues. To choose a slip: beginner 4 s, good 3.2 s, master 1.8 s, chosen well 20, 75 and 98 times in 100. To work out a dial: 11 s, 4.5 s, 2.2 s, wrong 20, 6 and 1 times in 100. 0.9 s to set a dial. The thinking times are this review's estimate.",
} satisfies Players;
