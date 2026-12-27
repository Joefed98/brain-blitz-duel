/**
 * Who Blows First (Number, blowRev 1, 27 Dec 2026; docs/history/puzzles.md "Who Blows First"): the deal, the tap log and the
 * grade, all through the server's own path (gradeAnswer on the stored puzzle).
 *
 *  1. Every deal of 300 room seeds a level keeps its rules, deals the same twice, and its patient run (every call named right,
 *     every bomb cut on its last beat, one thumb, 230 ms apart, never more than three taps a beat) scores exactly 200 through the
 *     server. The bomb that goes first is as often on one side as on the other, in the opening pair and in the calls.
 *  2. Nothing played scores 0; tapping at random, mashing every socket in turn and always cutting the number nearest its end stay
 *     under a finish; a better player scores more at every level, and the top player reaches the 190s everywhere.
 *     The trick Codex found (PR 1015: cut whatever is about to reach its end and never work out an order, 200 every time in the
 *     sketch) no longer finishes at any level, and naming the calls by a coin on top of it stays under a good player.
 *  3. The finish rule: the rack cleared with a lamp lit is 150 or more, anything else 130 or less; a wrong tap, a wrong
 *     call or a later cut never raises a score; the parts add up to it.
 *  4. The log is repaired and never trusted: junk, late taps, taps out of order and a flood of them.
 *  5. The levels: the beat is the same everywhere and nothing but the sums, the rack and the help change.
 *
 *   bun scripts/blowfirst-check.ts
 */
import { BLOW_BEATS, BLOW_BEAT_MS, BLOW_LEAD_IN_MS, BLOW_LOG_MAX, BLOW_SHIELDS, BLOW_TIME_MS, blowAdvance, blowBeatAt, blowStart, blowTap, blowTimeLimitMs, bombFuse, decodeBlowTaps, encodeBlowTaps, replayBlow, type BlowFirstPuzzleData, type BlowTap } from "../src/lib/duel/blowFirst";
import { PATIENT_ACTS, blowDealProblems, callMoments, generateBlowFirst, patientRun } from "../src/lib/duel/blowFirst.server";
import { BLOW_LEVELS, BLOW_LEVEL_NAMES, type BlowLevelName } from "../src/lib/duel/blowFirstLevels";
import { isDealt, isPlayable, isRanked } from "../src/lib/duel/catalogue";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { BLOW_CALLS_MAX, BLOW_NERVE_MAX, BLOW_SLIP, BLOW_UNFINISHED_MAX } from "../src/lib/duel/standard/blowFirstRules";
import type { PuzzleData } from "../src/lib/duel/types";
import { blowPlayer, type BlowPlayer } from "./blowfirst-players";

let failures = 0;
let assertions = 0;
const ok = (cond: boolean, label: string) => {
  assertions++;
  if (cond) return;
  failures++;
  if (failures <= 40) console.log(`FAIL ${label}`);
};
const grade = (p: BlowFirstPuzzleData, answer: string) => gradeAnswer(p as unknown as PuzzleData, answer, 0);
const seedAt = (i: number) => (i * 2654435761 + 17) >>> 0;

