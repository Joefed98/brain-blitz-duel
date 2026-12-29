/**
 * Snap (Dec 2026, snapRev 1): the deal, the tap-log replay and the scoring standard's grade.
 *
 *  1. 240 seeds deal deterministically; every deal keeps its rules (60 cards, three rules of 20, exactly 7 matches each,
 *     none adjacent, none on a rule's first card, lures that bite, flips in order and faster and faster, the whole run
 *     inside the clock); the solution never needs a private half (the deal is public by design).
 *  2. The log is read the way tapLog.ts reads one: repaired and counted, never trusted; every tap lands in the window of
 *     the card it answers (150 ms after the flip), or nowhere.
 *  3. The grade: a flawless run is 200 on every seed, nothing is 0, random tapping and tapping every card are near 0,
 *     a wrong tap never raises a score (one at a time and piled on), a miss never raises one, the finish rule is exactly
 *     "at most 2 misses and 3 wrong taps", every finish beats every unfinished run, and the parts add up to the score.
 *
 *   bun scripts/snap-check.ts
 */
import { generateSnap } from "../src/lib/duel/snap.server";
import {
  SNAP_CARDS,
  SNAP_DOUBLE_TAP_MS,
  SNAP_FASTEST_MS,
  SNAP_GAP_END_MS,
  SNAP_GAP_START_MS,
  SNAP_MATCHES_PER_PHASE,
  SNAP_PHASE_LEN,
  SNAP_TIME_MS,
  isSnapPuzzle,
  replaySnap,
  snapDealProblems,
  snapGapMs,
  snapMatches,
  snapRunEndMs,
  snapWindow,
  snapWindowIndex,
  type SnapPuzzleData,
} from "../src/lib/duel/snap";
import { decodeTapTimes } from "../src/lib/duel/tapLog";
import { gradeSnapAnswer, gradeSnapLog } from "../src/lib/duel/standard/snap.server";
import {
  SNAP_CLEAN_MAX,
  SNAP_CLEAN_PER_WRONG,
  SNAP_FINISH_MAX_MISSES,
  SNAP_FINISH_MAX_WRONG,
  SNAP_SPEED_FULL_MS,
  SNAP_SPEED_MAX,
  SNAP_SPEED_ZERO_MS,
  snapSpeedPoints,
} from "../src/lib/duel/standard/snapRules";
import { KIT_LEVELS, snapKitLog } from "./snap-trio-kits";

const failures: string[] = [];
let assertions = 0;
const ok = (cond: boolean, label: string) => {
  assertions++;
  if (!cond) {
    failures.push(label);
    console.log(`FAIL ${label}`);
  }
};

