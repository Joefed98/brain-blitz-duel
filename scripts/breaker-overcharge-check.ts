/**
 * breaker-overcharge-check (lane C, set 2, O2, 29 Nov 2026; docs/arcade-standard/breaker.md "brkRev 14"): Breaker's
 * Overcharge stamp, brkRev 14. ~10 s, no browser, no database.
 *
 *  1. The deal: rooms and every level deal brkRev 14 on exactly the seed brkRev 13 dealt (the same proved deal lists,
 *     breakerLevelDeals.server.ts); `breakerPreOvercharge` deals brkRev 13 as before; LIVE_BANDS and the practice stamps
 *     follow the dealt stamp.
 *  2. The window: one 8 s window a run (480 ticks) from the seed alone, inside 25 %–65 % of the 90 s run, the same at
 *     every level and for every player (a pure function of the seed: the start state carries it, whatever is played).
 *  3. The same play: on every level's stored witnesses (a sample; CHECKS_FULL=1 all) and the Retro intro demo's run,
 *     brkRev 14 plays brkRev 13 tick for tick (bricks, balls, paddle, power-ups, the end); only `oc` and `ocExtra` are
 *     added. Every brick destroyed inside the window, and none outside it, is counted again; the Bricks part counts
 *     bricks + those (capped at its 140); the other three parts are brkRev 13's exactly; the score is never lower.
 *  4. brkRev 13 and earlier are untouched: no `oc` on their states, their checksums carry nothing new, and the intro
 *     demo's recorded run (brkRev 13) still grades to its stored score.
 *  5. Only current brkRev 15 is eligible in an intro. The archive is graded on its original stamp above.
 *  6. The words: the help states Overcharge; the reveal's bricks line names the bricks counted twice.
 *
 *   bun scripts/breaker-overcharge-check.ts            (CHECKS_FULL=1: every witness)
 */
import { readFileSync } from "node:fs";

import {
  breakerGameFor,
  breakerStdBandParts,
  breakerStdParts,
  brkAllDestroyed,
  brkCheckpoint,
  BRK_REV_LADDER,
  BRK_REV_OVERCHARGE,
  BRK_RUN_TICKS,
  BRK_V11_CORE_MAX,
  type BrkState,
} from "../src/lib/arcade/breaker";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
import { ocActive, ocWindow, OC_TICKS } from "../src/lib/arcade/overcharge";
import { buildArcadeReveal } from "../src/lib/arcade/reveal";
import { decodeBreakerRun } from "../src/lib/duel/breaker";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { acceptIntroDemo } from "../src/lib/duel/introDemo.functions";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { PRACTICE_STAMPS } from "../src/lib/duel/practiceStamps.data";
import { withSeededRandom } from "../src/lib/duel/random";
import type { PuzzleData } from "../src/lib/duel/types";
import type { Level } from "../src/lib/levels/levels";
import { readBreakerWitnesses } from "./breaker-level-deal";

let checks = 0;
const failures: string[] = [];
function ok(cond: unknown, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}
const LEVELS: Level[] = ["normal", "easy", "hard", "expert"];
const FULL = process.env["CHECKS_FULL"] === "1";
const levelOf = (l: Level) => (l === "normal" ? undefined : l);

/* 1. The deal */
for (const level of LEVELS) {
  let same = 0;
  for (let n = 0; n < 12; n++) {
    const opts = level === "normal" ? undefined : { level };
    const now = withSeededRandom(9100 + n, () => withDealOptions({ pins: ["breakerPreSmooth"] }, () => generatePuzzle("breaker", opts as never))) as unknown as { seed: number; brkRev: number };
    const before = withSeededRandom(9100 + n, () => withDealOptions({ pins: ["breakerPreOvercharge"] }, () => generatePuzzle("breaker", opts as never))) as unknown as { seed: number; brkRev: number };
    if (now.brkRev === BRK_REV_OVERCHARGE && before.brkRev === BRK_REV_LADDER && now.seed === before.seed) same++;
  }
  ok(same === 12, `${level}: 12 of 12 deals are brkRev 14 on brkRev 13's seed; breakerPreOvercharge deals brkRev 13 (${same})`);
}
// brkRev 18 (2 Jan 2027, the difficulty pass) is the live stamp; Overcharge went with brkRev 16.
ok(LIVE_BANDS.breaker!.rev === 18, "LIVE_BANDS lists brkRev 18");
ok(/brkRev=18\b/.test(PRACTICE_STAMPS.breaker ?? ""), `the practice stamps follow (${PRACTICE_STAMPS.breaker})`);

