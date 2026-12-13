/**
 * Three Cups (Dec 2026, cupsRev 1): the deal, the pick log, the replay, the scoring standard's grade and the screens.
 *
 *  1. The deal: 240 seeds at each level deal deterministically and keep their rules (cups per round, the 4th and 5th
 *     cup from the level's rounds, swaps and swap times on their straight lines, the level's fakes never first in a
 *     round, the clock long enough for the slowest legal run); the picture's cup poses end where the rules say the
 *     charge is; guessing every round finishes less than once in 1,000 runs at every level (exact).
 *  2. The log is read the way tapLog.ts reads one: repaired and counted, never trusted.
 *  3. The replay: the first pick in a round's window is its pick; picks before the window or off the table count for
 *     nothing; no pick by the window's end is a miss; the next round starts a fixed time after; the phone's live walk
 *     agrees with the server's at every moment.
 *  4. The grade: a quick perfect run is 200 on every seed at every level; nothing, random and spam picks never finish
 *     and score 0 at the median; the parts add up; a finish is 150–200 and anything short 0–130; a wrong pick or a
 *     slower pick never raises a score; picks after the server's receipt are dropped.
 *  5. The screens (happy-dom, on a stand-in clock): the cups show the charge, swap and take a tap in the window only,
 *     keys 1–5 pick, the log is submitted once, a locked stage logs nothing, the reveal and the intro example draw.
 *
 *   bun scripts/cups-check.ts
 */
import { generateCups } from "../src/lib/duel/cups.server";
import {
  CUPS_FAKE_REACH,
  CUPS_INTRO_MS,
  CUPS_LOG_MAX,
  CUPS_LOWER_MS,
  CUPS_PICK_MS,
  CUPS_RESULT_MS,
  CUPS_SHOW_MS,
  cupsAnswerOf,
  cupsDealProblems,
  cupsFullByMs,
  cupsLimitFor,
  cupsOpenMs,
  cupsPoses,
  cupsShuffleMs,
  cupsTimeLimitMs,
  decodeCupsLog,
  encodeCupsLog,
  isCupsPuzzle,
  replayCups,
  type CupsPick,
  type CupsPuzzleData,
} from "../src/lib/duel/cups";
import { CUPS_LEVELS, CUPS_LEVEL_NAMES } from "../src/lib/duel/cupsLevels";
import { gradeCupsAnswer, gradeCupsLog } from "../src/lib/duel/standard/cups.server";
import { CUPS_CLEAN_MAX, CUPS_CLEAN_PER_ERROR, cupsGuessFinishChance } from "../src/lib/duel/standard/cupsRules";
import { CUPS_KIT_LEVELS, cupsKitLog, cupsKitPicks, cupsPerfectPicks } from "./cups-kits";

const failures: string[] = [];
let assertions = 0;
const ok = (cond: boolean, label: string) => {
  assertions++;
  if (!cond) {
    failures.push(label);
    console.log(`FAIL ${label}`);
  }
};
const lv = (name: string) => (name === "normal" ? null : (name as "easy" | "hard" | "expert"));
const med = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;

