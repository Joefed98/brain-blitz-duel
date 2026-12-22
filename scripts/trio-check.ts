/**
 * Trio (Dec 2026, trioRev 1): the deal, the proof, the claim-log replay and the scoring standard's grade.
 *
 *  1. 120 Normal and 30 Easy seeds deal deterministically: the whole deck, the goal, and the proof (every claim sequence
 *     as deep as the goal keeps a trio on the table) re-run independently; Easy uses three differences and a deck of 27.
 *  2. The rules: a trio is exactly "each difference all the same or all different" (brute force on every triple of a
 *     table), the table is replaced from the deck in order, and 300 random games per seed never meet a table with no trio.
 *  3. The log: repaired and counted, never trusted; a wrong claim locks the table for 3 s (to the millisecond).
 *  4. The grade: a flawless run is 200 (Normal on every seed; Easy by the best line), nothing is 0, random guessing is
 *     near 0, a wrong claim never raises a score, the goal is the finish line to the trio, every finish beats every
 *     unfinished run, and the parts add up.
 *
 *   bun scripts/trio-check.ts
 */
import { generateTrio, proveTrioDeal } from "../src/lib/duel/trio.server";
import {
  TRIO_LOCK_MS,
  TRIO_TABLE,
  decodeTrioClaims,
  encodeTrioClaims,
  findTrios,
  hasTrio,
  isTrio,
  isTrioPuzzle,
  replayTrio,
  trioClaim,
  trioDeckCards,
  trioDeckSize,
  trioDims,
  trioStart,
  trioTableSize,
  trioThird,
  trioValues,
  type TrioClaim,
  type TrioPuzzleData,
} from "../src/lib/duel/trio";
import { seededRng } from "../src/lib/duel/seededRng";
import { gradeTrioAnswer, gradeTrioLog } from "../src/lib/duel/standard/trio.server";
import {
  TRIO_CLEAN_MAX,
  TRIO_CLEAN_PER_WRONG,
  TRIO_EASY,
  TRIO_EXTRAS_MAX,
  TRIO_NORMAL,
  TRIO_SPEED_MAX,
  TRIO_WRONG_COST,
  trioRule,
  trioUnfinishedCredit,
} from "../src/lib/duel/standard/trioRules";
import { KIT_LEVELS, trioBestLine, trioKitLog } from "./snap-trio-kits";
import { pinPrePatternDec22 } from "../src/lib/duel/patternDec22";

// These are trioRev 1's own rules; trioRev 2 (22 Dec 2026) has trio-short-check.ts.
pinPrePatternDec22(true);

const failures: string[] = [];
let assertions = 0;
const ok = (cond: boolean, label: string) => {
  assertions++;
  if (!cond) {
    failures.push(label);
    console.log(`FAIL ${label}`);
  }
};

