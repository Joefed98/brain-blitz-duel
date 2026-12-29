/**
 * trio-short-check (trioRev 2, 22 Dec 2026, docs/gameplay/games/trio.md): the short lock, the endless deck, the new
 * bonus, 200 on every dealt deal through the room's and practice's grade, and trioRev 1 untouched.
 *
 *  1. Every deal: trioRev 2, the level's table, goal and deck; the perfect run (one trio every 2 s) is 200.
 *  2. Random choices to 40 claims never meet a table without a trio, a taken trio never comes back whole, the cards on
 *     the table and in the deck are always the whole deck, and the same choices always give the same tables.
 *  3. A wrong claim: locked for 1 s to the millisecond, the table unchanged, no points off, its failed features named.
 *  4. The bonus is 20 in even shares of the extra trios; unfinished is 130 x found ÷ goal; nothing is 0; guessing is poor (the machine-pace figure is printed: with
 *     a lock that costs only time, blind speed pays a little on Easy).
 *  5. Hard deals more near matches than a plain shuffle, Expert fewer trios at once. The spread between a run's choices
 *     is printed (an open question on the page, not a limit).
 *  6. trioRev 1 deals and grades as before.
 */
import { TRIO_LOCK_SHORT_MS, encodeTrioClaims, findTrios, isTrio, replayTrio, trioClaim, trioDeckCards, trioFailedFeatures, trioStart, trioTableSize, trioTopFailed, trioValues, type TrioClaim, type TrioPuzzleData } from "../src/lib/duel/trio";
import { trioTemptation } from "../src/lib/duel/trio.server";
import { TRIO_EXTRAS_ONLY_MAX, trioRule } from "../src/lib/duel/standard/trioRules";
import { seededRng } from "../src/lib/duel/seededRng";
import type { PuzzleData } from "../src/lib/duel/types";
import { whyNot } from "../src/puzzles/trio";
import { trioKitLog } from "./snap-trio-kits";
import { DEC22_LEVELS, FULL, checker, is200, partsOf, practiceGrade, roomDeal, roomGrade } from "./pattern-dec22-lib";

const c = checker("trio-short-check");
const SEEDS = FULL ? 600 : 150;
const STEP = 2_000;

/** `n` trios one every STEP ms, the first on each table. */
function run(p: TrioPuzzleData, n: number, step = STEP): TrioClaim[] {
  const out: TrioClaim[] = [];
  let st = trioStart(p);
  for (let i = 0; i < n; i++) {
    const slots = findTrios(st.table)[0]!;
    out.push({ slots, t: (i + 1) * step });
    st = trioClaim(st, slots)!;
  }
  return out;
}
const at = (p: TrioPuzzleData, claims: TrioClaim[]) => practiceGrade(p as unknown as PuzzleData, encodeTrioClaims(claims));

for (const level of DEC22_LEVELS) {
  const rule = trioRule(level === "normal" ? undefined : level);
  const full = rule.goal + rule.extrasFullAt;
  let shape = 0, top = 0, bonus = 0, partial = 0, zero = 0, guess = 0;
  const badWalk: string[] = [];
  const deals: TrioPuzzleData[] = [];
  const spread: number[] = [];
  const spam: number[] = [];
  for (let i = 0; i < SEEDS; i++) {
    const p = roomDeal("trio", level, 5_003 + i * 6_133) as unknown as TrioPuzzleData;
    deals.push(p);
    const whole = trioDeckCards(level === "normal" ? undefined : level);
    if (p.trioRev === 2 && (p.level ?? "normal") === level && p.goal === rule.goal && trioStart(p).table.length === trioTableSize(p) && [...p.deck].sort((a, b) => a - b).join() === whole.join()) shape++;
    const line = run(p, full);
    const answer = encodeTrioClaims(line);
    if (is200(roomGrade(p as unknown as PuzzleData, answer, full * STEP)) && is200(practiceGrade(p as unknown as PuzzleData, answer, full * STEP))) top++;
    // The bonus in even shares, and the share short of the goal.
    let okBonus = true;
    for (let k = 0; k <= rule.extrasFullAt; k++) if (partsOf(at(p, line.slice(0, rule.goal + k))).efficiency !== Math.round((TRIO_EXTRAS_ONLY_MAX * k) / rule.extrasFullAt)) okBonus = false;
    if (okBonus) bonus++;
    let okPart = true;
    for (let k = 1; k < rule.goal; k++) {
      const g = at(p, line.slice(0, k));
      if (g.isCorrect || g.score !== Math.round((130 * k) / rule.goal)) okPart = false;
    }
    if (okPart) partial++;
    if (at(p, []).score === 0 && practiceGrade(p as unknown as PuzzleData, "").score === 0) zero++;
    guess += practiceGrade(p as unknown as PuzzleData, trioKitLog(p, "random", i)).score / SEEDS;
    spam.push(practiceGrade(p as unknown as PuzzleData, trioKitLog(p, "spam", i)).score);
    // Other choices: always a trio, never a taken one, always the whole deck.
    const ease: number[] = [];
    for (let g = 0; g < 4; g++) {
      const rng = seededRng(i * 31 + g);
      let st = trioStart(p);
      let seen = 0;
      const picks: (readonly [number, number, number])[] = [];
      for (let k = 0; k < 40; k++) {
        const trios = findTrios(st.table);
        if (!trios.length) badWalk.push(`seed ${i} game ${g}: no trio after ${k}`);
        if (trios.some((s) => st.taken!.some((t) => t.every((card) => s.some((x) => st.table[x] === card))))) badWalk.push(`seed ${i} game ${g}: a taken trio is back after ${k}`);
        if (new Set([...st.table, ...st.queue]).size !== p.deck.length || st.table.includes(null)) badWalk.push(`seed ${i} game ${g}: a card is missing after ${k}`);
        if (!trios.length) break;
        if (k < full) seen += trios.length;
        const s = rng.pick(trios);
        picks.push(s);
        st = trioClaim(st, s)!;
      }
      ease.push(seen / full);
      const again = picks.reduce((q, s) => trioClaim(q, s)!, trioStart(p));
      if (JSON.stringify(again) !== JSON.stringify(st)) badWalk.push(`seed ${i} game ${g}: the same choices gave another table`);
    }
    spread.push(Math.max(...ease) - Math.min(...ease));
  }
  c.ok(shape === SEEDS, `${level}: trioRev 2 with the level's table, goal and whole deck (${shape} of ${SEEDS})`);
  c.ok(top === SEEDS, `${level}: ${full} trios, one every 2 s, are 200 through the room and practice (${top} of ${SEEDS})`);
  c.ok(badWalk.length === 0, `${level}: four other runs of 40 claims a deal always have a new trio to find${badWalk.length ? `: ${badWalk.slice(0, 3).join("; ")}` : ""}`);
  c.ok(bonus === SEEDS && partial === SEEDS, `${level}: the 20 in even shares of ${rule.extrasFullAt} extra trios, and 130 x found ÷ ${rule.goal} short of the goal (${bonus}, ${partial} of ${SEEDS})`);
  c.ok(zero === SEEDS && guess < 45, `${level}: an untouched round is 0 and guessing at a person's pace averages under 45 (${guess.toFixed(1)})`);
  console.log(`     ${level}: guessing at machine pace (a claim 0.15 s after each lock) averages ${(spam.reduce((a, b) => a + b, 0) / SEEDS).toFixed(1)}, best ${Math.max(...spam)}, ${spam.filter((x) => x >= 150).length} of ${SEEDS} finish`);
  console.log(`     ${level}: trios on the table differ between a deal's runs by ${(spread.reduce((a, b) => a + b, 0) / SEEDS).toFixed(2)} on average, ${Math.max(...spread).toFixed(2)} at most`);
  if (level === "hard" || level === "expert") {
    const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    const plain = deals.map((p, i) => trioTemptation({ ...p, deck: seededRng(900 + i).shuffle(p.deck) }));
    const mine = deals.map(trioTemptation);
    c.ok(mean(mine) > mean(plain), `${level}: ${level === "hard" ? "more near matches" : "fewer trios at once"} than a plain shuffle (${Math.abs(mean(mine) / full).toFixed(2)} a table against ${Math.abs(mean(plain) / full).toFixed(2)})`);
  }
}