/* 1. The deal. */
const SEEDS = Array.from({ length: 240 }, (_, i) => 1 + i * 104729);
const times: number[] = [];
let lureSeen = [0, 0, 0];
for (const seed of SEEDS) {
  const t0 = performance.now();
  const p = generateSnap(seed);
  times.push(performance.now() - t0);
  ok(JSON.stringify(p) === JSON.stringify(generateSnap(seed)), `seed ${seed}: deals the same run twice`);
  ok(isSnapPuzzle(p) && p.snapRev === 1 && p.cards.length === SNAP_CARDS, `seed ${seed}: a snapRev 1 run of ${SNAP_CARDS} cards`);
  const problems = snapDealProblems(p);
  ok(problems.length === 0, `seed ${seed}: the deal keeps its rules (${problems.join("; ")})`);
  const match = snapMatches(p);
  for (let ph = 0; ph < 3; ph++) {
    const from = ph * SNAP_PHASE_LEN;
    const slice = match.slice(from, from + SNAP_PHASE_LEN);
    ok(slice.filter(Boolean).length === SNAP_MATCHES_PER_PHASE, `seed ${seed}: rule ${ph} holds ${SNAP_MATCHES_PER_PHASE} matches`);
    ok(!slice[0], `seed ${seed}: rule ${ph}'s first card is no match`);
    ok(slice.every((m, i) => !(m && slice[i + 1])), `seed ${seed}: rule ${ph} has no two matches in a row`);
  }
  // The rule change bites: the second stretch holds look-alikes of the first rule (same number, other colour), the
  // third some of the rules before (same colour or same number, no ten) and near-tens.
  let sameNumber = 0;
  let carryOver = 0;
  let nearTen = 0;
  p.cards.forEach((c, i) => {
    if (i === 0 || match[i] || p.phases.includes(i)) return;
    const prev = p.cards[i - 1]!;
    if (i >= 20 && i < 40 && prev.r === c.r) sameNumber++;
    if (i >= 40 && (prev.c === c.c || prev.r === c.r)) carryOver++;
    if (i >= 40 && Math.abs(prev.r + c.r - 10) === 1) nearTen++;
  });
  if (sameNumber >= 3) lureSeen[0]!++;
  if (carryOver >= 3) lureSeen[1]!++;
  if (nearTen >= 1) lureSeen[2]!++;
  // The run: faster and faster, inside the clock, windows in order and apart.
  for (let k = 1; k < p.cards.length; k++) {
    ok(snapWindow(p, k - 1)[1] <= snapWindow(p, k)[0], `seed ${seed}: window ${k - 1} closes before window ${k} opens`);
  }
  ok(snapRunEndMs(p) < (p.timeLimitMs ?? SNAP_TIME_MS) - 3_000, `seed ${seed}: the run ends ${snapRunEndMs(p)} ms in, 3 s before the clock`);
  let gapsDown = true;
  for (let k = 1; k < SNAP_CARDS - 1; k++) if (snapGapMs(k) > snapGapMs(k - 1)) gapsDown = false;
  ok(gapsDown && snapGapMs(0) === SNAP_GAP_START_MS && snapGapMs(SNAP_CARDS - 2) === SNAP_GAP_END_MS, "gaps fall evenly from the start gap to the end gap");
}
ok(lureSeen[0]! >= 230 && lureSeen[1]! >= 230 && lureSeen[2]! >= 230, `lures bite on nearly every seed (${lureSeen.join("/")} of ${SEEDS.length})`);
const sorted = [...times].sort((a, b) => a - b);
console.log(`deal: median ${sorted[sorted.length >> 1]!.toFixed(2)} ms, max ${sorted[sorted.length - 1]!.toFixed(2)} ms over ${SEEDS.length} seeds`);
ok(sorted[sorted.length - 1]! < 100, "the slowest deal is under 100 ms");
ok(JSON.stringify(generateSnap(1).cards) !== JSON.stringify(generateSnap(2).cards), "another seed deals other cards");

/* 2. Reading a log. */
const p0 = generateSnap(4242);
const m0 = snapMatches(p0);
const hits = m0.flatMap((x, k) => (x ? [k] : []));
const first = hits[0]!;
const at = (k: number, ms: number) => p0.at[k]! + ms;
ok(snapWindowIndex(p0, p0.at[5]! + SNAP_FASTEST_MS - 1) === 4, "a tap 1 ms inside the fastest answer is for the card before");
ok(snapWindowIndex(p0, p0.at[5]! + SNAP_FASTEST_MS) === 5, "a tap exactly at the fastest answer is for the new card");
ok(snapWindowIndex(p0, 100) === -1, "a tap in the lead-in answers no card");
ok(snapWindowIndex(p0, snapRunEndMs(p0) + 1) === -1, "a tap after the run answers no card");
ok(snapWindowIndex(p0, p0.at[20]! - 100) === -1, "a tap in the pause before the second rule answers no card");
let r = replaySnap(p0, [at(first, 300)]);
ok(r.caught === 1 && r.reactions[0] === 300 && r.wrong === 0, "a tap 300 ms after a match flips is a 300 ms hit");
r = replaySnap(p0, [at(first, 300), at(first, 700)]);
ok(r.caught === 1 && r.wrong === 1, "a second tap on a caught match, past the bounce gap, is wrong");
r = replaySnap(p0, [at(first, 300), at(first, 300 + SNAP_DOUBLE_TAP_MS - 1)]);
ok(r.caught === 1 && r.wrong === 0, "a bounced second tap counts for nothing");
const nonMatch = m0.findIndex((x, k) => !x && k > 3 && !p0.phases.includes(k));
r = replaySnap(p0, [at(nonMatch, 300)]);
ok(r.wrong === 1 && r.caught === 0, "a tap on a non-match is a wrong tap");
r = replaySnap(p0, [at(nonMatch, 300), at(nonMatch, 300 + SNAP_DOUBLE_TAP_MS - 1)]);
ok(r.wrong === 1, "two wrong taps inside the bounce gap count once");
r = replaySnap(p0, [at(first, SNAP_FASTEST_MS - 1)]);
ok(r.caught === 0, "a tap too soon after a match flips is not a catch of it");
ok(replaySnap(p0, [], Number.POSITIVE_INFINITY).misses === hits.length, "no taps misses every match");
ok(replaySnap(p0, [at(first, 300)], at(first, 50)).misses === 0, "a window still open is not yet a miss");
const dec = decodeTapTimes("log1:500,400,abc,-5,999999999,700", 70_000);
ok(dec.times.join() === "500,500,700" && dec.diag.clamped === 1 && dec.diag.dropped === 3, "the tap log is repaired and every repair counted");
ok(decodeTapTimes("hello", 70_000).times.length === 0, "an answer that is no tap log reads as no taps");

