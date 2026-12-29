/**
 * word-play-legacy-check: the Word gameplay build (22 Dec 2026, src/lib/duel/wordPlay/) leaves every older round alone.
 * Every deal recorded on main 73e2e2bc (scripts/fixtures/word-play-legacy.json.gz, scripts/word-play-record.ts: the nine
 * Word games at every level) grades exactly as recorded, every answer and clock, and with the era pinned
 * (pinPreWordPlay) the same seeds deal exactly the recorded puzzles.
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { pinPreWordPlay, usesWordPlay, WORD_PLAY_STAMPS } from "../src/lib/duel/wordPlay/stamps";
import { WORD_PLAY_LEVELS, WORD_PLAY_SEEDS, WORD_PLAY_TYPES, wordPlayDealFor } from "./word-play-record";

type Case = { type: string; level: string; seed: number; puzzle: Record<string, unknown>; grades: { answer: string; ms: number; score: number; isCorrect: boolean; extra: unknown }[] };
const { cases } = JSON.parse(gunzipSync(readFileSync(new URL("./fixtures/word-play-legacy.json.gz", import.meta.url))).toString()) as { cases: Case[] };

let passed = 0;
const failures: string[] = [];
const ok = (cond: unknown, message: string) => (cond ? passed++ : failures.push(message));
const text = (v: unknown) => JSON.stringify(v ?? null);

ok(cases.length === WORD_PLAY_TYPES.length * WORD_PLAY_LEVELS.length * WORD_PLAY_SEEDS.length, `the fixture holds every game, level and seed (${cases.length})`);
for (const c of cases) {
  const tag = `${c.type} ${c.level} ${c.seed}`;
  ok(!usesWordPlay(c.puzzle), `${tag}: the recorded puzzle is on an older stamp`);
  for (const g of c.grades) {
    const now = gradeAnswer(c.puzzle as never, g.answer, g.ms);
    ok(now.score === g.score && now.isCorrect === g.isCorrect && text(now.extra) === text(g.extra), `${tag}: "${g.answer.slice(0, 40)}" with ${g.ms} ms left grades ${now.score}, recorded ${g.score}`);
  }
  const was = pinPreWordPlay(true);
  try {
    ok(text(wordPlayDealFor(c.type, c.level, c.seed)) === text(c.puzzle), `${tag}: pinned, the deal is the recorded one`);
  } finally {
    pinPreWordPlay(was);
  }
  const st = WORD_PLAY_STAMPS[c.type as keyof typeof WORD_PLAY_STAMPS];
  if (st) ok((wordPlayDealFor(c.type, c.level, c.seed) as Record<string, unknown>)[st.key] === st.rev, `${tag}: today's deal carries ${st.key} ${st.rev}`);
}
for (const f of failures.slice(0, 30)) console.log(`FAIL ${f}`);
console.log(`word-play-legacy-check: ${passed} passed, ${failures.length} failed`);
if (failures.length) process.exit(1);