/* 1. Every deal, and 200 on it through the server. */
const SEEDS = 300;
for (const level of BLOW_LEVEL_NAMES) {
  const L = BLOW_LEVELS[level];
  const kinds = [0, 0, 0];
  let slowest = 0;
  let last = 0;
  let acts = 0;
  let openLeft = 0;
  let leadLeft = 0;
  let calls = 0;
  for (let i = 0; i < SEEDS; i++) {
    const seed = seedAt(i);
    const t0 = performance.now();
    const deal = generateBlowFirst(seed, level);
    slowest = Math.max(slowest, performance.now() - t0);
    ok(JSON.stringify(deal) === JSON.stringify(generateBlowFirst(seed, level)), `${level} seed ${seed}: deals the same rack twice`);
    ok(deal.blowRev === 1, `${level} seed ${seed}: blowRev 1`);
    const problems = blowDealProblems(deal, level);
    ok(problems.length === 0, `${level} seed ${seed}: keeps its rules (${problems.join("; ")})`);
    for (const b of deal.bombs) kinds[b.k]!++;
    const run = patientRun(deal);
    acts = Math.max(acts, run.acts);
    if (bombFuse(deal.bombs[0]!) < bombFuse(deal.bombs[1]!)) openLeft++;
    for (const m of callMoments(deal)) {
      calls++;
      if (m.habits[0]) leadLeft++;
    }
    last = Math.max(last, run.taps.at(-1)!.t);
    const g = grade(deal, encodeBlowTaps(run.taps));
    ok(g.score === 200 && g.isCorrect === true, `${level} seed ${seed}: the patient run is 200 through the server (${g.score})`);
  }
  ok(kinds[1]! > 0 === L.climb > 0 && kinds[2]! > 0 === L.half > 0, `${level}: climbing and halving bombs only where the level has them (${kinds})`);
  ok(last < blowBeatAt(BLOW_BEATS) - 8_000, `${level}: the longest patient run ends 8 s inside the clock (${last} ms)`);
  ok(acts <= PATIENT_ACTS, `${level}: the perfect run never needs more than ${PATIENT_ACTS} taps in a beat (${acts})`);
  ok(openLeft > SEEDS * 0.4 && openLeft < SEEDS * 0.6, `${level}: the opening bomb to go first is on either side (${openLeft} of ${SEEDS} on the left)`);
  ok(calls === SEEDS * L.calls && leadLeft > calls * 0.4 && leadLeft < calls * 0.6, `${level}: so is the bomb to name in a call (${leadLeft} of ${calls} on the left)`);
  ok(slowest < 400, `${level}: the slowest deal is quick (${slowest.toFixed(0)} ms)`);
  console.log(`${level}: ${SEEDS} deals, each 200 through the server; bombs ${kinds.join("/")} drop/climb/half; last cut by ${(last / 1000).toFixed(1)} s; slowest deal ${slowest.toFixed(0)} ms`);
}
ok(JSON.stringify(generateBlowFirst(1).bombs) !== JSON.stringify(generateBlowFirst(2).bombs), "another seed deals another rack");
{
  const p = generatePuzzle("blowfirst", { gameSeed: 99 } as never) as unknown as BlowFirstPuzzleData;
  ok(p.type === "blowfirst" && blowDealProblems(p, "normal").length === 0, "the room's generator deals it");
}

/* 2. Players. */
const PLAYS = 24;
const median = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1]!;
const table: Record<string, Record<BlowPlayer, number>> = {};
for (const level of BLOW_LEVEL_NAMES) {
  const row = {} as Record<BlowPlayer, number>;
  for (const who of ["random", "nearest", "beginner", "good", "great", "threshold", "guess"] as const) {
    const scores = Array.from({ length: PLAYS }, (_, i) => grade(generateBlowFirst(seedAt(i), level), encodeBlowTaps(blowPlayer(generateBlowFirst(seedAt(i), level), who, i + 1))).score);
    row[who] = median(scores);
    if (who === "threshold") ok(Math.max(...scores) < 90, `${level}: cutting only what is about to blow, and naming nothing, never finishes (${Math.max(...scores)} at best)`);
  }
  table[level] = row;
  console.log(`${level}: median of ${PLAYS}: ${Object.entries(row).map(([k, v]) => `${k} ${v}`).join(", ")}`);
  ok(row.random < 75 && row.nearest < 75, `${level}: guessing and reading only the numbers earn little (${row.random}, ${row.nearest})`);
  ok(row.beginner < row.good && row.good < row.great, `${level}: a better player scores more (${row.beginner}, ${row.good}, ${row.great})`);
  ok(row.threshold <= 60 && row.guess < row.good && row.guess <= 175, `${level}: the order has to be worked out (the trick ${row.threshold}, the trick and a coin ${row.guess}, a good player ${row.good})`);
  ok(row.great >= 190, `${level}: a top player reaches the 190s (${row.great})`);
}
ok(table["easy"]!.beginner > table["normal"]!.beginner && table["normal"]!.beginner > table["expert"]!.beginner, "a beginner finds Easy easier than Normal, and Normal than Expert");

