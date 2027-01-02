/**
 * Fragile's kinder touch (fragileRev 2, 30 Dec 2026; docs/arcade-standard/fragile.md "Rev 2").
 *
 *  1. Revision 1 is untouched: 16 logs recorded on the tree before it (scripts/fixtures/fragile-rev1.json, never re-recorded)
 *     score, end and check-sum exactly as they did, through the server replay without a revision and with revision 1.
 *  2. What a touch does on revision 2, each beside what revision 1 does with the same finger: a finger put down on a falling
 *     globe bounces it at once and never slows one going up; the swipe that follows sends it on the way it goes; a fresh touch
 *     reaches 9 px further, for the lowest falling globe only; a touch up to 6 ticks early waits for the globe; one up to 4 ticks
 *     late still finds it on the spikes, and untouched it still breaks; a flick at the stand just before the next globe is
 *     there brings it; and the stroke that saves a globe brings nothing off the stand, though the next stroke of the same
 *     touch may.
 *  3. Lazy play still pays nothing on revision 2: heaps, and one finger swept up and down.
 *  4. generatePuzzle deals revision 2, both stamps are read and graded on their own rules, and no other.
 *  5. Every dealt seed at every level scores exactly 200 on revision 2 through the server's replay, un-flagged.
 *
 *   bun scripts/fragile-polish-check.ts [--part=k/n]   (parts share out section 5's seeds; part 1 runs the rest too; ~45 s whole)
 */
import { setDealPin } from "../src/lib/duel/dealEra";
import runs from "./fixtures/fragile-rev1.json";
import {
  FR_FLOOR_Y, FR_FP, FR_INPUT, FR_KIND_EARLY, FR_KIND_LATE, FR_KIND_LOAD, FR_KIND_REACH, FR_POP, FR_RACK_X, FR_RACK_Y, FR_REACH, FRAGILE2_STD_SPEC, FRAGILE_REV, FRAGILE_REV_TOUCH, FRAGILE_STD_SPEC, fragileChecksum, fragileInit, fragileScore, fragileStdParts, fragileStep,
  type FragileFlyer, type FragileRev, type FragileState,
} from "../src/lib/arcade/fragile";
import { fragileDealOf, replayFragileRun } from "../src/lib/duel/fragile";
import { FRAGILE_DEAL } from "../src/lib/duel/fragileDeal.server";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { HEAPS, lazyRun, SWEEPS } from "./fragile-lazy";
import { fragileOracle, fragilePlay } from "./fragile-player";

