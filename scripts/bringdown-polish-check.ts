/**
 * Bring It Down's kinder swipe (bringdownRev 2, 30 Dec 2026; docs/arcade-standard/bringdown.md "Rev 2").
 *
 *  1. Revision 1 is untouched: 16 logs recorded on the tree before it (scripts/fixtures/bringdown-rev1.json, never re-recorded)
 *     score, end and check-sum exactly as they did, through the server replay without a revision and with revision 1.
 *  2. How a swipe is read on revision 2, beside revision 1: one made up to 12 ticks before its tower is hit goes the moment it
 *     is hit, without a charge; a charge swiped as the last tower lands goes when it is down; a fall that would meet nothing is
 *     turned up to 8 degrees onto a tower, never onto a home it was clear of, and one that meets something is left exactly as it
 *     was swiped; the lean counts 3 ticks either side where only the long fall reaches; a ring that has run out can be caught
 *     for 3 ticks more, 12 by a finger already on it, and untouched the tower still settles.
 *     A finger that has rested on a tower can then swipe as gently as it likes, and one drifting a px at a time is still at rest.
 *  3. The gap still wants a boosted fall (nothing a kinder swipe does lets a plain fall over it), and the player who swipes at
 *     whatever is nearest still scores well under a good one.
 *  4. generatePuzzle deals revision 2, both stamps are read and graded on their own rules, and no other.
 *  5. Every dealt seed at every level scores exactly 200 on revision 2 through the server's replay, un-flagged.
 *
 *   bun scripts/bringdown-polish-check.ts [--part=k/n]   (parts share out section 5's seeds; part 1 runs the rest too; ~30 s whole)
 */
import runs from "./fixtures/bringdown-rev1.json";
import {
  BD_FALL, BD_INPUT, BD_KIND_EARLY, BD_KIND_HELD, BD_KIND_LATE, BD_KIND_LEAN, BD_KIND_TURN, BD_ROCK, BD_UP, bdDir, bdHits, bdReach, BRINGDOWN2_STD_SPEC, BRINGDOWN_LEVELS, BRINGDOWN_REV, BRINGDOWN_REV_TOUCH, BRINGDOWN_STD_SPEC, bringdownBlock, bringdownChecksum,
  bringdownInit, bringdownRead, bringdownScore, bringdownStep, bringdownWith, type BdDir, type BringdownRev, type BringdownState,
} from "../src/lib/arcade/bringdown";
import { bringdownDealOf, replayBringdownRun } from "../src/lib/duel/bringdown";
import { BRINGDOWN_DEAL } from "../src/lib/duel/bringdownDeal.server";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { bringdownOracle, bringdownPlay } from "./bringdown-player";

const [part, parts] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number) as [number, number];
let passed = 0;
let failed = 0;
function ok(cond: boolean, msg: string): void {
  if (cond) passed++;
  else {
    failed++;
    console.log(`  FAIL ${msg}`);
  }
}
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