/* 2. The window */
{
  let inside = 0;
  const starts = new Set<number>();
  for (let seed = 1; seed <= 400; seed++) {
    const w = ocWindow(seed * 7919, BRK_RUN_TICKS);
    starts.add(w.from);
    if (w.to - w.from === OC_TICKS && w.from >= BRK_RUN_TICKS / 4 && w.to <= (BRK_RUN_TICKS * 65) / 100) inside++;
    const states = LEVELS.map((l) => breakerGameFor(BRK_REV_OVERCHARGE, levelOf(l)).init(seed * 7919));
    if (states.some((s) => JSON.stringify(s.oc) !== JSON.stringify(w) || s.ocExtra !== 0)) ok(false, `seed ${seed * 7919}: every level starts with the seed's window`);
  }
  ok(inside === 400, `400 of 400 windows are 8 s, inside 25 %–65 % of the run (${inside})`);
  ok(starts.size > 100, `the start moves with the seed (${starts.size} different starts over 400 seeds)`);
}

/* 3. The same play */
function stepBoth(seed: number, level: Level, events: Map<number, ArcadeInputEvent>, label: string): { a: BrkState; b: BrkState } | null {
  const g13 = breakerGameFor(BRK_REV_LADDER, levelOf(level));
  const g14 = breakerGameFor(BRK_REV_OVERCHARGE, levelOf(level));
  let a = g13.init(seed);
  let b = g14.init(seed);
  let counted = 0;
  for (let t = 1; t <= BRK_RUN_TICKS; t++) {
    const before = brkAllDestroyed(b);
    a = g13.step(a, events.get(t) ?? null);
    b = g14.step(b, events.get(t) ?? null);
    const gained = brkAllDestroyed(b) - before;
    if (ocActive(b.oc, b.tick)) counted += gained;
    const { oc: _oc, ocExtra: _x, ...rest } = b;
    if (JSON.stringify(rest) !== JSON.stringify(a)) {
      ok(false, `${label}: brkRev 14 plays brkRev 13 tick for tick (differs at tick ${t})`);
      return null;
    }
    if (g13.isOver(a) !== g14.isOver(b)) {
      ok(false, `${label}: both end together (tick ${t})`);
      return null;
    }
    if (g13.isOver(a)) break;
  }
  ok(b.ocExtra === counted, `${label}: exactly the bricks destroyed inside the window are counted again (${b.ocExtra}, ${counted})`);
  return { a, b };
}
function partsAgree(a: BrkState, b: BrkState, label: string): void {
  const pa = breakerStdParts(a);
  const pb = breakerStdParts(b);
  const g13 = breakerGameFor(BRK_REV_LADDER);
  const g14 = breakerGameFor(BRK_REV_OVERCHARGE);
  ok(pb.ocBricks === (b.ocExtra ?? 0) && pa.ocBricks === 0, `${label}: the parts carry the Overcharge bricks (${pb.ocBricks})`);
  ok(pb.core >= pa.core && pb.core <= BRK_V11_CORE_MAX, `${label}: Bricks part ${pa.core} → ${pb.core}, never above ${BRK_V11_CORE_MAX}`);
  ok(pb.clear === pa.clear && pb.speed === pa.speed && pb.gold === pa.gold, `${label}: clear, speed and gold are brkRev 13's`);
  ok(g14.score(b) >= g13.score(a), `${label}: the score is never lower (${g13.score(a)} → ${g14.score(b)})`);
}
let replayed = 0;
let withExtra = 0;
for (const set of readBreakerWitnesses()) {
  const list = FULL ? set.witnesses : set.witnesses.filter((_, i) => i % Math.max(1, Math.floor(set.witnesses.length / 5)) === 0).slice(0, 5);
  for (const w of list) {
    const events = new Map(w.events.map((e) => [e.t, e]));
    const r = stepBoth(w.seed, set.level, events, `${set.level} witness ${w.seed}`);
    if (!r) continue;
    partsAgree(r.a, r.b, `${set.level} witness ${w.seed}`);
    replayed++;
    if ((r.b.ocExtra ?? 0) > 0) withExtra++;
  }
}
ok(replayed >= 20 && withExtra > 0, `${replayed} witnesses replayed on both stamps, ${withExtra} of them with bricks in Overcharge`);

