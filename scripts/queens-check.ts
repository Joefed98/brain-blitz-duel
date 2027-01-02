/**
 * queens-check (11 Dec 2026): Crowns (id `queens`), the first half: rules, deal, solvers and scoring, before the game
 * is registered. No browser; ~30 s (CHECKS_FULL=1 rebuilds the whole Expert bank, ~2 min).
 *
 *  1. Rules: encoding, neighbours, clashes, the rules met.
 *  2. The exact solver against brute force: every solution of 5 × 5 and 6 × 6 boards enumerated by hand and compared
 *     with queensSolutions (unique and non-unique boards alike), so its proof of uniqueness stands on its own.
 *  3. Deals from seeds at every level: the same seed deals the same board, seeds differ, the level's size, queens and
 *     clock, regions joined and as many as rows, the stored solution meets the rules and is the ONLY solution, and the
 *     person-like solver finishes it without guessing, its eliminations inside the level's band.
 *  4. The Expert bank: every entry proved again (unique, person-solvable), rebuilt from its seed (2 sampled; every one
 *     at full depth), and the deal picks from it.
 *  5. The intro example: unique and person-solvable.
 *  6. The grader: a flawless run 200; a wrong queen taken back costs 2.5 (once, however often); a slow finish less
 *     speed; no timeline, no clean bonus; unfinished capped at 130 and on the grid shape; random play near 0; guessing
 *     never pays (queens everywhere, a queen in every row at random, a row of queens per column…).
 */
import { setDealPin } from "../src/lib/duel/dealEra";
import { readFileSync } from "node:fs";
import {
  QUEENS_CROSS,
  QUEENS_EMPTY,
  QUEENS_EXPERT_BANK_SIZE,
  QUEENS_INTRO_EXAMPLE,
  QUEENS_LEVEL_RULES,
  QUEENS_LEVELS,
  QUEENS_QUEEN,
  QUEENS_REV,
  decodeQueens,
  encodeQueens,
  queensClashes,
  queensNeighbours,
  queensOrth,
  queensProgress,
  queensProgressText,
  queensRulesMet,
  queensSolved,
  type QueensLevel,
  type QueensPuzzleData,
} from "../src/lib/duel/queens";
import { generateQueens, queensExpertIndex, queensPublic, queensSolutions, queensSolveLikeAPerson } from "../src/lib/duel/queens.server";
import { QUEENS_EXPERT_BANK } from "../src/lib/duel/queensExpertBank.server";
import { gradeQueens } from "../src/lib/duel/standard/queens.server";
import { encodeTimeline, type TimedDraft } from "../src/lib/duel/standard/timeline";
import { seededRng } from "../src/lib/duel/seededRng";
import { BANK_PATH, bankEntry } from "./queens-expert-bank";

// The boards dealt before the level pace (2 Jan 2027); wide-boards-check proves the ones since.
setDealPin("preLevelPace", true);

const FULL = process.env.CHECKS_FULL === "1" || process.argv.includes("--full");
let failures = 0;
let passes = 0;
function ok(cond: unknown, msg: string): void {
  if (cond) passes++;
  else {
    failures++;
    console.log(`  FAIL ${msg}`);
  }
}
function section(name: string): void {
  console.log(`\n${name}`);
}