/* 3. The grade. */
const flawless: number[] = [];
const figures: Record<string, number[]> = Object.fromEntries(KIT_LEVELS.map((l) => [l, [] as number[]]));
for (const seed of SEEDS.slice(0, 60)) {
  const p = generateSnap(seed);
  for (const level of KIT_LEVELS) {
    const g = gradeSnapLog(p, snapKitLog(p, level, seed));
    figures[level]!.push(g.score);
    const sum = g.parts.kind === "finish" ? g.parts.base + g.parts.speed + g.parts.efficiency : g.parts.base;
    ok(sum === g.score, `seed ${seed} ${level}: the parts add up to the score (${sum} vs ${g.score})`);
    ok(g.finished === (g.misses <= SNAP_FINISH_MAX_MISSES && g.wrong <= SNAP_FINISH_MAX_WRONG), `seed ${seed} ${level}: finished exactly when misses ≤ ${SNAP_FINISH_MAX_MISSES} and wrong taps ≤ ${SNAP_FINISH_MAX_WRONG}`);
    ok(g.finished ? g.score >= 150 && g.score <= 200 : g.score <= 130, `seed ${seed} ${level}: ${g.score} is ${g.finished ? "a finish (150–200)" : "unfinished (0–130)"}`);
  }
  flawless.push(figures["perfect"]![figures["perfect"]!.length - 1]!);
}
ok(flawless.every((s) => s === 200), `a flawless run scores 200 on every seed (${[...new Set(flawless)].join(",")})`);
ok(figures["nothing"]!.every((s) => s === 0), "tapping nothing scores 0");
ok(Math.max(...figures["random"]!) <= 10, `random tapping scores at most 10 (best ${Math.max(...figures["random"]!)})`);
ok(Math.max(...figures["spam"]!) <= 10, `tapping every card scores at most 10 (best ${Math.max(...figures["spam"]!)})`);
const med = (xs: number[]) => [...xs].sort((a, b) => a - b)[xs.length >> 1]!;
ok(med(figures["weak"]!) < med(figures["average"]!) && med(figures["average"]!) < med(figures["good"]!) && med(figures["good"]!) <= med(figures["great"]!) && med(figures["great"]!) <= med(figures["perfect"]!), "better kit players score more (medians rise with skill)");
const minFinish = 150;
ok(KIT_LEVELS.every((l) => figures[l]!.every((s) => s >= minFinish || s <= 130)), "no kit score lands between the unfinished cap (130) and a finish (150)");

// Wrong taps never pay, miss never pays, on 40 seeds: add wrong taps to a flawless run, remove catches.
for (const seed of SEEDS.slice(0, 40)) {
  const p = generateSnap(seed);
  const match = snapMatches(p);
  const base = snapKitLog(p, "perfect", seed);
  const baseTaps = decodeTapTimes(base, 70_000).times;
  const baseScore = gradeSnapLog(p, base).score;
  const quiet = match.map((m, k) => (!m && k > 0 && !p.phases.includes(k) ? k : -1)).filter((k) => k >= 0);
  let prev = baseScore;
  for (let n = 1; n <= 6; n++) {
    const extra = quiet.slice(0, n * 4).filter((_, i) => i % 4 === 0).map((k) => p.at[k]! + 300);
    const taps = [...baseTaps, ...extra].sort((a, b) => a - b);
    const s = gradeSnapLog(p, "log1:" + taps.join(",")).score;
    ok(s <= prev, `seed ${seed}: ${n} wrong tap(s) never raise the score (${prev} → ${s})`);
    prev = s;
  }
  let score = baseScore;
  for (let drop = 1; drop <= 8; drop++) {
    const kept = baseTaps.filter((_, i) => i >= drop);
    const s = gradeSnapLog(p, "log1:" + kept.join(",")).score;
    ok(s <= score, `seed ${seed}: dropping a catch never raises the score (${score} → ${s})`);
    score = s;
  }
}