/* 1. The deal. */
const SEEDS = Array.from({ length: 240 }, (_, i) => 1 + i * 104729);
for (const name of CUPS_LEVEL_NAMES) {
  const level = CUPS_LEVELS[name];
  let rulesOk = true;
  let picturesOk = true;
  let fakesOk = true;
  let swapsOk = true;
  for (const seed of SEEDS) {
    const p = generateCups(seed, lv(name));
    const again = generateCups(seed, lv(name));
    if (JSON.stringify(p) !== JSON.stringify(again)) rulesOk = false;
    if (cupsDealProblems(p).length || p.rounds.length !== level.rounds || p.allowedErrors !== level.allowedErrors) rulesOk = false;
    if ((p.level ?? "normal") !== name || p.cupsRev !== 1 || p.timeLimitMs !== cupsLimitFor(p.rounds)) rulesOk = false;
    let fakes = 0;
    p.rounds.forEach((r, i) => {
      const want = level.fifthFrom !== null && i >= level.fifthFrom ? 5 : level.fourthFrom !== null && i >= level.fourthFrom ? 4 : 3;
      if (r.cups !== want) rulesOk = false;
      const real = r.moves.filter((m) => !m[2]).length;
      const wantSwaps = Math.round(level.swaps0 + ((level.swaps1 - level.swaps0) * i) / (level.rounds - 1));
      const wantMs = Math.round(level.swapMs0 + ((level.swapMs1 - level.swapMs0) * i) / (level.rounds - 1));
      if (real !== wantSwaps || r.swapMs !== wantMs) swapsOk = false;
      if (i > 0 && r.swapMs > p.rounds[i - 1]!.swapMs) swapsOk = false;
      const f = r.moves.filter((m) => m[2]).length;
      fakes += f;
      if (f > 2 || (f && i < level.fakesFrom) || r.moves[0]![2]) fakesOk = false;
      // The picture: the charge's cup ends in the answer's slot; a fake leaves every cup where it was.
      const end = cupsPoses(r, cupsShuffleMs(r) + 1);
      if (Math.round(end[r.start]!.slot) !== cupsAnswerOf(r) || end.some((c) => c.lift !== 0)) picturesOk = false;
      r.moves.forEach((m, k) => {
        const before = cupsPoses(r, k * r.swapMs);
        const after = cupsPoses(r, (k + 1) * r.swapMs);
        const mid = cupsPoses(r, k * r.swapMs + Math.floor(r.swapMs / 2));
        if (m[2]) {
          if (JSON.stringify(before.map((c) => c.slot)) !== JSON.stringify(after.map((c) => c.slot))) picturesOk = false;
          const moved = mid.map((c, j) => Math.abs(c.slot - before[j]!.slot));
          if (Math.max(...moved) > ((CUPS_FAKE_REACH + 1) / 100) * Math.abs(m[1] - m[0]) || Math.max(...moved) === 0) picturesOk = false;
        } else if (mid.filter((c) => c.lift !== 0).length !== 2) picturesOk = false;
      });
    });
    if (fakes !== level.fakes) fakesOk = false;
  }
  ok(rulesOk, `${name}: every deal is deterministic and keeps its rules (rounds, cups per round, stamps, the clock)`);
  ok(swapsOk, `${name}: swaps and swap times follow their straight lines, never slower than the round before`);
  ok(fakesOk, `${name}: the level's ${level.fakes} fakes, at most two a round, from round ${level.fakesFrom + 1}, never first`);
  ok(picturesOk, `${name}: the drawn cups end where the rules put the charge, fakes go part way and back, swaps arc`);
  const cups = Array.from({ length: level.rounds }, (_, i) => (level.fifthFrom !== null && i >= level.fifthFrom ? 5 : level.fourthFrom !== null && i >= level.fourthFrom ? 4 : 3));
  const chance = cupsGuessFinishChance(cups, level.allowedErrors);
  ok(chance < 0.001, `${name}: guessing every round finishes less than once in 1,000 runs (${(chance * 100).toFixed(4)} %)`);
}
ok(Math.abs(cupsGuessFinishChance([3, 3], 0) - 1 / 9) < 1e-12 && Math.abs(cupsGuessFinishChance([3, 4], 1) - (1 - (2 / 3) * (3 / 4))) < 1e-12, "the guess chance is exact on small cases");
{
  const { cupsPuzzleParts } = await import("../src/puzzles/cups");
  const longest = Math.max(...SEEDS.map((s) => cupsTimeLimitMs(generateCups(s, null))));
  ok(longest <= cupsPuzzleParts.timeLimitMs, `the definition's clock covers every Normal run (${longest} ms ≤ ${cupsPuzzleParts.timeLimitMs} ms)`);
}

