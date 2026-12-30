/** Reproduce the paired One Match audit. Same boards on both stamps, fixed final release time including turns. */
import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { gradeAnswer } from "../../src/lib/duel/gradeAnswer.server";
import {
  ONE_MATCH_LEVELS, ONE_MATCH_REV_FIRST, ONE_MATCH_REV, omAdvanceTap, omBombs, omChain, oneMatchGameFor,
  type OneMatchBoard,
} from "../../src/lib/arcade/onematch";
import { omTries, omWinEvents, omTrick, omMostArms, type OneMatchWin } from "../../src/lib/arcade/onematchDeal";
import { omFirstHits, omMissedLink } from "../../src/lib/arcade/onematchTrace";
import { oneMatchPhoneRun } from "../onematch-run";
import type { OneMatchPuzzleData } from "../../src/lib/duel/onematch";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";

for (const level of ONE_MATCH_LEVELS) {
  const links: Record<string, number> = {};
  let firstHitDifferences = 0;
  const deals = Array.from({ length: 12 }, (_, j) => {
    const deal = generatePuzzle("onematch", { level, bankSeed: 41 + j * 7919 }) as OneMatchPuzzleData;
    const solved = deal.boards.map((b) => {
      const attempts = omTries(b);
      const best = attempts.filter((a) => a.count === omBombs(b));
      const losing = attempts.filter((a) => a.count < omBombs(b)).sort((a, b) => b.count - a.count);
      for (const a of attempts) {
        const chain = omChain(b, a.start, a.turns);
        const first = chain.shots.filter((q) => q.from === a.start && q.to >= 0).map((q) => q.to);
        if (first.join() !== omFirstHits(b, a.start, a.turns).join()) firstHitDifferences++;
        if (a.count === omBombs(b)) continue;
        const link = omMissedLink(b, chain)?.reason ?? "unknown";
        links[link] = (links[link] ?? 0) + 1;
      }
      return { unique: best.length, win: best[0]!, next: losing[0]! };
    });
    return { deal, solved };
  });
  console.log(level, { firstHitDifferences, links });
  for (const oneMatchRev of [ONE_MATCH_REV_FIRST, ONE_MATCH_REV]) {
    const rows = deals.map(({ deal, solved }) => {
      const p = { ...deal, oneMatchRev };
      function play(seconds: number, pick: (board: OneMatchBoard, i: number) => OneMatchWin, skip = false) {
        const game = oneMatchGameFor(level, p.boards, oneMatchRev);
        let s = game.init(p.seed);
        const log: ArcadeInputEvent[] = [];
        const waits: number[] = [];
        const at = new Map<number, ArcadeInputEvent>();
        let inactive = 0;
        while (!game.isOver(s)) {
          if (!s.age) {
            const b = p.boards[s.i]!;
            const events = omWinEvents(b, pick(b, s.i), 1);
            const release = s.tick + Math.round(seconds * 60);
            for (const e of events) {
              const q = { ...e, t: e.t + release - events.at(-1)!.t };
              log.push(q);
              at.set(q.t, q);
            }
          }
          if (s.burn || s.out) {
            inactive++;
            if (skip) {
              const next = { ...omAdvanceTap(), t: s.tick + 1 };
              log.push(next);
              at.set(next.t, next);
            }
          } else if (inactive) {
            waits.push(inactive);
            inactive = 0;
          }
          s = game.step(s, at.get(s.tick + 1) ?? null);
        }
        const run = oneMatchPhoneRun(p, log);
        const g = gradeAnswer(p, run.answer, 500);
        return { score: g.score, locked: Math.max(...waits), total: waits.reduce((a, b) => a + b, 0), ticks: s.tick };
      }
      const win = (_: OneMatchBoard, i: number) => solved[i]!.win;
      const almost = (_: OneMatchBoard, i: number) => i === 3 ? solved[i]!.next : solved[i]!.win;
      const great = play(4, win);
      const strong = play(8, win);
      const fourth = play(4, almost);
      const hunch = play(1, b => ({ start: omTrick(b)[0]!, turns: 0 }));
      const arms = play(1, b => ({ start: omMostArms(b)[0]!, turns: 0 }));
      const patient = play(14, win);
      const quick = play(4, win, oneMatchRev >= 2);
      const near = play(4, almost, oneMatchRev >= 2);
      return {
        rev: oneMatchRev, first: omBombs(p.boards[0]!), unique: solved.filter(q => q.unique === 1).length,
        great: great.score, strong: strong.score, gap: great.score - strong.score, patient: patient.score, hunch: hunch.score,
        arms: arms.score, near: fourth.score, auto: great.locked, between: great.total, ticks: great.ticks,
        forced: quick.locked, quick: quick.total, skipDifference: Math.abs(quick.score - great.score) + Math.abs(near.score - fourth.score),
      };
    });
    const keys = Object.keys(rows[0]!) as (keyof typeof rows[number])[];
    const avg = (k: keyof typeof rows[number]) => Number((rows.reduce((n, r) => n + r[k], 0) / rows.length).toFixed(2));
    console.log(JSON.stringify({
      level, first: rows[0], mean: Object.fromEntries(keys.map(k => [k, avg(k)])),
      longest: Math.max(...rows.map(r => r.auto)), bestHunch: Math.max(...rows.map(r => Math.max(r.hunch, r.arms))),
    }));
  }
}
