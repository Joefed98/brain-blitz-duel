/**
 * thief-play-check: Word Thief thiefRev 2 (docs/gameplay/games/wordthief.md, src/lib/duel/wordPlay/thief.ts).
 *
 *  1. Every feed of every level holds its rules (scripts/thief-play-bank.ts feedFault): the oracle and at least half of
 *     the ordinary players (half of the everyday words, 4 s a move) score 200, and one of them does through gradeAnswer.
 *  2. The rules: repeated letters, a letter that hasn't arrived, suffix grows, a word made twice, the lock after a refused
 *     word, and that a refused word never costs anything.
 *  3. The score: 150 + time to the goal + extra points; short of the goal, points against it.
 *  4. Growing a word late against starting fresh, and repeated guessing.
 *  5. The deal, the live check and what the phone is told.
 */
import { checkPuzzleMoves } from "../src/lib/duel/moves.server";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { encodeThiefLog, replayThief, thiefArrivalMs, thiefPoolLetters, type ThiefMove, type ThiefView, type WordThiefPuzzleData } from "../src/lib/duel/wordThief";
import { isThiefWord, replayAnswer } from "../src/lib/duel/wordThief.server";
import { THIEF_PLAY, THIEF_PLAY_INSTRUCTIONS, THIEF_PLAY_LOCK_MS, thiefBestChain, thiefOffer } from "../src/lib/duel/wordPlay/thief";
import { scoreThiefPlay, thiefPuzzle } from "../src/lib/duel/wordPlay/thief.server";
import { THIEF_PLAY_BANK } from "../src/lib/duel/wordPlay/thiefBank.server";
import { saltSeed, seededRng } from "../src/lib/duel/seededRng";
import { feedFault, thiefPlayer, thiefScore } from "./thief-play-bank";
import { checker, gradeAt, playDeal, PLAY_LEVELS } from "./word-play-lib";

const { ok, done } = checker("thief-play-check");
const mean = (l: readonly number[]) => l.reduce((a, b) => a + b, 0) / l.length;
const LOCK = THIEF_PLAY_LOCK_MS;

/* 2. A fixed feed, one letter a second from 1 s. */
{
  const p: WordThiefPuzzleData = { ...thiefPuzzle("normal", "CATREBONLIDUPAMGESHWTACC"), firstMs: 1_000, everyMs: 1_000, goal: 6, bonusSpan: 4, fullByMs: 30_000 };
  const run = (...moves: [number | null, string, number][]) => replayThief(p, moves.map(([slot, word, ms]) => ({ slot, word, ms })), isThiefWord);
  const verdicts = (...moves: [number | null, string, number][]) => run(...moves).verdicts.join(",");
  ok(verdicts([null, "CAT", 2_900]) === "letters" && verdicts([null, "CAT", 3_000]) === "ok", "a letter can't be spent before it arrives");
  ok(verdicts([null, "BOOB", 60_000]) === "letters", "a letter dealt once is spent once");
  ok(verdicts([null, "CAT", 3_000], [0, "CART", 4_000], [0, "TRACE", 5_000]) === "ok,ok,ok" && run([null, "CAT", 3_000], [0, "CART", 4_000], [0, "TRACE", 5_000]).points === 4, "CAT, CART, TRACE raise one slot to 4");
  ok(verdicts([null, "TRACE", 5_000], [0, "TRACED", 12_000]) === "ok,rearrange", "TRACE to TRACED is refused");
  const again = run([null, "CAT", 3_000], [0, "CART", 4_000], [null, "CAT", 30_000]);
  ok(again.verdicts[2] === "again" && again.points === 2, "CAT can't be banked again once it is part of CART");
  const wrong = run([null, "CAT", 3_000], [0, "CTAR", 4_000], [0, "CART", 4_000 + LOCK - 1], [0, "CART", 4_000 + LOCK]);
  ok(wrong.verdicts.join(",") === "ok,word,wait,ok" && wrong.net === 2 && wrong.rejects === 1, `a refused grow keeps the bank and only waits (${wrong.verdicts.join(",")})`);
  const many = Array.from({ length: 30 }, (_, i): [null, string, number] => [null, "QQQ", 5_000 + i * LOCK]);
  ok(run([null, "CAT", 3_000], ...many).net === 1, "thirty wrong words cost nothing, now or later");
  const made = new Set(["CAT"]);
  ok("why" in thiefOffer(p, "CAT", null, made) && "why" in thiefOffer(p, "TRACED", "TRACE", made) && "why" in thiefOffer(p, "AT", null, made), "the phone stops what can't count");
  const offer = thiefOffer(p, "TRACE", "CART", made);
  ok("gain" in offer && offer.gain === 2, "the preview is the net gain");
  ok(thiefBestChain(run([null, "CAT", 3_000], [0, "CART", 4_000], [0, "TRACE", 5_000]).made).join(">") === "CAT>CART>TRACE", "the best line of grows");
}