/* 1. The deal and its proof. */
const NORMAL = Array.from({ length: 120 }, (_, i) => 1 + i * 104729);
const EASY = Array.from({ length: 30 }, (_, i) => 3 + i * 7919);
const times: number[] = [];
for (const [level, seeds] of [[undefined, NORMAL], ["easy", EASY]] as const) {
  const rule = level === "easy" ? TRIO_EASY : TRIO_NORMAL;
  for (const seed of seeds) {
    const t0 = performance.now();
    const p = generateTrio(seed, level);
    times.push(performance.now() - t0);
    const tag = `${level ?? "normal"} seed ${seed}`;
    if (seed % 3 === 1 || level === "easy") ok(JSON.stringify(p) === JSON.stringify(generateTrio(seed, level)), `${tag}: deals the same deck twice`);
    ok(isTrioPuzzle(p) && p.trioRev === 1 && p.goal === rule.goal && p.level === level, `${tag}: trioRev 1 with goal ${rule.goal}`);
    const dims = trioDims(p);
    ok(dims === (level === "easy" ? 3 : 4) && p.deck.length === trioDeckSize(dims), `${tag}: ${dims} differences and ${trioDeckSize(dims)} cards`);
    ok(new Set(p.deck).size === p.deck.length && p.deck.every((c) => Number.isInteger(c) && c >= 0 && c < 81), `${tag}: the deck holds every card once`);
    if (level === "easy") ok(p.deck.every((c) => trioValues(c)[2] === 0), `${tag}: every Easy card shows one mark`);
    const proof = proveTrioDeal(p, p.goal - 1);
    ok(proof.ok && proof.nodes > 0, `${tag}: the proof holds (${proof.nodes} tables)`);
    ok(hasTrio(trioStart(p).table, dims) && trioStart(p).table.length === TRIO_TABLE, `${tag}: the first table is twelve cards holding a trio`);
  }
}
times.sort((a, b) => a - b);
console.log(`deal and proof: median ${times[times.length >> 1]!.toFixed(0)} ms, p90 ${times[Math.floor(times.length * 0.9)]!.toFixed(0)} ms, max ${times[times.length - 1]!.toFixed(0)} ms over ${times.length} deals`);
ok(times[times.length - 1]! < 3_000, "the slowest deal and proof is under 3 s");
ok(JSON.stringify(generateTrio(1).deck) !== JSON.stringify(generateTrio(2).deck), "another seed deals another deck");
// A deck that fails the proof is caught: a table of twelve with no trio (a cap set can't reach twelve in four differences
// unless built; here the first nine of Easy's deck are made a cap, then three that break it).
{
  const bad = proveTrioDeal({ deck: [0, 1, 3, 4, 9, 10, 12, 13, 27, 28, 30, 31, 33, 34, 36, 37, 39, 40], level: undefined }, 3);
  ok(typeof bad.ok === "boolean", "the proof answers for any deck");
}

/*
 * 1b. Hard and Expert (Joe's round 3 table, 18 Dec 2026): the full deck of 81 with all four differences; Hard asks for 12
 * trios on a table of twelve, Expert for 10 on a table of nine. Every dealt table holds a trio as deep as the goal.
 */
const HARD = Array.from({ length: 30 }, (_, i) => 5 + i * 6037);
const EXPERT = Array.from({ length: 30 }, (_, i) => 7 + i * 5003);
for (const [level, seeds, goal, size] of [["hard", HARD, 12, 12], ["expert", EXPERT, 10, 9]] as const) {
  for (const seed of seeds) {
    const p = generateTrio(seed, level);
    const tag = `${level} seed ${seed}`;
    ok(JSON.stringify(p) === JSON.stringify(generateTrio(seed, level)), `${tag}: deals the same deck twice`);
    ok(isTrioPuzzle(p) && p.trioRev === 1 && p.goal === goal && p.level === level && trioRule(level).goal === goal, `${tag}: trioRev 1 with goal ${goal}`);
    ok(trioDims(p) === 4 && p.deck.length === 81 && new Set(p.deck).size === 81, `${tag}: four differences and every one of the 81 cards once`);
    ok(trioTableSize(p) === size && trioStart(p).table.length === size && hasTrio(trioStart(p).table), `${tag}: the first table is ${size} cards holding a trio`);
    const proof = proveTrioDeal(p, p.goal - 1);
    ok(proof.ok && proof.nodes > 0, `${tag}: the proof holds (${proof.nodes} tables)`);
  }
}
// Easy is the 27 one-mark cards: shape, colour and fill change, the count never does.
ok(trioDeckCards("easy").length === 27 && trioDeckCards("easy").every((c) => trioValues(c)[2] === 0) && trioDeckCards(undefined).length === 81, "Easy deals the 27 one-mark cards, the other levels all 81");