/* 1. Rules ------------------------------------------------------------------ */
section("1. rules");
{
  const p = QUEENS_INTRO_EXAMPLE;
  ok(encodeQueens(decodeQueens("01x0", 2)) === "01x0", "encode/decode round trip");
  ok(decodeQueens("q?", 2).every((s) => s === QUEENS_EMPTY), "unreadable characters are empty");
  ok(queensNeighbours(5, 0).length === 3 && queensNeighbours(5, 12).length === 8, "corner has 3 neighbours, middle 8");
  ok(queensOrth(5, 12).length === 4, "orthogonal neighbours");
  ok(queensRulesMet(p, p.solution!), "the example's solution meets the rules");
  const touching = [0, 6];
  ok(queensClashes(p, touching).size === 2, "touching at a corner clashes");
  ok(queensClashes(p, [0, 2]).size === 2, "two in one row clash");
  ok(!queensRulesMet(p, p.solution!.slice(1)), "four queens on 5 × 5 is not solved");
  const crossed = encodeQueens(decodeQueens("", 5).map((_, c) => (p.solution!.includes(c) ? QUEENS_QUEEN : QUEENS_CROSS)));
  ok(queensSolved(p, crossed), "crosses never count against a solve");
  // Player-facing words: the game is Crowns, a placed piece a crown (Joe, 11 Dec 2026); never "queen".
  const pt = queensProgressText(p, encodeQueens(decodeQueens("", 5).map((_, c) => (c === p.solution![0] || c === 0 ? QUEENS_QUEEN : QUEENS_EMPTY))));
  ok(pt?.text === "1/5 crowns right" && pt.cost === "1 crown off the solution", `summary text says crowns (${pt?.text}; ${pt?.cost})`);
  const stage = readFileSync("src/puzzles/queens.tsx", "utf8");
  // Words a player reads: string literals with a space or a capital, aria labels and JSX text (imports, keys and ids aside).
  const shown = [...stage.matchAll(/(?:label|aria-label)=\{?[`"]([^`"]*)[`"]|>\s*([^<>{}]*[A-Za-z][^<>{}]*)\s*<|"([A-Z][^"]* [^"]*)"/g)].map((m) => m[1] ?? m[2] ?? m[3] ?? "");
  const words = shown.map((t) => t.replace(/\$\{[^}]*\}?/g, ""));
  ok(words.length > 3 && !words.some((t) => /queen/i.test(t)), `no player-facing string in the stage says queen (${words.filter((t) => /queen/i.test(t)).join(" | ")})`);
  ok(stage.includes('label="Crowns board"'), "the stage names the board Crowns");
}

/* 2. Exact solver vs brute force ------------------------------------------- */
section("2. exact solver against brute force");
function bruteSolutions(size: number, k: number, regions: readonly number[]): number[][] {
  // Every row's choice of k columns, rows combined; kept when every rule holds.
  const choices: number[][] = [];
  const rec = (start: number, acc: number[]) => {
    if (acc.length === k) return void choices.push([...acc]);
    for (let c = start; c < size; c++) rec(c + 1, [...acc, c]);
  };
  rec(0, []);
  const out: number[][] = [];
  const walk = (r: number, acc: number[]) => {
    if (r === size) {
      const qs = [...acc].sort((a, b) => a - b);
      if (queensRulesMet({ size, perLine: k as 1 | 2, regions: [...regions] }, qs)) out.push(qs);
      return;
    }
    for (const ch of choices) walk(r + 1, [...acc, ...ch.map((c) => r * size + c)]);
  };
  walk(0, []);
  return out;
}
{
  const rng = seededRng(777);
  let unique = 0;
  let many = 0;
  for (let t = 0; t < 120; t++) {
    const size = t % 2 ? 5 : 6;
    // Random joined regions: grow `size` patches from random seeds.
    const owner = new Array<number>(size * size).fill(-1);
    const seeds = rng.shuffle(Array.from({ length: size * size }, (_, i) => i)).slice(0, size);
    seeds.forEach((s, i) => (owner[s] = i));
    for (let left = size * size - size; left > 0; left--) {
      const frontier: [number, number][] = [];
      owner.forEach((g, c) => {
        if (g < 0) for (const n of queensOrth(size, c)) if (owner[n]! >= 0) frontier.push([c, owner[n]!]);
      });
      const [c, g] = frontier[rng.below(frontier.length)]!;
      owner[c] = g;
    }
    const brute = bruteSolutions(size, 1, owner).map((s) => s.join(",")).sort();
    const fast = queensSolutions(size, 1, owner, 1000).map((s) => s.join(",")).sort();
    ok(brute.join("|") === fast.join("|"), `board ${t}: exact solver finds the same ${brute.length} solutions as brute force`);
    if (brute.length === 1) unique++;
    else if (brute.length > 1) many++;
  }
  ok(unique > 0 && many > 0, `both unique (${unique}) and many-solution (${many}) boards were compared`);
  // Two per line on 6 × 6 too.
  for (let t = 0; t < 6; t++) {
    const regions = Array.from({ length: 36 }, (_, c) => Math.floor(c / 6)); // rows as regions
    const brute = bruteSolutions(6, 2, regions).length;
    ok(queensSolutions(6, 2, regions, 10_000).length === brute, `two per line: ${brute} solutions both ways`);
    break;
  }
}