for (const level of PLAY_LEVELS) {
  const s = THIEF_PLAY[level];
  const L = s.timeLimitMs;
  const bank = THIEF_PLAY_BANK[level];
  ok(bank.length >= 200 && new Set(bank).size === bank.length, `${level}: ${bank.length} different feeds`);
  const grows: number[] = [];
  const fresh: number[] = [];
  // Random shortest words: as fast as the lock allows (a machine), and at a hand's pace (the taps and Enter).
  const guess = new Map<number, number[]>([[LOCK, []], [1_500, []]]);
  bank.forEach((letters, i) => {
    const fault = feedFault(level, letters, i < 40);
    ok(fault === null, `${level} feed ${i}: ${fault}`);
    const p = thiefPuzzle(level, letters);
    const best = Array.from({ length: 6 }, (_, k) => thiefPlayer(p, k)).find((m) => thiefScore(p, m) === 200)!;
    const g = gradeAt(p, encodeThiefLog(best), L, L);
    ok(g.score === 200 && g.isCorrect, `${level} feed ${i}: 200 through the server's grade`);
    if (i >= 60) return;

    /* 3. */
    const tag = `${level} feed ${i}`;
    let last = 0;
    for (let k = 0; k <= best.length; k++) {
      const { r, s: score } = scoreThiefPlay(p, encodeThiefLog(best.slice(0, k)), L);
      ok(r.points >= s.goal || score.score === Math.round((130 * r.points) / s.goal), `${tag}: ${r.points} of ${s.goal} points`);
      ok(score.score >= last, `${tag}: a word never lowers the score`);
      last = score.score;
    }
    const reached = replayAnswer(p, encodeThiefLog(best), L).reachedMs!;
    const upTo = best.filter((m) => m.ms <= reached);
    const points = replayAnswer(p, encodeThiefLog(upTo), L).points;
    const late = upTo.map((m) => ({ ...m, ms: L }));
    ok(thiefScore(p, upTo) === Math.round(180 + (20 * Math.min(s.bonusSpan, points - s.goal)) / s.bonusSpan), `${tag}: extra points in proportion`);
    ok(thiefScore(p, late) === thiefScore(p, upTo) - 30, `${tag}: no speed at the buzzer`);
    const typo: ThiefMove = { slot: null, word: "QQQ", ms: L };
    ok(thiefScore(p, [...best, typo]) === 200, `${tag}: a wrong word can't reduce it`);

    /* 4. */
    for (let k = 0; k < 3; k++) {
      grows.push(replayAnswer(p, encodeThiefLog(thiefPlayer(p, k)), L).points);
      fresh.push(replayAnswer(p, encodeThiefLog(thiefPlayer(p, k, false)), L).points);
    }
    if (i < 20) for (const [every, list] of guess) {
      const rng = seededRng(saltSeed(i, "thief-guess"));
      const moves: ThiefMove[] = [];
      let have: string[] = [];
      for (let t = thiefArrivalMs(p, s.minLen); t < L; t += every) {
        const pool = thiefPoolLetters(p, have, t);
        if (pool.length < s.minLen) continue;
        moves.push({ slot: null, word: rng.shuffle(pool).slice(0, s.minLen).map((x) => x.letter).join(""), ms: t });
        have = replayAnswer(p, encodeThiefLog(moves), L).bank;
      }
      list.push(replayAnswer(p, encodeThiefLog(moves), L).points / s.goal);
    }
  });
  console.log(`${level}: goal ${s.goal}, growing ${mean(grows).toFixed(1)} points, only new words ${mean(fresh).toFixed(1)}; guessing reaches ${[...guess].map(([ms, l]) => `${Math.round(100 * mean(l))} % of the goal every ${ms} ms (${l.filter((v) => v >= 1).length} of ${l.length} finish)`).join(", ")}`);
  ok(mean(grows) > mean(fresh) + 2, `${level}: growing beats starting fresh`);
  const hand = guess.get(1_500)!;
  ok(mean(hand) < 0.5 && Math.max(...hand) < 1, `${level}: guessing at a hand's pace never reaches the goal`);

  /* 5. */
  for (const seed of [1, 22, 333, 4444]) {
    const d = playDeal("wordthief", level, seed) as WordThiefPuzzleData;
    ok(d.thiefRev === 2 && d.freeRejects === undefined && JSON.stringify(d) === JSON.stringify(playDeal("wordthief", level, seed)), `${level} seed ${seed}: thiefRev 2, the same for everyone`);
    const { pub } = splitPuzzle(d as never);
    ok(!("letters" in pub) && !JSON.stringify(pub).includes(d.letters), `${level} seed ${seed}: the feed stays on the server`);
    const view = (await checkPuzzleMoves(d as never, "wt1:", 10_000)) as unknown as ThiefView;
    ok(view.feed === d.letters.slice(0, Math.floor((10_000 - d.firstMs) / d.everyMs) + 1) && view.couldHave === undefined, `${level} seed ${seed}: only the letters out by the server's clock`);
  }
}
ok(!/free ones|cost a point/i.test(JSON.stringify(THIEF_PLAY_INSTRUCTIONS)), "the help has no free tries");
done();
