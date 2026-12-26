/**
 * cups-server-check (Three Cups, Dec 2026, the second half): every deal reaches 200 through the SERVER's own grade, at
 * every level, on the paths a registered game is dealt and graded by. No browser, ~10 s.
 *
 *  1. Rooms: 1,000 room seeds at each level, dealt by the round engine's deal (dealRounds, as a room's start deals them),
 *     played perfectly (every pick right, 0.3 s and 0.7 s after the cups stop) and graded by the room's grade
 *     (gradeRound, with the server's receipt just after the last pick): 200 every time, a finish of 150 + 30 speed + 20
 *     clean, on the scoring standard (cupsRev 1).
 *  2. Practice: the same runs through gradeAnswer with no receipt (practice's live deal) score 200 too.
 *  3. The two graders agree: gradeAnswer (through the standard's CUPS_STANDARD_GAMES) and the standalone
 *     gradeCupsAnswer give the same score on kit runs of every skill, finished or not, with and without a receipt.
 *  4. Nothing private: the phone's half of a deal is the whole deal (the swaps must be animated), and every player of a
 *     room seed gets the same run.
 *  5. Rooms, Practice and the Daily can deal it: an active Attention game, drawn by the room's selection and the Daily
 *     Puzzle's draw for some seeds; the Daily's deal is Normal and reaches 200 too.
 *  6. The grade is not a constant: one wrong pick is a finish below 200; more wrong picks than allowed are unfinished.
 *  7. Out of misses (Joe, 18 Dec 2026): at every level a room run that misses once more than allowed ends on that miss
 *     (nothing after it is read) and scores below 150 through the room's grade; every room deal carries the level's
 *     fixed clock, 120 s or under, and its slowest legal run fits it.
 *
 *   bun scripts/cups-server-check.ts
 */
import { cupsLimitFor, cupsTimeLimitMs, encodeCupsLog, isCupsPuzzle, type CupsPuzzleData } from "../src/lib/duel/cups";
import { CUPS_LEVEL_NAMES, CUPS_LEVELS } from "../src/lib/duel/cupsLevels";
import { dealDaily } from "../src/lib/duel/daily.server";
import { pinPreAttentionPlay } from "../src/lib/duel/attentionPlay/pin";
import { dealRounds, gradeAnswer, generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeRound } from "../src/lib/duel/roomGrade.server";
import { ACTIVE_PUZZLE_TYPES, isPlayable, puzzleInfo, puzzleTimeLimitMs, typesInCategory } from "../src/lib/duel/catalogue";
import { pickRoundOrder } from "../src/lib/duel/selection";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { gradeCupsAnswer } from "../src/lib/duel/standard/cups.server";
import type { PuzzleData } from "../src/lib/duel/types";
import { CUPS_KIT_LEVELS, cupsKitLog, cupsPerfectPicks } from "./cups-kits";

// 22 Dec 2026: the Attention gameplay build deals Three Cups one stamp later (attention-play-check); this check reads the stamp before it.
pinPreAttentionPlay(true);

const failures: string[] = [];
let assertions = 0;
const ok = (cond: boolean, label: string) => {
  assertions++;
  if (!cond) {
    failures.push(label);
    console.log(`FAIL ${label}`);
  }
};
const level = (name: string) => (name === "normal" ? null : (name as "easy" | "hard" | "expert"));
const T0 = Date.parse("2026-12-18T12:00:00Z");

/** A room's grade of `answer`, received `lagMs` after the run's last pick. */
function roomGrade(p: PuzzleData, answer: string, lastMs: number, lagMs = 150) {
  const limit = puzzleTimeLimitMs(p);
  return gradeRound(p, { mode: "phase", phase: "puzzle", phaseStartedAt: new Date(T0).toISOString(), nowMs: T0 + lastMs + lagMs }, answer, limit - lastMs).graded;
}

const is200 = (g: { score: number; isCorrect: boolean; extra: Record<string, unknown> | null }) => {
  const parts = g.extra?.["parts"] as { kind?: string; base?: number; speed?: number; efficiency?: number } | undefined;
  return g.score === 200 && g.isCorrect && parts?.kind === "finish" && parts.base === 150 && parts.speed === 30 && parts.efficiency === 20 && g.extra?.["standard"] === 1;
};