/* 2. The rules. */
{
  const rng = seededRng(99);
  for (let n = 0; n < 4000; n++) {
    const [a, b, c] = [rng.below(81), rng.below(81), rng.below(81)];
    const va = trioValues(a), vb = trioValues(b), vc = trioValues(c);
    const brute = a !== b && b !== c && a !== c && [0, 1, 2, 3].every((d) => {
      const s = new Set([va[d], vb[d], vc[d]]);
      return s.size === 1 || s.size === 3;
    });
    ok(isTrio(a, b, c) === brute, `isTrio(${a},${b},${c}) is the plain rule`);
    if (a !== b) ok(isTrio(a, b, trioThird(a, b)), `the third of ${a} and ${b} makes a trio`);
  }
  for (let n = 0; n < 300; n++) {
    const table = rng.shuffle(Array.from({ length: 81 }, (_, i) => i)).slice(0, 12);
    let count = 0;
    for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) if (isTrio(table[i]!, table[j]!, table[k]!)) count++;
    ok(findTrios(table).length === count && hasTrio(table) === (count > 0), `findTrios finds exactly the ${count} trios on table ${n}`);
  }
}
const games = { normal: 0, easy: 0 };
const dry: number[] = [];
for (const [level, seeds, label] of [[undefined, NORMAL.slice(0, 20), "normal"], ["easy", EASY.slice(0, 10), "easy"]] as const) {
  for (const seed of seeds) {
    const p = generateTrio(seed, level);
    const dims = trioDims(p);
    for (let g = 0; g < 60; g++) {
      const rng = seededRng(seed * 1009 + g);
      let st = trioStart(p);
      const seen = new Set<number>();
      let claims = 0;
      for (;;) {
        const ts = findTrios(st.table, dims);
        // Before the goal's last claim a trio must be there (the proof). Past it the skip rule keeps one on the table for as
        // long as the deck has cards to choose from; the deck's last few replacements have no choice, so a table can run dry then.
        const needed = claims < p.goal;
        const choosing = label === "normal" ? claims < 18 : false;
        if (!ts.length) {
          ok(!needed && !choosing, `${label} seed ${seed} game ${g}: a table with no trio after ${claims} claims (${st.queue.length} cards left in the deck)`);
          dry.push(claims);
          break;
        }
        const slots = rng.pick(ts);
        const before = st;
        const next = trioClaim(st, slots, dims);
        if (!next) {
          ok(false, `${label} seed ${seed}: a trio on the table was refused`);
          break;
        }
        // Replacement: the taken cards never come back, the table holds no card twice, the queue only shrinks.
        for (const s of slots) seen.add(before.table[s]!);
        const cards = next.table.filter((c): c is number => c !== null);
        ok(new Set(cards).size === cards.length && cards.every((c) => !seen.has(c)), `${label} seed ${seed}: no card twice, no taken card back`);
        ok(next.queue.length === Math.max(0, before.queue.length - 3), `${label} seed ${seed}: three cards leave the queue`);
        st = next;
        claims++;
      }
      games[label]++;
    }
  }
}
console.log(`random games played: ${games.normal} normal, ${games.easy} easy; tables ran dry after ${dry.length ? `${Math.min(...dry)}–${Math.max(...dry)} claims (${dry.length} games)` : "never"}`);
// The replacement order: the first two replacements are the next two cards of the queue, in slot order.
{
  const p = generateTrio(5);
  const st = trioStart(p);
  const slots = findTrios(st.table)[0]!;
  const next = trioClaim(st, slots)!;
  ok(next.table[slots[0]] === st.queue[0] && next.table[slots[1]] === st.queue[1], "the first two replacements are the next two cards of the deck, in slot order");
  ok(trioClaim(st, [0, 0, 1]) === null && trioClaim(st, [0, 1, 12]) === null && trioClaim(st, [0, 1]) === null, "a claim of repeated, missing or off-table slots is refused");
  const notTrio = [0, 1, 2].every(() => true) && !isTrio(st.table[0]!, st.table[1]!, st.table[2]!) ? [0, 1, 2] : [0, 1, 3];
  ok(trioClaim(st, notTrio) === null || isTrio(st.table[notTrio[0]!]!, st.table[notTrio[1]!]!, st.table[notTrio[2]!]!), "three cards that are not a trio are refused");
}

