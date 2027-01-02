/**
 * pastlives-polish-check: Past Lives on pastRev 2 (30 Dec 2026; docs/arcade-standard/pastlives.md, "Rev 2").
 *
 *  1. pastRev 1 is untouched: the runs in scripts/fixtures/pastlives-rev1.json, recorded before rev 2 was written, score the same.
 *  2. A wall's corner he only clips is rounded; the middle of a wall still stops him, and he never ends up inside one.
 *  3. A brush: bodies must overlap by 4 px before a shield goes. Less is one near miss.
 *  4. A meeting is called half a second ahead, at the place and tick it happens, and never one that cover makes safe.
 *  5. The thumb turning back turns him at once.
 *  6. The deal: rev 2 at every level, from the proved list less the few a lazy play does well on; 1 and 2 are read, others refused.
 *  7. Every dealt seed reaches 200 through the server's grade on rev 2 (a sample; all with --full, a level at a time with --level).
 *
 *   bun scripts/pastlives-polish-check.ts [--full] [--level=<one level's proof alone>]
 */
import { readFileSync } from "node:fs";

import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  PAST_BOTTOM, PAST_CROSS_AHEAD, PAST_INPUT_TARGET, PAST_LEFT, PAST_REV_CORNERS, PAST_RIGHT, PAST_TOP, pastGameFor, pastInit, pastMeeting, pastMove, pastPlan, type PastRev, type PastState,
} from "../src/lib/arcade/pastlives";
import { gradeAnswer } from "../src/lib/duel/generate.server";
import { pastDealOf } from "../src/lib/duel/pastlives";
import { generatePastLives, PAST_LEFT_OUT, pastDealt } from "../src/lib/duel/pastlives.server";
import { setDealPin } from "../src/lib/duel/dealEra";
import { PAST_DEALS } from "../src/lib/duel/pastlivesDeal.server";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { PAST_TURN_LEAD, pastTurn } from "../src/puzzles/pastlives";
import { PAST_LAZY_MOST, pastLazyBest } from "./pastlives-lazy";
import { pastOracleRun } from "./pastlives-oracle";

console.error = () => {};
console.warn = () => {};
const FULL = process.env["CHECKS_FULL"] === "1" || process.argv.includes("--full");
const ONE = process.argv.find((a) => a.startsWith("--level="))?.slice(8) as Level | undefined;
const U = 256;
let bad = 0;
function ok(cond: boolean, label: string): void {
  if (!cond) bad++;
  console.log(`${cond ? "PASS" : "FAIL"}  ${label}`);
}
const puzzle = (level: Level, seed: number, rev: number) => ({ type: "pastlives", seed, pastRev: rev, ...(level === "normal" ? {} : { level }) }) as never;

// pastRev 2 as rooms dealt it until the difficulty pass (2 Jan 2027, pastRev 3).
setDealPin("arcadePreDifficulty", true);

/* 1. The first stamp. */
if (!ONE) {
  const { runs } = JSON.parse(readFileSync(new URL("./fixtures/pastlives-rev1.json", import.meta.url), "utf8")) as { runs: { level: Level; seed: number; play: string; answer: string; score: number; parts: number[] }[] };
  const off = runs.filter((r) => {
    const g = gradeAnswer(puzzle(r.level, r.seed, 1), r.answer, 0) as unknown as { score: number; extra: Record<string, unknown> };
    return g.score !== r.score || g.extra["flagged"] || g.extra["part_core"] !== r.parts[0];
  });
  ok(runs.length === 16 && off.length === 0, `pastRev 1: ${runs.length} recorded runs replay and score as they did (${off.map((r) => `${r.level} ${r.play}`).join(", ") || "all"})`);
}