/* 2. The log. */
{
  const picks: CupsPick[] = [
    { slot: 2, t: 4_100 },
    { slot: 0, t: 9_030 },
  ];
  const enc = encodeCupsLog(picks);
  ok(enc === "cups1:2@4100,0@9030", "the log reads slot@ms");
  const back = decodeCupsLog(enc, 100_000);
  ok(JSON.stringify(back.picks) === JSON.stringify(picks) && back.diag.received === 2 && back.diag.dropped === 0, "a log reads back unchanged");
  const messy = decodeCupsLog("cups1:1@500,x,7@40,2@300,3@999999", 200_000);
  ok(messy.picks.length === 3 && messy.picks[2]!.t === 500 && messy.diag.clamped === 2 && messy.diag.dropped === 2, `unreadable picks drop, out-of-order picks move up (${JSON.stringify(messy)})`);
  ok(decodeCupsLog("cups1:1@500,2@6000", 5_000).picks.length === 1, "a pick after the latest moment is dropped");
  ok(decodeCupsLog("run1:L100", 9_000).picks.length === 0 && decodeCupsLog("run1:L100", 9_000).diag.dropped === 1, "another game's log reads as nothing");
  ok(decodeCupsLog("", 9_000).diag.received === 0 && decodeCupsLog("cups1:", 9_000).picks.length === 0, "an empty log is no picks");
  const many = encodeCupsLog(Array.from({ length: CUPS_LOG_MAX + 20 }, (_, i) => ({ slot: 0, t: i })));
  ok(decodeCupsLog(many, 1e7).picks.length === CUPS_LOG_MAX, "the log is capped");
}

/* 3. The replay. */
{
  const p = generateCups(31337, null);
  const r0 = p.rounds[0]!;
  const open0 = cupsOpenMs(CUPS_INTRO_MS, r0);
  ok(open0 === CUPS_INTRO_MS + CUPS_SHOW_MS + CUPS_LOWER_MS + cupsShuffleMs(r0), "a round opens after the show, the lowering and its moves");
  const perfect = cupsPerfectPicks(p, 300);
  const rp = replayCups(p, perfect);
  ok(rp.correct === p.rounds.length && rp.complete && rp.endMs === perfect[perfect.length - 1]!.t, "right picks in every window are all right, and the run ends at the last pick");
  ok(rp.rounds.every((r, i) => i === 0 || r.startMs === perfect[i - 1]!.t + CUPS_RESULT_MS), "each round starts a fixed time after the pick before");
  // A pick before the window, or off the table, counts for nothing.
  const early = replayCups(p, [{ slot: cupsAnswerOf(r0), t: open0 - 1 }]);
  ok(early.stray === 1 && early.rounds[0]!.pick === null && early.missed >= 1, "a pick before the cups stop counts for nothing");
  const off = replayCups(p, [{ slot: r0.cups, t: open0 + 10 }, { slot: cupsAnswerOf(r0), t: open0 + 20 }]);
  ok(off.stray === 1 && off.rounds[0]!.correct, "a pick off the table counts for nothing, the next pick in the window counts");
  // Two picks in one window: the first is the round's; the second is stray (before the next window).
  const two = replayCups(p, [{ slot: cupsAnswerOf(r0), t: open0 + 10 }, { slot: 0, t: open0 + 20 }]);
  ok(two.rounds[0]!.correct && two.stray === 1, "only the first pick in a window counts");
  // No pick: a miss at the window's end, the next round a fixed time after.
  const none = replayCups(p, []);
  ok(none.missed === p.rounds.length && none.complete && none.rounds[1]!.startMs === none.rounds[0]!.closeMs + CUPS_RESULT_MS, "no picks: every round is missed on time");
  const late = replayCups(p, [{ slot: cupsAnswerOf(r0), t: open0 + CUPS_PICK_MS + 1 }]);
  ok(late.rounds[0]!.pick === null && late.stray === 1, "a pick after the window misses its round and counts for nothing");
  // Live phases.
  const at = (t: number) => replayCups(p, [], t).live.phase;
  ok(at(0) === "intro" && at(CUPS_INTRO_MS + 10) === "show" && at(CUPS_INTRO_MS + CUPS_SHOW_MS + 10) === "lower" && at(open0 - 5) === (cupsShuffleMs(r0) > 5 ? "shuffle" : "lower") && at(open0) === "pick", "the live phases: intro, show, lower, shuffle, pick");
  ok(replayCups(p, [{ slot: 0, t: open0 + 5 }], open0 + 100).live.phase === "result" && replayCups(p, [{ slot: 0, t: open0 + 5 }], open0 + 5 + CUPS_RESULT_MS).live.phase === "show", "after a pick: the result, then the next round");
  ok(replayCups(p, perfect, 1e9).live.phase === "done", "after the last round: done");
  // The phone's live walk agrees with the server's walk at every moment.
  let agree = true;
  for (const kit of ["average", "random", "great"] as const) {
    for (const seed of [3, 77, 909]) {
      const q = generateCups(seed, null);
      const ps = cupsKitPicks(q, kit, seed);
      const full = replayCups(q, ps);
      for (let t = 0; t < cupsTimeLimitMs(q); t += 333) {
        const part = replayCups(q, ps.filter((x) => x.t <= t), t);
        if (JSON.stringify(part.rounds) !== JSON.stringify(full.rounds.slice(0, part.rounds.length))) agree = false;
      }
    }
  }
  ok(agree, "the live walk at any moment is a prefix of the whole walk");
}