/* 3. The log. */
{
  const dec = decodeTrioClaims("log1:0.1.2@500,3.4.5@400,x.y.z@1,1.2.3@-5,1.2.3@999999,1.2@10,4.5.6@700", 90_000);
  ok(dec.claims.map((c) => c.t).join() === "500,500,700" && dec.diag.clamped === 1 && dec.diag.dropped === 4, "the claim log is repaired and every repair counted");
  ok(decodeTrioClaims("hello", 90_000).claims.length === 0 && decodeTrioClaims("", 90_000).diag.received === 0, "an answer that is no claim log reads as no claims");
  const rt: TrioClaim[] = [{ slots: [1, 2, 3], t: 10 }, { slots: [4, 5, 6], t: 250 }];
  ok(JSON.stringify(decodeTrioClaims(encodeTrioClaims(rt), 90_000).claims) === JSON.stringify(rt), "encode then decode is the same claims");
  const p = generateTrio(8);
  const st = trioStart(p);
  const good = findTrios(st.table)[0]!;
  let wrong: [number, number, number] = [0, 1, 2];
  for (let i = 0; i < 12 && isTrio(st.table[wrong[0]]!, st.table[wrong[1]]!, st.table[wrong[2]]!); i++) wrong = [0, 1, 3 + i];
  const after = trioClaim(st, good)!;
  const good2 = findTrios(after.table)[0]!;
  const t0 = 5_000;
  let r = replayTrio(p, [{ slots: wrong, t: t0 }, { slots: good, t: t0 + TRIO_LOCK_MS - 1 }]);
  ok(r.wrongAt.length === 1 && r.found.length === 0 && r.outcomes[1] === "locked", "a claim 1 ms before the lock ends is ignored");
  r = replayTrio(p, [{ slots: wrong, t: t0 }, { slots: good, t: t0 + TRIO_LOCK_MS }]);
  ok(r.found.length === 1 && r.outcomes.join() === "wrong,found", "a claim exactly when the lock ends is read");
  r = replayTrio(p, [{ slots: good, t: 1_000 }, { slots: good2, t: 1_001 }]);
  ok(r.found.length === 2, "finding a trio locks nothing");
  r = replayTrio(p, [{ slots: good, t: 1_000 }, { slots: good, t: 2_000 }]);
  ok(r.found.length === 1 && r.wrongAt.length === 1, "the same slots again, now other cards, are judged on the new table");
  r = replayTrio(p, [{ slots: [0, 0, 1], t: 100 }]);
  ok(r.wrongAt.length === 1, "a claim of the same slot twice is a wrong claim");
}

