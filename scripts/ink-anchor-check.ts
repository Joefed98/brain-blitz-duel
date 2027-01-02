/**
 * Rainbow Bridge inkRev 20 (six anchor puzzles in 75 s; docs/arcade-standard/inkbridge.md "inkRev 20"):
 *  1. The deal: every level deals inkRev 20 on one of its 80 seeds, each its own deal; arcadePreB deals inkRev 19 still.
 *  2. The proof: stored runs, drawn at a human's pace, replay through the server to exactly 200 with every part full, and
 *     end with the level's speed target in hand.
 *  3. The questions: each of the six levels of a course asks its own (KINDS), measured on its proved line: how much the ink
 *     gives where the coin lands, whether an anchor holds it, its springs, the lines it uses and the bird in the straight way.
 *     The wrong sort of line misses: held stiff where it should spring, left free where it should be held. And the right
 *     line is there for a hand to find: redrawn at twelve fingers' own speeds and bows, at least HANDS of them pot.
 *  4. No drawing of a course pots the coin on another of its levels.
 *  5. The courses: pots, birds, moving pots, live levels, ink and sky as the levels say; every step up from Easy is one.
 *  6. The rest is inkRev 19's: the ink's rule, the coin and the drawing. Help, levels, clock and stamps read inkRev 20.
 *  7. The intro demo's plan on that stamp (scripts/ink-anchor-demo.ts) pots its four coins in the sim, drawn as its finger draws.
 *
 *   bun scripts/ink-anchor-check.ts [--full]
 */
import * as ink from "../src/lib/arcade/inkBridge";
import type { InkState } from "../src/lib/arcade/inkBridge";
import * as A from "../src/lib/arcade/inkAnchors";
import { INK_PLUCK_LEVELS, INK_V22_STD } from "../src/lib/arcade/inkPluck";
import { inkFlexGame } from "../src/lib/arcade/inkFlex";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
import { shownTimeLimitMs } from "../src/lib/duel/catalogue";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { withSeededRandom } from "../src/lib/duel/random";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { PRACTICE_STAMPS } from "../src/lib/duel/practiceStamps.data";
import { GAME_LEVELS } from "../src/lib/levels/gameLevels";
import { drop, INK_FLEX_NAMES } from "./ink-flex-courses";
import { alike, checkAnchorCourses, highPot, KINDS, readAnchorWitnesses, slotOf, touches, why, witnessLevels, HANDS, redraws } from "./ink-anchor-courses";
import { bowLayout } from "../src/lib/arcade/inkRainbow.renderer";
import { InkInputQueue } from "../src/lib/arcade/inkInputQueue";
import { exampleFor } from "./shots/examples";
import { demoLines } from "./ink-anchor-demo";
import { FULL_DEPTH } from "./check-depth";

let checks = 0;
const failures: string[] = [];
const ok = (cond: unknown, label: string) => {
  checks++;
  if (!cond) failures.push(label);
};
const N = A.INK_ANCHOR_LEVELS_N;

console.log("1. The deal");
for (const level of INK_FLEX_NAMES) {
  const opts = level === "normal" ? undefined : { level };
  for (let n = 0; n < 8; n++) {
    const deal = () => generatePuzzle("inkbridge", opts as never) as unknown as { seed: number; inkRev: number; timeLimitMs?: number };
    const now = withSeededRandom(2600 + n, () => withDealOptions({ pins: ["actionPreFeel"] }, deal));
    const old = withSeededRandom(2600 + n, () => withDealOptions({ pins: ["arcadePreB"] }, deal));
    ok(now.inkRev === 20 && now.timeLimitMs === 78_000, `${level} ${n}: with actionPreFeel pinned, rooms deal inkRev 20 on its own clock`);
    ok(now.seed >= 1 && now.seed <= A.INK_ANCHOR_DEALS && withSeededRandom(2600 + n, () => withDealOptions({ pins: ["inkPrePluck"] }, deal)).seed === now.seed, `${level} ${n}: a seed of the proved deals, from the room seed alone`); // Changed 1 Jan 2027 (routine consequence of inkRev 22): inkRev 21's deal under its pin
    ok(old.inkRev === 19 && old.timeLimitMs === undefined, `${level} ${n}: arcadePreB deals inkRev 19 with no clock of its own`);
  }
}
ok(new Set(Array.from({ length: A.INK_ANCHOR_DEALS }, (_, i) => A.inkAnchorDeal(A.inkAnchorSeed(i * 7919)))).size === A.INK_ANCHOR_DEALS, `all ${A.INK_ANCHOR_DEALS} deals come up`);