/* 4. The grade. */
const figures: Record<string, Record<string, number[]>> = {};
for (const name of CUPS_LEVEL_NAMES) {
  figures[name] = Object.fromEntries(CUPS_KIT_LEVELS.map((k) => [k, [] as number[]]));
  let perfect200 = true;
  let ranges = true;
  let partsAdd = true;
  let guessNeverFinishes = true;
  for (let i = 0; i < 100; i++) {
    const seed = 50_000 + i * 7;
    const p = generateCups(seed, lv(name));
    const g = gradeCupsLog(p, encodeCupsLog(cupsPerfectPicks(p, 300)));
    if (g.score !== 200) perfect200 = false;
    for (const kit of CUPS_KIT_LEVELS) {
      const k = gradeCupsLog(p, cupsKitLog(p, kit, seed));
      if (i < 40) figures[name]![kit]!.push(k.score);
      if (k.finished ? k.score < 150 || k.score > 200 : k.score < 0 || k.score > 130) ranges = false;
      const parts = k.parts as { kind: string; base: number; efficiency?: number; speed?: number };
      if (parts.base + (parts.efficiency ?? 0) + (parts.speed ?? 0) !== k.score) partsAdd = false;
      if ((kit === "random" || kit === "spam" || kit === "nothing") && k.finished) guessNeverFinishes = false;
    }
  }
  ok(perfect200, `${name}: quick right picks score 200 on 100 seeds`);
  ok(ranges, `${name}: a finish is 150–200, anything short 0–130`);
  ok(partsAdd, `${name}: the parts add up to the score`);
  ok(guessNeverFinishes, `${name}: no picks, random picks and the leftmost cup every time never finish (100 seeds)`);
  ok(med(figures[name]!["random"]!) === 0 && med(figures[name]!["spam"]!) === 0 && Math.max(...figures[name]!["nothing"]!) === 0, `${name}: random and spam score 0 at the median; nothing scores 0`);
}
{
  const p = generateCups(2026, null);
  const base = cupsPerfectPicks(p, 600);
  const gBase = gradeCupsLog(p, encodeCupsLog(base));
  ok(gBase.score === 200, `quick right picks at 0.6 s score 200 (${gBase.score})`);
  // One wrong pick: clean picks lose a step, and the score never rises.
  const wrongAt = (k: number) => base.map((x, i) => (i === k ? { ...x, slot: (x.slot + 1) % p.rounds[i]!.cups } : x));
  const one = gradeCupsLog(p, encodeCupsLog(wrongAt(5)));
  ok(one.finished && one.parts.kind === "finish" && one.parts.efficiency === CUPS_CLEAN_MAX - CUPS_CLEAN_PER_ERROR && one.score < gBase.score, `one wrong pick: still a finish, ${CUPS_CLEAN_PER_ERROR} off clean picks (${one.score})`);
  // More wrong picks than allowed: unfinished, and right less wrong over the rounds.
  const many = base.map((x, i) => (i < 4 ? { ...x, slot: (x.slot + 1) % p.rounds[i]!.cups } : x));
  const gm = gradeCupsLog(p, encodeCupsLog(many));
  ok(!gm.finished && gm.score === Math.round((130 * (p.rounds.length - 4 - 4)) / p.rounds.length), `four wrong: unfinished, (right − wrong) ÷ rounds × 130 (${gm.score})`);
  // Monotone: making any one pick wrong, or slower, never raises the score (on a sample of kit runs).
  let monotone = true;
  for (const seed of [5, 6, 7, 8]) {
    const q = generateCups(seed, null);
    const ps = cupsKitPicks(q, "good", seed);
    const s0 = gradeCupsLog(q, encodeCupsLog(ps)).score;
    const rp = replayCups(q, ps);
    rp.rounds.forEach((r, i) => {
      if (r.pick === null || !r.correct) return;
      const k = ps.findIndex((x) => x.t === r.pickMs);
      const wrong = ps.map((x, j) => (j === k ? { ...x, slot: (x.slot + 1) % q.rounds[i]!.cups } : x));
      if (gradeCupsLog(q, encodeCupsLog(wrong)).score > s0) monotone = false;
      const slower = ps.map((x, j) => (j >= k ? { ...x, t: x.t + 400 } : x)).filter((x, j) => j !== k || x.t <= r.closeMs);
      if (gradeCupsLog(q, encodeCupsLog(slower)).score > s0) monotone = false;
    });
  }
  ok(monotone, "a wrong pick or a slower pick never raises a score");
  // Speed: full by the quick line, less after.
  const slow = cupsPerfectPicks(p, 3_000);
  const gs = gradeCupsLog(p, encodeCupsLog(slow));
  ok(gs.finished && gs.parts.kind === "finish" && (gs.parts.speed ?? 0) < 30 && (gs.parts.speed ?? 0) > 0, `slow right picks finish with part of the speed (${gs.score})`);
  ok(cupsFullByMs(p) < cupsTimeLimitMs(p), "the quick line comes before the buzzer");
  // The room's receipt: picks after it are dropped.
  const limit = cupsTimeLimitMs(p);
  const lastT = base[base.length - 1]!.t;
  const cut = gradeCupsAnswer(p, encodeCupsLog(base), limit - (lastT - 3_000));
  ok(!cut.isCorrect && (cut.extra?.["played"] as number) < p.rounds.length, `picks after the server's receipt are dropped (${cut.score})`);
  const full = gradeCupsAnswer(p, encodeCupsLog(base));
  ok(full.isCorrect && full.score === 200 && full.correctCount === p.rounds.length && full.errors === 0 && Array.isArray(full.extra?.["picks"]) && full.storedMs === limit - lastT, "the graded answer carries the parts, the picks and the time left");
  let threw = false;
  try {
    gradeCupsAnswer({ type: "fences" }, "cups1:");
  } catch {
    threw = true;
  }
  ok(threw, "another puzzle's data is refused");
  ok(isCupsPuzzle(p) && !isCupsPuzzle({ type: "cups" }) && !isCupsPuzzle(null), "the type guard");
  ok(gradeCupsLog(p, "").score === 0 && gradeCupsLog(p, "cups1:").score === 0, "an empty log scores 0");
}

