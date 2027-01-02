/**
 * Carries an intro demo's recorded touches over to today's deal when the board is the same one and only its clock or its
 * full-speed time has moved (the level pace, 2 Jan 2027, levelPace.ts). A tool, not a check. A demo whose board differs is
 * refused: record that one again with its own recorder. The row's answer is graded again by the server's own code.
 *
 *   bun scripts/demos-carry-pace.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { splitPuzzle } from "../src/lib/duel/secrets";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";
import { DEMOS_FIXTURE, exampleDeal, exampleDealFull, type DemoGame } from "./attention-demos-lib";
import { LOGIC_DEMOS_FILE } from "./logic2-demos-lib";
import { FIXTURE as NUMBER_DEMOS } from "./number-demos-record";
import { exampleFor } from "./shots/examples";
import { makeStepper } from "../src/lib/replay/steppers";
import { dealtSignature } from "../src/lib/duel/dealSignature";
import { digestOf, fixturePath, stagedExample, type StagedFixture } from "./staged-demos/lib";
import { stagedGames } from "./staged-demos-save";

type Row = Record<string, unknown> & { puzzle: Record<string, unknown>; answer?: string; msRemaining?: number; score?: number };
/** What times or scores a round without changing what is on the board or how it plays. Minefield's `minesRev` 13 is 9 until a
    mine is hit (minefield-blast-check), and Forage's `target` is the points a full score takes. */
const TIME_FIELDS = new Set(["timeLimitMs", "fullByS", "levelFullByS", "paceRev", "speedFullByS", "killerFullByS", "fullByMs", "fullAt", "parTicks", "minesRev", "target"]);

/** The puzzle without the fields that only time a round. */
const board = (p: Record<string, unknown>): string => {
  const bare = (v: unknown): unknown =>
    Array.isArray(v) ? v.map(bare) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)).filter(([k]) => !TIME_FIELDS.has(k)).map(([k, x]) => [k, bare(x)])) : v;
  return JSON.stringify(bare(p));
};

/** True if every run of a staged arcade demo plays out tick for tick the same on today's puzzle (the revision number aside). */
function playsTheSame(f: StagedFixture, today: PuzzleData): boolean {
  const text = (s: unknown) => JSON.stringify(s, (k, v: unknown) => (k === "rev" ? undefined : v));
  return (f.log.runs ?? []).every((run) => {
    const [was, now] = [makeStepper(f.puzzle, run), makeStepper(today, run)];
    if (!was || !now) return false;
    let [a, b] = [was.init(), now.init()];
    const end = Number(run.split("|")[3]);
    for (let t = 1; t <= end && !was.isOver(a); t++) {
      a = was.step(a, t);
      b = now.step(b, t);
      if (text(a) !== text(b)) return false;
    }
    return end > 0 && text(a) === text(b);
  });
}

function carry(name: string, row: Row, today: Record<string, unknown>, full: PuzzleData): boolean {
  if (board(row.puzzle) !== board(today)) return console.log(`  ${name}: another board today, record it again`), false;
  const ms = (p: Record<string, unknown>) => Number(p["timeLimitMs"] ?? 0);
  if (row.msRemaining !== undefined) row.msRemaining += ms(today) - ms(row.puzzle);
  row.puzzle = today;
  if (row.answer !== undefined) {
    const graded = gradeAnswer(full, row.answer, row.msRemaining ?? 0);
    console.log(`  ${name}: carried over, ${row.score} → ${graded.score}${graded.isCorrect ? "" : ", NOT a finish"}`);
    row.score = graded.score;
  } else console.log(`  ${name}: carried over`);
  return true;
}

const attention = readFileSync(DEMOS_FIXTURE, "utf8");
const a = JSON.parse(attention) as { rows: Row[] };
for (const row of a.rows) carry(String(row["game_type"]), row, (await exampleDeal(row["game_type"] as DemoGame)) as unknown as Record<string, unknown>, (await exampleDealFull(row["game_type"] as DemoGame)) as unknown as PuzzleData);
writeFileSync(DEMOS_FIXTURE, JSON.stringify(a, null, attention.includes("\n  ") ? (attention.includes("\n \"") ? 1 : 2) : undefined) + (attention.endsWith("\n") ? "\n" : ""));

const publicOf = (type: string) => JSON.parse(JSON.stringify(splitPuzzle(exampleFor(type as PuzzleType)).pub)) as Record<string, unknown>;
const logic = readFileSync(LOGIC_DEMOS_FILE, "utf8");
const l = JSON.parse(logic) as Record<string, Row>;
for (const type of ["tents", "bridges", "shikaku", "lightup"]) carry(type, l[type]!, publicOf(type), exampleFor(type as PuzzleType));
writeFileSync(LOGIC_DEMOS_FILE, JSON.stringify(l, null, logic.includes("\n \"") ? 1 : 2) + (logic.endsWith("\n") ? "\n" : ""));

for (const type of ["tubes", "tower", "sudoku", "nonogram", "flood"]) {
  const file = `src/lib/duel/bundledDemos/${type}.json`;
  const text = readFileSync(file, "utf8");
  const row = JSON.parse(text) as Row;
  if (carry(type, row, publicOf(type), exampleFor(type as PuzzleType))) writeFileSync(file, JSON.stringify(row, null, text.includes("\n  ") ? 2 : undefined) + (text.endsWith("\n") ? "\n" : ""));
}

const number = readFileSync(NUMBER_DEMOS, "utf8");
const n = JSON.parse(number) as { demos: Record<string, Row> };
for (const [game, row] of Object.entries(n.demos)) {
  if (game === "kakuro") continue; // its intro plays the staged demo; this older run stays on its own deal
  const today = publicOf(game);
  if (JSON.stringify(row.puzzle) !== JSON.stringify(today)) carry(`number ${game}`, row, today, exampleFor(game as PuzzleType));
}
writeFileSync(NUMBER_DEMOS, JSON.stringify(n, null, number.includes("\n \"") ? 1 : number.includes("\n  ") ? 2 : undefined) + (number.endsWith("\n") ? "\n" : ""));

for (const game of stagedGames()) {
  const file = fixturePath(game);
  const f = JSON.parse(readFileSync(file, "utf8")) as StagedFixture;
  const today = JSON.parse(JSON.stringify(splitPuzzle(stagedExample(game as PuzzleType)).pub)) as PuzzleData;
  if (f.stamps === dealtSignature(game) && f.digest === digestOf(today)) continue;
  // Fragile's and Landing Lights' newer revisions leave Normal as it was, proved on the demo's own runs before the number is moved on.
  const rev = { fragile: "fragileRev", landing: "landingRev" }[game as string];
  if (rev && playsTheSame(f, today)) (f.puzzle as unknown as Record<string, unknown>)[rev] = (today as unknown as Record<string, unknown>)[rev];
  if (!carry(`staged ${game}`, f as unknown as Row, today as unknown as Record<string, unknown>, today)) continue;
  writeFileSync(file, `${JSON.stringify({ ...f, stamps: dealtSignature(game), digest: digestOf(today), puzzle: today })}\n`);
}
