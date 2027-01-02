/** One Match: following one bomb's chain in the head takes time; a better player follows more of them, faster, before the match burns down. */
import { OM_CATCH, ONE_MATCH_LEVEL_SPECS, omArms, omBombs, oneMatchRevOf } from "../../../src/lib/arcade/onematch";
import { omTries } from "../../../src/lib/arcade/onematchDeal";
import { oneMatchLog, oneMatchPhoneRun } from "../../onematch-run";
import type { Players, Who } from "../lib";
/** `each` seconds to follow one chain of `see` bombs or fewer without a slip; longer ones are judged to within `miss` of the truth. */
const follow = (base: number, perBomb: number, miss: number): Who => (p, rng, level) => {
  const burn = ONE_MATCH_LEVEL_SPECS[level].burn; let swept = 0, wait = 0, blown = 0, bombs = 0; const picks = new Map<object, any>();
  for (const b of p.boards) {
    const all = omBombs(b), tries = rng.shuffle([...omTries(b)]); let t = 1.2, best: any = tries[0], seen = -1;
    for (const c of tries) {
      const cost = base + perBomb * c.count; if (t + cost > burn - 1.2) break; t += cost;
      const thinks = Math.max(1, Math.round(c.count + (rng.next() * 2 - 1) * miss * all));
      if (thinks > seen) { seen = thinks; best = c; }
      if (thinks >= all) break;
    }
    picks.set(b, { start: best.start, turns: best.turns, t }); swept += +(best.count === all); blown += best.count; bombs += all; wait += t;
  }
  const mean = Math.round((wait / p.boards.length) * 60);
  return { answer: oneMatchPhoneRun(p, oneMatchLog(p, mean, (b) => picks.get(b))).answer, facts: { boardsSwept: swept, bombsPer100: (100 * blown) / bombs, secondsABoard: wait / p.boards.length } };
};
const rule = (pick: (b: any, rng: any) => any): Who => (p, rng) => ({ answer: oneMatchPhoneRun(p, oneMatchLog(p, 90, (b) => pick(b, rng))).answer });
export default {
  beginner: follow(1.6, 0.45, 0.3), good: follow(0.7, 0.22, 0.12), master: follow(0.3, 0.1, 0.03),
  rules: {
    "light the bomb with most arms": rule((b) => { const c = b.cells.map((x: number, at: number) => ({ at, n: x ? omArms(x).toString(2).replace(/0/g, "").length : 0 })).sort((a: any, z: any) => z.n - a.n)[0]; return { start: c.at, turns: 0 }; }),
    "light any bomb": rule((b, rng) => { const at = b.cells.map((x: number, i: number) => (x ? i : -1)).filter((i: number) => i >= 0); return { start: at[rng.int(0, at.length - 1)], turns: 0 }; }),
  },
  about: "A chain-following model: a beginner takes 1.6 s plus 0.45 s a bomb to follow one chain and misjudges it by up to 30 in 100; good 0.7 plus 0.22 s and 12; master 0.3 plus 0.1 s and 3. Each follows chains in any order until one looks like a clean sweep or the match is nearly out.",
} satisfies Players;
void OM_CATCH; void oneMatchRevOf;
