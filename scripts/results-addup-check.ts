/**
 * Results add-up check (stage 4 PR 4.2, 4 Dec 2026; display only): every reveal breakdown adds up to the stored score.
 *
 * For every recorded run in the existing fixtures it takes the score the server stores and the lines the reveal draws,
 * through the reveal's own path (the server's grade, `bandStdLines`, `revealShown`, `engineLines`), and builds the
 * breakdown rows (`breakdownRows`, what RevealBreakdown draws). A run whose rows carry figures must have:
 *   1. its non-total rows summing to the stored score exactly;
 *   2. a total row equal to the stored score;
 *   3. every part's points within 0 and its maximum, every bar's share within 0 and 1;
 *   4. every stored line kept on a row (`line`), none dropped.
 * The puzzle reveal's one score line ("150 + 20 par + 30 speed", storedScoreParts) must add up the same way, a rev-1
 * finish's terms capped at 150.
 *
 * Overcharge: the Breaker and Gemstone runs recorded for Overcharge (each unit in the window counted twice) replayed by
 * the server, their core split into the part's own points and an "Overcharge" row, still adding up; and the split rules
 * on stored lines from every game that names "(N in Overcharge)" (High Rise's floors included), so a game given
 * Overcharge later reads the same with no change here. The cap at 200: parts past it read "Capped at 200", never a
 * penalty.
 *
 * Runs that draw no figures (an older revision's plain notes) are counted and listed, never failed or skipped silently.
 *
 *   bun scripts/results-addup-check.ts
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

import { revealShown, revealSummary } from "@/components/duel/ArcadeReveal";
import { bandStdLines } from "@/lib/duel/arcadeBandStd";
import { generatePuzzle, gradeAnswer } from "@/lib/duel/generate.server";
import { BREAKDOWN_CAP, breakdownRows, engineLines, overchargeSplit, rowText, type BreakdownRow } from "@/lib/duel/revealBreakdown";
import { scorePartsText, storedScoreParts } from "@/lib/duel/puzzleScoreRev";
import type { PuzzleData } from "@/lib/duel/types";
import { MATCHUP_REV_OVERCHARGE } from "@/lib/arcade/matchup";

const failures: string[] = [];
let passed = 0;
function check(ok: boolean, label: string): void {
  if (ok) passed++;
  else {
    failures.push(label);
    console.log(`FAIL ${label}`);
  }
}

type Reveal = { lines: string[]; tiles: { label: string; value: string }[] };
const revealOf = (extra: Record<string, unknown> | null | undefined): Reveal | null => {
  const r = extra?.["reveal"] as Reveal | undefined;
  return r && Array.isArray(r.lines) ? r : null;
};

/** The lines the reveal's breakdown draws for a stored reveal, as ArcadeReveal and AnswerReveal take them. */
function drawnLines(puzzle: { type: string } & Record<string, unknown>, reveal: Reveal, score: number): string[] {
  const band = bandStdLines(puzzle, reveal.lines, score);
  const lines = revealShown(band ? { ...reveal, lines: band } as never : (reveal as never), score).lines;
  return engineLines(puzzle.type, lines);
}

const ROW_SUM = (rows: BreakdownRow[]) => rows.filter((r) => r.kind !== "total" && r.points !== null).reduce((a, r) => a + r.points!, 0);

let added = 0;
const notes = new Map<string, number>();
const overchargeRows: string[] = [];