console.log("2. The proof");
{
  const r = checkAnchorCourses(FULL_DEPTH ? 1 : 7);
  for (const p of r.problems) ok(false, p);
  ok(r.replayed > 0, "stored runs were replayed");
  for (const level of INK_FLEX_NAMES) ok(r.slowest[level]! <= A.INK_ANCHOR_RUN_S - A.INK_ANCHOR_LEVELS[level].speedFullLeftS, `${level}: the slowest stored run (${r.slowest[level]!.toFixed(1)} s) has the speed target in hand`);
  console.log(`  ${r.replayed} of ${4 * A.INK_ANCHOR_DEALS} stored runs replayed to exactly 200; the slowest, s: ${INK_FLEX_NAMES.map((l) => `${l} ${r.slowest[l]!.toFixed(1)}`).join(", ")}`);
}

console.log("3. The questions");
const measured = new Map<string, number[]>();
const drawn = new Map<string, number[]>();
for (const level of INK_FLEX_NAMES) {
  const rows = readAnchorWitnesses()[level];
  for (const [c, w] of rows.entries())
    for (const turned of [0, 1]) {
      const built = witnessLevels(w, turned);
      // Which line each question must defeat is tried with some 1,100 plain lines: every course with --full, else a few.
      const plain = FULL_DEPTH ? turned === 0 : turned === 0 && c % 20 === 7;
      for (const [i, b] of built.entries()) {
        const at = `${level} deal ${2 * c + turned}, level ${i + 1} (${KINDS[i]})`;
        const wrong = why(level, i, b, w.go[turned as 0 | 1][i]!, plain);
        ok(wrong === null, `${at}: ${wrong}`);
        const lvl = A.inkAnchorLevel(b.spec, level, i);
        const hits = touches(drop(lvl, b.strokes, w.go[turned as 0 | 1][i]!), b.strokes);
        const hands = redraws(lvl, b.strokes, w.go[turned as 0 | 1][i]!);
        ok(hands >= HANDS[level], `${at}: ${hands} of twelve fingers' redraws pot, ${HANDS[level]} wanted`);
        drawn.set(level, [...(drawn.get(level) ?? []), hands]);
        const key = `${level} ${KINDS[i]}`;
        measured.set(key, [...(measured.get(key) ?? []), hits[0]?.give ?? -1]);
        ok(b.strokes.length === (KINDS[i] === "two" || slotOf(level, i).live ? 2 : 1), `${at}: the lines it takes`);
        ok(!highPot(slotOf(level, i)) || lvl.bucketY < hits.findLast((h) => h.sprung)!.y, `${at}: a pot to spring up to stands above the ink`);
      }
      ok(alike(level, built) === null, `${level} deal ${2 * c + turned}: a drawing works on two of its levels (${alike(level, built)?.map((x) => x + 1).join(" and ")})`);
    }
}
for (const level of INK_FLEX_NAMES) console.log(`  ${level}: the ink gives, of 256: ${KINDS.map((k) => `${k} ${Math.min(...measured.get(`${level} ${k}`)!)} to ${Math.max(...measured.get(`${level} ${k}`)!)}`).join(", ")}`);

console.log(`  redrawn at twelve fingers' own speeds and bows, the proved lines pot on average: ${INK_FLEX_NAMES.map((l) => `${l} ${(drawn.get(l)!.reduce((a, b) => a + b, 0) / drawn.get(l)!.length).toFixed(1)}`).join(", ")} of 12`);

