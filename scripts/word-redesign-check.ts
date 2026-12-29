/**
 * word-redesign-check: the Word redesign's stamps (wordRedesign.ts; Joe's Word galleries, 14 Dec 2026).
 *
 *  1. Legacy: every deal recorded on the base before the redesign (scripts/fixtures/word-redesign-legacy.json.gz, by
 *     scripts/word-redesign-record.ts) grades exactly as recorded, every answer, and with the era pinned
 *     (pinPreWordRedesign) the same seeds deal exactly the recorded puzzles.
 *  2. Strikeout strikeoutRev 8: every word shows its first letter (every copy); the rest is rev 7's pattern.
 *  3. Nucleus wordsmithRev 7 (Charge): outer letters 3 charges, the centre free, the every-tile word free and recharging
 *     once; the grader and the live check refuse a word the charges can't pay for; the deal's witness fits the charges
 *     and reaches its points line.
 *  4. Forage wordHuntRev 6: the cover lights every tile; a lit board adds 30; letter values and the golden tile; Hard
 *     and Expert on 6 × 7; a redrawn board keeps the deal's stamps.
 *  5. Lookout wordSearchRev 7: listed words and the bonus once each, no stray theme word; the line's letters are the
 *     unused squares; the bonus inside the line, written across; Expert without letter counts.
 *  6. The new rules on more seeds at every level (Joe, 14 Dec 2026: the older checks now prove the stamps before the
 *     redesign): Strikeout rev 8's set is rev 7's set with every first letter shown, and it meets the generator's rules at
 *     the level's starting letters counting the first letters; Forage rev 6's Hard and Expert deal 6 × 7 and every deal
 *     at every level lights every tile with distinct words; Lookout rev 7's Expert deals no letter counts and every
 *     unused square, in reading order, spells the line with the bonus in it.
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { pinPreWordRedesign, nucleusAfter, nucleusSpend, nucleusStart, NUCLEUS_CHARGES, lookoutLineCells, lookoutLineWords, WORDSMITH_REV_CHARGE, WORDHUNT_REV_LIT, LOOKOUT_REV_LINE, STRIKEOUT_REV_FIRST } from "../src/lib/duel/wordRedesign";
import { nucleusWitness } from "../src/lib/duel/wordRedesign.server";
import { checkWordsmithWord } from "../src/lib/duel/wordsmith.server";
import { forageCover } from "../src/lib/duel/wordHunt.server";
import { countInGrid } from "../src/lib/duel/lookoutLine.server";
import { WORD_SEARCH_CATEGORIES } from "../src/lib/duel/wordSearchWords";
import { so2GivenCount, strikeout2RuleBreak } from "../src/lib/duel/strikeout.server";
import { STRIKEOUT_REV3, so3ExtraGivens } from "../src/lib/duel/strikeout";
import { strikeoutLevelExtra } from "../src/lib/duel/levels/strikeout.server";
import { STRIKEOUT_LEVEL_SETTINGS } from "../src/lib/levels/word/strikeout";
import { withFirstLetter } from "../src/lib/duel/wordRedesign";
import { dealFor, legacyAnswers, REDESIGN_LEVELS, REDESIGN_SEEDS, REDESIGN_TYPES } from "./word-redesign-record";
import { pinPreWordPlay } from "../src/lib/duel/wordPlay/stamps";

// The Word gameplay build (22 Dec 2026): this check proves the stamps before it, so new deals are pinned to them.
pinPreWordPlay(true);

let passed = 0;
const failures: string[] = [];
const ok = (cond: unknown, message: string) => {
  if (cond) passed++;
  else failures.push(message);
};
const stable = (v: unknown) => JSON.stringify(v);

type Case = { type: string; level: string; seed: number; puzzle: Record<string, unknown>; grades: { answer: string; ms: number; score: number; isCorrect: boolean; extra: unknown }[] };
const fixture = JSON.parse(gunzipSync(readFileSync(new URL("./fixtures/word-redesign-legacy.json.gz", import.meta.url))).toString()) as { cases: Case[] };

// 1. Legacy grades and pinned deals.
for (const c of fixture.cases) {
  for (const g of c.grades) {
    const now = gradeAnswer(c.puzzle as never, g.answer, g.ms);
    ok(now.score === g.score && now.isCorrect === g.isCorrect && stable(now.extra ?? null) === stable(g.extra), `legacy ${c.type} ${c.level} ${c.seed}: "${g.answer.slice(0, 30)}" @${g.ms} grades as recorded (${now.score} / ${g.score})`);
  }
  const was = pinPreWordRedesign(true);
  try {
    ok(stable(dealFor(c.type, c.level, c.seed)) === stable(c.puzzle), `legacy ${c.type} ${c.level} ${c.seed}: pinned, the deal is the recorded one`);
  } finally {
    pinPreWordRedesign(was);
  }
}

// 2–5 on today's deals.
for (const type of REDESIGN_TYPES)
  for (const level of REDESIGN_LEVELS)
    for (const seed of REDESIGN_SEEDS) {
      const p = dealFor(type, level, seed) as Record<string, any>;
      const tag = `${type} ${level} ${seed}`;
      // Every live answer still grades (no throw) and within 0–200.
      for (const answer of legacyAnswers(p as never)) {
        const g = gradeAnswer(p as never, answer, 0);
        ok(g.score >= 0 && g.score <= 200, `${tag}: a grade inside 0–200 (${g.score})`);
      }
      if (type === "strikeout") {
        ok(p.strikeoutRev === (level === "easy" ? 9 : STRIKEOUT_REV_FIRST), `${tag}: strikeoutRev ${level === "easy" ? 9 : STRIKEOUT_REV_FIRST}`);
        (p.words as string[]).forEach((w, i) => {
          const pattern = (p.givens as string[])[i] ?? "";
          ok([...w].every((ch, j) => ch !== w[0] || pattern[j] === ch), `${tag}: word ${i + 1} shows every copy of its first letter`);
          ok([...pattern].every((ch, j) => ch === "_" || ch === "." || ch === w[j] || !/[A-Z]/.test(ch)), `${tag}: word ${i + 1}'s pattern is the word's letters`);
        });
      }
      if (type === "wordsmith") {
        ok(p.wordsmithRev === WORDSMITH_REV_CHARGE, `${tag}: wordsmithRev ${WORDSMITH_REV_CHARGE}`);
        const letters = p.letters as string[];
        const w = nucleusWitness(p as never);
        let state = nucleusStart(letters);
        let spent = true;
        for (const word of w.words) {
          const next = nucleusSpend(letters, state, word);
          if (!next) spent = false;
          state = next ?? state;
        }
        ok(spent, `${tag}: the witness fits the charges`);
        ok(typeof p.wordsFullAt === "number" && p.wordsFullAt <= Math.max(19, w.points), `${tag}: the points line (${p.wordsFullAt}) is inside the witness's haul (${w.points})`);
        const g = gradeAnswer(p as never, w.words.join(","), 0);
        ok((g.extra as any)?.words?.length === w.words.length, `${tag}: the grader accepts the witness in order`);
        // Spam a short word list past the charges: the grader keeps only what the charges pay for.
        const all = ((p.words as { word: string }[]) ?? []).map((x) => x.word).filter((x) => x.length < letters.length);
        const graded = gradeAnswer(p as never, all.join(","), 0);
        const kept = ((graded.extra as any)?.words ?? []) as string[];
        const after = nucleusAfter(letters, kept);
        ok(after.charges.every((c, i) => i === 4 || (c >= 0 && c <= NUCLEUS_CHARGES)), `${tag}: no outer letter goes below 0`);
        ok(kept.length < all.length || all.length < 6, `${tag}: a flood of words is cut by the charges (${kept.length} of ${all.length})`);
        const refused = all.find((x) => !kept.includes(x) && checkWordsmithWord(letters, x, kept, p.wordsmithRev, p.minLength ?? 4).valid === false);
        if (refused) ok(checkWordsmithWord(letters, refused, kept, p.wordsmithRev, p.minLength ?? 4).reason === "Out of charge", `${tag}: the live check refuses ${refused} as out of charge`);
      }
      if (type === "wordhunt") {
        ok(p.wordHuntRev === WORDHUNT_REV_LIT, `${tag}: wordHuntRev ${WORDHUNT_REV_LIT}`);
        ok(p.grid.length === (level === "hard" || level === "expert" ? 42 : 36), `${tag}: the board is ${level === "hard" || level === "expert" ? "6 × 7" : "6 × 6"}`);
        ok(p.speedPar === 1 && p.puzzleScoreRev === 3, `${tag}: the deal's other stamps kept`);
        const cover = forageCover(p.grid, p.minLength ?? 4);
        ok(cover !== null && new Set(cover.flatMap((x) => x.path)).size === p.grid.length, `${tag}: distinct words light every tile`);
        if (cover) {
          const answer = cover.map((x) => `${x.word}:${x.path.join("-")}`).join(",");
          const g = gradeAnswer(p as never, answer, 0);
          ok((g.extra as any)?.allLit === true && (g.extra as any)?.litPart === 30, `${tag}: the cover lights the board for 30`);
          ok((g.extra as any)?.longWords === cover.filter((x) => x.word.length >= 6).length, `${tag}: the grade counts words of six letters or more (Practice's Long haul)`);
          const less = gradeAnswer(p as never, cover.slice(1).map((x) => `${x.word}:${x.path.join("-")}`).join(","), 0);
          ok((less.extra as any)?.allLit === false && (less.extra as any)?.litPart === 0, `${tag}: one word short, no lit bonus`);
        }
        ok(typeof p.valueFullAt === "number" && p.valueFullAt >= 20, `${tag}: a points line in letter values`);
      }
      if (type === "wordsearch") {
        ok(p.wordSearchRev === LOOKOUT_REV_LINE, `${tag}: wordSearchRev ${LOOKOUT_REV_LINE}`);
        const cols = p.size as number;
        const rows = (p.rows as number | undefined) ?? cols;
        const g = (p.grid as string).split("");
        const listed = (p.placements as { word: string; cells: number[] }[]).map((x) => x.word);
        for (const pl of [...p.placements, p.bonus] as { word: string; cells: number[] }[]) {
          ok(pl.cells.map((c) => g[c]).join("") === pl.word, `${tag}: ${pl.word} is where it says`);
          ok(countInGrid(g, pl.word, cols, rows) === 1, `${tag}: ${pl.word} appears once`);
        }
        const theme = WORD_SEARCH_CATEGORIES[p.category as string] ?? [];
        ok(theme.every((w) => w === p.bonus.word || listed.includes(w) || countInGrid(g, w, cols, rows) === 0), `${tag}: no stray theme word`);
        const cells = lookoutLineCells(g.length, (p.placements as { cells: number[] }[]).map((x) => x.cells));
        const words = lookoutLineWords(p.grid, cells, p.line.lengths);
        ok(p.line.lengths.reduce((a: number, b: number) => a + b, 0) === cells.length, `${tag}: the line uses every unused square`);
        ok(words[p.line.bonusAt] === p.bonus.word, `${tag}: the line's gold word is the bonus (${words.join(" ")})`);
        const bc = p.bonus.cells as number[];
        ok(bc.every((c, i) => c === bc[0]! + i && Math.floor(c / cols) === Math.floor(bc[0]! / cols)), `${tag}: the bonus runs across one row`);
        ok(level === "expert" ? p.wordLengths === undefined : Array.isArray(p.wordLengths), `${tag}: letter counts ${level === "expert" ? "hidden" : "shown"}`);
      }
    }


// 6. The new rules on more seeds at every level.
const MORE_SEEDS = Array.from({ length: 12 }, (_, i) => 5003 + i * 7919);
const pinnedDeal = (type: string, level: string, seed: number) => {
  const was = pinPreWordRedesign(true);
  try {
    return dealFor(type, level, seed) as Record<string, any>;
  } finally {
    pinPreWordRedesign(was);
  }
};
for (const level of REDESIGN_LEVELS)
  for (const seed of MORE_SEEDS) {
    const tag = `${level} ${seed}`;
    // Strikeout: rev 7's set with every first letter shown; the generator's rules hold counting the first letters.
    {
      const p = dealFor("strikeout", level, seed) as Record<string, any>;
      const old = pinnedDeal("strikeout", level, seed);
      const words = p.words as string[];
      const givens = p.givens as string[];
      ok(p.strikeoutRev === (level === "easy" ? 9 : STRIKEOUT_REV_FIRST) && stable(words) === stable(old.words), `strikeout ${tag}: rev ${level === "easy" ? 9 : STRIKEOUT_REV_FIRST}, rev 7's words`);
      ok(words.every((w, i) => givens[i] === withFirstLetter(w, (old.givens as string[])[i]!)), `strikeout ${tag}: rev 7's pattern with every copy of the first letter shown`);
      const settings = level === "normal" ? null : STRIKEOUT_LEVEL_SETTINGS[level as "easy" | "hard" | "expert"];
      const extraFor = settings ? strikeoutLevelExtra(settings) : null;
      ok(strikeout2RuleBreak(words, old.givens as string[], STRIKEOUT_REV3, extraFor ?? undefined) === null, `strikeout ${tag}: rev 7's starting letters meet the generator's rules`);
      words.forEach((w, i) => {
        const shown = new Set([...givens[i]!].filter((ch) => ch !== "_"));
        const ruled = so2GivenCount(w.length) + (extraFor ? extraFor(i, w.length) : so3ExtraGivens(i));
        const firstWasGiven = (old.givens as string[])[i]![0] === w[0];
        ok(shown.has(w[0]!) && shown.size === ruled + (firstWasGiven ? 0 : 1), `strikeout ${tag}: word ${i + 1} shows ${shown.size} starting letters, the level's ${ruled} counting the first letter`);
        ok([...w].every((ch, j) => !shown.has(ch) || givens[i]![j] === ch), `strikeout ${tag}: word ${i + 1} shows every copy of each starting letter`);
      });
    }
    // Forage: Hard and Expert on 6 × 7; every tile on a word, proved by distinct words lighting the board.
    {
      const p = dealFor("wordhunt", level, seed) as Record<string, any>;
      const tall = level === "hard" || level === "expert";
      ok(p.wordHuntRev === WORDHUNT_REV_LIT && p.grid.length === (tall ? 42 : 36), `forage ${tag}: rev ${WORDHUNT_REV_LIT} on ${tall ? "6 × 7" : "6 × 6"}`);
      const cover = forageCover(p.grid, p.minLength ?? 4);
      const words = cover?.map((x) => x.word) ?? [];
      ok(cover !== null && new Set(cover.flatMap((x) => x.path)).size === p.grid.length && new Set(words).size === words.length, `forage ${tag}: every tile is on a word (distinct words light all ${p.grid.length})`);
      ok(words.every((w) => w.length >= (p.minLength ?? 4)), `forage ${tag}: the cover's words are long enough for the level`);
    }
    // Lookout: Expert with no letter counts; every unused square, in reading order, is the line with the bonus in it.
    {
      const p = dealFor("wordsearch", level, seed) as Record<string, any>;
      ok(p.wordSearchRev === LOOKOUT_REV_LINE, `lookout ${tag}: rev ${LOOKOUT_REV_LINE}`);
      ok(level === "expert" ? p.wordLengths === undefined : Array.isArray(p.wordLengths) && p.wordLengths.length === p.placements.length, `lookout ${tag}: letter counts ${level === "expert" ? "hidden" : "shown"}`);
      const grid = p.grid as string;
      const cells = lookoutLineCells(grid.length, (p.placements as { cells: number[] }[]).map((x) => x.cells));
      const used = new Set((p.placements as { cells: number[] }[]).flatMap((x) => x.cells));
      ok(cells.length === grid.length - used.size && cells.every((c, i) => !used.has(c) && (i === 0 || c > cells[i - 1]!)), `lookout ${tag}: the line is every unused square in reading order`);
      const words = lookoutLineWords(grid, cells, p.line.lengths);
      ok(words.join("") === cells.map((c) => grid[c]).join("") && words[p.line.bonusAt] === p.bonus.word, `lookout ${tag}: the unused squares spell the line, the bonus word in it (${words.join(" ")})`);
      ok((p.bonus.cells as number[]).every((c) => cells.includes(c)), `lookout ${tag}: the bonus is written in unused squares`);
    }
  }

for (const f of failures.slice(0, 40)) console.log(`FAIL ${f}`);
if (failures.length) {
  console.log(`FAIL word-redesign-check: ${failures.length} failures, ${passed} passed`);
  process.exit(1);
}
console.log(`word-redesign-check: all ${passed} passed`);