// The level pace (2 Jan 2027) has its own check (level-pace-check); this one keeps reading the deals it was written for.
setDealPin("preLevelPace", true);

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
    for (const rev of [undefined, FRAGILE_REV]) {
      const now = replayFragileRun(r.seed, r.raw, r.level as Level, undefined, rev);
      ok(now.score === r.score && now.state.tick === r.endTick && now.flagged === r.flagged && same(now.parts.map((p) => p.points), r.parts) && fragileChecksum(now.state) === r.checksum, `revision 1, ${r.level} ${r.player}: ${now.score} points, was ${r.score}`);
    }
  ok(runs.length === 16 && !("rev" in fragileInit(1)) && !("kind" in fragileInit(1)), "a revision 1 state carries nothing new");

  /* ---- 2. what a touch does ---- */
  const X = 120;
  const globe = (o: Partial<FragileFlyer> = {}): FragileFlyer => ({ id: 0, x: X * FR_FP, y: 400 * FR_FP, vx: 0, vy: 3 * FR_FP, f: 0, gold: 0, cd: 0, cracks: 0, hold: 0, str: 0, saved: 0, kept: 0, ...o });
  const hall = (rev: FragileRev, up: FragileFlyer[], level: Level = "normal"): FragileState => ({ ...fragileInit(3, level, rev), next: up.length, up });
  type Finger = readonly [x: number, y: number, down: number] | null;
  const play = (s: FragileState, hand: readonly Finger[]) => {
    for (const h of hand) s = fragileStep(s, h ? { t: s.tick + 1, k: FR_INPUT, a: h[0], b: h[1], c: h[2], d: 0 } : null);
    return s;
  };
  const REVS = [1, 2] as const;
  const R = fragileInit(3, "normal").rack[0]!.r;
  const px = (v: number) => Math.round(v / FR_FP);

  const touch = REVS.map((rev) => play(hall(rev, [globe()]), [[X, 400, 1]]).up[0]!.vy);
  ok(touch[0]! > 0 && touch[1]! < -4 * FR_FP, "a finger put down on a falling globe bounces it on that very tick (revision 1 waited for it to lift)");
  const quick = globe({ vy: -14 * FR_FP });
  ok(play(hall(2, [quick]), [[X, 400, 1]]).up[0]!.vy < -13 * FR_FP, "a touch never slows a globe already going up faster");
  // Down on it, still for three ticks, then a swipe up and to the right.
  const swipe = play(hall(2, [globe()]), [[X, 400, 1], null, null, null, [X + 5, 384, 1], [X + 12, 366, 1], [X + 20, 348, 1]]).up[0]!;
  const bounced = play(hall(2, [globe()]), [[X, 400, 1], null, null, null, null, null, null]).up[0]!;
  ok(swipe.vy < bounced.vy - 2 * FR_FP && swipe.vx > bounced.vx + FR_FP, `the swipe after the touch sends it higher and the way it went (${(swipe.vx / FR_FP).toFixed(1)} px a tick across)`);
  const left = play(hall(2, [globe()]), [[X - 18, 420, 1]]).up[0]!.vx;
  const right = play(hall(2, [globe()]), [[X + 18, 420, 1]]).up[0]!.vx;
  ok(left > 0 && right < 0, "touched on its left it goes right, touched on its right it goes left");

  /** A tap `off` px beyond the glass, straight to its side. */
  const beside = (rev: FragileRev, off: number, vy: number) => play(hall(rev, [globe({ vy })]), [[X + R + off, 400, 1], [X + R + off, 400, 0]]).up[0]!.saved;
  ok(beside(2, FR_REACH + FR_KIND_REACH - 2, 3 * FR_FP) === 1 && beside(1, FR_REACH + FR_KIND_REACH - 2, 3 * FR_FP) === 0, `a fresh touch reaches ${FR_REACH + FR_KIND_REACH} px past the glass of a falling globe, revision 1 ${FR_REACH}`);
  ok(beside(2, FR_REACH + FR_KIND_REACH + 3, 3 * FR_FP) === 0, "and no further");
  const pair = play(hall(2, [globe({ x: 100 * FR_FP, y: 380 * FR_FP }), globe({ id: 1, x: 170 * FR_FP, y: 412 * FR_FP })]), [[135, 398, 1]]);
  ok(pair.up[1]!.saved === 1 && pair.up[0]!.saved === 0, "between two falling globes the touch is the lower one's, and only its");
  const rising = play(hall(2, [globe({ x: 100 * FR_FP, y: 380 * FR_FP }), globe({ id: 1, x: 170 * FR_FP, y: 412 * FR_FP, vy: -3 * FR_FP })]), [[135, 398, 1]]);
  ok(rising.up[0]!.saved === 1 && rising.up[1]!.saved === 0, "a falling globe comes before a lower one on its way up");

  /** A tap that ends just before a falling globe gets within reach of it: caught within `n` ticks? */
  const early = (rev: FragileRev, ticksShort: number) => {
    // Falling at 6 px a tick, its reach arrives at the finger's place this many ticks on.
    const y = 400 + R + FR_REACH + 6 * ticksShort;
    const s = play(hall(rev, [globe({ vy: 6 * FR_FP })], "easy"), [[X, y + (ticksShort * ticksShort) / 20, 1], [X, y, 0], ...Array<Finger>(FR_KIND_EARLY + 2).fill(null)]);
    return s.up[0]!.saved;
  };
  // (The kinder reach alone, 9 px, covers the first tick and a half of it.)
  ok(early(2, 4) === 1 && early(1, 4) === 0, "a tap four ticks before the globe arrives still takes it (revision 1 lost it)");
  ok(early(2, 14) === 0, "one far too early does not");
  const cut = (rev: FragileRev) => play(hall(rev, [globe({ vy: 7 * FR_FP })]), [[X, 545, 1], [X, 525, 1], [X, 505, 1], [X, 485, 1], [X, 485, 0], null, null, null, null]).up[0]!;
  ok(cut(2).saved === 1 && cut(2).vy < -5 * FR_FP, "a flick that stops short under a falling globe goes on when it gets there");

  /** Ticks after it first touches the spikes at which a tap comes. */
  const late = (rev: FragileRev, after: number, tap = true) => {
    let s = hall(rev, [globe({ y: (FR_FLOOR_Y - R - 30) * FR_FP, vy: 6 * FR_FP })]);
    while (!s.smashed && s.up[0]!.y < (FR_FLOOR_Y - R) * FR_FP - 7 * FR_FP) s = fragileStep(s, null);
    s = play(s, Array<Finger>(after + 1).fill(null));
    if (tap) s = play(s, [[X, FR_FLOOR_Y - 30, 1], [X, FR_FLOOR_Y - 30, 0]]);
    return play(s, Array<Finger>(8).fill(null));
  };
  for (let after = 0; after < FR_KIND_LATE; after++) ok(late(2, after).smashed === 0, `a tap ${after} ticks after it reaches the spikes still saves it`);
  ok(late(1, 1).smashed === 1 && late(2, FR_KIND_LATE + 2).smashed === 1 && late(2, 0, false).smashed === 1, "revision 1 lost it at once, and a globe nobody touches still breaks");

  const stand = (rev: FragileRev, load: number) => {
    const up = [0, 1, 2, 3, 4].map((q): Finger => [FR_RACK_X, FR_RACK_Y + 4 - q * 9, 1]);
    return play({ ...hall(rev, []), load }, [...up, [FR_RACK_X, FR_RACK_Y - 32, 0], ...Array<Finger>(FR_KIND_LOAD).fill(null)]).next;
  };
  ok(stand(2, 8) === 1 && stand(1, 8) === 0 && stand(2, 24) === 0, "a flick at the stand a moment before the next globe is there still brings it");
  ok([1, 2].every((rev) => stand(rev as FragileRev, 0) === 1), "and one on time does on both");
  // A globe caught low over the stand, the swipe going up right through the stand's own reach; then down and up again.
  const low = (rev: FragileRev, again: boolean) => {
    const over = globe({ x: FR_RACK_X * FR_FP, y: 610 * FR_FP, vy: 4 * FR_FP });
    const stroke = [0, 1, 2, 3, 4, 5].map((q): Finger => [FR_RACK_X, 650 - q * 9, 1]);
    return play({ ...hall(rev, [over]), next: 1 }, [...stroke, ...(again ? [[FR_RACK_X, 632, 1] as Finger, [FR_RACK_X, 662, 1] as Finger, ...stroke] : [null, null])]);
  };
  ok(low(2, false).up[0]!.saved === 1 && low(2, false).next === 1 && low(1, false).next === 2, "a low globe saved over the stand does not bring up the next one with it (revision 1 did)");
  ok(low(2, true).next === 2, "the next stroke of the same touch can");
  ok(play(hall(2, [globe()]), Array<Finger>(3).fill(null)).up[0]!.vy > 0 && px(FR_FP) === 1, "with no finger a globe just falls");

  /* ---- 3. lazy play ---- */
  for (const level of LEVELS) {
    const seeds = FRAGILE_DEAL[level].slice(0, 12);
    const mean = (f: (seed: number) => number) => seeds.reduce((a, seed) => a + f(seed), 0) / seeds.length;
    for (const [name, hand] of Object.entries(HEAPS)) {
      const ends = seeds.map((seed) => lazyRun(seed, level, hand, 2));
      ok(ends.every((s) => fragileStdParts(s).find((p) => p.key === "up")!.points === 0) && ends.reduce((a, s) => a + fragileScore(s), 0) / ends.length <= 5, `${level}: a heap earns next to nothing and no juggling points (${name})`);
    }
    const aimed = mean((seed) => fragileScore(fragilePlay(seed, level, "beginner", undefined, 2).state));
    const best = Math.max(...Object.values(SWEEPS).map((hand) => mean((seed) => fragileScore(lazyRun(seed, level, hand, 2)))));
    ok(best * 2 < aimed, `${level}: the best blind sweep averages ${best.toFixed(0)}, a beginner's aimed saves ${aimed.toFixed(0)}`);
    console.log(`  ${level}: best blind sweep ${best.toFixed(0)}, a beginner's aimed saves ${aimed.toFixed(0)}`);
  }

  /* ---- 4. the stamp ---- */
  for (const level of LEVELS) {
    const p = generatePuzzle("fragile", { bankSeed: 11, ...(level === "normal" ? {} : { level }) }) as { type: string; fragileRev?: number; seed: number };
    ok(p.type === "fragile" && p.fragileRev === FRAGILE_REV_TOUCH && FRAGILE_DEAL[level].includes(p.seed), `${level}: a new round is dealt on revision 2, on a proved seed`);
    const run = fragileOracle(p.seed, level, 2)!;
    ok(gradeAnswer(p as never, run.raw, 0).score === 200, `${level}: the grader scores its proof 200 on the round's own stamp`);
  }
  const old = runs.find((r) => r.player === "good" && r.level === "hard")!;
  ok(gradeAnswer({ type: "fragile", seed: old.seed, fragileRev: 1, level: "hard" } as never, old.raw, 0).score === old.score, "the grader scores a stored revision 1 round as it did");
  ok([1, 2].every((rev) => fragileDealOf({ type: "fragile", seed: 7, fragileRev: rev }) !== null) && [undefined, 0, 5, "2"].every((rev) => fragileDealOf({ type: "fragile", seed: 7, fragileRev: rev }) === null), "stamps 1 and 2 (and 3 and 4, the level pace) are read and no other");
  ok(same(FRAGILE2_STD_SPEC.parts, FRAGILE_STD_SPEC.parts) && FRAGILE2_STD_SPEC.rev === 2, "the parts pay what they did");
  ok(FR_POP.flick === 2, "the pops keep their numbers");
}

/* ---- 5. every dealt seed ---- */
for (const level of LEVELS) {
  let proved = 0;
  let of = 0;
  FRAGILE_DEAL[level].forEach((seed, i) => {
    if (i % parts !== part - 1) return;
    of++;
    const r = fragileOracle(seed, level, 2)?.result;
    if (r?.score === 200 && !r.flagged && r.won) proved++;
    else ok(false, `${level} seed ${seed}: no 200 on revision 2 through the server's replay`);
  });
  passed += proved;
  console.log(`  ${level}: ${proved} of ${of} dealt seeds proved at 200 on revision 2`);
}
console.log(`${failed ? "FAIL" : "PASS"} fragile-polish-check: ${passed} passed, ${failed} failed${parts > 1 ? ` (part ${part}/${parts})` : ""}`);
process.exit(failed ? 1 : 0);