console.log("5. The courses");
for (const level of INK_FLEX_NAMES) {
  const texts = new Set<string>();
  for (let deal = 0; deal < A.INK_ANCHOR_DEALS; deal++) {
    const list = A.inkAnchorCourse(level, deal);
    texts.add(JSON.stringify(list));
    ok(list.length === N, `${level} ${deal}: six levels`);
    for (const [i, l] of list.entries()) {
      const at = `${level} ${deal}, level ${i + 1}`;
      const slot = slotOf(level, i);
      ok(l.potW === A.INK_ANCHOR_LEVELS[level].potW, `${at}: the level's pot`);
      ok(l.slideAmp > 0 === slot.moving, `${at}: the pot ${slot.moving ? "moves" : "stands still"}`);
      ok(l.blocks.length <= slot.birds && l.blocks.length >= Math.max(1, slot.birds - 1), `${at}: ${slot.birds} birds, or one fewer (${l.blocks.length})`);
      ok(l.blocks.some((b) => b.sway) === slot.sway > 0, `${at}: birds sway on Expert alone`);
      ok(l.ink! >= l.inkPar! && l.inkPar! > 0, `${at}: no less ink than the target`);
      ok(!l.clouds && !l.shamrock && !l.star && !l.silver && !l.wind, `${at}: no clouds to bounce on, clovers or pickups`);
      ok(l.anchors!.length >= 1 && l.anchors!.length <= 3 && l.anchors!.every((a) => a.x >= 12 && a.x <= 378 && a.y >= 120 && a.y <= 640), `${at}: one to three anchors, in the sky`);
      ok((l.guide === 1) === (level === "easy" && i === 0) && (!l.guide || l.anchors!.length === 2), `${at}: only Easy's first level marks a bridge, between two anchors`);
      const s = { level: i, rev: 20, ...(level === "normal" ? {} : { diff: level }) } as InkState;
      ok(ink.inkLiveNow(s) === slot.live, `${at}: ${slot.live ? "live" : "not live"}`);
    }
  }
  ok(texts.size === A.INK_ANCHOR_DEALS, `${level}: ${A.INK_ANCHOR_DEALS} different deals (${texts.size})`);
  const mirror = (GAME_LEVELS as unknown as Record<string, { levels: Record<string, { settings: object }> }>)["inkbridge"]!.levels[level];
  if (level !== "normal") ok(JSON.stringify(mirror!.settings) === JSON.stringify(INK_PLUCK_LEVELS[level]), `${level}: gameLevels.ts copies INK_PLUCK_LEVELS`); // Changed 1 Jan 2027 (routine consequence of inkRev 22)
}
{
  const r = A.INK_ANCHOR_LEVELS;
  const steps = (f: (l: A.InkAnchorRules) => number) => [r.easy, r.normal, r.hard, r.expert].map(f);
  const falls = (v: number[], strict: boolean) => v.every((x, i) => i === 0 || (strict ? x < v[i - 1]! : x <= v[i - 1]!));
  ok(falls(steps((l) => l.inkPct), true) && falls(steps((l) => l.parPct), true) && falls(steps((l) => l.potW), false) && falls(steps((l) => l.liveFrom), false), "less ink at every level, never a wider pot or a later live level");
  ok(r.easy.liveFrom > N && slotOf("easy", N - 1).moving === false, "Easy draws nothing in flight and its pots stand still");
}