/* 2. Corners. */
if (!ONE) {
  const wall = { x: 145, y: 380, w: 100, h: 20 };
  const run = (rev: PastRev, x0: number, tx: number, ty: number) => {
    let at = { x: x0 * U, y: 440 * U };
    for (let i = 0; i < 90; i++) at = pastMove([wall], at.x, at.y, tx, ty, 3 * U, rev);
    return at;
  };
  // Just inside the wall's left end (its face runs a body further out), dragging straight up through it.
  ok(run(1, 140, 140, 300).y > 380 * U && run(2, 140, 140, 300).y < 330 * U, "corners: a straight drag that clips a wall's end sticks on rev 1 and goes round on rev 2");
  ok(run(2, 195, 195, 300).y > 380 * U && run(2, 170, 170, 300).y > 380 * U, "corners: the middle of a wall still stops him on rev 2");
  ok(run(2, 140, 140, 390).y > 380 * U, "corners: a drag that only leans on the wall does not pull him round it");
  let inside = 0;
  let steps = 0;
  let a = 12345;
  const rnd = (n: number) => (a = (Math.imul(a, 1103515245) + 12345) >>> 0) % n;
  for (const level of LEVELS)
    for (const seed of PAST_DEALS[level].slice(0, 4)) {
      const { walls } = pastPlan(seed, level);
      let at = { x: 195 * U, y: 420 * U };
      let [tx, ty] = [195, 420];
      for (let i = 0; i < 3000; i++, steps++) {
        if (i % 25 === 0) [tx, ty] = [PAST_LEFT + rnd(PAST_RIGHT - PAST_LEFT), PAST_TOP + rnd(PAST_BOTTOM - PAST_TOP)];
        at = pastMove(walls, at.x, at.y, tx, ty, 5 * U, 2);
        if (walls.some((w) => at.x > (w.x - 14) * U && at.x < (w.x + w.w + 14) * U && at.y > (w.y - 14) * U && at.y < (w.y + w.h + 14) * U)) inside++;
      }
    }
  ok(inside === 0, `corners: over ${steps} steps of random drags on 16 decks he is never inside a wall (${inside})`);
}

/* 3 and 4. A ghost that runs straight across him, `gap` px off. */
if (!ONE) {
  const across = (rev: PastRev, gap: number, cover = 0) => {
    const game = pastGameFor("normal", rev);
    const seed = PAST_DEALS.normal[0]!;
    const from = pastInit(seed, "normal", rev);
    const path = Array.from({ length: 200 }, (_, i) => [(50 + 3 * i) * U, (300 + gap) * U]).flat();
    let s: PastState = { ...from, plan: { ...from.plan, walls: [], lives: [[{ x: 370, y: 700 }], [{ x: 20, y: 700 }]] }, x: 195 * U, y: 300 * U, tx: 195, ty: 300, cover, acted: 1, ghosts: [{ path, burnt: 0 }] };
    const calls: { t: number; in: number; hit: boolean; x: number }[] = [];
    const seen = { near: 0, touch: 0, at: 0 };
    for (let i = 0; i < 100; i++) {
      const m = seen.touch ? null : pastMeeting(s, s.ghosts[0]!);
      if (m) calls.push({ t: s.tick, in: m.in, hit: m.hit, x: m.x });
      s = game.step(s, null);
      for (const q of s.moments)
        if (q.t === s.tick) {
          if (q.k === "near") seen.near++;
          if (q.k === "touch") [seen.touch, seen.at] = [seen.touch + 1, s.tick];
        }
    }
    return { ...seen, calls, shields: from.shields - s.shields };
  };
  const [old, brush, miss, touch] = [across(1, 28), across(2, 28), across(2, 45), across(2, 24)];
  ok(old.shields === 1 && brush.shields === 0 && brush.near === 1, "brush: passing 28 px apart (a 2 px graze) cost a shield on rev 1; on rev 2 it is one near miss");
  ok(touch.shields === 1 && touch.near === 0 && touch.touch === 1, "brush: a real touch, 24 px apart, still costs one shield and is no near miss");
  ok(miss.near === 0 && miss.shields === 0, "brush: a ghost 45 px off is nothing at all");
  const hits = touch.calls.filter((c) => c.hit);
  ok(hits.length > 0 && hits[0]!.in === PAST_CROSS_AHEAD && hits.every((c) => c.t + c.in === touch.at), `meeting: called ${PAST_CROSS_AHEAD} ticks ahead, and every call names the tick it happens on`);
  ok(brush.calls.length > 0 && brush.calls.every((c) => !c.hit) && miss.calls.every((c) => !c.hit), "meeting: a pass that would only brush him is never called as a hit");
  ok(across(2, 24, 100).calls.length === 0, "meeting: nothing is called while his cover lasts past it");
}