/* Mashing: every socket in turn, at any speed, never comes near a finish. */
for (const level of BLOW_LEVEL_NAMES) {
  let top = 0;
  for (const gap of [20, 40, 60, 90, 130, 200, 250, 300, 500, 800]) {
    for (let i = 0; i < 12; i++) {
      const deal = generateBlowFirst(seedAt(i), level);
      const taps = Array.from({ length: Math.min(BLOW_LOG_MAX, Math.floor(88_000 / gap)) }, (_, k) => ({ socket: k % deal.live, t: BLOW_LEAD_IN_MS + k * gap }));
      const g = grade(deal, encodeBlowTaps(taps));
      ok(!g.isCorrect, `${level}: a tap on every socket in turn every ${gap} ms is no finish (${g.score})`);
      top = Math.max(top, g.score);
    }
  }
  ok(top < 75, `${level}: mashing earns little (${top} at best)`);
}

/* 3. The finish rule. */
for (const level of BLOW_LEVEL_NAMES) {
  const deal = generateBlowFirst(4242, level);
  const best = patientRun(deal).taps;
  const idle = grade(deal, encodeBlowTaps([]));
  ok(idle.score === 0 && idle.isCorrect === false, `${level}: nothing cut is 0`);
  ok(grade(deal, "").score === 0 && grade(deal, "nonsense").score === 0, `${level}: no log is 0`);
  let before = 0;
  for (let k = 8; k < best.length - BLOW_SHIELDS; k += 8) {
    // Nothing more is cut or called: the lamps go out one by one.
    const g = grade(deal, encodeBlowTaps(best.slice(0, k)));
    ok(!g.isCorrect && g.score <= BLOW_UNFINISHED_MAX && g.score > before, `${level}: ${k} good taps, then nothing: not a finish, and more than ${k - 8} (${g.score})`);
    before = g.score;
  }
  for (let left = 1; left < BLOW_SHIELDS; left++) {
    const g = grade(deal, encodeBlowTaps(best.slice(0, -left)));
    ok((g.extra as { blasts: number }).blasts === left && g.isCorrect === true && g.score >= 150 && g.score <= 200 - left * BLOW_SLIP, `${level}: ${left} left to blow with a lamp still lit is a finish, ${BLOW_SLIP} off for each (${g.score})`);
  }
  // The calls: each one named wrong, or left, is a lamp, its share of the points and the slip.
  {
    const s = blowStart(deal);
    const worse: BlowTap[] = [];
    const none: BlowTap[] = [];
    let turned = 0;
    for (const tap of best) {
      blowAdvance(deal, s, tap.t);
      const c = s.call;
      const call = c && tap.socket === c.first;
      worse.push(call && turned < 2 ? { socket: c.other, t: tap.t } : tap);
      if (call) turned += 1;
      if (!call || turned > 2) none.push(tap);
      blowTap(deal, s, tap.socket, tap.t);
    }
    ok(turned === deal.calls.length, `${level}: the perfect run names all ${deal.calls.length} calls`);
    const w = grade(deal, encodeBlowTaps(worse));
    const m = grade(deal, encodeBlowTaps(none));
    const want = 200 - 2 * BLOW_SLIP - (BLOW_CALLS_MAX - Math.round((BLOW_CALLS_MAX * (deal.calls.length - 2)) / deal.calls.length));
    ok(w.score === want && m.score === want && (w.extra as { miscalled: number }).miscalled === 2 && (m.extra as { miscalled: number }).miscalled === 2, `${level}: two calls named wrong, or left, cost the same (${w.score}, ${m.score}, want ${want})`);
  }
  // Every tap a beat early that still can be: never more than the patient run, and still a finish.
  const early: BlowTap[] = [];
  {
    let t = BLOW_LEAD_IN_MS + 200;
    while (t < blowBeatAt(BLOW_BEATS)) {
      const s = replayBlow(deal, early, t);
      if (s.over) break;
      const live = s.sockets.map((q, i) => ({ q, i })).filter((o) => o.q.id >= 0 && !o.q.shut && o.q.outTill < 0 && o.q.readyAt <= t);
      const left = (o: (typeof live)[number]) => { const b = deal.bombs[o.q.id]!; const fuse = b.k === 2 ? Math.ceil(Math.log2(b.n + 1)) : b.k === 1 ? Math.ceil((100 - b.n) / b.r) : Math.ceil(b.n / b.r); return fuse - o.q.age; };
      const next = live.sort((a, b) => left(a) - left(b))[0];
      if (next && left(next) >= 1) early.push({ socket: next.i, t });
      t += 600;
    }
  }
  const e = grade(deal, encodeBlowTaps(early));
  ok(e.isCorrect === true && e.score >= 150 && e.score < 200, `${level}: right order, cut at once: a finish, but no nerve to speak of (${e.score})`);
  // One wrong tap slipped into the patient run never raises it.
  const base = grade(deal, encodeBlowTaps(best)).score;
  for (let i = 0; i < best.length - 1; i += 3) {
    for (let socket = 0; socket < deal.live; socket++) {
      const taps = [...best.slice(0, i), { socket, t: best[i]!.t - 100 }, ...best.slice(i)];
      const g = grade(deal, encodeBlowTaps(taps));
      const x = g.extra as { wrong: number; blasts: number; miscalled: number; parts: Record<string, unknown> };
      ok(g.score <= base && (x.wrong + x.blasts + x.miscalled === 0 || g.score <= 200 - BLOW_SLIP), `${level}: an extra tap on socket ${socket} before cut ${i} never pays (${g.score})`);
      const parts = x.parts as { kind: string; base?: number; efficiency?: number };
      ok(parts.kind !== "finish" || (parts.base === 150 && 150 + (parts.efficiency ?? 0) === g.score && (parts.efficiency ?? 0) <= BLOW_NERVE_MAX), `${level}: 150 and Nerve add up to the score`);
    }
  }
}