// 22 Dec 2026: retro-demos.json holds today's demo; the one recorded before Overcharge is read from its frozen copy.
const retro = JSON.parse(readFileSync("scripts/fixtures/breaker-demo-before-dec22.json", "utf8")) as { demos: { type: string; rev: number; score: number; run: string; puzzle: PuzzleData & { seed: number } }[] };
const demo = retro.demos.find((d) => d.type === "breaker")!;
{
  const events = new Map(decodeBreakerRun(demo.run).events.map((e) => [e.t, e]));
  const r = stepBoth(demo.puzzle.seed, "normal", events, "the intro demo's run");
  if (r) partsAgree(r.a, r.b, "the intro demo's run");
}

/* 4. brkRev 13 and earlier untouched */
for (const rev of [11, 12, 13]) {
  const s = breakerGameFor(rev).init(4242);
  const plain = brkCheckpoint(s).checksum;
  ok(s.oc === undefined && s.ocExtra === undefined, `brkRev ${rev}: no Overcharge on its state`);
  ok(brkCheckpoint({ ...s, oc: undefined, ocExtra: undefined }).checksum === plain, `brkRev ${rev}: its checksum carries nothing new`);
}
ok(demo.rev === BRK_REV_LADDER, `the intro demo was recorded on brkRev 13 (${demo.rev})`);
ok(gradeAnswer(demo.puzzle, demo.run, 0).score === demo.score, `the intro demo's run still grades to its stored ${demo.score} on brkRev 13`);
{
  const s14 = breakerGameFor(BRK_REV_OVERCHARGE).init(4242);
  ok(brkCheckpoint(s14).checksum !== brkCheckpoint(breakerGameFor(BRK_REV_LADDER).init(4242)).checksum, "brkRev 14's checksum carries the window");
}

/* 5. Intro eligibility is separate from replay grading. */
for (const rev of [12, 13, 14, 15, 16, 17, 18]) {
  const row = { puzzle: { ...demo.puzzle, brkRev: rev }, input_log: { run: demo.run } } as never;
  ok((acceptIntroDemo("breaker", row) !== null) === (rev === 18), `Breaker intro accepts only brkRev 18 (tested ${rev})`);
}
ok(acceptIntroDemo("breaker", { puzzle: { ...demo.puzzle, brkRev: 11 }, input_log: { run: demo.run } } as never) === null, "a demo on brkRev 11 stays stopped, as before");

/* 6. The words */
{
  const help = PUZZLE_INSTRUCTIONS.breaker!;
  ok(!/overcharge/i.test(JSON.stringify(help)), "the help no longer names Overcharge (brkRev 16)");
  ok(!/fireball/i.test(JSON.stringify(help)), "nor Fireball");
  ok(help.how.filter((h) => !h.helpOnly).length <= 3, "the intro keeps its three HOW lines");
  ok(/Bricks: [^.]*, up to 90\./.test(help.score), "the score list pays the bricks up to 90 (brkRev 18)");
  const events = new Map(decodeBreakerRun(demo.run).events.map((e) => [e.t, e]));
  const r = stepBoth(demo.puzzle.seed, "normal", events, "the reveal's run");
  if (r && (r.b.ocExtra ?? 0) > 0) {
    ok(new RegExp(`\\(${r.b.ocExtra} in Overcharge\\)`).test(breakerStdBandParts(r.b).text), `the band line names them (${breakerStdBandParts(r.b).text})`);
    const built = buildArcadeReveal("breaker", { state: r.b, cleared: r.b.cleared, bricksLeft: 1, endedSeconds: 90 }, 168);
    ok(!!built && built.lines.some((l) => /in Overcharge/.test(String(l))), `the reveal's line names them (${String(built?.lines[0])})`);
  }
}

if (failures.length) {
  for (const f of failures) console.log(`  FAIL ${f}`);
  console.log(`breaker-overcharge-check: FAIL (${failures.length} of ${checks})`);
  process.exit(1);
}
console.log(`breaker-overcharge-check: PASS (${checks} checks)`);
