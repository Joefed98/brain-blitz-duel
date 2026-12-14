/**
 * The Attention redesign (14 Dec 2026, attentionRedesign.ts): every older stamp deals and grades exactly as the base tree
 * did, and each game's new stamp keeps its rules.
 *
 *   1. Legacy (scripts/fixtures/attention-redesign-legacy.json.gz, recorded on the base by attention-redesign-record.ts):
 *      with the redesign pinned off, every seed and level deals the same puzzle; every recorded answer grades to the same
 *      score, verdict and stored extra.
 *   2. Live deals carry the new stamps at every level.
 *   3. Each game's rules on its new stamp (sections per game).
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { PAIR_PREVIEW_MS, PAIR_REV_PREVIEW, pairPreviewMs, pinPreAttentionRedesign } from "../src/lib/duel/attentionRedesign";
import { joinPairGoldTime } from "../src/lib/duel/depth/matchmaker";
import { pairSweep } from "../src/lib/duel/pairSweep";
import { encodePairFlips } from "../src/lib/duel/pairmatch";
import { puzzleTimeLimitMs } from "../src/lib/duel/registry";
import type { MazePuzzleData, PairPuzzleData, PuzzleData, PuzzleType } from "../src/lib/duel/types";
import { GATE_BEAT_MS, MAZE_REV_GATES, gateOpenAt, gatedTrailAnswer, joinGateTimes, mazeGatesOf, splitGateTimes, usesMazeGates } from "../src/lib/duel/mazeGates";
import { mazeColsOf, mazeCorridorNeighbours, mazeRoute } from "../src/lib/duel/maze";
import { KITS } from "./puzzle-fairness/kits";
import { measure } from "./d3-ladder-lib";
import { MAZE_LEVELS_GATES } from "../src/lib/levels/attentionLevels.data";
import { mazeTourSteps } from "../src/lib/duel/mazeKeys";
import { SKILLS, hashText, makeRng } from "./puzzle-fairness/kit";

const failures: string[] = [];
const fail = (m: string) => {
  failures.push(m);
  console.log(`FAIL ${m}`);
};
const norm = (v: unknown) => JSON.stringify(v ?? null);

interface Fixture {
  deals: { type: PuzzleType; level: string; seed: number; puzzle: PuzzleData }[];
  cases: { d: number; answer: string; msLeft: number; score: number; correct: boolean; extra: unknown }[];
}
const fixture = JSON.parse(gunzipSync(readFileSync("scripts/fixtures/attention-redesign-legacy.json.gz")).toString()) as Fixture;
const dealAt = (type: PuzzleType, level: string, seed: number): PuzzleData =>
  withSeededRandom(seed, () => generatePuzzle(type, (level === "normal" ? { bankSeed: seed } : { bankSeed: seed, level }) as never));

// 1. Legacy deals and grades.
const prev = pinPreAttentionRedesign(true);
let sameDeals = 0;
try {
  for (const d of fixture.deals) {
    const again = dealAt(d.type, d.level, d.seed);
    if (norm(again) !== norm(d.puzzle)) fail(`${d.type} ${d.level} seed ${d.seed}: the pinned deal differs from the base's`);
    else sameDeals++;
  }
} finally {
  pinPreAttentionRedesign(prev);
}
let sameGrades = 0;
for (const c of fixture.cases) {
  const d = fixture.deals[c.d]!;
  const g = gradeAnswer(d.puzzle, c.answer, c.msLeft);
  if (g.score !== c.score || g.isCorrect !== c.correct || norm(JSON.parse(norm(g.extra))) !== norm(c.extra))
    fail(`${d.type} ${d.level} seed ${d.seed} answer ${c.answer.slice(0, 40)} at ${c.msLeft}: ${g.score}/${g.isCorrect}, base ${c.score}/${c.correct}`);
  else sameGrades++;
}
console.log(`legacy: ${sameDeals}/${fixture.deals.length} deals and ${sameGrades}/${fixture.cases.length} grades as the base`);

// 2. Live deals carry the new stamps.
const LEVELS = ["easy", "normal", "hard", "expert"] as const;
for (const level of LEVELS)
  for (const seed of [3, 41]) {
    const p = dealAt("pairmatch", level, seed) as PairPuzzleData;
    if (p.pairRev !== PAIR_REV_PREVIEW) fail(`pairmatch ${level} seed ${seed}: pairRev ${p.pairRev}, want ${PAIR_REV_PREVIEW}`);
    if (pairPreviewMs(p) !== PAIR_PREVIEW_MS) fail(`pairmatch ${level}: preview ${pairPreviewMs(p)}`);
  }

// 3a. Matchmaker pairRev 5: the clock runs through the preview, so the speed and the gold window are 3 s later.
for (const level of LEVELS) {
  const p = dealAt("pairmatch", level, 77) as PairPuzzleData;
  const old = { ...p, pairRev: PAIR_REV_PREVIEW - 1 } as PairPuzzleData;
  const limit = puzzleTimeLimitMs(p);
  const sweep = pairSweep(p.cards, p.gold);
  const flips = encodePairFlips(sweep.flips);
  // Never below the stamp before for the same answer at the same time, and above it between the two full-bys.
  let above = false;
  for (let left = 0; left <= limit; left += 2_500) {
    const answer = joinPairGoldTime(flips, sweep.goldMs !== null ? 31_000 : null);
    const a = gradeAnswer(p, answer, left).score;
    const b = gradeAnswer(old, answer, left).score;
    if (a < b) fail(`pairmatch ${level}: ${left} ms left scores ${a} on pairRev 5, ${b} on 4`);
    if (a > b) above = true;
  }
  if (!above) fail(`pairmatch ${level}: the preview never moved the speed or the gold window`);
  // The gold pair matched at 32 s: inside the window on pairRev 5 (30 s + 3 s), outside it on pairRev 4 (Normal).
  if (level === "normal" && p.gold) {
    const answer = joinPairGoldTime(flips, 32_000);
    const ga = gradeAnswer(p, answer, 20_000).extra as Record<string, unknown> | undefined;
    const gb = gradeAnswer(old, answer, 20_000).extra as Record<string, unknown> | undefined;
    if (!(Number(ga?.["goldPoints"]) > 0)) fail(`pairmatch normal: gold at 32 s should score on pairRev 5 (${norm(ga?.["goldPoints"])})`);
    if (Number(gb?.["goldPoints"]) > 0) fail(`pairmatch normal: gold at 32 s scored on pairRev 4`);
  }
}

// 3b. Labyrinth mazeRev 7: gates on the route, each with a bypass 6–8 moves longer; the bigger Hard and Expert boards;
// a trail stops at a step into a gate its times don't let through, as at a wall.
{
  const GATES = { easy: 2, normal: 3, hard: 3, expert: 4 } as const;
  const SIZE = { easy: [13, 15], normal: [19, 23], hard: [21, 31], expert: [23, 35] } as const;
  const kit = KITS.maze!;
  for (const level of LEVELS)
    for (const seed of [5, 61, 233]) {
      const m = dealAt("maze", level, seed) as MazePuzzleData;
      const tag = `maze ${level} seed ${seed}`;
      if (m.mazeRev !== MAZE_REV_GATES) fail(`${tag}: mazeRev ${m.mazeRev}, want ${MAZE_REV_GATES}`);
      const cols = mazeColsOf(m);
      const rows = m.cells.length / cols;
      if (cols !== SIZE[level][0] || rows !== SIZE[level][1]) fail(`${tag}: ${cols}×${rows}, want ${SIZE[level].join("×")}`);
      const gates = mazeGatesOf(m);
      if (gates.length !== GATES[level]) fail(`${tag}: ${gates.length} gates, want ${GATES[level]}`);
      const route = mazeRoute(m.cells, m.start, m.exit, cols);
      if (route.length !== (m.solution ?? []).length) fail(`${tag}: the stored route is not the shortest`);
      for (const g of gates) {
        if (!route.includes(g.cell)) fail(`${tag}: gate ${g.cell} is off the route`);
        if (g.offsetMs < 0 || g.offsetMs >= GATE_BEAT_MS) fail(`${tag}: gate offset ${g.offsetMs}`);
        // Shortest way with this gate walled off: the bypass, 6–8 moves longer than the route.
        const around = shortestAvoiding(m.cells, cols, m.start, m.exit, g.cell);
        const extra = around - (route.length - 1);
        if (!(extra >= 6 && extra <= 8)) fail(`${tag}: gate ${g.cell}'s bypass is ${extra} moves longer, want 6–8`);
      }
      const row: { keys?: number; tourMin?: number; tourMax?: number } = MAZE_LEVELS_GATES[level];
      if (m.keys?.length) {
        const tour = mazeTourSteps(m.cells, cols, m.start, m.keys, m.exit);
        if (m.par !== tour || tour < row.tourMin! || tour > row.tourMax!) fail(`${tag}: par ${m.par}, key walk ${tour}, want ${row.tourMin}–${row.tourMax}`);
        if (m.keys.length !== row.keys) fail(`${tag}: ${m.keys.length} keys, want ${row.keys}`);
      }
      for (const key of m.keys ?? []) if (mazeCorridorNeighbours(m.cells, key, cols).length !== 1) fail(`${tag}: key ${key} no longer at a dead end's tip`);
      // A careful player waits at every shut gate and finishes; the answer grades as a finish.
      const limit = puzzleTimeLimitMs(m);
      const play = kit.play(m, makeRng(hashText(`gates:${level}:${seed}`)), SKILLS.near, limit);
      const last = play.steps[play.steps.length - 1]!;
      const left = Math.max(0, limit - Math.ceil(last.atMs));
      const won = gradeAnswer(m, last.answer, left);
      if (!won.isCorrect) fail(`${tag}: the waiting player's finish did not grade as one (${won.score})`);
      const { trail, times } = splitGateTimes(last.answer);
      if (times.length < gates.length) fail(`${tag}: ${times.length} gate times for ${gates.length} gates`);
      // The same walk with the first gate time moved into its shut half: the trail stops at that gate.
      const first = gates.find((g) => g.cell === firstGateOnTrail(m, trail, cols));
      if (first && times.length) {
        let shut = times[0]!;
        while (gateOpenAt(first, shut)) shut += 50;
        const cheat = gradeAnswer(m, joinGateTimes(trail, [shut, ...times.slice(1)]), left);
        if (cheat.isCorrect) fail(`${tag}: a step into a shut gate still finished`);
        const none = gradeAnswer(m, trail, left);
        if (none.isCorrect) fail(`${tag}: a trail with no gate times still finished`);
        const late = gradeAnswer(m, joinGateTimes(trail, times.map((t) => t + limit)), left);
        if (late.isCorrect) fail(`${tag}: gate times after the answer's receipt still finished`);
      }
    }
  // Older mazes read the answer exactly as before (no gates: the mark is never read).
  const prev = pinPreAttentionRedesign(true);
  try {
    const old = dealAt("maze", "normal", 9) as MazePuzzleData;
    if (usesMazeGates(old) || old.gates) fail("maze: a pinned deal carries gates");
    if (gatedTrailAnswer(old, "tRRD@5", 0, mazeColsOf(old)) !== "tRRD@5") fail("maze: an ungated answer was changed");
  } finally {
    pinPreAttentionRedesign(prev);
  }
}

// 3c. The ladder on mazeRev 7: each level clearly harder than the one before, for the average player and the elite
// (d3-ladder-lib's players, gate-aware). Expert's share of elite 200s is printed for Joe (the size question).
{
  const deals = 60;
  const rows = (["easy", "normal", "hard", "expert"] as const).map((level) => ({ level, average: measure("maze", level, "average", deals), elite: measure("maze", level, "elite", deals) }));
  for (let i = 1; i < rows.length; i++) {
    const [a, b] = [rows[i - 1]!, rows[i]!];
    if (!(b.average.average <= a.average.average - 5)) fail(`maze ladder: the average player's ${b.level} (${b.average.average}) isn't clearly below ${a.level} (${a.average.average})`);
    if (!(b.elite.at200 < a.elite.at200)) fail(`maze ladder: the elite reaches 200 on ${b.level} (${b.elite.at200}) no less often than on ${a.level} (${a.elite.at200})`);
    if (!(b.elite.average <= a.elite.average)) fail(`maze ladder: the elite's ${b.level} average (${b.elite.average}) is above ${a.level}'s (${a.elite.average})`);
  }
  console.log(`maze ladder (${deals} deals; Easy / Normal / Hard / Expert): average ${rows.map((r) => r.average.average).join(" / ")}; elite at 200 ${rows.map((r) => `${Math.round(r.elite.at200 * 100)}%`).join(" / ")}; elite average ${rows.map((r) => r.elite.average).join(" / ")}`);
}

function shortestAvoiding(cells: number[], cols: number, from: number, to: number, wall: number): number {
  const dist = new Map<number, number>([[from, 0]]);
  const queue = [from];
  for (let q = 0; q < queue.length; q++) {
    const c = queue[q]!;
    if (c === to) return dist.get(c)!;
    for (const n of mazeCorridorNeighbours(cells, c, cols)) if (n !== wall && !dist.has(n)) (dist.set(n, dist.get(c)! + 1), queue.push(n));
  }
  return Infinity;
}

function firstGateOnTrail(m: MazePuzzleData, trail: string, cols: number): number | null {
  const gates = new Set(mazeGatesOf(m).map((g) => g.cell));
  let cell = m.start;
  for (const ch of trail.slice(1)) {
    cell = ch === "U" ? cell - cols : ch === "D" ? cell + cols : ch === "L" ? cell - 1 : cell + 1;
    if (gates.has(cell)) return cell;
  }
  return null;
}

if (failures.length) {
  console.log(`FAIL: ${failures.length} attention-redesign problem(s)`);
  process.exit(1);
}
console.log("PASS: attention-redesign: older stamps deal and grade as the base; Matchmaker pairRev 5's preview moves the speed and the gold window by 3 s; Labyrinth mazeRev 7's gates sit on the route with 6–8-move bypasses on the bigger boards, and a trail stops at a shut gate");