/* 5. The turn. */
if (!ONE) {
  const [him, far] = [{ x: 195, y: 420 }, { x: 195, y: 200 }];
  const back = pastTurn(him, far, 0, 9);
  ok(!!back && back.y < him.y && him.y - back.y < 20 && back.x === him.x, "turn: a thumb that comes back 9 px gives up a far target, all but a step of it");
  ok(pastTurn(him, far, 0, 4) === null && pastTurn(him, far, 0, -9) === null && pastTurn(him, far, 12, 5) === null, "turn: a tremble, going on, and going sideways change nothing");
  ok(pastTurn(him, { x: 195, y: 420 - PAST_TURN_LEAD + 5 }, 0, 9) === null, "turn: a target close by is left alone");
}

/* 6. The deal. */
if (!ONE) {
  const dealt = LEVELS.map((level) => Array.from({ length: 240 }, (_, i) => generatePastLives(i, level)));
  ok(dealt.every((d, i) => d.every((p) => p.pastRev === 2 && p.pastRev === PAST_REV_CORNERS && pastDealt(LEVELS[i]!).includes(p.seed))), "deal: every level deals pastRev 2 from its own list");
  ok(LEVELS.every((l) => PAST_LEFT_OUT[l].every((s) => PAST_DEALS[l].includes(s) && !pastDealt(l).includes(s)) && pastDealt(l).length >= 110), `deal: the seeds left out are never dealt (${LEVELS.map((l) => pastDealt(l).length).join(", ")} are)`);
  ok([1, 2].every((r) => pastDealOf(puzzle("normal", 5, r)) !== null) && [0, 4, undefined].every((r) => pastDealOf(puzzle("normal", 5, r as never)) === null), "deal: revisions 1 and 2 are read, any other refused");
  const log: ArcadeInputEvent = { t: 1, k: PAST_INPUT_TARGET, a: 195, b: 300, c: 0, d: 0 };
  ok(pastGameFor("normal").step(pastGameFor("normal").init(5), log).rev === 1, "deal: a game asked for without a revision is the first one");
}

/* 7. The proof, and the lazy plays on the same seeds. */
for (const level of LEVELS) {
  if (ONE && ONE !== level) continue;
  const list = pastDealt(level).filter((_, i) => FULL || i % 24 === LEVELS.indexOf(level));
  const short = list.filter((seed) => gradeAnswer(puzzle(level, seed, 2), pastOracleRun(seed, level, 6, 2).answer, 0).score !== 200);
  ok(list.length > 0 && short.length === 0, `proof: ${level}, ${list.length - short.length} of ${list.length}${FULL ? "" : " sampled"} seeds reach 200 on pastRev 2 (${short.join(", ") || "none short"})`);
  const paid = list.filter((seed) => pastLazyBest(seed, level, 2) >= PAST_LAZY_MOST);
  ok(paid.length === 0, `lazy: ${level}, no lazy play reaches ${PAST_LAZY_MOST} on them (${paid.join(", ") || "none"})`);
}

console.log(bad ? `FAIL  pastlives-polish-check: ${bad} failed` : "PASS  pastlives-polish-check");
process.exit(bad ? 1 : 0);
