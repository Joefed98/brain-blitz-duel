/**
 * forage-play-check: Forage wordHuntRev 7 (docs/gameplay/games/wordhunt.md, src/lib/duel/wordPlay/forage.ts).
 *
 *  1. Every board of every level holds its rules (scripts/forage-play-bank.ts boardFault), which includes one run of everyday
 *     words, in no clever order at a skilled pace, that the server grades 200.
 *  2. Another player's words, and only words through the gold tile: gold is a help, not the whole game.
 *  3. The value rules: letters, ×1.5, ×2, gold; a spelling counts once, whichever way it is traced.
 *  4. The score: value to the target, the time it was first reached, coverage to the buzzer.
 *  5. The deal and what the phone is told.
 */
import { answerWords } from "../src/lib/duel/dictionary.server";
import { mergePuzzle, splitPuzzle } from "../src/lib/duel/secrets";
import type { WordHuntPuzzleData } from "../src/lib/duel/types";
import { FORAGE_PLAY, FORAGE_PLAY_INSTRUCTIONS, forageTally, forageWorth } from "../src/lib/duel/wordPlay/forage";
import { foragePuzzle } from "../src/lib/duel/wordPlay/forage.server";
import { FORAGE_PLAY_BANK } from "../src/lib/duel/wordPlay/forageBank.server";
import { forageLit } from "../src/lib/duel/wordRedesign";
import { boardFault, familiarOn, forageRun } from "./forage-play-bank";
import { checker, gradeAt, playDeal, PLAY_LEVELS, withDrafts } from "./word-play-lib";

const { ok, done } = checker("forage-play-check");
const enc = (words: readonly { word: string; path: readonly number[] }[]) => [...words].reverse().map((w) => `${w.word}:${w.path.join("-")}`).join(",");

for (const level of PLAY_LEVELS) {
  const s = FORAGE_PLAY[level];
  const L = s.timeLimitMs;
  const bank = FORAGE_PLAY_BANK[level];
  ok(bank.length >= 200 && new Set(bank.map((e) => e[0])).size === bank.length, `${level}: ${bank.length} different boards`);
  bank.forEach((e, i) => {
    const fault = boardFault(level, e);
    ok(fault === null, `${level} board ${i}: ${fault}`);
  });

  /* 2. */
  let others = 0;
  let gold = 0;
  const some = bank.slice(0, 24);
  for (const e of some) {
    const p = foragePuzzle(level, e);
    if (forageRun(p, level, 9).score === 200) others++;
    if (forageRun(p, level, 9, (t) => t.paths.some((path) => path.includes(e[1]))).score === 200) gold++;
  }
  ok(others >= 0.8 * some.length, `${level}: another player's everyday words reach 200 on ${others} of ${some.length}`);
  ok(gold < others, `${level}: only gold words reach 200 on ${gold}, any words on ${others}`);

  /* 4. */
  for (const e of bank.slice(0, 5)) {
    const p = foragePuzzle(level, e);
    const target = p.target!;
    const words = familiarOn(p.grid, s.minLength).map((t) => ({ word: t.word, path: t.paths[0]! }));
    const at = (list: typeof words, used = 0) => gradeAt(p, enc(list), used, L);
    const upTo: typeof words = [];
    for (const w of words) {
      upTo.push(w);
      const t = forageTally(p, upTo.map((x) => x.path));
      const g = at(upTo);
      const want = t.reached ? Math.round(180 + 20 * Math.min(1, t.lit / s.lightFor)) : Math.round((130 * t.value) / target);
      ok(g.score === want && g.isCorrect === t.reached && g.extra?.["lit"] === t.lit, `${level}: ${upTo.length} words (${t.value} of ${target}, ${t.lit} lit) grade ${want}, got ${g.score}`);
      if (t.reached) break;
    }
    const first = [...upTo];
    const more = [...first];
    for (const w of words) if (forageLit(more.map((x) => x.path)).size < s.lightFor && !more.includes(w)) more.push(w);
    ok(at(more).score === 200 && at(more, L).score === 170, `${level}: the target and the coverage, 200 at once and 170 on the bell`);
    const lateLight = withDrafts([{ answer: enc(first), atMs: s.fullByMs }, { answer: enc(more), atMs: L - 500 }]);
    ok(gradeAt(p, lateLight, L, L).score === 200, `${level}: the time banked is the target's; coverage counts to the buzzer`);
    const slow = withDrafts([{ answer: enc(first), atMs: (s.fullByMs + L) / 2 }, { answer: enc(more), atMs: L - 500 }]);
    ok(gradeAt(p, slow, L, L).score === 185, `${level}: the target half way through the slope pays 15 for time`);
    ok(gradeAt(p, "", 0, L).score === 0 && gradeAt(p, "ZZZZ:0-1-2-3", 0, L).score === 0, `${level}: nothing for nothing`);
    ok(gradeAt(p, `${enc(more)},!0-1-2-7,!0-1-2-8`, 0, L).score === 200, `${level}: a trace that is no word costs nothing`);
    // Each spelling once, by any trace.
    const twice = familiarOn(p.grid, s.minLength).find((t) => t.paths.length > 1)!;
    const [a, b] = twice.paths as [number[], number[]];
    const g = gradeAt(p, enc([{ word: twice.word, path: a }, { word: twice.word, path: b }]), 0, L);
    ok(g.extra?.["value"] === forageWorth(p.grid, a, p.golden).value && g.extra?.["lit"] === a.length && g.correctCount === 1, `${level}: ${twice.word} again by another trace pays and lights nothing`);
  }

  /* 5. */
  for (const seed of [1, 22, 333, 4444]) {
    const d = playDeal("wordhunt", level, seed);
    ok(d.wordHuntRev === 8 && JSON.stringify(d) === JSON.stringify(playDeal("wordhunt", level, seed)), `${level} seed ${seed}: wordHuntRev 8, the same for everyone`);
    const { pub, priv } = splitPuzzle(d);
    const open = pub as WordHuntPuzzleData;
    ok(!open.words && !open.par && open.target! > 0 && open.lightFor === s.lightFor && Bun.deepEquals(mergePuzzle(pub, priv as Record<string, unknown>), d), `${level} seed ${seed}: the target is shown, the word list stays on the server`);
  }
}

/* 3. */
const grid = [..."TRACEDOOOOOO"].concat(Array.from({ length: 24 }, () => "O"));
const run = (n: number) => Array.from({ length: n }, (_, i) => i);
ok(forageWorth(grid, run(5), null).value === 7 && forageWorth(grid, run(6), null).value === 14, "TRACE is 7; TRACED, six letters, 9 × 1.5 = 13.5, rounds up to 14");
ok(forageWorth(grid, run(6), 0).value === 28 && forageWorth(grid, run(5), 0).value === 14 && forageWorth(grid, run(5), 30).value === 7, "gold doubles a word that uses it");
ok(forageWorth([..."TRACEDO"], run(7), null).value === 20, "seven letters pay double");
ok(forageWorth(["QU", ..."IETS"], run(5), null).value === 21, "the Qu tile is two letters: QUIETS pays ×1.5 on 14");
ok(FORAGE_PLAY.normal.lightFor === 27 && answerWords(4).length > 0, "Normal: all the coverage points at 27 of 36 tiles");
ok(!/miss/i.test(JSON.stringify(FORAGE_PLAY_INSTRUCTIONS)), "the help has no miss rule");
done();