// The finish line, exactly.
{
  const p = generateSnap(777);
  const match = snapMatches(p);
  const matchIdx = match.flatMap((m, k) => (m ? [k] : []));
  const quiet = match.map((m, k) => (!m && k > 0 && !p.phases.includes(k) ? k : -1)).filter((k) => k >= 0);
  const run = (skip: number, wrong: number) => {
    const taps = [
      ...matchIdx.slice(skip).map((k) => p.at[k]! + 250),
      ...quiet.filter((_, i) => i % 5 === 0).slice(0, wrong).map((k) => p.at[k]! + 300),
    ].sort((a, b) => a - b);
    return gradeSnapLog(p, "log1:" + taps.join(","));
  };
  const two = run(2, 0);
  ok(two.finished && two.misses === 2, "two misses is still a finish");
  ok(two.parts.kind === "finish" && two.parts.speed < SNAP_SPEED_MAX, "misses cost speed (they count as the slowest reaction)");
  const three = run(3, 0);
  ok(!three.finished && three.misses === 3 && three.score <= 130, "three misses is not a finish");
  const w3 = run(0, 3);
  ok(w3.finished && w3.wrong === 3 && w3.parts.kind === "finish" && w3.parts.efficiency === 0, "three wrong taps is a finish with no clean bonus");
  const w1 = run(0, 1);
  ok(w1.parts.kind === "finish" && w1.parts.efficiency === SNAP_CLEAN_MAX - SNAP_CLEAN_PER_WRONG, "one wrong tap takes 7 off the clean bonus");
  const w4 = run(0, 4);
  ok(!w4.finished && w4.wrong === 4 && w4.score <= 130, "four wrong taps is not a finish");
  ok(run(0, 0).score > w1.score && w1.score > w3.score && w3.score >= 150 && w4.score < 150 && three.score < 150, "a finish beats an unfinished run, and each wrong tap in a finish costs");
}

// The speed curve, exactly.
ok(snapSpeedPoints(SNAP_SPEED_FULL_MS) === SNAP_SPEED_MAX && snapSpeedPoints(SNAP_SPEED_FULL_MS - 100) === SNAP_SPEED_MAX, "an average reaction at or under the full time earns all the speed points");
ok(snapSpeedPoints(SNAP_SPEED_ZERO_MS) === 0 && snapSpeedPoints(SNAP_SPEED_ZERO_MS + 500) === 0, "at the zero time or slower, none");
ok(Math.abs(snapSpeedPoints((SNAP_SPEED_FULL_MS + SNAP_SPEED_ZERO_MS) / 2) - SNAP_SPEED_MAX / 2) < 1e-9, "halfway between is half the points");

// Through the Graded shape the second half will hand to gradeAnswer.
{
  const p = generateSnap(31337);
  const log = snapKitLog(p, "great", 31337);
  const g = gradeSnapAnswer(p, log);
  ok(typeof g.score === "number" && g.answer === log && g.extra?.["standard"] === 1 && (g.extra?.["parts"] as { kind?: string } | undefined)?.kind !== undefined, "gradeSnapAnswer returns the Graded shape with the standard's parts");
  ok(g.errors === gradeSnapLog(p, log).wrong && g.correctCount === gradeSnapLog(p, log).caught, "Graded carries the caught matches and wrong taps");
  // A room answer received at 40 s: taps past that (plus the 1.5 s allowance) are dropped.
  const late = gradeSnapAnswer(p, snapKitLog(p, "perfect", 31337), 70_000 - 40_000);
  const full = gradeSnapAnswer(p, snapKitLog(p, "perfect", 31337));
  ok(late.score < full.score, "taps after the server's receipt time are dropped (a log received at 40 s keeps only what was tapped by then)");
  let threw = false;
  try {
    gradeSnapAnswer({ type: "fences" }, "");
  } catch {
    threw = true;
  }
  ok(threw, "another puzzle's data is refused");
}