/** One run's breakdown: adds up, total equal, parts and bars in range, no stored line lost. */
function proveRows(label: string, lines: string[], score: number): void {
  const rows = breakdownRows(lines, score);
  const figured = rows.filter((r) => r.kind === "part");
  if (!figured.length) {
    // Not on the standard: plain notes, as an older revision stored them (no figures to add up).
    const key = label.replace(/ #\d+.*$/, "");
    notes.set(key, (notes.get(key) ?? 0) + 1);
    return;
  }
  added++;
  const sum = ROW_SUM(rows);
  check(sum === score, `${label}: rows add up to ${sum}, stored ${score} (${rows.map(rowText).join(" | ")})`);
  const total = rows.at(-1);
  check(total?.kind === "total" && total.points === score, `${label}: the total row says ${total?.points}, stored ${score}`);
  for (const row of rows) {
    if (row.kind === "part" && row.max !== null) check(row.points! >= 0 && row.points! <= row.max, `${label}: ${row.name} ${row.points} within 0–${row.max}`);
    const barOf = row.max ?? row.barOf ?? null;
    if (barOf && row.points !== null && row.kind !== "total") check(row.points >= 0 && row.points <= barOf, `${label}: ${row.name}'s bar ${row.points} of ${barOf} within its maximum`);
    if (row.kind === "overcharge") overchargeRows.push(`${label}: ${rowText(row)}`);
  }
  for (const line of lines) check(rows.some((r) => r.line === line) || line === `Total → ${score}`, `${label}: stored line kept on a row: ${line}`);
  // The room's folded line ("186 points, floors 122 + bonuses 64") adds up, and names the first row's own points.
  const folded = revealSummary(lines, score)?.summary ?? "";
  const m = /^(\d+) points?, .+ (-?\d+) ([+−]) (?:bonuses|penalties) (\d+)$/.exec(folded);
  if (m) {
    const [, total, core, sign, more] = m;
    check(Number(total) === score && Number(core) + (sign === "+" ? 1 : -1) * Number(more) === score - adjustOf(rows), `${label}: the folded line adds up (${folded})`);
    check(Number(core) === figured[0]!.points, `${label}: the folded line's first figure is the first row's (${folded}; ${rowText(figured[0]!)})`);
  }
}

/** The rows the folded line leaves out: penalties, costs, the at-least-1 and the cap (its figure is the parts'). */
const adjustOf = (rows: BreakdownRow[]) => rows.filter((r) => r.kind === "adjust" || r.kind === "cap").reduce((a, r) => a + (r.points ?? 0), 0);

/** A puzzle reveal's one score line adds up (rev 1's finish capped at 150). */
let puzzleLines = 0;
function provePuzzleLine(label: string, extra: Record<string, unknown> | null | undefined, score: number): void {
  const parts = storedScoreParts(extra);
  if (!parts) return;
  puzzleLines++;
  const sum = parts.base + (parts.efficiency ?? 0) + (parts.speed ?? 0);
  const shown = parts.kind === "partial" ? parts.base : sum;
  check(shown === score || (parts.kind === "finish" && sum > score && score === 150), `${label}: "${scorePartsText(parts)}" adds up to ${shown}, stored ${score}`);
}

/* ---- 1. Every recorded arcade run (scripts/fixtures/replay-runs.json), graded by the server. ---- */
{
  const fixture = JSON.parse(readFileSync("scripts/fixtures/replay-runs.json", "utf8")) as unknown;
  const runs = (Array.isArray(fixture) ? fixture : (fixture as { runs: unknown[] }).runs) as { type: string; label: string; puzzle: PuzzleData; answer: string; score: number }[];
  let graded = 0;
  for (const [i, run] of runs.entries()) {
    const g = gradeAnswer(run.puzzle, run.answer, 0);
    graded++;
    check(g.score === run.score, `replay ${run.type} #${i}: the server's grade ${g.score} is the recorded ${run.score}`);
    const reveal = revealOf(g.extra as Record<string, unknown>);
    if (reveal) proveRows(`replay ${run.type} #${i} ${run.label}`, drawnLines(run.puzzle as never, reveal, g.score), g.score);
    else provePuzzleLine(`replay ${run.type} #${i}`, g.extra as Record<string, unknown>, g.score);
  }
  console.log(`replay-runs.json: ${graded} runs graded`);
}

/* ---- 2. Every graded practice run (scripts/fixtures/practice-challenges-runs.json.gz): arcade lines and puzzle lines. ---- */
{
  const fixture = JSON.parse(gunzipSync(readFileSync("scripts/fixtures/practice-challenges-runs.json.gz")).toString()) as { runs: { type: string; level?: string | null; seed: number; score: number; extra: Record<string, unknown> }[] };
  for (const [i, run] of fixture.runs.entries()) {
    const reveal = revealOf(run.extra);
    if (reveal) proveRows(`practice ${run.type} #${i}`, drawnLines({ type: run.type }, reveal, run.score), run.score);
    else provePuzzleLine(`practice ${run.type} #${i}`, run.extra, run.score);
  }
  console.log(`practice-challenges-runs.json.gz: ${fixture.runs.length} runs read`);
}

/* ---- 3. The Overcharge runs, replayed by the server. ---- */
for (const [type, file, field] of [
  ["breaker", "scripts/fixtures/breaker-overcharge-perfect.json", "brkRev"],
  ["matchup", "scripts/fixtures/gemstone-overcharge-perfect.json", "matchupRev"],
] as const) {
  // Gemstone's fixture carries no rev: it is matchupRev 15's run (scripts/arcade-standard/matchup.ts).
  const fx = JSON.parse(readFileSync(file, "utf8")) as { rev?: number; seed: number; raw: string };
  fx.rev ??= MATCHUP_REV_OVERCHARGE;
  const raw = gunzipSync(Buffer.from(fx.raw, "base64")).toString("utf8");
  const dealt = generatePuzzle(type as never, { duelId: "results-addup", roundIndex: 0 } as never) as unknown as Record<string, unknown>;
  const puzzle = { ...dealt, seed: fx.seed, [field]: fx.rev } as unknown as PuzzleData;
  const g = gradeAnswer(puzzle, raw, 0);
  const reveal = revealOf(g.extra as Record<string, unknown>);
  check(!!reveal, `${type} Overcharge run: a stored reveal`);
  if (!reveal) continue;
  const lines = drawnLines(puzzle as never, reveal, g.score);
  const named = lines.find((l) => /in Overcharge\)/.test(l));
  check(!!named, `${type} Overcharge run: its core line names the units in Overcharge (${lines.join(" | ")})`);
  const before = overchargeRows.length;
  proveRows(`${type} Overcharge run (${field} ${fx.rev})`, lines, g.score);
  check(overchargeRows.length === before + 1, `${type} Overcharge run: one Overcharge row`);
  console.log(`${type} Overcharge run: ${g.score}; ${breakdownRows(lines, g.score).map(rowText).join(" | ")}`);
}