if (part === 1) {
  /* ---- 1. revision 1 as it was ---- */
  for (const r of runs)
    for (const rev of [undefined, BRINGDOWN_REV]) {
      const now = replayBringdownRun(r.seed, r.raw, r.level as Level, undefined, rev);
      ok(now.score === r.score && now.state.tick === r.endTick && now.flagged === r.flagged && same(now.parts.map((p) => p.points), r.parts) && bringdownChecksum(now.state) === r.checksum, `revision 1, ${r.level} ${r.player}: ${now.score} points, was ${r.score}`);
    }
  ok(runs.length === 16 && !("rev" in bringdownInit(1)) && !("kind" in bringdownInit(1)), "a revision 1 state carries nothing new");

  /* ---- 2. how a swipe is read ---- */
  const wait = (s: BringdownState, ticks: number) => {
    for (let i = 0; i < ticks && !s.ended; i++) s = bringdownStep(s, null);
    return s;
  };
  /** A swipe of 40 px along `u` from tower `k`'s foot: down, along, read on its third tick, up. */
  const swipe = (s: BringdownState, k: number, u: BdDir) => {
    const t = bringdownBlock(s).towers[k]!;
    for (const [d, down] of [[0, 1], [14, 1], [40, 1], [40, 0]] as const) s = bringdownStep(s, { t: s.tick + 1, k: BD_INPUT, a: t.x + Math.trunc((u.x * d) / 16384), b: t.y + Math.trunc((u.y * d) / 16384), c: down, d: 0 });
    return s;
  };
  const toward = (s: BringdownState, a: number, b: number) => {
    const T = bringdownBlock(s).towers;
    return bdDir(T[b]!.x - T[a]!.x, T[b]!.y - T[a]!.y);
  };
  /** The first block with tower `k` rocking since tick 100 (now 101 + age), leaning `ra` as it began, every other tower standing and no charge left to plant. */
  const rocking = (seed: number, level: Level, rev: BringdownRev, k: number, age: number, ra = 0): BringdownState => {
    const s0 = bringdownInit(seed, level, rev);
    return { ...s0, tick: 100 + age, acted: 1, charges: 0, used: 1, spent: 1, chain: 1, towers: s0.towers.map((t, j) => (j === k ? { ...t, st: BD_ROCK, at: 100, ra } : t)) };
  };

  for (const level of LEVELS) {
    // Early: the second tower of the line is swiped while the first is still coming down on it.
    const tally = { near: 0, tooEarly: 0, old: 0, of: 0 };
    for (const seed of BRINGDOWN_DEAL[level].slice(0, 12)) {
      const at = (rev: BringdownRev, before: number) => {
        const s0 = bringdownInit(seed, level, rev);
        const [a, b, c] = bringdownBlock(s0).path as [number, number, number];
        const s1 = swipe(s0, a, toward(s0, a, b));
        const due = s1.due.find((d) => d[2] === b)![0];
        const s2 = swipe(wait(s1, due - before - 3 - s1.tick), b, toward(s1, b, c));
        const s3 = wait(s2, due - s2.tick);
        return { steel: bringdownBlock(s0).towers[b]!.steel, went: s3.towers[b]!.st === BD_FALL && s3.towers[b]!.at === due, spent: s3.spent };
      };
      if (at(2, 8).steel) continue;
      tally.of++;
      const good = at(2, 8);
      if (good.went && good.spent === 1) tally.near++;
      if (at(2, BD_KIND_EARLY + 4).went) tally.tooEarly++;
      if (at(1, 8).went) tally.old++;
    }
    ok(tally.of >= 6 && tally.near === tally.of && tally.old === 0, `${level}: a swipe 8 ticks before the hit goes the moment it is hit, and costs no charge (${tally.near} of ${tally.of}; revision 1 ${tally.old})`);
    ok(tally.tooEarly === 0, `${level}: one ${BD_KIND_EARLY + 4} ticks early does not`);
  }
  {
    // A charge swiped as the last tower lands: it waits for the ground, then goes.
    let [went, old, of] = [0, 0, 0];
    for (const seed of BRINGDOWN_DEAL.normal.slice(0, 40)) {
      const run = (rev: BringdownRev) => {
        const s0 = bringdownInit(seed, "normal", rev);
        const B = bringdownBlock(s0);
        // A fall into open ground.
        for (let k = 0; k < B.towers.length; k++)
          for (const u of [bdDir(1, 0), bdDir(-1, 0), bdDir(0, 1), bdDir(0, -1)]) {
            if (bringdownRead(s0, s0.towers, k, u, 1, true).u !== u || B.towers.some((t, j) => j !== k && bdHits(B.towers[k]!, u, B.towers[k]!.h, t))) continue;
            const other = (k + 1) % B.towers.length;
            const s1 = swipe(s0, k, u);
            return wait(swipe(wait(s1, 40 - 10 - (s1.tick - s1.towers[k]!.at)), other, toward(s0, other, (k + 2) % B.towers.length)), 12);
          }
        return null;
      };
      const s = run(2);
      if (!s) continue;
      of++;
      if (s.spent === 2 && s.chain === 1) went++;
      if (run(1)!.spent === 2) old++;
    }
    ok(of >= 10 && went === of && old === 0, `a charge swiped as the last tower comes down goes when it is down (${went} of ${of}; revision 1 ${old})`);
  }

  /* The turn onto a tower, over every tower of every block of 20 cities a level, 360 ways each. */
  for (const level of LEVELS) {
    let [turnedOnto, left, worse, wide, homeward] = [0, 0, 0, 0, 0];
    for (const seed of BRINGDOWN_DEAL[level].slice(0, 20)) {
      for (let block = 0; block < 5; block++) {
        const s: BringdownState = { ...bringdownInit(seed, level, 2), block };
        const B = bringdownBlock(s);
        const T = B.towers.map(() => ({ st: BD_UP, at: 0, ra: 0, ux: 0, uy: 0, len: 0, far: 0, cracked: 0 }));
        const st: BringdownState = { ...s, towers: T, homesHit: B.homes.map(() => 0) };
        B.towers.forEach((p, k) => {
          for (let a = 0; a < 360; a += 5) {
            const u = bdDir(Math.round(Math.cos((a * Math.PI) / 180) * 1000), Math.round(Math.sin((a * Math.PI) / 180) * 1000));
            const meets = (v: BdDir) => B.towers.some((t, j) => j !== k && bdHits(p, v, p.h, t));
            const homes = (v: BdDir) => B.homes.filter((h) => bdHits(p, v, p.h, h)).length;
            const v = bringdownRead(st, T, k, u, 1, true).u;
            const angle = (Math.acos(Math.min(1, (u.x * v.x + u.y * v.y) / 16384 / 16384)) * 180) / Math.PI;
            if (meets(u)) {
              if (!same(u, v)) worse++;
              left++;
            } else if (!same(u, v)) {
              turnedOnto++;
              if (!meets(v)) worse++;
              if (homes(v) > homes(u)) homeward++;
              if (angle > BD_KIND_TURN + 0.1) wide++;
            }
          }
        });
      }
    }
    ok(turnedOnto > 200 && left > 1000 && worse === 0 && wide === 0 && homeward === 0, `${level}: ${turnedOnto} swipes that would just have missed are turned onto a tower, ${left} that meet one are left alone (${worse} worse, ${wide} past ${BD_KIND_TURN} degrees, ${homeward} onto a home)`);
  }

  /* The lean, a moment either side, only where the plain fall reaches nothing; and the ring's last moment. */
  {
    let [caught, old, plain, of] = [0, 0, 0, 0];
    for (const level of LEVELS)
      for (const seed of BRINGDOWN_DEAL[level].slice(0, 30)) {
        const s0 = bringdownInit(seed, level, 2);
        const B = bringdownBlock(s0);
        if (!B.gap || B.towers[B.gap[0]]!.steel) continue;
        const [k, far] = B.gap;
        const u = toward(s0, k, far);
        // Only the far side is up: the plain fall meets nothing.
        const s: BringdownState = { ...rocking(seed, level, 2, k, 1), towers: rocking(seed, level, 2, k, 1).towers.map((t, j) => (j === k || j === far ? t : { ...t, st: 3 })) };
        const on = (tick: number) => bringdownWith(level, k, s.towers[k]!, tick, u);
        let edge = 101;
        while (edge < 260 && !(on(edge) && !on(edge + 1))) edge++;
        if (edge >= 260) continue;
        of++;
        if (bringdownRead(s, s.towers, k, u, edge + BD_KIND_LEAN, false).far && !bringdownRead(s, s.towers, k, u, edge + BD_KIND_LEAN + 1, false).far) caught++;
        if (on(edge + BD_KIND_LEAN)) old++;
        // With a tower a plain fall reaches in the way, the swipe stays the plain one it was.
        const near = B.towers.findIndex((t, j) => j !== k && !bdHits(B.towers[k]!, toward(s0, k, j), 40, t) && bdHits(B.towers[k]!, toward(s0, k, j), B.towers[k]!.h, t));
        if (near >= 0) {
          const v = toward(s0, k, near);
          const all = rocking(seed, level, 2, k, 1);
          for (let t = 101; t < 200; t++) if (bringdownRead(all, all.towers, k, v, t, false).far !== bringdownWith(level, k, all.towers[k]!, t, v)) plain++;
        }
      }
    ok(of > 20 && caught === of && old === 0, `a swipe ${BD_KIND_LEAN} ticks past the lean still goes long where only the long fall reaches, ${BD_KIND_LEAN + 1} does not (${caught} of ${of})`);
    ok(plain === 0, "where a plain fall reaches a tower the lean is read to the tick, so nobody is sent long who did not ask for it");
  }
  for (const level of LEVELS) {
    const rock = BRINGDOWN_LEVELS[level].rock;
    const seed = BRINGDOWN_DEAL[level][2]!;
    const B = bringdownBlock(bringdownInit(seed, level));
    const k = B.towers.findIndex((t) => !t.steel);
    const u = toward(bringdownInit(seed, level), k, (k + 1) % B.towers.length);
    /** A quick swipe read `after` ticks past the ring's end, its finger down two ticks before. */
    const at = (rev: BringdownRev, after: number) => swipe(rocking(seed, level, rev, k, rock + after - 3), k, u).towers[k]!.st;
    ok(at(2, BD_KIND_LATE) === BD_FALL && at(1, BD_KIND_LATE) === BD_UP && at(1, 0) === BD_FALL, `${level}: a ring that ran out ${BD_KIND_LATE} ticks ago can still be caught`);
    // A finger resting on it from before the end, that swipes late.
    const held = (rev: BringdownRev, after: number) => {
      const t = B.towers[k]!;
      let s = bringdownStep(rocking(seed, level, rev, k, rock - 4), { t: 0, k: BD_INPUT, a: t.x, b: t.y, c: 1, d: 0 });
      s = wait(s, after + 2);
      return bringdownStep(s, { t: 0, k: BD_INPUT, a: t.x + Math.trunc((u.x * 40) / 16384), b: t.y + Math.trunc((u.y * 40) / 16384), c: 1, d: 0 }).towers[k]!.st;
    };
    ok(held(2, BD_KIND_HELD - 2) === BD_FALL && held(1, BD_KIND_HELD - 2) !== BD_FALL, `${level}: a finger already on it has ${BD_KIND_HELD} ticks`);
    ok(wait(rocking(seed, level, 2, k, rock), BD_KIND_LATE).towers[k]!.st === BD_ROCK && wait(rocking(seed, level, 2, k, rock), BD_KIND_LATE + 1).towers[k]!.st === BD_UP, `${level}: untouched it settles ${BD_KIND_LATE} ticks later and no more`);
  }

  /* A finger that rests on a tower before its swipe, then goes as gently as it likes. */
  for (const level of LEVELS) {
    const seed = BRINGDOWN_DEAL[level][2]!;
    const B = bringdownBlock(bringdownInit(seed, level));
    const k = B.towers.findIndex((t) => !t.steel);
    const t = B.towers[k]!;
    /** Down for `rest` ticks, then `v` px a tick with a place sent every `every` ticks: did the tower go? */
    const gentle = (rev: BringdownRev, rest: number, v: number, every: number, drift = 0) => {
      let s = bringdownStep(bringdownInit(seed, level, rev), { t: 0, k: BD_INPUT, a: t.x, b: t.y, c: 1, d: 0 });
      for (let i = 0; i < rest; i++) s = bringdownStep(s, drift && i % 3 === 0 ? { t: 0, k: BD_INPUT, a: t.x + ((i / 3) % 2 ? drift : 0), b: t.y, c: 1, d: 0 } : null);
      if (s.towers[k]!.st !== BD_UP) return false;
      for (let i = 1; i * v <= 72; i++) s = bringdownStep(s, i % every ? null : { t: 0, k: BD_INPUT, a: t.x - i * v, b: t.y, c: 1, d: 0 });
      return s.towers[k]!.st === BD_FALL && s.towers[k]!.ux < -16000;
    };
    const all = [0, 10, 27, 40, 90].flatMap((rest) => [2, 3, 6, 9, 12, 16, 24].flatMap((v) => [1, 2, 3].map((every) => gentle(2, rest, v, every))));
    ok(all.every(Boolean), `${level}: after any rest a swipe at any pace from 2 px a tick goes (${all.filter(Boolean).length} of ${all.length})`);
    ok(gentle(2, 60, 6, 1, 1) && [3, 6, 9, 12].every((v) => !gentle(1, 40, v, 1)), `${level}: a thumb that trembles is still at rest; revision 1 lost a gentle swipe after a rest`);
    // Rested off to one side first: the swipe is read from where it rests, not from where it came down.
    let s = bringdownStep(bringdownInit(seed, level, 2), { t: 0, k: BD_INPUT, a: t.x - 16, b: t.y, c: 1, d: 0 });
    s = bringdownStep(s, { t: 0, k: BD_INPUT, a: t.x, b: t.y, c: 1, d: 0 });
    s = wait(s, 50);
    s = bringdownStep(s, { t: 0, k: BD_INPUT, a: t.x + 14, b: t.y, c: 1, d: 0 });
    ok(s.towers[k]!.st === BD_UP, `${level}: a rested finger's swipe is measured from where it rests`);
  }

  /* ---- 3. the gap, and the lazy hand ---- */
  for (const level of LEVELS) {
    let over = 0;
    let of = 0;
    for (const seed of BRINGDOWN_DEAL[level].slice(0, 60))
      for (let block = 0; block < 5; block++) {
        const s: BringdownState = { ...bringdownInit(seed, level, 2), block };
        const B = bringdownBlock(s);
        if (!B.gap) continue;
        const T = B.towers.map(() => ({ st: BD_UP, at: 0, ra: 0, ux: 0, uy: 0, len: 0, far: 0, cracked: 0 }));
        const st: BringdownState = { ...s, towers: T, homesHit: B.homes.map(() => 0) };
        B.towers.forEach((p, k) => B.towers.forEach((q, j) => {
          if (B.side[k] === B.side[j]) return;
          of++;
          const v = bringdownRead(st, T, k, bdDir(q.x - p.x, q.y - p.y), 1, true).u;
          if (bdHits(p, v, p.h, q)) over++;
        }));
      }
    ok(of > 500 && over === 0, `${level}: no plain fall, turned or not, crosses a gap (${over} of ${of})`);
    const mean = (player: "neighbour" | "good" | "great") => BRINGDOWN_DEAL[level].slice(0, 16).reduce((a, seed) => a + bringdownScore(bringdownPlay(seed, level, player, 1, 0, 2, 2).state), 0) / 16;
    const [lazy, good, great] = [mean("neighbour"), mean("good"), mean("great")];
    ok(lazy < good && great - lazy >= (level === "easy" ? 15 : 50), `${level}: swiping at whatever is nearest averages ${lazy.toFixed(0)}, a good player ${good.toFixed(0)}, a great one ${great.toFixed(0)}`);
    console.log(`  ${level}: the nearest tower every time ${lazy.toFixed(0)}, good ${good.toFixed(0)}, great ${great.toFixed(0)}`);
  }

  /* ---- 4. the stamp ---- */
  for (const level of LEVELS) {
    const p = generatePuzzle("bringdown", { bankSeed: 11, ...(level === "normal" ? {} : { level }) }) as { type: string; bringdownRev?: number; seed: number };
    ok(p.type === "bringdown" && p.bringdownRev === BRINGDOWN_REV_TOUCH && BRINGDOWN_DEAL[level].includes(p.seed), `${level}: a new round is dealt on revision 2, on a proved seed`);
    ok(gradeAnswer(p as never, bringdownOracle(p.seed, level, 2)!.raw, 0).score === 200, `${level}: the grader scores its proof 200 on the round's own stamp`);
  }
  const old = runs.find((r) => r.player === "good" && r.level === "hard")!;
  ok(gradeAnswer({ type: "bringdown", seed: old.seed, bringdownRev: 1, level: "hard" } as never, old.raw, 0).score === old.score, "the grader scores a stored revision 1 round as it did");
  ok([1, 2].every((rev) => bringdownDealOf({ type: "bringdown", seed: 7, bringdownRev: rev }) !== null) && [undefined, 0, 3, "2"].every((rev) => bringdownDealOf({ type: "bringdown", seed: 7, bringdownRev: rev }) === null), "stamps 1 and 2 are read and no other");
  ok(same(BRINGDOWN2_STD_SPEC.parts, BRINGDOWN_STD_SPEC.parts) && BRINGDOWN2_STD_SPEC.rev === 2 && bdReach(100) === 128, "the parts pay, and the long fall reaches, what they did");
}

/* ---- 5. every dealt seed ---- */
for (const level of LEVELS) {
  let proved = 0;
  let of = 0;
  BRINGDOWN_DEAL[level].forEach((seed, i) => {
    if (i % parts !== part - 1) return;
    of++;
    const r = bringdownOracle(seed, level, 2)?.result;
    if (r?.score === 200 && !r.flagged && r.won) proved++;
    else ok(false, `${level} seed ${seed}: no 200 on revision 2 through the server's replay`);
  });
  passed += proved;
  console.log(`  ${level}: ${proved} of ${of} dealt seeds proved at 200 on revision 2`);
}
console.log(`${failed ? "FAIL" : "PASS"} bringdown-polish-check: ${passed} passed, ${failed} failed${parts > 1 ? ` (part ${part}/${parts})` : ""}`);
process.exit(failed ? 1 : 0);