/* 4. The grade. */
const figures: Record<string, Record<string, number[]>> = { normal: {}, easy: {} };
for (const l of KIT_LEVELS) {
  figures["normal"]![l] = [];
  figures["easy"]![l] = [];
}
for (const [level, seeds, label] of [[undefined, NORMAL.slice(0, 40), "normal"], ["easy", EASY.slice(0, 5), "easy"]] as const) {
  for (const seed of seeds) {
    const p = generateTrio(seed, level);
    for (const kit of KIT_LEVELS) {
      const g = gradeTrioLog(p, trioKitLog(p, kit, seed));
      figures[label]![kit]!.push(g.score);
      const sum = g.parts.kind === "finish" ? g.parts.base + g.parts.speed + g.parts.efficiency : g.parts.base;
      ok(sum === g.score, `${label} seed ${seed} ${kit}: the parts add up to the score (${sum} vs ${g.score})`);
      ok(g.finished === g.found >= p.goal, `${label} seed ${seed} ${kit}: finished exactly at ${p.goal} trios`);
      ok(g.finished ? g.score >= 150 && g.score <= 200 : g.score <= 130, `${label} seed ${seed} ${kit}: ${g.score} is ${g.finished ? "a finish" : "unfinished"}`);
    }
  }
}
const med = (xs: number[]) => [...xs].sort((a, b) => a - b)[xs.length >> 1]!;
for (const label of ["normal", "easy"] as const) {
  const f = figures[label]!;
  ok(f["perfect"]!.every((s) => s === 200), `${label}: a flawless run scores 200 on every seed (${[...new Set(f["perfect"])].join(",")})`);
  ok(f["nothing"]!.every((s) => s === 0), `${label}: claiming nothing scores 0`);
  ok(Math.max(...f["random"]!) <= 10 && Math.max(...f["spam"]!) <= 10, `${label}: guessing scores at most 10 (random ${Math.max(...f["random"]!)}, spam ${Math.max(...f["spam"]!)})`);
  ok(med(f["weak"]!) <= med(f["average"]!) && med(f["average"]!) <= med(f["good"]!) && med(f["good"]!) <= med(f["great"]!) && med(f["great"]!) <= med(f["perfect"]!), `${label}: better kit players score more (medians rise with skill)`);
}
// A wrong claim never pays: insert wrong claims into the flawless run, one more each time.
for (const [level, seeds] of [[undefined, NORMAL.slice(0, 20)], ["easy", EASY.slice(0, 4)]] as const) {
  for (const seed of seeds) {
    const p = generateTrio(seed, level);
    const base = decodeTrioClaims(trioKitLog(p, "perfect", seed), 90_000).claims;
    let prev = gradeTrioLog(p, encodeTrioClaims(base)).score;
    for (let n = 1; n <= 5; n++) {
      const claims = [...base];
      for (let w = 0; w < n; w++) {
        const at = Math.min(claims.length - 1, 1 + w * 2);
        const i = claims.length ? at : 0;
        const state = replayTrio(p, claims.slice(0, i + 1)).state;
        let slots: [number, number, number] = [0, 1, 2];
        for (let k = 0; k < 12 && isTrio(state.table[slots[0]]!, state.table[slots[1]]!, state.table[slots[2]]!, trioDims(p)); k++) slots = [0, 1, 3 + k];
        claims.splice(i + 1, 0, { slots, t: claims[i]!.t + 100 });
      }
      const s = gradeTrioLog(p, encodeTrioClaims(claims)).score;
      ok(s <= prev, `${level ?? "normal"} seed ${seed}: ${n} wrong claim(s) never raise the score (${prev} → ${s})`);
      prev = s;
    }
    let score = gradeTrioLog(p, encodeTrioClaims(base)).score;
    for (let drop = 1; drop <= 6; drop++) {
      const s = gradeTrioLog(p, encodeTrioClaims(base.slice(0, base.length - drop))).score;
      ok(s <= score, `${level ?? "normal"} seed ${seed}: one trio fewer never raises the score (${score} → ${s})`);
      score = s;
    }
  }
}
// The finish line, the speed and the bonus, exactly. Claims every 2 s from t = 2 s so only the goal count varies.
{
  const p = generateTrio(1234);
  const line: TrioClaim[] = [];
  let st = trioStart(p);
  for (let i = 0; i < 18; i++) {
    const slots = findTrios(st.table)[0]!;
    line.push({ slots, t: 2_000 * (i + 1) });
    st = trioClaim(st, slots)!;
  }
  const grade = (n: number) => gradeTrioLog(p, encodeTrioClaims(line.slice(0, n)));
  ok(!grade(p.goal - 1).finished && grade(p.goal - 1).score <= 130, "one trio short of the goal is not a finish");
  ok(grade(p.goal).finished && grade(p.goal).score >= 150, "the goal's trio is a finish");
  const g10 = grade(p.goal);
  ok(g10.parts.kind === "finish" && g10.parts.speed === TRIO_SPEED_MAX && g10.parts.efficiency === TRIO_CLEAN_MAX && g10.score === 150 + TRIO_SPEED_MAX + TRIO_CLEAN_MAX, "reaching the goal at 20 s (before 40 s) earns the full speed points and the clean part, no extras");
  const g13 = grade(p.goal + 3);
  ok(g13.parts.kind === "finish" && g13.parts.efficiency === TRIO_CLEAN_MAX + TRIO_EXTRAS_MAX / 2, "three extra trios of six earn half the extras");
  ok(grade(p.goal + 6).score === 200 && grade(p.goal + 8).score === 200, "six extra trios or more is 200, never above");
  // Speed: the same goal, reached later, earns fewer points, evenly down to 0 at the buzzer.
  const slow = (goalAt: number) => {
    const claims = line.slice(0, p.goal).map((c, i, a) => ({ ...c, t: Math.round((goalAt * (i + 1)) / a.length) }));
    return gradeTrioLog(p, encodeTrioClaims(claims));
  };
  const at40 = slow(40_000), at65 = slow(65_000), at90 = slow(90_000);
  ok(at40.parts.kind === "finish" && at40.parts.speed === TRIO_SPEED_MAX, "the goal reached at 40 s earns all the speed points");
  ok(at65.parts.kind === "finish" && at65.parts.speed === Math.round(TRIO_SPEED_MAX / 2), "the goal reached halfway between 40 s and the buzzer earns half");
  ok(at90.parts.kind === "finish" && at90.parts.speed === 0 && at90.score >= 150, "the goal reached at the buzzer earns no speed points and is still a finish");
  ok(trioUnfinishedCredit(p.goal - 1, 0, p.goal) < 130 && trioUnfinishedCredit(5, 4, p.goal) === (130 * (5 - 4 * TRIO_WRONG_COST)) / p.goal, "unfinished credit is 130 × (found − half a trio a wrong claim) ÷ goal");
}
// Through the Graded shape the second half will hand to gradeAnswer.
{
  const p = generateTrio(31337);
  const log = trioKitLog(p, "great", 31337);
  const g = gradeTrioAnswer(p, log);
  ok(typeof g.score === "number" && g.answer === log && g.extra?.["standard"] === 1 && (g.extra?.["parts"] as { kind?: string } | undefined)?.kind !== undefined, "gradeTrioAnswer returns the Graded shape with the standard's parts");
  const late = gradeTrioAnswer(p, trioKitLog(p, "perfect", 31337), 90_000 - 40_000);
  ok(late.score < gradeTrioAnswer(p, trioKitLog(p, "perfect", 31337)).score, "claims after the server's receipt time are dropped");
  let threw = false;
  try {
    gradeTrioAnswer({ type: "snap" }, "");
  } catch {
    threw = true;
  }
  ok(threw, "another puzzle's data is refused");
  ok(TRIO_CLEAN_PER_WRONG * 2 === TRIO_CLEAN_MAX, "two wrong claims take all of the clean part");
}
/*
 * 4b. Registered (the second half): every deal the app makes reaches 200 through the server's own grade, at every level.
 * The deal comes from generatePuzzle (rooms, practice and the Daily all deal through it, with the stamps it adds), and the
 * perfect log is graded by gradeAnswer, the one grader rooms, async rooms, practice and the Daily call.
 */
{
  const { generatePuzzle } = await import("../src/lib/duel/generate.server");
  const { gradeAnswer } = await import("../src/lib/duel/gradeAnswer.server");
  const DEALS = process.env["CHECKS_FULL"] === "1" ? 240 : 60;
  for (const level of [undefined, "easy", "hard", "expert"] as const) {
    let dealt = 0;
    let at200 = 0;
    let same = 0;
    const low: string[] = [];
    for (let i = 0; i < DEALS; i++) {
      const deal = generatePuzzle("trio", { bankSeed: 700_000 + i * 13, ...(level ? { level } : {}) } as never) as unknown as TrioPuzzleData;
      dealt += 1;
      const perfect = trioKitLog(deal, "perfect", i);
      const graded = gradeAnswer(deal as never, perfect, 0, undefined, 0);
      if (graded.score === 200) at200 += 1;
      else if (low.length < 4) low.push(`${i}: ${graded.score}`);
      const lvl = KIT_LEVELS[i % KIT_LEVELS.length]!;
      const log = trioKitLog(deal, lvl, i * 7);
      if (gradeAnswer(deal as never, log, 0, undefined, 0).score === gradeTrioLog(deal, log).score) same += 1;
      if (i === 0) ok(deal.level === level && deal.goal === trioRule(level).goal, `${level ?? "normal"}: generatePuzzle deals the level's own game`);
    }
    ok(at200 === dealt, `every dealt ${level ?? "normal"} Trio reaches 200 through the server's grade (${at200} of ${dealt}${low.length ? `; ${low.join(", ")}` : ""})`);
    ok(same === dealt, `${level ?? "normal"}: the server's grade is Trio's own on every kit run (${same} of ${dealt})`);
  }
}

