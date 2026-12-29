/**
 * nucleus-play-check: Nucleus wordsmithRev 8 (docs/gameplay/games/wordsmith.md, src/lib/duel/wordPlay/nucleus.ts).
 *
 *  1. Every ring of every level holds its rules (scripts/nucleus-play-bank.ts ringFault): its everyday words fight over the
 *     level's letters, no free word finishes alone, and most players who see half of the everyday words, and never the
 *     every-tile word, are graded 200 by the server.
 *  2. The rules: values, uses, the free word and its refill, words out of dark letters, repeats and refusals.
 *  3. The score: 150 + time + uses against par; a refill never takes uses off; unfinished, value against the target.
 *  4. The live check: `stuck` only when nothing can still be made.
 *  5. The deal and what the phone is told.
 */
import { mergePuzzle, splitPuzzle } from "../src/lib/duel/secrets";
import type { WordsmithPuzzleData } from "../src/lib/duel/types";
import { NUCLEUS_PLAY, NUCLEUS_PLAY_INSTRUCTIONS, nucleusPrice, runNucleus } from "../src/lib/duel/wordPlay/nucleus";
import { checkNucleusWord, nucleusPuzzle, nucleusWords } from "../src/lib/duel/wordPlay/nucleus.server";
import { NUCLEUS_PLAY_BANK } from "../src/lib/duel/wordPlay/nucleusBank.server";
import { cheapest, familiarIn, nucleusPlayers, ringFault } from "./nucleus-play-bank";
import { checker, gradeAt, playDeal, PLAY_LEVELS, withDrafts } from "./word-play-lib";

const { ok, done } = checker("nucleus-play-check");

for (const level of PLAY_LEVELS) {
  const s = NUCLEUS_PLAY[level];
  const L = s.timeLimitMs;
  const bank = NUCLEUS_PLAY_BANK[level];
  ok(bank.length >= 200 && new Set(bank.map((e) => [...e[0]].sort().join(""))).size === bank.length, `${level}: ${bank.length} different rings`);
  bank.forEach((e, i) => {
    const fault = ringFault(level, e);
    ok(fault === null, `${level} ring ${i} ${e[0]}: ${fault}`);
  });

  /* 2 and 3. */
  for (const e of bank.slice(0, 6)) {
    const p = nucleusPuzzle(level, e);
    const tag = `${level} ${e[0]}`;
    const words = cheapest(p, familiarIn(p.letters, s.minLength), 1)!;
    const run = runNucleus(p, words);
    const at = (list: readonly string[], used = 0) => gradeAt(p, list.join(","), used, L);
    const uses = (w: string) => w.length - 1;
    ok(run.uses === words.reduce((sum, w) => sum + uses(w), 0) && run.uses > 0, `${tag}: every letter but the centre's is a use`);
    ok(at(words).score === 200 && at(words).isCorrect && at(words, L).score === 170 && at(words, (s.fullByMs + L) / 2).score === 185, `${tag}: 200 on the cheapest route, speed falls evenly to 0`);
    for (let k = 0; k < words.length; k++) {
      const part = runNucleus(p, words.slice(0, k));
      const g = at(words.slice(0, k));
      ok(g.score === Math.round((130 * part.value) / s.target) && !g.isCorrect, `${tag}: ${part.value} of ${s.target} unfinished`);
    }
    ok(at([...words, ...familiarIn(p.letters, s.minLength)]).extra?.["uses"] === run.uses, `${tag}: nothing after the target counts`);
    ok(at([words[0]!, words[0]!, "ZZZZZ", ...words.slice(1)]).score === 200, `${tag}: a repeat or a refused word costs nothing`);
    for (const [par, want] of [[run.uses, 20], [run.uses / 1.5, 10], [run.uses / 2, 0]] as const) ok(gradeAt({ ...p, usesPar: par }, words.join(","), 0, L).score === 180 + want, `${tag}: ${run.uses} uses against par ${par} pay ${want}`);
    const late = withDrafts([{ answer: words.join(","), atMs: s.fullByMs }]);
    ok(gradeAt(p, late, L, L).score === 200, `${tag}: a finish that arrives late keeps its time`);

    /* The every-tile word: free, from dark letters too; its first refills. */
    const all = p.source!;
    const big = { ...p, target: 10_000 };
    const spend: string[] = [];
    for (const w of nucleusWords(p.letters, s.minLength)) if (w.length < p.letters.length && nucleusPrice(big, runNucleus(big, spend).state, w).uses !== null) spend.push(w);
    const dry = runNucleus(big, spend);
    ok(dry.state.charges.some((c) => c === 0), `${tag}: letters go dark`);
    const price = nucleusPrice(big, dry.state, all);
    const full = runNucleus(big, [...spend, all]);
    ok(price.free && price.uses === 0 && full.state.charges.every((c, i) => c === (i === 4 ? -1 : 3)) && full.uses === dry.uses, `${tag}: ${all} is free from dark letters and refills; the uses stay counted`);
    const again = nucleusWords(p.letters, s.minLength).find((w) => !spend.includes(w) && w.length < p.letters.length);
    if (again) ok(runNucleus(big, [...spend, all, again]).uses === dry.uses + uses(again) && gradeAt(big, [...spend, again, all, again].join(","), 0, L).correctCount === spend.length + 2, `${tag}: a word refused on dark letters can be made after the refill`);

    /* 4. */
    const last = [...spend, ...nucleusWords(p.letters, s.minLength).filter((w) => w.length >= p.letters.length)];
    ok(!checkNucleusWord(big, spend[spend.length - 1]!, spend.slice(0, -1)).stuck, `${tag}: not stuck while the every-tile word is left`);
    ok(checkNucleusWord(p, words[0]!, []).valid && !checkNucleusWord(p, words[0]!, []).stuck && !checkNucleusWord(p, words[0]!, [words[0]!]).valid, `${tag}: the live check`);
    const after = [...last];
    for (;;) {
      const next = nucleusWords(p.letters, s.minLength).find((w) => !after.includes(w) && nucleusPrice(big, runNucleus(big, after).state, w).uses !== null);
      if (!next) break;
      after.push(next);
    }
    ok(checkNucleusWord(big, after[after.length - 1]!, after.slice(0, -1)).stuck === true, `${tag}: stuck once nothing can be made`);
  }

  /* 5. */
  for (const seed of [1, 22, 333, 4444]) {
    const d = playDeal("wordsmith", level, seed);
    ok(d.wordsmithRev === 8 && JSON.stringify(d) === JSON.stringify(playDeal("wordsmith", level, seed)), `${level} seed ${seed}: wordsmithRev 8, the same for everyone`);
    const { pub, priv } = splitPuzzle(d);
    const open = pub as WordsmithPuzzleData;
    ok(!open.words && !open.source && open.target === s.target && open.usesPar! > 0 && Bun.deepEquals(mergePuzzle(pub, priv as Record<string, unknown>), d), `${level} seed ${seed}: the word list and the every-tile word stay on the server`);
  }
  const times = bank.slice(0, 40).flatMap((e) => nucleusPlayers(nucleusPuzzle(level, e), level, 2, 7)).filter((r) => r.score > 0).map((r) => r.ms).sort((a, b) => a - b);
  console.log(`${level}: a skilled player's median time ${Math.round(times[times.length >> 1]! / 1000)} s, target ${s.target}`);
}
ok(!/bonus word|adds \d+/i.test(JSON.stringify(NUCLEUS_PLAY_INSTRUCTIONS)), "the help has no every-tile bonus");
done();