/* 3. Deals ------------------------------------------------------------------ */
section("3. deals from seeds");
function joined(size: number, regions: readonly number[], g: number): boolean {
  const cells = regions.flatMap((x, c) => (x === g ? [c] : []));
  const set = new Set(cells);
  const seen = new Set([cells[0]!]);
  const stack = [cells[0]!];
  while (stack.length) for (const n of queensOrth(size, stack.pop()!)) if (set.has(n) && !seen.has(n)) (seen.add(n), stack.push(n));
  return cells.length > 0 && seen.size === cells.length;
}
const SEEDS: Record<QueensLevel, number> = { easy: 40, normal: 40, hard: 20, expert: 12 };
const dealt: Record<QueensLevel, QueensPuzzleData[]> = { easy: [], normal: [], hard: [], expert: [] };
for (const level of QUEENS_LEVELS) {
  const rule = QUEENS_LEVEL_RULES[level];
  const t0 = performance.now();
  const keys = new Set<string>();
  let inBand = 0;
  for (let i = 0; i < SEEDS[level]; i++) {
    const seed = 1000 + i * 7919;
    const p = generateQueens(seed, level);
    dealt[level].push(p);
    keys.add(p.regions.join(""));
    if (i < 3) ok(JSON.stringify(generateQueens(seed, level)) === JSON.stringify(p), `${level} seed ${seed}: the same seed deals the same board`);
    ok(p.type === "queens" && p.queensRev === QUEENS_REV, `${level}: type and stamp`);
    ok((level === "normal") === (p.level === undefined), `${level}: Normal stores no level, the others do`);
    ok(p.size === rule.size && p.perLine === rule.perLine && p.timeLimitMs === rule.timeLimitMs && p.levelFullByS === rule.fullByS, `${level}: size, queens and clock`);
    ok(p.regions.length === p.size * p.size && new Set(p.regions).size === p.size, `${level}: ${p.size} regions cover the board`);
    ok(Array.from({ length: p.size }, (_, g) => joined(p.size, p.regions, g)).every(Boolean), `${level} seed ${seed}: every region joined`);
    ok(queensRulesMet(p, p.solution!), `${level} seed ${seed}: the solution meets the rules`);
    const sols = queensSolutions(p.size, p.perLine, p.regions, 2);
    ok(sols.length === 1 && sols[0]!.join(",") === p.solution!.join(","), `${level} seed ${seed}: exactly one solution, the stored one`);
    const h = queensSolveLikeAPerson(p.size, p.perLine, p.regions);
    ok(h.solved, `${level} seed ${seed}: the person-like solver finishes it without guessing`);
    if (h.eliminations >= rule.eliminations[0] && h.eliminations <= rule.eliminations[1]) inBand++;
    ok(!("solution" in queensPublic(p)), `${level}: the public half has no solution`);
  }
  ok(keys.size >= Math.min(SEEDS[level], level === "expert" ? 8 : SEEDS[level] - 2), `${level}: seeds deal different boards (${keys.size} of ${SEEDS[level]})`);
  ok(inBand >= Math.ceil(SEEDS[level] * 0.9), `${level}: ${inBand} of ${SEEDS[level]} inside the band ${rule.eliminations.join("–")}`);
  console.log(`  ${level}: ${SEEDS[level]} deals, ${((performance.now() - t0) / SEEDS[level]).toFixed(0)} ms each, ${inBand} in band`);
}
{
  const avg = (lv: QueensLevel) => dealt[lv].reduce((a, p) => a + (p.grade?.eliminations ?? 0), 0) / dealt[lv].length;
  ok(avg("easy") <= avg("normal") && avg("normal") <= avg("hard"), `difficulty rises: eliminations ${avg("easy").toFixed(1)} ≤ ${avg("normal").toFixed(1)} ≤ ${avg("hard").toFixed(1)}`);
}