/* ---- 4. The split and the cap on stored lines, for any game (High Rise's floors as its sim writes them). ---- */
{
  // High Rise skylineRev 13: "12 floors (4 in Overcharge)", the core counting 16.
  const sky = ["Floors: 12 floors (4 in Overcharge) → 80 of 100", "Perfect drops: 3 → 30 of 60", "Height: 12 → 40 of 40", "Total → 150 of 200"];
  const rows = breakdownRows(sky, 150);
  check(ROW_SUM(rows) === 150, `High Rise lines: rows add up (${rows.map(rowText).join(" | ")})`);
  const oc = rows.find((r) => r.kind === "overcharge");
  check(oc?.points === 20 && oc.detail === "4 floors counted twice" && oc.barOf === 100, `High Rise lines: Overcharge 20 points for 4 floors counted twice (${oc && rowText(oc)})`);
  check(rows.find((r) => r.name === "Floors")?.points === 60 && rows.find((r) => r.name === "Floors")?.detail === "12 floors", "High Rise lines: the part keeps its own 60 points and reads \"12 floors\"");
  check(rowText(oc!) === "Overcharge: 4 floors counted twice: +20 points", `the Overcharge row's words (${rowText(oc!)})`);
  // One unit: singular words.
  const one = breakdownRows(["Bricks: 40 / 81 bricks (1 in Overcharge) → 70 of 140", "Total → 70 of 200"], 70).find((r) => r.kind === "overcharge");
  check(one?.detail === "1 brick counted twice", `one unit reads singular (${one?.detail})`);
  // Thousands with commas (Gemstone's gems).
  const gems = overchargeSplit("1,200 gems (240 in Overcharge)", 108);
  check(gems?.units === 1200 && gems.extra === 240 && gems.base + gems.overcharge === 108, `commas read as thousands (${JSON.stringify(gems)})`);
  // A part with no Overcharge is untouched.
  check(overchargeSplit("40 / 81 bricks", 70) === null, "no Overcharge, no split");
  // A run in Overcharge that earned nothing: a 0 row, still adding up.
  const zero = breakdownRows(["Floors: 0 floors (0 in Overcharge) → 0 of 100", "Height: 0 → 1 of 100"], 1);
  check(ROW_SUM(zero) === 1 && !zero.some((r) => r.kind === "overcharge"), "no units in Overcharge: no Overcharge row");
  // The cap: parts past 200 with the score at 200.
  const cap = breakdownRows(["Rows: 120 → 150 of 160", "Column: 40 → 70 of 40", "Total → 200 of 200"], 200);
  const capRow = cap.find((r) => r.kind === "cap");
  check(capRow?.name === `Capped at ${BREAKDOWN_CAP}` && capRow.points === -20 && ROW_SUM(cap) === 200, `parts past 200 read "Capped at 200" (${cap.map(rowText).join(" | ")})`);
  check(!cap.some((r) => r.name === "Penalties"), "the cap is never called a penalty");
  // Below 200 the gap stays a penalty.
  const pen = breakdownRows(["Rows: 120 → 150 of 160", "Column: 40 → 40 of 40", "Total → 180 of 200"], 180);
  check(pen.some((r) => r.name === "Penalties" && r.points === -10) && !pen.some((r) => r.kind === "cap"), "a gap under 200 is still a penalty");
}

console.log(`\n${added} runs with figures add up to their stored score; ${puzzleLines} puzzle score lines add up.`);
console.log(`Overcharge rows: ${overchargeRows.length}`);
for (const r of overchargeRows) console.log(`  ${r}`);
if (notes.size) console.log(`Runs with plain notes only (an older revision's lines, no figures to add): ${[...notes].map(([k, n]) => `${k} ${n}`).join(", ")}`);
console.log(`\n${passed} checks passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL summary:");
  for (const f of failures.slice(0, 60)) console.log(`  ${f}`);
  process.exit(1);
}