/* 3. A wrong claim. */
{
  let lock = 0, same = 0, free = 0, named = 0;
  const N = 100;
  for (let i = 0; i < N; i++) {
    const p = roomDeal("trio", "normal", 90 + i) as unknown as TrioPuzzleData;
    const table = trioStart(p).table as number[];
    let wrong: [number, number, number] = [0, 1, 2];
    for (let k = 3; isTrio(table[wrong[0]]!, table[wrong[1]]!, table[wrong[2]]!); k++) wrong = [0, 1, k];
    const good = findTrios(table)[0]!;
    const early = replayTrio(p, [{ slots: wrong, t: 500 }, { slots: good, t: 500 + TRIO_LOCK_SHORT_MS - 1 }]);
    const onTime = replayTrio(p, [{ slots: wrong, t: 500 }, { slots: good, t: 500 + TRIO_LOCK_SHORT_MS }]);
    if (early.outcomes.join() === "wrong,locked" && onTime.outcomes.join() === "wrong,found") lock++;
    if (JSON.stringify(replayTrio(p, [{ slots: wrong, t: 500 }]).state) === JSON.stringify(trioStart(p))) same++;
    const line = run(p, 16).map((x) => ({ ...x, t: x.t + 2_000 }));
    const g = at(p, [{ slots: wrong, t: 500 }, ...line]);
    if (is200(g) && g.extra?.["wrong"] === 1) free++;
    const cards = wrong.map((s) => table[s]!);
    const v = cards.map(trioValues);
    const failed = [0, 1, 2, 3].filter((f) => v.some((x, a) => v.some((y, b) => b > a && x[f] === y[f])) && !v.every((x) => x[f] === v[0]![f]));
    if (failed.length > 0 && JSON.stringify(failed) === JSON.stringify(trioFailedFeatures(cards)) && JSON.stringify(g.extra?.["failed"]) === JSON.stringify([failed]) && whyNot(cards)[0].startsWith("Not a trio: ")) named++;
  }
  c.ok(lock === N, `a wrong claim locks the table for exactly ${TRIO_LOCK_SHORT_MS} ms (${lock} of ${N})`);
  c.ok(same === N, `and leaves it unchanged (${same} of ${N})`);
  c.ok(free === N, `it costs time only: a perfect run after one is still 200 (${free} of ${N})`);
  c.ok(named === N, `its failed features are named, on the phone and in the result (${named} of ${N})`);
  // The page's own example: two solid and one striped, every shape different.
  const [head, line] = whyNot([0, 1, 2 + 54]);
  c.ok(head === "Not a trio: fill" && line === "Two solid, one striped", `the page's example reads "${head}", "${line}"`);
  c.ok(trioTopFailed([[0, 3], [3], [1]]) === 3 && trioTopFailed([]) === null, "the result names the feature that failed most");
}

c.legacy("trio");
c.done();