/* 4. The log. */
{
  const deal = generateBlowFirst(7);
  const limit = blowTimeLimitMs(deal);
  ok(limit === BLOW_TIME_MS, "the clock is the game's own");
  const good = encodeBlowTaps(patientRun(deal).taps);
  ok(grade(deal, `${good},9@100,-1@5,x@y,3@`).score <= 200, "junk on the end adds nothing");
  ok(decodeBlowTaps(encodeBlowTaps([{ socket: 0, t: limit + 60_000 }]), limit).taps.every((x) => x.t <= limit), "a tap after the clock is not one");
  const flood = encodeBlowTaps(Array.from({ length: BLOW_LOG_MAX * 4 }, (_, i) => ({ socket: i % deal.live, t: BLOW_LEAD_IN_MS + i * 20 })));
  ok(decodeBlowTaps(flood, limit).taps.length <= BLOW_LOG_MAX, "a flood of taps is cut short");
  const back = [...patientRun(deal).taps].reverse();
  ok(grade(deal, encodeBlowTaps(back)).score <= 200, "taps out of order are read, never trusted");
}

/* 5. The levels. */
{
  const names = BLOW_LEVEL_NAMES as readonly BlowLevelName[];
  ok(names.join() === "easy,normal,hard,expert", "four levels");
  const deals = names.map((l) => generateBlowFirst(11, l));
  ok(deals.every((d) => blowTimeLimitMs(d) === BLOW_TIME_MS) && BLOW_BEAT_MS === 1_000, "one beat a second at every level");
  for (let i = 1; i < names.length; i++) {
    const a = BLOW_LEVELS[names[i - 1]!];
    const b = BLOW_LEVELS[names[i]!];
    ok(b.live >= a.live && b.bombs > a.bombs && b.climb + b.half > a.climb + a.half && b.calls >= a.calls && b.callAt <= a.callAt && b.callGap[1] < a.callGap[1], `${names[i]}: more to hold in the head than ${names[i - 1]}`);
  }
  ok(BLOW_LEVELS.easy.tell && !BLOW_LEVELS.normal.tell && BLOW_LEVELS.hard.plates && !BLOW_LEVELS.expert.plates, "the help goes a step at a time: Easy's hot bomb, then Expert's plates");
}

// Practice only (Joe, 27 Dec 2026); roster-moves-check deals every kind of match and looks for it.
ok(isPlayable("blowfirst") && !isDealt("blowfirst") && !isRanked("blowfirst"), "Who Blows First is in Practice, and never dealt in rooms, the Daily, tournaments or Ranked");

console.log(failures ? `${failures} of ${assertions} assertions FAILED` : `blowfirst-check: all ${assertions} assertions passed`);
process.exit(failures ? 1 : 0);