/*
 * 3b. Registered (the second half): every deal the app makes reaches 200 through the server's own grade. The deal comes
 * from generatePuzzle (rooms, practice and the Daily all deal through it, with the stamps it adds), and the perfect log is
 * graded by gradeAnswer, the one grader rooms, async rooms, practice and the Daily call, every layer after Snap's own
 * grader included. 960 Normal deals (snapRev 2), each from its own seed; snap-agreed-check proves the other levels.
 */
{
  const { generatePuzzle } = await import("../src/lib/duel/generate.server");
  const { gradeAnswer } = await import("../src/lib/duel/gradeAnswer.server");
  let dealt = 0;
  let at200 = 0;
  let same = 0;
  for (let room = 0; room < 240; room++) {
    for (let round = 0; round < 4; round++) {
      const deal = generatePuzzle("snap", { bankSeed: 900_000 + room * 4 + round }) as unknown as SnapPuzzleData;
      dealt += 1;
      const perfect = snapKitLog(deal, "perfect", room * 4 + round);
      const graded = gradeAnswer(deal as never, perfect, 0, undefined, 0);
      if (graded.score === 200) at200 += 1;
      // Every kit level: the server's grade is Snap's own grader's, unchanged by any layer after it.
      const lvl = KIT_LEVELS[(room + round) % KIT_LEVELS.length]!;
      const log = snapKitLog(deal, lvl, room * 7 + round);
      if (gradeAnswer(deal as never, log, 0, undefined, 0).score === gradeSnapLog(deal, log).score) same += 1;
    }
  }
  ok(at200 === dealt, `every dealt Snap reaches 200 through the server's grade (${at200} of ${dealt})`);
  ok(same === dealt, `the server's grade is Snap's own on every kit run (${same} of ${dealt})`);
}

/* 3c. Eligible: playable, in Speed's room draw, and drawn for the Daily Puzzle (an async room dealt like a room). */
{
  const { isPlayable, typesInCategory } = await import("../src/lib/duel/catalogue");
  const { dailyRoundOrder } = await import("../src/lib/duel/daily.server");
  ok(isPlayable("snap") && typesInCategory("speed").includes("snap"), "Snap is playable and in Speed's draw (rooms and practice)");
  let daily = 0;
  for (let seed = 1; seed <= 400; seed++) if (dailyRoundOrder("puzzle", seed, []).includes("snap")) daily += 1;
  ok(daily > 0, `the Daily Puzzle draws Snap (${daily} of 400 days)`);
}

