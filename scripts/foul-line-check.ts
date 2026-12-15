/**
 * foul-line-check (Dec 2026 games audit G4; display only; ~1 s, no browser). Cue Ball's breakdown names what took the
 * points off: "Fouls: 9 fouls: −90" in place of the unexplained "Penalties −90", worked only from what the result
 * already stores (the part lines, the score and the Fouls stat), never regraded. Where the stored figures do not agree the
 * list is exactly as before.
 *
 *   bun scripts/foul-line-check.ts
 */
import { breakdownRows, namedFoulLine, rowText } from "../src/lib/duel/revealBreakdown";
import { poolFoulReasons, type PoolFoulEvent } from "../src/lib/arcade/poolRunEvents";

let passes = 0;
const failures: string[] = [];
const check = (ok: boolean, what: string) => {
  if (ok) passes++;
  else failures.push(what);
};

// The audit's example, Cue Ball Expert, strong player: the stored parts add to 170 and the score is 80 ("Penalties −90").
const lines = [
  "Your balls: 7 of 7 spots → 140 of 140",
  "Black: still up → 0 of 10",
  "Pots in a row: 2 after another pot (best run 2) → 10 of 30",
  "Speed: 7 of yours down in 40 s → 20 of 20",
  "Total → 80 of 200",
];
const line = namedFoulLine(lines, 80, 9);
check(line === "Cost: Fouls: 9 fouls → −90", `the foul line reads "${line}"`);
const rows = breakdownRows([...lines, line!], 80);
check(!rows.some((r) => r.name === "Penalties" || r.name === "Adjustment"), "no unexplained penalty row once the fouls are named");
const cost = rows.find((r) => r.name === "Fouls");
check(cost?.kind === "adjust" && cost.points === -90 && cost.detail === "9 fouls", `the fouls row is a named cost of −90 (${JSON.stringify(cost)})`);
check(rowText(cost!) === "Fouls: 9 fouls: −90 points", `the row reads "${rowText(cost!)}"`);
const sum = rows.filter((r) => r.kind === "part" || r.kind === "adjust").reduce((a, r) => a + (r.points ?? 0), 0);
check(sum === 80 && rows[rows.length - 1]!.kind === "total" && rows[rows.length - 1]!.points === 80, `the rows add up to the score (${sum})`);

const events: PoolFoulEvent[] = [
  ...Array.from({ length: 7 }, (_, tick) => ({ x: 0, y: 0, tick, kind: "no-ball" as const })),
  { x: 0, y: 0, tick: 7, kind: "wrong-first" },
  { x: 0, y: 0, tick: 8, kind: "their-ball-potted" },
];
const reasons = poolFoulReasons(events, 9);
check(reasons === "no ball hit (7), wrong ball hit first (1), opponent’s ball potted (1)", "foul reasons are grouped by type");
const detailed = namedFoulLine(lines, 80, 9, reasons);
const detailedCost = breakdownRows([...lines, detailed!], 80).find((row) => row.name === "Fouls");
check(detailedCost?.detail === reasons && detailedCost?.points === -90, "the reasons explain the stored deduction");
check(poolFoulReasons(events, 8) === null, "a log that cannot account for the stored fouls gives no reasons");

// One foul is singular; a level's own cost (5 on Easy) is the stored gap over the count.
check(namedFoulLine(["A: x → 100 of 140", "B: y → 20 of 20", "Total → 115 of 200"], 115, 1) === "Cost: Fouls: 1 foul → −5", "one foul, Easy's 5");
check(namedFoulLine(["A: x → 100 of 140", "B: y → 20 of 20", "Total → 90 of 200"], 90, 4) === null, "a gap that is not a whole number of points a foul is left alone");

// Never invented: no fouls, no gap, a score lifted to the 1 for playing, one part line, or a line already naming the cost.
check(namedFoulLine(lines, 80, 0) === null, "no fouls: no line");
check(namedFoulLine(lines.slice(0, 4), 170, 4) === null, "no gap: no line");
check(namedFoulLine(["A: x → 5 of 140", "B: y → 0 of 10", "At least 1 for playing → 1"], 1, 3) === null, "a score lifted to 1: no line");
check(namedFoulLine(["A: x → 100 of 140", "Total → 90"], 90, 1) === null, "one part line: no line");
check(namedFoulLine([...lines, "Cost: Fouls: 9 → −90"], 80, 9) === null, "a stored cost line is never added to");
check(namedFoulLine(lines, null, 9) === null, "no score: no line");
check(namedFoulLine(lines, 80, Number.NaN) === null, "a missing Fouls stat (NaN): no line");

// Without the line the list is exactly as before: the gap is "Penalties".
const before = breakdownRows(lines, 80);
check(before.some((r) => r.name === "Penalties" && r.points === -90), "without the stored count the list is as before (Penalties −90)");

if (failures.length) {
  console.log(`FAIL foul-line-check: ${failures.length} problem(s)`);
  for (const f of failures) console.log("  - " + f);
  process.exit(1);
}
console.log(`PASS foul-line-check: ${passes} checks`);
