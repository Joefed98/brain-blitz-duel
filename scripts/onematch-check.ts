/**
 * One Match (Dec 2026, oneMatchRev 1): the rules, the levels, the picture's fit to the board, and that a guess does not pay.
 *
 *  1. The chain on hand-made boards: each arm blasts to the first bomb still standing, over the gaps bombs leave behind; a slow
 *     fuse goes three beats after its spark; bombs that go together do not light each other; the loose bomb turns clockwise.
 *  2. The input: letting go off a bomb, tapping a plain bomb and anything done while the chain runs change nothing; an unused
 *     match burns out and costs its board.
 *  3. The deal: every board keeps its level's rules, each level adds something new to reckon with and the match never burns faster.
 *  4. Skill: lighting at random, the quick trick (a bomb no arm points at) and lighting the most arms stay well below a win; on
 *     Expert whoever misses the slow fuses is sure of the wrong bomb; Match left times the thinking, never the chain; the winning
 *     bomb is not on the phone before the round is over.
 *  5. The picture: at both phone sizes every bomb is drawn where the thumb finds it, within 2 px.
 *  6. The sim and the deal are functions of the seed: no clock, no Math.random, no floats in the sim.
 *
 *   bun scripts/onematch-check.ts     (every deal to 200: onematch-200-check)
 */
import { readFileSync } from "node:fs";