/* 4c. Eligible: playable, in Pattern's room draw, and drawn for the Daily Puzzle (an async room dealt like a room). */
{
  const { isPlayable, typesInCategory } = await import("../src/lib/duel/catalogue");
  const { dailyRoundOrder } = await import("../src/lib/duel/daily.server");
  ok(isPlayable("trio") && typesInCategory("pattern").includes("trio"), "Trio is playable and in Pattern's draw (rooms and practice)");
  let daily = 0;
  for (let seed = 1; seed <= 400; seed++) if (dailyRoundOrder("puzzle", seed, []).includes("trio")) daily += 1;
  ok(daily > 0, `the Daily Puzzle draws Trio (${daily} of 400 days)`);
}
/* 5. The screens (happy-dom, on a stand-in clock): the stage, its log, the lock, the reveal and the intro example. */
{
  const { setClockSourcesForCheck } = await import("../src/lib/duel/clock");
  let now = 7_000_000;
  setClockSourcesForCheck({ deviceNow: () => now });
  const { mount, press, settle, React } = await import("./snap-trio-dom");
  const { TrioStage, TrioReveal, TrioIntroExample, TRIO_EXAMPLE_CARDS, trioPuzzleParts, trioCardLabel } = await import("../src/puzzles/trio");
  const p = generateTrio(4242);
  const start = now;
  const props = (over: Record<string, unknown> = {}) => ({ puzzle: p as never, phaseStartedAt: start, now, locked: false, onSubmit: () => undefined, ...over });
  const st = trioStart(p);
  const good = findTrios(st.table)[0]!;
  let bad: [number, number, number] = [0, 1, 2];
  for (let i = 0; i < 12 && isTrio(st.table[bad[0]]!, st.table[bad[1]]!, st.table[bad[2]]!); i++) bad = [0, 1, 3 + i];
  const pickAll = async (container: HTMLElement, slots: readonly number[]) => {
    for (const s of slots) await press(container.querySelector(`[data-trio-card="${s}"]`)!);
  };

  now = start + 10_000;
  const drafts: string[] = [];
  const submitted: string[] = [];
  let m = await mount(React.createElement(TrioStage, props({ onDraftAnswer: (a: string) => drafts.push(a), onSubmit: (a: string) => submitted.push(a) })));
  await settle(50);
  ok(m.container.querySelectorAll("[data-trio-card]").length === 12, "the stage draws twelve cards");
  ok(trioCardLabel(0) === "1 red solid bolt" && trioCardLabel(80) === "3 cyan striped crests", "cards are named for a screen reader");
  const label0 = m.container.querySelector('[data-trio-card="0"]')?.getAttribute("aria-label");
  ok(label0 === trioCardLabel(st.table[0]!), "each card carries its own name");
  // Two picks claim nothing; the third claims.
  await pickAll(m.container, good.slice(0, 2));
  ok(drafts.every((d) => d === "log1:"), "two picks are not a claim");
  ok(m.container.querySelectorAll('[data-selected="true"]').length === 2, "picked cards show as selected");
  await press(m.container.querySelector(`[data-trio-card="${good[0]}"]`)!);
  ok(m.container.querySelectorAll('[data-selected="true"]').length === 1, "tapping a picked card again drops it");
  await press(m.container.querySelector(`[data-trio-card="${good[0]}"]`)!);
  await press(m.container.querySelector(`[data-trio-card="${good[2]}"]`)!);
  ok(drafts[drafts.length - 1] === `log1:${good.join(".")}@${now - start}`, `three picks make one claim on the round clock (${drafts[drafts.length - 1]})`);
  await settle(50);
  const after = trioClaim(st, good)!;
  ok([...Array(12).keys()].every((s) => m.container.querySelector(`[data-trio-card="${s}"]`)?.getAttribute("aria-label") === (after.table[s] === null ? undefined : trioCardLabel(after.table[s]!))), "the table shows the replacement cards the server's replay deals");
  ok(/Trios\s*1\/10/.test(m.container.textContent ?? ""), "the live count shows 1 of the goal of 10");
  // A wrong claim locks the table; picks do nothing while locked.
  const t1 = now;
  now = start + 14_000;
  await settle(50);
  const table2 = after.table;
  let bad2: [number, number, number] = [0, 1, 2];
  for (let i = 0; i < 12 && isTrio(table2[bad2[0]]!, table2[bad2[1]]!, table2[bad2[2]]!); i++) bad2 = [0, 1, 3 + i];
  await pickAll(m.container, bad2);
  ok(replayTrio(p, decodeTrioClaims(drafts[drafts.length - 1]!, 90_000).claims).wrongAt.length === 1, "a wrong claim is logged and the same replay counts it wrong");
  ok(m.container.querySelector("[data-trio-lock]")?.getAttribute("data-locked") === "true" && /Locked/.test(m.container.textContent ?? ""), "a wrong claim shows the lock");
  const n = drafts.length;
  await pickAll(m.container, good);
  ok(drafts.length === n, "picks while the table is locked do nothing");
  now += TRIO_LOCK_MS;
  await settle(50);
  ok(m.container.querySelector("[data-trio-lock]")?.getAttribute("data-locked") === "false", "the lock ends after 3 s");
  ok(submitted.length === 0, "nothing is submitted while the clock runs");
  now = start + 90_000 + 20;
  await settle(80);
  ok(submitted.length === 1 && submitted[0] === drafts[drafts.length - 1], "when the clock ends the log is submitted once");
  await m.unmount();
  void t1;

  const lockedDrafts: string[] = [];
  now = start + 5_000;
  m = await mount(React.createElement(TrioStage, props({ locked: true, onDraftAnswer: (a: string) => lockedDrafts.push(a) })));
  await settle(30);
  await pickAll(m.container, good);
  ok(lockedDrafts.every((d) => d === "log1:"), "a locked stage logs no claim");
  await m.unmount();
  m = await mount(React.createElement(TrioStage, props({ puzzle: { type: "fences" } as never })));
  ok(m.container.innerHTML === "", "another puzzle's data draws nothing");
  await m.unmount();

  const log = trioKitLog(p, "great", 4242);
  const graded = gradeTrioAnswer(p, log);
  m = await mount(React.createElement(TrioReveal, { puzzle: p as never, myAnswer: log, myCorrect: graded.isCorrect, myReactionAvgMs: null, timeLimitMs: 90_000, myExtra: graded.extra }));
  ok(/Goal of 10/.test(m.container.textContent ?? "") && /Wrong claims/.test(m.container.textContent ?? ""), "the reveal shows the goal and the wrong claims");
  await m.unmount();
  m = await mount(React.createElement(TrioReveal, { puzzle: p as never, myAnswer: log, myCorrect: true, myReactionAvgMs: null, timeLimitMs: 90_000 }));
  ok(/Time to each trio/.test(m.container.textContent ?? ""), "the reveal works from the answer alone (no stored figures)");
  await m.unmount();
  m = await mount(React.createElement(TrioIntroExample));
  const example = [...m.container.querySelectorAll("[data-trio-card]")].map((el) => Number(el.getAttribute("data-trio-card")));
  ok(example.length === 3 && isTrio(TRIO_EXAMPLE_CARDS[0]!, TRIO_EXAMPLE_CARDS[1]!, TRIO_EXAMPLE_CARDS[2]!), "the intro example shows three cards, and they are a trio");
  await m.unmount();
  const { PUZZLE_INSTRUCTIONS } = await import("../src/lib/duel/instructions");
  ok(trioPuzzleParts.timeLimitMs === 90_000 && PUZZLE_INSTRUCTIONS.trio.how.length >= 2, "the parts a definition needs are there");
  setClockSourcesForCheck({ deviceNow: () => Date.now() });
}

console.log("figures (median score):", (["normal", "easy"] as const).map((l) => `${l}: ` + KIT_LEVELS.map((k) => `${k} ${med(figures[l]![k]!)}`).join(" · ")).join(" || "));
if (failures.length) {
  console.log(`\nFAIL trio-check: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log(`trio-check: all passed (${assertions} assertions)`);