/* 4. Expert bank ------------------------------------------------------------ */
section("4. the Expert bank");
ok(QUEENS_EXPERT_BANK.length === QUEENS_EXPERT_BANK_SIZE, `${QUEENS_EXPERT_BANK.length} entries`);
{
  let proved = 0;
  for (const [i, e] of QUEENS_EXPERT_BANK.entries()) {
    const regions = [...e.regions].map(Number);
    const sols = queensSolutions(10, 2, regions, 2);
    const h = queensSolveLikeAPerson(10, 2, regions);
    if (sols.length === 1 && sols[0]!.join(",") === e.solution.join(",") && h.solved && h.eliminations === e.eliminations) proved++;
    else ok(false, `bank entry ${i} is not unique and person-solvable as stored`);
  }
  ok(proved === QUEENS_EXPERT_BANK.length, `every entry unique and person-solvable (${proved})`);
  const lines = readFileSync(BANK_PATH, "utf8").split("\n").filter((l) => l.startsWith("  { regions"));
  const sample = FULL ? lines.map((_, i) => i) : [0, lines.length - 1];
  for (const i of sample) ok(bankEntry(i) === lines[i], `bank entry ${i} rebuilt byte for byte from its seed`);
  const idx = new Set(Array.from({ length: 200 }, (_, s) => queensExpertIndex(s)));
  ok(idx.size > QUEENS_EXPERT_BANK_SIZE / 2, `deals spread over the bank (${idx.size} entries from 200 seeds)`);
  const p = generateQueens(42, "expert");
  ok(p.regions.join("") === QUEENS_EXPERT_BANK[queensExpertIndex(42)]!.regions, "the Expert deal is the bank's entry for its seed");
}

/* 5. Intro example ---------------------------------------------------------- */
section("5. the intro example");
{
  const p = QUEENS_INTRO_EXAMPLE;
  const sols = queensSolutions(p.size, p.perLine, p.regions, 3);
  ok(sols.length === 1 && sols[0]!.join(",") === p.solution!.join(","), "unique, and its stored solution");
  ok(queensSolveLikeAPerson(p.size, p.perLine, p.regions).solved, "person-solvable");
}

