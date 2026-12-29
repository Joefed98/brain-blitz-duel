/**
 * balltrack-agreed-check (Ball Tracker, btRev 12, 22 Dec 2026; docs/gameplay/games/balltrack.md):
 *  1. Dealt boards: the level's marbles, paddles, cups, links and bridge; par is proved over every start, and every start
 *     that sends all marbles home is accepted.
 *  2. Par changes on the first Go in time are 200 through the server; so are they after a wasted Go that changed nothing;
 *     the changes bonus falls evenly to 0 at twice par. No first-Go bonus.
 *  3. Changes count against the last Go: planning, Undo and Reset are free and never give back what a Go spent; a linked
 *     pair is one change.
 *  4. Unfinished: 130 × the best Go's gain over the deal ÷ the marbles left; no Go, no points; the deal's own start, none.
 *  5. A Go pressed before the buzzer counts at its own press. Links flip together by a tap and by a marble.
 *
 *   bun scripts/balltrack-agreed-check.ts
 */
import { BALLTRACK_AGREED, btFirstMiss, btMissSteps } from "../src/lib/duel/agreed/ballTrack";
import { BTL_BOARDS, btlBoard, btlChanges, btlDealOf, btlGroups, btlHome, btlPartner, btlSimulate, btlTap, encodeBtl, type BtlAction } from "../src/lib/duel/ballTrackLogic";
import type { BallTrackLogicPuzzleData } from "../src/lib/duel/types";
import { FULL, LEVELS, deal, dealBasics, done, grade, ok, partsOf, roomSeeds } from "./logic-agreed-b-kit";

const SHAPE = { easy: [3, 3, 2, 0, 1], normal: [5, 5, 3, 0, 2], hard: [7, 7, 3, 1, 3], expert: [9, 9, 4, 2, 4] } as const;
const LIMIT = BALLTRACK_AGREED.timeLimitMs;

