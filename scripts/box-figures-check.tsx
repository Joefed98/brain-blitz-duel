/**
 * box-figures-check (26 Dec 2026, the whole-app audit's findings 9 and 12): two result boxes whose figures read as something
 * they were not.
 *
 *  1. Ascend: the box names its parts as the breakdown does (one round, one set of names), and an unfinished round's points
 *     say "points" beside "5 of 16 numbers found".
 *  2. Tempo: the hits and misses say they are the whole song's, the shared notes' line says it is credit, in the box and in
 *     the breakdown alike; the stored line itself is unchanged.
 *
 *   bun scripts/box-figures-check.tsx
 */
import { renderToStaticMarkup } from "react-dom/server";

import { AscendBox } from "../src/components/puzzles/ascend/AscendBox";
import { PerformanceBoxContext, type BoxPart, type PerformanceBox } from "../src/components/roundEnd/performanceBox";
import { BeatBox } from "../src/components/roundEnd/retro/BeatBox";
import { beatBoxLine } from "../src/components/roundEnd/retro/lines";
import { breakdownRows, plainText, puzzlePartRows, stripLine, type BreakdownRow } from "../src/lib/duel/revealBreakdown";
import type { StoredRun } from "../src/lib/roundEnd/storedRun";

let ok = 0;
const failures: string[] = [];
const check = (pass: boolean, what: string) => void (pass ? ok++ : failures.push(what));

const boxOf = (score: number, rows: readonly { name: string; points: number | null }[], line: string): PerformanceBox => ({
  outcome: { result: score >= 150 ? "win" : "loss" } as PerformanceBox["outcome"],
  score: { shown: score, value: score, max: 200, text: String(score), pending: false },
  parts: rows.map(({ name, points }): BoxPart => ({ name, shown: points, value: points, max: null, text: String(points) })),
  line,
  button: { label: "Continue", onPress: () => {} },
  still: true,
});
const words = (Box: () => React.ReactNode, box: PerformanceBox) =>
  renderToStaticMarkup(<PerformanceBoxContext.Provider value={box}><Box /></PerformanceBoxContext.Provider>).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

/* 1. Ascend */
const parts = (rows: BreakdownRow[]) => rows.filter((r) => r.kind !== "total");
const missed = parts(puzzlePartRows({ kind: "partial", base: 41 }, 41, 150));
const unfinished = words(AscendBox, boxOf(41, missed, "5 of 16 numbers found"));
check(unfinished.includes("Progress 41 points") && !unfinished.includes("Numbers found 41"), `Ascend, unfinished: "${unfinished}"`);
check(words(AscendBox, boxOf(1, [{ name: "Progress", points: 1 }], "1 of 16 numbers found")).includes("Progress 1 point "), "one point is singular");
const finished = parts(puzzlePartRows({ kind: "finish", base: 150, efficiency: 12, measure: "clean", speed: 38 }, 200, 150));
const won = words(AscendBox, boxOf(200, finished, "All 16"));
check(finished.length === 3 && finished.every((r) => won.includes(`${r.name} ${r.points}`)), `Ascend, finished: the box's names are the breakdown's (${finished.map((r) => r.name).join(", ")}) in "${won}"`);
check(!/Completion|Accuracy/.test(won), "no second set of names");

/* 2. Tempo */
const STORED = "4 % of 68 notes";
const run = (hits: number, misses: number, line: string, correct = false) => ({ extra: { hits, misses, perfect: hits }, correct, line }) as unknown as StoredRun;
// As the box is given it: the first part's own detail (boxValues.ts), read from the line as stored.
const first = breakdownRows([`Shared notes: ${STORED} → 7 of 150`, "Choices: none → 0 of 50", "Total → 7 of 200"], 7)[0]!;
const said = first.detail ?? "";
check(said === "4 % credit across 68 notes", `the breakdown says credit ("${said}")`);
check(stripLine([first]) === "Shared notes: 4 % · 7 points", `the reveal's line names the notes it is of ("${stripLine([first])}")`);
const line = beatBoxLine(run(8, 112, said)) ?? "";
check(line === "Whole song   8 hits   112 misses\nShared notes: 4 % credit across 68", `the box's two lines ("${line.replace("\n", " | ")}")`);
const tempo = words(BeatBox, boxOf(7, [{ name: "Shared notes", points: 7 }, { name: "Choices", points: 0 }], line));
check(tempo.includes("Whole song 8 hits 112 misses") && tempo.includes("Shared notes: 4 % credit across 68"), `Tempo's box: "${tempo}"`);
check(plainText("120 of 200 notes") === "120 of 200 notes", "a plain count of notes is left as it is");

if (failures.length) {
  console.log(`FAIL box-figures-check: ${failures.length} problem(s)`);
  for (const f of failures) console.log(`  - ${f}`);
  process.exit(1);
}
console.log(`PASS box-figures-check: ${ok} checks`);