/* 5. The screens (happy-dom, on a stand-in clock). */
{
  const { setClockSourcesForCheck } = await import("../src/lib/duel/clock");
  let now = 9_000_000;
  setClockSourcesForCheck({ deviceNow: () => now });
  const { mount, settle, act, React, dom } = await import("./new-games-dom");
  const { CupsStage, CupsReveal, CupsIntroExample, cupsPuzzleParts } = await import("../src/puzzles/cups");
  const p: CupsPuzzleData = generateCups(4242, null);
  const start = now;
  const drafts: string[] = [];
  const submitted: string[] = [];
  const m = await mount(React.createElement(CupsStage, { puzzle: p as never, phaseStartedAt: start, now, locked: false, onSubmit: (a: string) => submitted.push(a), onDraftAnswer: (a: string) => drafts.push(a) }));
  await settle(30);
  const stage = () => m.container.querySelector("[data-cups-stage]")!;
  ok(stage().getAttribute("data-phase") === "intro" && m.container.querySelectorAll("[data-cups-cup]").length === 3, "the stage opens on three cups");
  now = start + CUPS_INTRO_MS + 300;
  await settle(30);
  ok(stage().getAttribute("data-phase") === "show" && m.container.querySelector("[data-cups-charge]") !== null && m.container.querySelector('[data-cups-cup][data-raised="true"]')?.getAttribute("data-cups-cup") === String(p.rounds[0]!.start), "the charge shows under its lifted cup");
  const PE = (globalThis as unknown as { PointerEvent: typeof PointerEvent }).PointerEvent;
  const tap = async (slot: number) => {
    const cup = m.container.querySelector(`[data-cups-cup][data-slot="${slot}"]`);
    await act(async () => {
      cup?.dispatchEvent(new PE("pointerdown", { bubbles: true, pointerId: 1 }));
    });
  };
  await tap(0);
  ok(drafts.every((d) => d === "cups1:"), "a tap before the cups stop logs nothing");
  now = start + cupsOpenMs(CUPS_INTRO_MS, p.rounds[0]!) - 10;
  await settle(30);
  ok(stage().getAttribute("data-phase") === "shuffle" && m.container.querySelector("[data-cups-charge]") === null, "while the cups swap the charge is hidden");
  const open0 = cupsOpenMs(CUPS_INTRO_MS, p.rounds[0]!);
  now = start + open0 + 250;
  await settle(30);
  ok(stage().getAttribute("data-phase") === "pick", "the cups wait for a pick");
  const right0 = cupsAnswerOf(p.rounds[0]!);
  await tap(right0);
  ok(drafts[drafts.length - 1] === `cups1:${right0}@${open0 + 250}`, `a tap logs the slot on the round clock (${drafts[drafts.length - 1]})`);
  await settle(20);
  ok(stage().getAttribute("data-phase") === "result" && m.container.querySelector('[data-cups-hint][data-tone="good"]') !== null, "the result shows the pick right");
  await tap((right0 + 1) % 3);
  ok(drafts[drafts.length - 1] === `cups1:${right0}@${open0 + 250}`, "a tap during the result logs nothing");
  // Round 2 by key: the wrong cup.
  const s1 = open0 + 250 + CUPS_RESULT_MS;
  const open1 = cupsOpenMs(s1, p.rounds[1]!);
  now = start + open1 + 400;
  await settle(30);
  const wrong1 = (cupsAnswerOf(p.rounds[1]!) + 1) % p.rounds[1]!.cups;
  await act(async () => {
    dom.dispatchEvent(new (dom as unknown as { KeyboardEvent: typeof KeyboardEvent }).KeyboardEvent("keydown", { key: String(wrong1 + 1) }) as never);
  });
  ok(drafts[drafts.length - 1] === `cups1:${right0}@${open0 + 250},${wrong1}@${open1 + 400}`, `key ${wrong1 + 1} picks cup ${wrong1 + 1} (${drafts[drafts.length - 1]})`);
  await settle(20);
  ok(m.container.querySelector('[data-cups-hint][data-tone="warn"]') !== null && m.container.querySelectorAll('[data-cups-cup][data-raised="true"]').length === 2, "a wrong pick lifts your cup and the charge's");
  // The buzzer: the log goes once.
  now = start + cupsTimeLimitMs(p) + 10;
  await settle(30);
  ok(submitted.length === 1 && submitted[0] === drafts[drafts.length - 1], "the log is submitted at the end");
  await settle(30);
  ok(submitted.length === 1, "and not again");
  await m.unmount();
  // A run played through: submitted when the last round settles, before the buzzer.
  const quick = cupsPerfectPicks(p, 300);
  const done: string[] = [];
  now = start;
  const md = await mount(React.createElement(CupsStage, { puzzle: p as never, phaseStartedAt: start, now, locked: false, onSubmit: (a: string) => done.push(a) }));
  for (const q of quick) {
    now = start + q.t;
    await settle(5);
    await act(async () => {
      md.container.querySelector(`[data-cups-cup][data-slot="${q.slot}"]`)?.dispatchEvent(new PE("pointerdown", { bubbles: true, pointerId: 2 }));
    });
  }
  now += 50;
  await settle(30);
  ok(done.length === 1 && done[0] === encodeCupsLog(quick) && now - start < cupsTimeLimitMs(p), `a run played through is submitted when its last round settles (${done[0]?.slice(0, 40)}…)`);
  ok(gradeCupsLog(p, done[0] ?? "").score === 200, "and the server grades the stage's own log 200");
  await md.unmount();
  // Locked: taps do nothing.
  const lockedDrafts: string[] = [];
  now = start + open0 + 100;
  const ml = await mount(React.createElement(CupsStage, { puzzle: p as never, phaseStartedAt: start, now, locked: true, onSubmit: () => undefined, onDraftAnswer: (a: string) => lockedDrafts.push(a) }));
  await settle(30);
  await act(async () => {
    ml.container.querySelector("[data-cups-cup]")?.dispatchEvent(new PE("pointerdown", { bubbles: true, pointerId: 9 }));
  });
  ok(lockedDrafts.every((d) => d === "cups1:"), "a locked stage logs nothing");
  await ml.unmount();
  const other = await mount(React.createElement(CupsStage, { puzzle: { type: "fences" } as never, phaseStartedAt: start, now, locked: false, onSubmit: () => undefined }));
  ok(other.container.innerHTML === "", "another puzzle's data draws nothing");
  await other.unmount();
  // The reveal, from the server's stored figures and from the answer alone.
  const log = cupsKitLog(p, "average", 4242);
  const graded = gradeCupsAnswer(p, log);
  let r = await mount(React.createElement(CupsReveal, { puzzle: p as never, myAnswer: log, myCorrect: graded.isCorrect, myReactionAvgMs: null, timeLimitMs: cupsTimeLimitMs(p), myExtra: graded.extra }));
  const text = r.container.textContent ?? "";
  ok(text.includes(`${graded.correctCount} of ${p.rounds.length}`) && r.container.querySelector("[data-speed-reveal-numbers]") !== null, "the reveal shows the right picks of the rounds");
  ok(text.includes("same shuffles for everyone"), "the reveal says the shuffles are the same for everyone");
  await r.unmount();
  r = await mount(React.createElement(CupsReveal, { puzzle: p as never, myAnswer: log, myCorrect: graded.isCorrect, myReactionAvgMs: null, timeLimitMs: cupsTimeLimitMs(p) }));
  ok((r.container.textContent ?? "").includes(`${graded.correctCount} of ${p.rounds.length}`), "the reveal works from the answer alone");
  await r.unmount();
  r = await mount(React.createElement(CupsIntroExample));
  ok(r.container.querySelectorAll("[data-cups-cup]").length === 3 && r.container.querySelector("[data-cups-charge]") !== null, "the intro example shows three cups and the charge");
  await r.unmount();
  ok(cupsPuzzleParts.instructions.how.length >= 3 && /150/.test(cupsPuzzleParts.instructions.score), "the parts a definition needs are there");
  setClockSourcesForCheck({ deviceNow: () => Date.now() });
}

console.log("figures (median score, 40 seeds a level):");
for (const name of CUPS_LEVEL_NAMES) console.log(`  ${name.padEnd(7)} ${CUPS_KIT_LEVELS.map((k) => `${k} ${med(figures[name]![k]!)}`).join(" · ")}`);
if (failures.length) {
  console.log(`\nFAIL cups-check: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log(`cups-check: all passed (${assertions} assertions)`);
process.exit(0);