import { inputAt, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { OM_BEAT, OM_BOARDS, OM_LOOSE, OM_REST, OM_SLOW, OM_UNIT, omBombs, omBurnTicks, omChain, omLoose, omRunTicks, omTurned, ONE_MATCH_LEVEL_SPECS, ONE_MATCH_LEVELS, oneMatchGameFor, oneMatchScoreParts, type OneMatchBoard } from "../src/lib/arcade/onematch";
import { dealOneMatch, omBoardFault, omCount, omMostArms, omPlain, omTrick, omTries, omUnpointed, omWin, omWinEvents } from "../src/lib/arcade/onematchDeal";
import { omBoardPoint, omProject, omScreenPoint, omSquare, oneMatchView } from "../src/lib/arcade/onematchView";
import { ONEMATCH_TIME_MS } from "../src/lib/duel/onematch";
import { generateOneMatch } from "../src/lib/duel/onematch.server";
import { ONE_MATCH_BANK } from "../src/lib/duel/onematchBank.server";
import { splitPuzzle } from "../src/lib/duel/secrets";
import type { PuzzleData } from "../src/lib/duel/types";

let passed = 0;
let failed = 0;
function ok(cond: boolean, msg: string): void {
  if (cond) passed++;
  else {
    failed++;
    console.log(`  FAIL ${msg}`);
  }
}
const UP = 1;
const RIGHT = 2;
const DOWN = 4;
const LEFT = 8;
const board = (w: number, h: number, bombs: Record<number, number>): OneMatchBoard => ({ w, h, cells: Array.from({ length: w * h }, (_, i) => bombs[i] ?? 0) });

/* 1. The chain. */
{
  const line = board(4, 1, { 0: RIGHT, 1: RIGHT, 3: LEFT });
  ok(omChain(line, 0).when.join() === "0,1,-1,2" && omChain(line, 0).count === 3, "a blast flies over an empty square to the next bomb");
  ok(omChain(line, 3).when.join() === "-1,1,-1,0", "a blast stops at the first bomb still standing");
  // 1 goes, then 3; 3's blast left flies over 1's gap to 0.
  const over = board(4, 1, { 0: UP, 1: RIGHT, 3: LEFT });
  const c = omChain(over, 1);
  ok(c.count === 3 && c.gaps === 1 && c.when.join() === "2,0,-1,1", "a later blast flies on through the gap a bomb left, and it counts as one");
  const slow = board(3, 1, { 0: RIGHT, 1: RIGHT | OM_SLOW, 2: UP });
  ok(omChain(slow, 0).when.join() === "0,3,4", "a slow fuse goes three beats after its spark");
  const pair = board(3, 3, { 4: LEFT | RIGHT, 3: RIGHT, 5: LEFT });
  ok(omChain(pair, 4).when[3] === 1 && omChain(pair, 4).when[5] === 1 && omChain(pair, 4).count === 3, "two bombs that go together do not light each other");
  ok(omTurned(UP, 1) === RIGHT && omTurned(RIGHT, 1) === DOWN && omTurned(DOWN, 1) === LEFT && omTurned(LEFT, 1) === UP && omTurned(UP | RIGHT, 4) === (UP | RIGHT), "the loose bomb turns clockwise, and four turns bring it back");
  const loose = board(2, 2, { 0: RIGHT | OM_LOOSE, 1: UP, 2: UP });
  ok(omChain(loose, 0, 0).when[1] === 1 && omChain(loose, 0, 1).when[2] === 1 && omChain(loose, 0, 1).when[1] === -1, "a turned loose bomb blasts where it now points");
}

/* 2. The input. */
{
  const at = (i: number, w: number) => ({ a: (i % w) * OM_UNIT + 16, b: Math.trunc(i / w) * OM_UNIT + 16 });
  const b = board(3, 3, { 0: RIGHT, 1: DOWN, 4: UP | OM_LOOSE });
  const game = oneMatchGameFor("easy", Array.from({ length: OM_BOARDS }, () => b));
  const play = (events: Omit<ArcadeInputEvent, "d">[], to: number) => {
    let s = game.init(1);
    while (s.tick < to && !game.isOver(s)) {
      const e = events.find((q) => q.t === s.tick + 1);
      s = game.step(s, inputAt(e ? [{ ...e, d: 0 }] : [], s.tick + 1));
    }
    return s;
  };
  ok(play([{ t: 5, k: 7, ...at(8, 3), c: 0 }], 6).burn === null, "let go over an empty square: nothing is lit");
  ok(play([{ t: 5, k: 7, a: -64, b: 400, c: 0 }], 6).burn === null, "let go off the board: nothing is lit");
  ok(play([{ t: 5, k: 7, ...at(0, 3), c: 2 }], 6).turns === 0 && play([{ t: 5, k: 7, ...at(4, 3), c: 2 }], 6).turns === 1, "a tap turns the loose bomb and nothing else");
  const lit = play([{ t: 5, k: 7, ...at(0, 3), c: 0 }], 6);
  ok(lit.burn?.start === 0 && lit.left === omBurnTicks("easy") - 4, "let go over a bomb: it is lit, and the match stops burning there");
  ok(play([{ t: 5, k: 7, ...at(0, 3), c: 0 }, { t: 8, k: 7, ...at(4, 3), c: 2 }, { t: 9, k: 7, ...at(1, 3), c: 0 }], 10).turns === 0, "nothing the thumb does reaches a chain that is running");
  const beats = omChain(b, 0).beats;
  ok(play([{ t: 5, k: 7, ...at(0, 3), c: 0 }], 5 + beats * OM_BEAT + OM_REST).i === 1, "the next board comes up once the chain has stopped and rested");
  const out = play([], omBurnTicks("easy") + OM_REST);
  ok(out.i === 1 && out.done[0]!.blown === 0 && out.done[0]!.start === -1, "an unused match burns out and its board blows nothing");
  let idle = game.init(1);
  while (!game.isOver(idle)) idle = game.step(idle, null);
  ok(idle.tick === OM_BOARDS * (omBurnTicks("easy") + OM_REST) && game.score(idle) === 0, "five matches left to burn out end the run at 0");
}

/* 3. The deal and the levels. */
const SEEDS = Array.from({ length: 24 }, (_, i) => 9001 + i * 7919);
const deals = new Map(ONE_MATCH_LEVELS.map((level) => [level, SEEDS.map((seed) => dealOneMatch(seed, level, ONE_MATCH_BANK))]));
for (const level of ONE_MATCH_LEVELS) {
  const spec = ONE_MATCH_LEVEL_SPECS[level];
  for (const [i, boards] of deals.get(level)!.entries()) {
    ok(boards.length === OM_BOARDS && boards.map(omBombs).join() === spec.bombs.join(), `${level} deal ${i}: five boards of ${spec.bombs.join(", ")} bombs`);
    boards.forEach((b, n) => {
      const fault = omBoardFault(b, spec, n);
      ok(fault === null, `${level} deal ${i} board ${n + 1}: ${fault}`);
      if (i < 6) ok(omTries(b).filter((t) => t.turns === 0).every((t) => omCount(b, t.start) === t.count), `${level} deal ${i} board ${n + 1}: the search counts as the chain does`);
    });
    if (i < 3) ok(JSON.stringify(dealOneMatch(SEEDS[i]!, level, ONE_MATCH_BANK)) === JSON.stringify(boards), `${level} deal ${i}: the same seed deals the same boards`);
  }
  // The clock on the round is longer than the longest run.
  ok(omRunTicks(level) * (1000 / 60) <= ONEMATCH_TIME_MS, `${level}: the round's clock holds the longest run`);
}
{
  const specs = ONE_MATCH_LEVELS.map((l) => ONE_MATCH_LEVEL_SPECS[l]);
  ok(new Set(specs.map((s) => s.burn)).size === 1, "the match burns no faster on a harder level");
  for (let i = 1; i < specs.length; i++) {
    const [a, b] = [specs[i - 1]!, specs[i]!];
    ok(b.w * b.h > a.w * a.h && b.bombs[0]! > a.bombs[0]! && b.gaps > a.gaps && b.blind < a.blind, `${ONE_MATCH_LEVELS[i]}: a bigger board, more gaps to see and less for a guess than ${ONE_MATCH_LEVELS[i - 1]}`);
  }
  ok(specs.map((s) => s.loose).join() === "false,false,true,true" && specs.map((s) => s.slow > 0).join() === "false,false,false,true", "Hard brings the loose bomb and Expert the slow fuses");
}

/* 4. What a guess earns: the run's own scoring, each board lit with three quarters of the match left. */
{
  const score = (level: (typeof ONE_MATCH_LEVELS)[number], boards: OneMatchBoard[], blown: number[]) =>
    oneMatchScoreParts({ ...oneMatchGameFor(level, boards).init(1), i: OM_BOARDS, acted: 1, done: boards.map((b, i) => ({ blown: blown[i]!, of: omBombs(b), left: omBurnTicks(level) * 0.75, start: 0, turns: 0 })) }).score;
  for (const level of ONE_MATCH_LEVELS) {
    let guess = 0;
    let trick = 0;
    let best = 0;
    for (const boards of deals.get(level)!) {
      const mean = boards.map((b) => omTries(b).filter((t) => t.turns === 0));
      guess += score(level, boards, mean.map((t) => Math.round(t.reduce((n, q) => n + q.count, 0) / t.length)));
      trick += score(level, boards, boards.map((b) => omCount(b, omUnpointed(b)[0] ?? b.cells.findIndex(Boolean))));
      best += score(level, boards, boards.map((b) => omChain(b, omWin(b).start, omWin(b).turns).count));
    }
    const n = SEEDS.length;
    console.log(`  onematch ${level}: a guess scores ${Math.round(guess / n)}, the quick trick ${Math.round(trick / n)}, reading every board ${Math.round(best / n)}`);
    ok(guess / n < 90 && best / n === 200, `${level}: a guess stays far below a win and reading every board is 200`);
    if (level !== "easy") ok(trick / n < 120, `${level}: the quick trick stays below a win (${Math.round(trick / n)})`);
  }
}

/* 4b. The lazy plays Codex tried (27 Dec 2026), each on the run's own scoring and with three quarters of every match left. */
for (const level of ONE_MATCH_LEVELS) {
  const plays: Record<string, (b: OneMatchBoard) => number[]> = {
    // Whichever of the bombs with the most arms; the same among those no arm points at.
    "the most arms": (b) => omMostArms(b),
    "the most arms nothing points at": (b) => omTrick(b),
  };
  for (const [name, from] of Object.entries(plays)) {
    let all = 0;
    let top = 0;
    let wins = 0;
    let runs = 0;
    for (const boards of deals.get(level)!)
      // Each deal eight times over, a different one of the equals each time; the loose bomb left as it lies, or turned at random.
      for (let k = 0; k < 8; k++) {
        const left = omBurnTicks(level) * 0.75;
        const done = boards.map((b, i) => {
          const list = from(b);
          return { blown: omChain(b, list[(k * 7 + i * 3) % list.length]!, omLoose(b) < 0 ? 0 : (k + i) % 4).count, of: omBombs(b), left, start: 0, turns: 0 };
        });
        const score = oneMatchScoreParts({ ...oneMatchGameFor(level, boards).init(1), i: OM_BOARDS, acted: 1, done }).score;
        all += score;
        top = Math.max(top, score);
        if (score >= 150) wins++;
        runs++;
      }
    console.log(`  onematch ${level}: lighting ${name} scores ${Math.round(all / runs)} on average, ${top} at best`);
    ok(all / runs <= (level === "easy" ? 100 : 65) && wins === 0, `${level}: lighting ${name} does not score well (${Math.round(all / runs)}, best ${top}, ${wins} wins)`);
  }
}

/* 4c. Expert's slow fuses decide which bomb wins: whoever reads them as plain ones lights the wrong one. */
{
  let fooled = 0;
  let boards = 0;
  let blown = 0;
  for (const deal of deals.get("expert")!)
    for (const b of deal) {
      boards++;
      const win = omWin(b);
      const plain = omTries(omPlain(b)).filter((t) => t.count === omBombs(b));
      const lit = plain.map((t) => omChain(b, t.start, t.turns).count);
      if (plain.length > 0 && plain.every((t) => t.start !== win.start || t.turns !== win.turns) && lit.every((n) => n < omBombs(b))) fooled++;
      blown += lit.reduce((n, v) => n + v, 0) / Math.max(1, lit.length) / omBombs(b);
    }
  ok(fooled === boards, `expert: on ${fooled} of ${boards} boards a player who misses the slow fuses is sure of the wrong bomb`);
  console.log(`  onematch expert: read with plain fuses, another bomb or turn wins on ${fooled} of ${boards} boards; lit, it blows ${Math.round((blown / boards) * 100)}% of the board`);
}

/* 4d. Match left times the thinking: it is what was left when the match was let go, however long the chain then takes. */
{
  const dealt = deals.get("hard")![0]!;
  const g = oneMatchGameFor("hard", dealt);
  const win = omWin(dealt[0]!);
  const events = omWinEvents(dealt[0]!, win, 100);
  let s = g.init(1);
  let burning = 0;
  let atLight = -1;
  const lefts = new Set<number>();
  while (s.i === 0) {
    const e = events.find((q) => q.t === s.tick + 1);
    s = g.step(s, e ? { ...e, d: 0 } : null);
    if (s.i === 0 && s.burn) {
      if (atLight < 0) atLight = s.left;
      burning++;
      lefts.add(s.left);
    }
  }
  ok(lefts.size === 1 && burning > OM_REST && s.done[0]!.left === atLight && atLight === omBurnTicks("hard") - events.at(-1)!.t + 1, `the match stops the moment it is let go: ${burning} ticks of chain and rest cost nothing`);
  ok(s.left === omBurnTicks("hard") && s.age === 0, "the next match starts full once the board has cleared");
  // Two boards lit as soon, one with a short chain and one with a long: the same for Match left.
  const pay = (beats: number) => oneMatchScoreParts({ ...g.init(1), i: 1, tick: 200 + beats * OM_BEAT, acted: 1, done: [{ blown: 11, of: 11, left: 400, start: 0, turns: 0 }] }).left;
  ok(pay(2) === pay(20), "a long chain pays as much for the match left as a short one");
}

/* 4e. The answer is never on the phone: what it is sent holds the bombs and nothing else, and its code finds no answer before the round is over. */
for (const level of ONE_MATCH_LEVELS) {
  const { pub, priv } = splitPuzzle(generateOneMatch(4242, level) as PuzzleData);
  const keys = Object.keys(pub).sort().join();
  ok(keys === (level === "normal" ? "boards,oneMatchRev,seed,type" : "boards,level,oneMatchRev,seed,type") && Object.keys(priv).every((k) => k === "type" || k === "level"), `${level}: the phone is sent ${keys}, and no answer is stored to leak`);
  ok((pub as unknown as { boards: OneMatchBoard[] }).boards.every((b) => Object.keys(b).sort().join() === "cells,h,w"), `${level}: a board is its size and its squares, with no winner marked`);
}
{
  const stage = readFileSync("src/puzzles/onematch.tsx", "utf8");
  const [before, after] = stage.split(/function boardRows|export function oneMatchRows/);
  ok(after !== undefined && !/omTries\(|omWin\(/.test(before!), "the play screen never works out the winning bomb: only the results after the round do");
  const reached = ["src/puzzles/onematch.tsx", "src/lib/arcade/onematchDeal.ts", "src/lib/arcade/onematch.ts", "src/lib/arcade/onematch.renderer.ts", "src/lib/duel/onematch.ts"].filter((f) => /onematchBank/.test(readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "")));
  ok(reached.length === 0, `the bank of Expert boards is read by the server alone (${reached.join(", ")})`);
}

/* 5. The picture and the thumb. */
for (const [w, h] of [[390, 792], [375, 615], [360, 560], [430, 860]] as const)
  for (const level of ONE_MATCH_LEVELS) {
    const spec = ONE_MATCH_LEVEL_SPECS[level];
    const v = oneMatchView(w, h, spec.w, spec.h);
    let off = 0;
    let wrong = 0;
    for (let i = 0; i < spec.w * spec.h; i++) {
      const m = omSquare(spec.w, spec.h, i);
      const drawn = omProject(v, m.x, m.y, 0.3);
      const back = omBoardPoint(v, spec.w, spec.h, drawn.x, drawn.y);
      if (Math.floor(back.a / OM_UNIT) !== i % spec.w || Math.floor(back.b / OM_UNIT) !== Math.trunc(i / spec.w)) wrong++;
      const there = omScreenPoint(v, spec.w, spec.h, back.a, back.b);
      off = Math.max(off, Math.hypot(there.x - drawn.x, there.y - drawn.y));
    }
    ok(wrong === 0 && off <= 2, `${level} at ${w}×${h}: a touch on a bomb is that bomb's square, within 2 px (${wrong} wrong, ${off.toFixed(2)} px)`);
    const low = omProject(v, 0, -spec.h / 2, 0);
    ok(low.y < v.bar - 40 && omProject(v, 0, spec.h / 2, 0).y > v.top + 20, `${level} at ${w}×${h}: the board stands clear of the top and the Match bar`);
  }

/* 6. Plain functions of the seed. */
const strip = (file: string) => readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
ok(!/Math\.random|Date\.now|performance\.now|new Date|Math\.(sin|cos|atan2|sqrt|hypot|pow)\b/.test(strip("src/lib/arcade/onematch.ts")), "the sim: no clock, Math.random or float maths");
ok(!/Math\.random|Date\.now|performance\.now|new Date/.test(strip("src/lib/arcade/onematchDeal.ts")), "the deal: no clock or Math.random");

console.log(`${failed ? "FAIL" : "PASS"}: onematch-check ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