/* 1 and 2. Rooms and practice: every deal reaches 200 at every level. */
const SEEDS = Array.from({ length: 1000 }, (_, i) => 7_001 + i * 7_919);
const proof: string[] = [];
for (const name of CUPS_LEVEL_NAMES) {
  let dealt = 0;
  let room200 = 0;
  let practice200 = 0;
  let edge200 = 0;
  const first: string[] = [];
  for (const seed of SEEDS) {
    const [p] = dealRounds(["cups"], { seed, unblockRow: null, ...(level(name) ? { level: level(name)! } : {}) });
    if (!p || !isCupsPuzzle(p)) {
      first.push(`seed ${seed}: not a Three Cups deal`);
      continue;
    }
    dealt++;
    const c = p as CupsPuzzleData;
    if ((c.level ?? "normal") !== name || c.cupsRev !== 1) first.push(`seed ${seed}: level ${c.level ?? "normal"}, cupsRev ${c.cupsRev}`);
    const quick = cupsPerfectPicks(c, 300);
    const edge = cupsPerfectPicks(c, 700);
    const answer = encodeCupsLog(quick);
    const last = quick[quick.length - 1]!.t;
    const room = roomGrade(p, answer, last);
    if (is200(room)) room200++;
    else if (first.length < 3) first.push(`seed ${seed}: room ${room.score} ${JSON.stringify(room.extra?.["parts"])}`);
    const practice = gradeAnswer(p, answer, puzzleTimeLimitMs(p) - last);
    if (is200(practice)) practice200++;
    else if (first.length < 3) first.push(`seed ${seed}: practice ${practice.score}`);
    const e = roomGrade(p, encodeCupsLog(edge), edge[edge.length - 1]!.t);
    if (is200(e)) edge200++;
    else if (first.length < 3) first.push(`seed ${seed}: 0.7 s picks ${e.score}`);
  }
  ok(dealt === SEEDS.length && first.length === 0 && room200 === dealt, `${name}: ${room200} of ${SEEDS.length} room deals reach 200 through the room's grade (picks 0.3 s after the cups stop)${first.length ? `: ${first.join("; ")}` : ""}`);
  ok(practice200 === dealt, `${name}: ${practice200} of ${dealt} reach 200 through practice's grade`);
  ok(edge200 === dealt, `${name}: ${edge200} of ${dealt} reach 200 with every pick 0.7 s after the cups stop (the speed line's edge)`);
  proof.push(`${name} ${room200}/${SEEDS.length} room, ${practice200}/${dealt} practice, ${edge200}/${dealt} at 0.7 s`);
}

/* 3. The two graders agree. */
{
  let agree = true;
  let tried = 0;
  const off: string[] = [];
  for (const name of CUPS_LEVEL_NAMES) {
    for (let i = 0; i < 12; i++) {
      const seed = 90_000 + i * 31;
      const p = generatePuzzle("cups", { bankSeed: seed, ...(level(name) ? { level: level(name)! } : {}) }) as CupsPuzzleData;
      for (const kit of CUPS_KIT_LEVELS) {
        const answer = cupsKitLog(p, kit, seed);
        tried++;
        const a = gradeAnswer(p as PuzzleData, answer, 0);
        const b = gradeCupsAnswer(p, answer);
        const limit = cupsTimeLimitMs(p);
        const ra = gradeAnswer(p as PuzzleData, answer, 0, undefined, limit / 2);
        const rb = gradeCupsAnswer(p, answer, limit / 2);
        if (a.score !== b.score || a.isCorrect !== b.isCorrect || ra.score !== rb.score || ra.isCorrect !== rb.isCorrect) {
          agree = false;
          if (off.length < 3) off.push(`${name} ${kit} ${seed}: ${a.score}/${b.score}, receipt ${ra.score}/${rb.score}`);
        }
      }
    }
  }
  ok(agree, `the server's grade and the standalone grade agree on ${tried} kit runs (every skill, with and without a receipt)${off.length ? `: ${off.join("; ")}` : ""}`);
}

/* 4. Nothing private; the same run for every player of a room seed. */
{
  const p = dealRounds(["cups"], { seed: 4242, unblockRow: null })[0]!;
  const split = splitPuzzle(p);
  ok(JSON.stringify(split.pub) === JSON.stringify(p), "the phone's half of a deal is the whole deal (nothing private)");
  ok(JSON.stringify(dealRounds(["cups"], { seed: 4242, unblockRow: null })[0]) === JSON.stringify(p), "a room seed deals the same run every time");
}