/* 6. The grader ------------------------------------------------------------- */
section("6. the grader");
function answerOf(p: QueensPuzzleData, queens: readonly number[]): string {
  const states = new Array<number>(p.size * p.size).fill(QUEENS_EMPTY);
  for (const q of queens) states[q] = QUEENS_QUEEN;
  return encodeQueens(states);
}
/** A run: queens placed (and maybe removed) one draft at a time, `gapMs` apart, ending at the last draft. */
function run(p: QueensPuzzleData, steps: readonly { add?: number; remove?: number }[], gapMs: number): { answer: string; endMs: number } {
  const set = new Set<number>();
  const drafts: TimedDraft[] = [];
  steps.forEach((st, i) => {
    if (st.add !== undefined) set.add(st.add);
    if (st.remove !== undefined) set.delete(st.remove);
    drafts.push({ t: (i + 1) * gapMs, draft: answerOf(p, [...set]) });
  });
  const body = drafts[drafts.length - 1]!.draft;
  return { answer: body + encodeTimeline(drafts), endMs: steps.length * gapMs };
}
for (const level of QUEENS_LEVELS) {
  const p = dealt[level][0]!;
  const sol = p.solution!;
  // Flawless: every queen right, finished well inside the level's "full by" time.
  const fast = run(p, sol.map((add) => ({ add })), 500);
  const g = gradeQueens({ puzzle: p, answer: fast.answer, msLeft: p.timeLimitMs - fast.endMs });
  ok(g.isCorrect && g.score === 200, `${level}: a flawless run scores 200 (got ${g.score})`);
  // One wrong queen, taken back (twice over: it still counts once).
  const wrongCell = Array.from({ length: p.size * p.size }, (_, c) => c).find((c) => !sol.includes(c))!;
  const slip = run(p, [{ add: wrongCell }, { remove: wrongCell }, { add: wrongCell }, { remove: wrongCell }, ...sol.map((add) => ({ add }))], 500);
  const g1 = gradeQueens({ puzzle: p, answer: slip.answer, msLeft: p.timeLimitMs - slip.endMs });
  ok(g1.isCorrect && g1.score === 198 && g1.extra.mistakes === 1, `${level}: one wrong queen costs 2.5 once (got ${g1.score}, ${String(g1.extra.mistakes)} mistakes)`);
  // No timeline: no clean bonus, speed as ever.
  const bare = gradeQueens({ puzzle: p, answer: answerOf(p, sol), msLeft: p.timeLimitMs - 1000 });
  ok(bare.isCorrect && bare.score === 190, `${level}: no timeline, no clean bonus (got ${bare.score})`);
  // A finish at the buzzer: 150 + clean only.
  const slow = gradeQueens({ puzzle: p, answer: fast.answer, msLeft: 0 });
  ok(slow.score === 160, `${level}: a finish at the buzzer is 150 + clean (got ${slow.score})`);
  // Half the queens right, nothing wrong: unfinished, on the grid shape.
  const half = sol.slice(0, Math.floor(sol.length / 2));
  const partial = run(p, half.map((add) => ({ add })), 1000);
  const gp = gradeQueens({ puzzle: p, answer: partial.answer, msLeft: 0 });
  const share = (120 * half.length) / sol.length;
  ok(!gp.isCorrect && gp.score >= Math.floor(share) && gp.score <= Math.ceil(share + 10) && gp.score <= 130, `${level}: half the queens unfinished ≈ ${share.toFixed(0)} + early (got ${gp.score})`);
  // Guessing never pays: queens everywhere; every queen of the solution plus as many wrong ones.
  ok(gradeQueens({ puzzle: p, answer: "1".repeat(p.size * p.size), msLeft: 0 }).score === 0, `${level}: a queen on every square scores 0`);
  const wrongs = Array.from({ length: p.size * p.size }, (_, c) => c).filter((c) => !sol.includes(c)).slice(0, sol.length);
  ok(gradeQueens({ puzzle: p, answer: answerOf(p, [...sol, ...wrongs]), msLeft: 0 }).score === 0, `${level}: every right queen plus as many wrong ones scores 0`);
  // Random play: a queen dropped on k random squares a row (rows filled, columns ignored) — averaged over 200 boards.
  const rng = seededRng(99 + p.size);
  let sum = 0;
  let max = 0;
  for (let t = 0; t < 200; t++) {
    const qs: number[] = [];
    for (let r = 0; r < p.size; r++) for (const c of rng.shuffle(Array.from({ length: p.size }, (_, i) => i)).slice(0, p.perLine)) qs.push(r * p.size + c);
    const s = gradeQueens({ puzzle: p, answer: answerOf(p, qs), msLeft: 0 }).score;
    sum += s;
    max = Math.max(max, s);
  }
  ok(sum / 200 < 8, `${level}: random play averages near 0 (${(sum / 200).toFixed(1)}, best ${max})`);
  // Random taps (each square a coin flip): near 0.
  let sum2 = 0;
  for (let t = 0; t < 200; t++) {
    const qs = Array.from({ length: p.size * p.size }, (_, c) => c).filter(() => rng.below(4) === 0);
    sum2 += gradeQueens({ puzzle: p, answer: answerOf(p, qs), msLeft: 0 }).score;
  }
  ok(sum2 / 200 < 3, `${level}: random squares average near 0 (${(sum2 / 200).toFixed(1)})`);
  ok(queensProgress(p, answerOf(p, sol)).right === sol.length, `${level}: progress counts the solution`);
}

console.log(`\nqueens-check: ${passes} passed, ${failures} failed`);
if (failures > 0) {
  console.log("FAIL");
  process.exit(1);
}
