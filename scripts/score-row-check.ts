/**
 * score-row-check (lane B, PR 3, 29 Nov 2026; display only; ~2 s, no browser). The round intro's icon score row
 * (src/components/moments/scoreRowParts.data.ts, built by scripts/score-row-build.ts) matches the games' real scoring:
 *  1. The data file is exactly what the builder makes from the games' live "?" help (which the scoring code's own numbers
 *     generate): no hand edit, no stale entry. Every active game has an entry and no other game does.
 *  2. Each entry's total ("Up to N") is the game's real round maximum (roundMaxFor), and the help says "Total N." with the
 *     same N.
 *  3. Every part is a line of the live help ("Label: how, up to N." or "Label: how, N.") with the same amount, at most
 *     four a row, the largest, in the help's order, named in at most 12 characters; a finish is the scoring standard's
 *     150 (STANDARD_FINISH).
 *  4. The parts of a game add up to its total. The one game where the text says otherwise is listed (NOTE) and proved to
 *     say why: Flash's parts can add to 215 and its help says the total is capped at 200.
 *  5. Nothing in the row is made up: a part's kind (its icon) comes from its label's words only.
 *
 *   bun scripts/score-row-check.ts [--verbose]
 */
import { readFileSync } from "node:fs";

import { ACTIVE_PUZZLE_TYPES } from "../src/lib/duel/registry";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { scoreSentences } from "../src/lib/duel/scoreList";
import { roundMaxFor } from "../src/lib/duel/roundMax";
import { STANDARD_FINISH } from "../src/lib/duel/standard/shape";
import { SCORE_ROW } from "../src/components/moments/scoreRowParts.data";
import { buildData, buildRow, DATA_FILE } from "./score-row-build";
import { MAX_CHIPS, MAX_CHIP_LABEL, PART_LINE, NOT_A_PART, type ScoreKind } from "../src/components/moments/scoreRowParse";

const VERBOSE = process.argv.includes("--verbose");
let passes = 0;
const failures: string[] = [];
const check = (ok: boolean, label: string) => {
  if (ok) passes++;
  else {
    failures.push(label);
    console.log(`  FAIL ${label}`);
  }
};

// 1. The file is what the builder makes; every active game, and only they, has an entry.
check(readFileSync(DATA_FILE, "utf8") === buildData(), `${DATA_FILE} is out of date: run bun scripts/score-row-build.ts --write`);
const active = [...ACTIVE_PUZZLE_TYPES] as string[];
for (const t of active) check(t in SCORE_ROW, `${t} has no score row entry`);
for (const t of Object.keys(SCORE_ROW)) check(active.includes(t), `${t} has an entry but is not an active game`);

const PART = PART_LINE;
const KINDS: ScoreKind[] = ["finish", "speed", "streak", "main", "bonus"];
/** Where the text and the code disagree, by game (the row shows the text's numbers; the help says why). */
const SUM_EXCEPTIONS: Record<string, RegExp> = { reaction: /capped at 200/i };

for (const t of active) {
  const e = SCORE_ROW[t];
  if (!e) continue;
  const help = PUZZLE_INSTRUCTIONS[t as keyof typeof PUZZLE_INSTRUCTIONS]?.score ?? "";
  const rows = scoreSentences(help);
  // 2. The total.
  check(e.total === roundMaxFor(t as never), `${t}: the row says up to ${e.total}, the game's real maximum is ${roundMaxFor(t as never)}`);
  check(rows.includes(`Total ${e.total}.`), `${t}: the help has no "Total ${e.total}." line`);
  // 3. The parts.
  check(e.parts.length >= 1 && e.parts.length <= MAX_CHIPS, `${t}: ${e.parts.length} parts in the row (1–${MAX_CHIPS})`);
  let from = -1;
  for (const p of e.parts) {
    const at = rows.findIndex((r, i) => i > from && r.startsWith(`${p.label}: `));
    const m = at >= 0 ? rows[at]!.match(PART) : null;
    check(at >= 0 && !!m && Number(m[4]) === p.amount, `${t}: "${p.label}" ${p.amount} is not a line of the live help, in order (${at >= 0 ? rows[at] : "no such line"})`);
    if (at >= 0) from = at;
    check(KINDS.includes(p.kind), `${t}: "${p.label}" has an unknown kind ${p.kind}`);
    check(p.short.length > 0 && p.short.length <= MAX_CHIP_LABEL && p.label.startsWith(p.short.replace(/…$/, "")), `${t}: the chip name "${p.short}" is not the label's own first words, ${MAX_CHIP_LABEL} characters at most`);
    check(p.amount > 0 && p.amount <= 200, `${t}: "${p.label}" amount ${p.amount} is out of range`);
    if (p.kind === "finish") check(p.amount === STANDARD_FINISH, `${t}: the finish is ${p.amount}, the scoring standard's is ${STANDARD_FINISH}`);
  }
  const largest = [...e.parts].sort((a, b) => b.amount - a.amount);
  check(e.more === 0 || e.parts.every((p) => p.amount >= Math.min(...largest.map((x) => x.amount))), `${t}: the row leaves out a larger part than one it shows`);
  // 5. The icon comes from the label's words.
  for (const p of e.parts) check(buildRow(t).parts.find((x) => x.label === p.label)?.kind === p.kind, `${t}: "${p.label}" has a kind its label does not give`);
}

// 4. The parts add up to the total (all of the help's parts, not only the four shown), but for the listed exception.
const sums: string[] = [];
for (const t of active) {
  const rows = scoreSentences(PUZZLE_INSTRUCTIONS[t as keyof typeof PUZZLE_INSTRUCTIONS]?.score ?? "");
  const amounts = rows.filter((r) => !NOT_A_PART.test(r) && PART.test(r)).map((r) => Number(r.match(PART)![4]));
  const sum = amounts.reduce((a, b) => a + b, 0);
  const total = SCORE_ROW[t]?.total ?? 0;
  if (sum === total) {
    passes++;
    continue;
  }
  const why = SUM_EXCEPTIONS[t];
  const explained = !!why && rows.some((r) => why.test(r));
  sums.push(`${t}: its parts add to ${sum}, the total is ${total}${explained ? " (the help says why: " + rows.find((r) => why!.test(r))!.slice(0, 80) + "…)" : ""}`);
  check(explained, `${t}: its parts add to ${sum} but the total is ${total} and the help does not say why`);
}
for (const line of sums) console.log(`  NOTE ${line}`);

console.log(`${failures.length ? "FAIL" : "PASS"} score-row-check: ${passes} checks passed, ${failures.length} failed (${active.length} games)`);
process.exit(failures.length ? 1 : 0);