for (const level of LEVELS) {
  const b = btlBoard(level);
  const [balls, paddles, cups, links, par] = SHAPE[level];
  ok(b.balls === balls && b.s.length === paddles && b.cups.length === cups && b.links.length === links && b.par === par && Boolean(b.crossover) === (level === "expert"), `${level}: the page's board`);
  // Every paddle is on some marble's way, and two marbles running at one paddle go opposite ways.
  const groups = btlGroups(b);
  const seeds = roomSeeds(FULL ? 600 : 150);
  let top = 0;
  let starts = 0;
  for (const [i, seed] of seeds.entries()) {
    const p = deal<BallTrackLogicPuzzleData>("balltrack", level, seed);
    if (i === 0) dealBasics("balltrack", level, seed, ["solution"]);
    const at = `${level} deal ${i}`;
    const d = btlDealOf(p)!;
    ok(p.btRev === 12 && p.timeLimitMs === 60_000 && d.level === level && d.colours.length === balls && d.par === par && new Set(d.colours).size === cups, `${at}: stamp, clock and marbles`);
    // 1. Every start.
    let least = Infinity;
    const wins: { cfg: number[]; cost: number }[] = [];
    const misses: { cfg: number[]; cost: number; home: number }[] = [];
    for (let m = 0; m < 1 << groups.length; m++) {
      const cfg = d.start.slice();
      groups.forEach((g, k) => m & (1 << k) && btlTap(b, cfg, g));
      const cost = btlChanges(b, d.start, cfg);
      const home = btlHome(b, cfg, d.colours);
      starts++;
      if (home === balls) {
        wins.push({ cfg, cost });
        least = Math.min(least, cost);
      } else misses.push({ cfg, cost, home });
    }
    ok(least === par && p.solution!.every((v, k) => wins.some((w) => w.cost === par && w.cfg[k] === v)), `${at}: the fewest changes over ${1 << groups.length} starts is ${least}`);
    // The taps from one start to another.
    const taps = (from: readonly number[], to: readonly number[], t: number): BtlAction[] => groups.filter((g) => from[g] !== to[g]).map((g) => ({ k: "t", i: g, t }));
    const run = (a: BtlAction[], left = 0, received?: number) => grade(p, encodeBtl(a), left, received);
    for (const w of wins) ok(run([...taps(d.start, w.cfg, 1000), { k: "g", t: 5000 }]).isCorrect, `${at}: a start that sends every marble home is accepted`);
    // 2. 200, and the changes bonus.
    const best = wins.find((w) => w.cost === par)!;
    const win = taps(d.start, best.cfg, 1000);
    const g = run([...win, { k: "g", t: 10_000 }]);
    if (g.score === 200 && g.isCorrect) top++;
    else ok(false, `${at}: par in time is 200 (got ${g.score})`);
    ok(run([{ k: "g", t: 1000 }, ...win, { k: "g", t: 10_000 }]).score === 200, `${at}: a Go that changed nothing spends nothing, and there is no first-Go bonus`);
    for (const w of wins) {
      const e = partsOf(run([...taps(d.start, w.cfg, 1000), { k: "g", t: 5000 }])).efficiency;
      ok(e === Math.round(Math.max(0, Math.min(1, 2 - w.cost / par)) * BALLTRACK_AGREED.changes), `${at}: ${w.cost} changes earn ${e}`);
    }
    // 3. What a Go spent stays spent: a missed Go one change away, then the solve from there.
    const near = misses.find((x) => x.cost === 1);
    if (near) {
      const out = taps(d.start, near.cfg, 1000);
      const spent = 1 + btlChanges(b, near.cfg, best.cfg);
      const r = run([...out, { k: "g", t: 2000 }, { k: "r", t: 2500 }, ...win, { k: "g", t: 9000 }]);
      ok(r.isCorrect && r.extra!["changes"] === spent, `${at}: Reset gives back nothing a Go spent (${r.extra!["changes"]} of ${spent})`);
      const idle: BtlAction[] = [{ k: "t", i: 0, t: 1 }, { k: "u", t: 2 }, { k: "t", i: 1, t: 3 }, { k: "t", i: 1, t: 4 }, { k: "t", i: 2, t: 5 }, { k: "r", t: 6 }];
      ok(run([...idle, ...win, { k: "g", t: 10_000 }]).score === 200, `${at}: planning, Undo and Reset are free before a Go`);
      // The first wrong cup.
      const miss = btFirstMiss(d, near.cfg)!;
      const runs = btlSimulate(b, near.cfg);
      ok(runs.slice(0, miss.marble).every((x, k) => x.cup === d.colours[k]) && miss.run.cup !== d.colours[miss.marble] && btMissSteps(miss).length === miss.run.path.length + 1, `${at}: the first wrong marble is named`);
    }
    ok(btFirstMiss(d, best.cfg) === null, `${at}: a solving start has no wrong cup`);
    // 4. Unfinished.
    const dealHome = btlHome(b, d.start, d.colours);
    ok(run([]).score === 0 && run(win).score === 0 && run([{ k: "g", t: 1000 }]).score === 0, `${at}: no Go, or the deal's own start, scores nothing`);
    const good = misses.reduce((x, y) => (y.home > x.home ? y : x));
    const want = Math.round((130 * Math.max(0, good.home - dealHome)) / (balls - dealHome));
    const u = run([...taps(d.start, good.cfg, 100), { k: "g", t: 1000 }]);
    ok(!u.isCorrect && u.score === want && want < 130, `${at}: ${good.home} home from ${dealHome} scores ${u.score}`);
    if (near) ok(run([...taps(d.start, good.cfg, 100), { k: "g", t: 1000 }, { k: "r", t: 1500 }, { k: "g", t: 2000 }]).score === want, `${at}: a worse Go after it takes nothing away`);
    // 5. The buzzer.
    const late = run([...win, { k: "g", t: LIMIT - 10 }], 0, 0);
    ok(late.isCorrect && late.score === 170, `${at}: a Go pressed as input closes still counts, at its own time (${late.score})`);
  }
  for (const [a, c] of b.links) {
    const cfg = b.s.map(() => 0);
    btlTap(b, cfg, a);
    ok(cfg[a] === 1 && cfg[c] === 1 && btlPartner(b, c) === a, `${level}: a tap flips both linked paddles`);
    const [first] = btlSimulate(b, b.s.map(() => 0), 1);
    ok(first!.path.every(({ i }) => first!.after[i] !== 0 || btlPartner(b, i) >= 0), `${level}: a marble flips what it passes`);
  }
  ok(top === seeds.length, `${level}: ${top}/${seeds.length} deals reach 200`);
  console.log(`  ${level}: ${top}/${seeds.length} deals reach 200; par ${par} proved over ${starts} starts`);
}
ok(Object.keys(BTL_BOARDS).length === 4, "four boards");
done("balltrack-agreed");