/* 4. The screens (happy-dom, on a stand-in clock): the stage, its log, the reveal and the intro example. */
{
  const { setClockSourcesForCheck } = await import("../src/lib/duel/clock");
  let now = 5_000_000;
  setClockSourcesForCheck({ deviceNow: () => now });
  const { mount, press, settle, React } = await import("./snap-trio-dom");
  const { SnapStage, SnapReveal, SnapIntroExample, SNAP_RULE_TEXT, snapShownRule, snapPuzzleParts } = await import("../src/puzzles/snap");
  const p = generateSnap(4242);
  const match = snapMatches(p);
  const firstMatch = match.findIndex(Boolean);
  const plain = match.findIndex((m, k) => !m && k > 3 && k < 15);
  const start = now;
  const props = (over: Record<string, unknown> = {}) => ({ puzzle: p as never, phaseStartedAt: start, now, locked: false, onSubmit: () => undefined, ...over });

  // Which rule shows when: the lead-in and the first card the number rule, the pause before card 20 the colour rule as new.
  ok(snapShownRule(p, 0).rule === 0 && snapShownRule(p, 0).fresh, "the lead-in shows the number rule as new");
  ok(snapShownRule(p, p.at[7]!).rule === 0 && !snapShownRule(p, p.at[7]!).fresh, "mid-stretch the number rule is no longer new");
  const pauseT = p.at[20]! - 300;
  ok(snapShownRule(p, pauseT).rule === 1 && snapShownRule(p, pauseT).fresh, "in the pause before card 20 the colour rule shows as new");
  ok(snapShownRule(p, p.at[20]!).rule === 1 && snapShownRule(p, p.at[40]! + 10).rule === 2, "the rule follows the card on top");

  // A tap on a match 300 ms after it flips.
  now = start + p.at[firstMatch]! + 300;
  const drafts: string[] = [];
  let submitted: string[] = [];
  let m = await mount(React.createElement(SnapStage, props({ onDraftAnswer: (a: string) => drafts.push(a), onSubmit: (a: string) => submitted.push(a) })));
  await settle(60);
  ok(m.container.querySelector("[data-snap-rule-text]")?.textContent?.includes(SNAP_RULE_TEXT[0]) === true, "the stage shows the number rule");
  const tap = m.container.querySelector("[data-snap-tap]")!;
  await press(tap);
  const lastDraft = drafts[drafts.length - 1] ?? "";
  ok(lastDraft === `log1:${now - start}`, `a tap is logged on the round clock (${lastDraft})`);
  ok(m.container.textContent?.includes("Caught1") === true || /Caught\s*1/.test(m.container.textContent ?? ""), "the live count shows the catch");
  ok(tap.getAttribute("data-feedback") === "hit", "a catch shows the hit feedback");
  // A tap on a card that is no match.
  now = start + p.at[plain]! + 300;
  await settle(60);
  await press(m.container.querySelector("[data-snap-tap]")!);
  const taps = decodeTapTimes(drafts[drafts.length - 1] ?? "", 70_000).times;
  ok(taps.length === 2 && replaySnap(p, taps).wrong === 1, "a tap on a non-match is logged and counted wrong by the same replay the server uses");
  ok(m.container.querySelector("[data-snap-tap]")?.getAttribute("data-feedback") === "wrong", "a wrong tap shows the wrong feedback");
  ok(submitted.length === 0, "nothing is submitted while the run is on");
  // The run ends: the log goes once.
  now = start + snapRunEndMs(p) + 20;
  await settle(80);
  ok(submitted.length === 1 && submitted[0] === drafts[drafts.length - 1], "when the last window closes the log is submitted once");
  await settle(80);
  ok(submitted.length === 1, "and not again");
  await m.unmount();

  // Locked: taps do nothing.
  now = start + p.at[firstMatch]! + 300;
  const lockedDrafts: string[] = [];
  m = await mount(React.createElement(SnapStage, props({ locked: true, onDraftAnswer: (a: string) => lockedDrafts.push(a) })));
  await settle(40);
  await press(m.container.querySelector("[data-snap-tap]")!);
  ok(lockedDrafts.every((d) => d === "log1:"), "a locked stage logs no tap");
  await m.unmount();
  // Another puzzle's data draws nothing.
  m = await mount(React.createElement(SnapStage, props({ puzzle: { type: "fences" } as never })));
  ok(m.container.innerHTML === "", "another puzzle's data draws nothing");
  await m.unmount();

  // The reveal, from the answer and from the server's stored figures.
  const log = snapKitLog(p, "great", 4242);
  const graded = gradeSnapAnswer(p, log);
  m = await mount(React.createElement(SnapReveal, { puzzle: p as never, myAnswer: log, myCorrect: graded.isCorrect, myReactionAvgMs: graded.reactionAvgMs, timeLimitMs: 70_000, myExtra: graded.extra }));
  ok(/of 21/.test(m.container.textContent ?? "") && m.container.textContent?.includes("Wrong taps") === true, "the reveal shows the matches caught of 21 and the wrong taps");
  await m.unmount();
  m = await mount(React.createElement(SnapReveal, { puzzle: p as never, myAnswer: log, myCorrect: true, myReactionAvgMs: null, timeLimitMs: 70_000 }));
  ok(/of 21/.test(m.container.textContent ?? ""), "the reveal works from the answer alone (no stored figures)");
  await m.unmount();
  m = await mount(React.createElement(SnapIntroExample));
  ok(m.container.querySelectorAll(".snap-example-row").length === 3, "the intro example shows the three rules");
  await m.unmount();
  const { PUZZLE_INSTRUCTIONS } = await import("../src/lib/duel/instructions");
  ok(snapPuzzleParts.timeLimitMs === SNAP_TIME_MS && PUZZLE_INSTRUCTIONS.snap.how.length >= 2, "the parts a definition needs are there");
  setClockSourcesForCheck({ deviceNow: () => Date.now() });
}

console.log("figures (median score, 60 seeds):", KIT_LEVELS.map((l) => `${l} ${med(figures[l]!)}`).join(" · "));
if (failures.length) {
  console.log(`\nFAIL snap-check: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log(`snap-check: all passed (${assertions} assertions)`);