console.log("6. The run, older stamps, help and stamps");
{
  // The ink, coin and drawing are inkRev 19's own: the same course on both games steps alike until the sixth coin.
  const [mine, theirs] = [A.inkAnchorGame("normal"), inkFlexGame("normal")];
  let a = mine.init(1) as InkState;
  let b = { ...(theirs.init(1) as InkState), list: a.list, ball: a.ball, ink: a.ink } as InkState;
  const own = readAnchorWitnesses().normal[0]!;
  const lines = witnessLevels(own, 0);
  const events: ArcadeInputEvent[] = [];
  const p = ink.inkPhoneLine([lines[0]!.strokes[0]!.from.x, lines[0]!.strokes[0]!.from.y, lines[0]!.strokes[0]!.to.x, lines[0]!.strokes[0]!.to.y]);
  for (let i = 0; i < p.length; i += 2) events.push({ t: 20 + i, k: ink.INK_INPUT_STROKE, a: p[i]!, b: p[i + 1]!, c: i ? 0 : 1, d: 0 });
  events.push({ t: 40 + p.length, k: ink.INK_INPUT_RELEASE, a: 1, b: 0, c: 0, d: 0 });
  const by = new Map(events.map((e) => [e.t, e]));
  let same = true;
  for (let t = 1; t < 600; t++) {
    [a, b] = [mine.step(a, by.get(t) ?? null) as InkState, theirs.step(b, by.get(t) ?? null) as InkState];
    same &&= JSON.stringify([a.ball, a.segs, a.holds, a.bend, a.ink, a.levels, a.fails]) === JSON.stringify([b.ball, b.segs, b.holds, b.bend, b.ink, b.levels, b.fails]);
  }
  ok(same && a.levels === 1, "the ink, the coin and the drawing are inkRev 19's, tick for tick");
  // The buzzer: a coin on its way is played out on the last tick; an untouched run ends at 0.
  const s0 = mine.init(5) as InkState;
  const end = A.INK_ANCHOR_RUN_S * 60;
  const under = { ...s0.list[0]!, blocks: [], bucketX: s0.list[0]!.spoutX, slideAmp: 0 };
  let s = mine.step({ ...s0, list: [under, ...s0.list.slice(1)], tick: end - 3 } as InkState, { t: end - 2, k: ink.INK_INPUT_RELEASE, a: 1, b: 0, c: 0, d: 0 }) as InkState;
  while (!mine.isOver(s)) s = mine.step(s, null) as InkState;
  ok(s.levels === 1 && s.tick === end && s.ended === 1, "a coin in the air at the buzzer still counts");
  let idle = { ...s0, tick: end - 2 } as InkState;
  while (!mine.isOver(idle)) idle = mine.step(idle, null) as InkState;
  ok(idle.levels === 0 && idle.tick === end && mine.score(idle) === 0, "an untouched run scores 0, at 75 s");
  ok((theirs.init(5) as InkState).list.length === 10, "inkRev 19 still plays ten levels");
}
{
  const help = JSON.stringify(PUZZLE_INSTRUCTIONS.inkbridge);
  ok(!/anchor|White dashes/i.test(help) && /Six drops/.test(help) && !/\bten\b/i.test(help), "the help says six drops, not ten, and nothing of anchors"); // Changed 1 Jan 2027 (routine consequence of inkRev 22)
  ok(LIVE_BANDS.inkbridge?.rev === 22 && LIVE_BANDS.inkbridge.std === INK_V22_STD, "LIVE_BANDS lists inkRev 22 and its parts"); // Changed 1 Jan 2027 (routine consequence of inkRev 22)
  ok(JSON.stringify(PRACTICE_STAMPS.inkbridge ?? null).includes("inkRev=22"), "practice deals inkRev 22"); // Changed 1 Jan 2027 (routine consequence of inkRev 22)
  ok(shownTimeLimitMs("inkbridge") === 78_000, "the game's clock reads 75 s and its slack");
}

console.log("7. The intro demo's plan");
{
  const { seed } = exampleFor("inkbridge") as { seed: number };
  // The Driver's finger eases in and out over the stroke's time, a place a tick; the stage records it through its own queue.
  // Demos are always recorded at 390 × 844 (staged-demos/lib.ts VIEW), where the stage is 390 × 776.
  for (const k of [bowLayout({ width: 390, height: 776 }).k]) {
    const lines = demoLines(seed, k);
    for (const off of [null, 0, 0.25, 0.5, 0.75]) {
      const game = A.inkAnchorGame("normal");
      let s = game.init(seed) as InkState;
      const queue = new InkInputQueue();
      const tick = () => {
        const e = queue.next(false);
        s = game.step(s, e ? { ...e, t: s.tick + 1, d: 0 } : null) as InkState;
      };
      for (const [i, { line, ms }] of lines.entries()) {
        const px = (v: number) => Math.round(off === null ? v : (Math.round(v * k + off) - off) / k);
        const at = (u: number) => [px(line.from.x + (line.to.x - line.from.x) * u), px(line.from.y + (line.to.y - line.from.y) * u)] as const;
        const n = Math.round((ms * 60) / 1000);
        queue.pointer("down", ...at(0), false);
        for (let j = 1; j <= n; j++) {
          const f = j / n;
          queue.pointer("move", ...at(f < 0.5 ? 2 * f * f : 1 - (1 - f) * (1 - f) * 2), false);
          tick();
        }
        queue.pointer("up", ...at(1), false);
        for (let j = 0; j < 20; j++) tick();
        queue.press(ink.INK_INPUT_RELEASE);
        for (let j = 0; j < 500 && s.level === i && !s.fails; j++) tick();
        ok(s.level === i + 1 && !s.fails, `the demo pots level ${i + 1} on a stage at ${k}, its places ${off === null ? "not rounded" : `rounded from ${off}`}`);
      }
    }
  }
}

for (const f of failures.slice(0, 30)) console.log(`  FAIL ${f}`);
console.log(failures.length ? `ink-anchor-check: FAIL (${failures.length} of ${checks})` : `PASS ink-anchor-check: ${checks} checks`);
if (failures.length) process.exit(1);