/* 5. Rooms, Practice and the Daily can deal it. */
{
  ok(isPlayable("cups") && ACTIVE_PUZZLE_TYPES.includes("cups") && puzzleInfo("cups").category === "attention" && typesInCategory("attention").includes("cups"), "Three Cups is an active Attention game");
  let inRooms = 0;
  for (let s = 1; s <= 400; s++) if (pickRoundOrder({ categories: ["attention"], seed: s }).includes("cups")) inRooms++;
  ok(inRooms > 0, `the room's selection draws it (${inRooms} of 400 seeds, Attention only)`);
  let daily: PuzzleData | null = null;
  for (let s = 1; s <= 600 && !daily; s++) {
    const d = dealDaily("puzzle", { seed: s * 977 });
    const at = d.roundOrder.indexOf("cups");
    if (at >= 0) daily = d.puzzles[at]!;
  }
  ok(daily !== null, "the Daily Puzzle's draw deals it for some seeds");
  if (daily && isCupsPuzzle(daily)) {
    const quick = cupsPerfectPicks(daily, 300);
    const g = roomGrade(daily, encodeCupsLog(quick), quick[quick.length - 1]!.t);
    ok(daily.level === undefined && is200(g), `the Daily's run is Normal and reaches 200 (${g.score})`);
  }
  const practice = generatePuzzle("cups", {});
  ok(isCupsPuzzle(practice) && practice.cupsRev === 1, "practice deals it (no room seed)");
}

/* 6. The grade is not a constant. */
{
  const [p] = dealRounds(["cups"], { seed: 77, unblockRow: null }) as CupsPuzzleData[];
  const quick = cupsPerfectPicks(p!, 300);
  const last = quick[quick.length - 1]!.t;
  const oneWrong = quick.map((x, i) => (i === 3 ? { ...x, slot: (x.slot + 1) % p!.rounds[i]!.cups } : x));
  const g1 = roomGrade(p!, encodeCupsLog(oneWrong), last);
  ok(g1.isCorrect && g1.score < 200 && g1.score >= 150, `one wrong pick is a finish below 200 (${g1.score})`);
  const many = quick.map((x, i) => (i < 4 ? { ...x, slot: (x.slot + 1) % p!.rounds[i]!.cups } : x));
  const g2 = roomGrade(p!, encodeCupsLog(many), last);
  ok(!g2.isCorrect && g2.score < 150, `four wrong picks are unfinished (${g2.score})`);
  const g0 = roomGrade(p!, "cups1:", 1_000);
  ok(g0.score === 0 && !g0.isCorrect, "no picks score 0");
}

/* 7. Out of misses, and the fixed clock. */
for (const name of CUPS_LEVEL_NAMES) {
  let outBelow = 0;
  let clockOk = 0;
  const off: string[] = [];
  const seeds = SEEDS.slice(0, 200);
  for (const seed of seeds) {
    const [p] = dealRounds(["cups"], { seed, unblockRow: null, ...(level(name) ? { level: level(name)! } : {}) }) as CupsPuzzleData[];
    if (p!.timeLimitMs === CUPS_LEVELS[name].timeLimitMs && p!.timeLimitMs! <= 120_000 && puzzleTimeLimitMs(p as PuzzleData) === p!.timeLimitMs && cupsLimitFor(p!.rounds) <= p!.timeLimitMs!) clockOk++;
    else if (off.length < 3) off.push(`seed ${seed}: clock ${p!.timeLimitMs}, slowest run ${cupsLimitFor(p!.rounds)}`);
    const quick = cupsPerfectPicks(p!, 300);
    // Two right, then wrong picks: the one past the allowed ends the run; the right picks after it are never read.
    const outAt = 2 + p!.allowedErrors;
    const lost = quick.map((x, i) => (i >= 2 && i <= outAt ? { ...x, slot: (x.slot + 1) % p!.rounds[i]!.cups } : x));
    const g = roomGrade(p!, encodeCupsLog(lost), lost[lost.length - 1]!.t);
    if (!g.isCorrect && g.score < 150 && g.extra?.["played"] === outAt + 1 && g.correctCount === 2) outBelow++;
    else if (off.length < 3) off.push(`seed ${seed}: out run ${g.score}, played ${String(g.extra?.["played"])}`);
  }
  ok(clockOk === seeds.length, `${name}: ${clockOk} of ${seeds.length} room deals carry the level's fixed ${CUPS_LEVELS[name].timeLimitMs / 1000} s clock and their slowest run fits it${off.length ? `: ${off.join("; ")}` : ""}`);
  ok(outBelow === seeds.length, `${name}: ${outBelow} of ${seeds.length} runs out of misses end on that miss and score below 150 through the room's grade`);
}

console.log(`proof: ${proof.join(" · ")}`);
if (failures.length) {
  console.log(`\nFAIL cups-server-check: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log(`cups-server-check: all passed (${assertions} assertions)`);
process.exit(0);
