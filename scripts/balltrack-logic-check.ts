/**
 * Ball Tracker, the Logic puzzle (btRev 11, comebacks build 2, 18 Dec 2026; docs/mockups/retired-return-dec-2026/
 * balltrack/design.md): proves every deal each level can give.
 *
 *  1. Boards: the four boards are the signed gallery's (switch, cup, link and marble counts; par 1 / 2 / 3 / 4).
 *  2. Every deal: every solving start `btlDeal` can draw from, with every set of `par` tap groups away from it, that
 *     the deal keeps (every cup used, the exact par the level's), is solvable at exactly par by brute force (btlSolve),
 *     its solving start really sends every marble home, and a flawless play (par changes, first Go, inside 30 s)
 *     scores exactly 200 through the server's grade (gradeAnswer) at every level.
 *  3. Unfinished: a blank answer, a Go on the dealt start and a Go on the start alone score 0; every unsolved answer
 *     (random taps and Gos, seeded) scores at most 130, and an unsolved answer never beats a finish.
 *  4. Secrets: the public half of a deal never carries the solving start; par is public (the figure shows it).
 *  5. Live deals: generatePuzzle deals btRev 11 at every level, each deal in the enumerated set, the same deal twice
 *     from the same seed; the arcade deal (btRev 10) is still what the `balltrackPreLogic` pin deals.
 *
 * Run: bun scripts/balltrack-logic-check.ts
 */
import { BTL_BOARDS, BTL_LEVELS, BT_REV_LOGIC, btlGroups, btlHome, btlSimulate, btlSolve, btlTap, encodeBtl, type BtlAction, type BtlLevel } from "../src/lib/duel/ballTrackLogic";
import { setDealPin, dealPinned } from "../src/lib/duel/dealEra";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { splitPuzzle } from "../src/lib/duel/secrets";
import type { PuzzleData } from "../src/lib/duel/types";

setDealPin("balltrackPreAgreed", true); // Ball Tracker btRev 12 (22 Dec 2026) is balltrack-agreed-check's

const failures: string[] = [];
const fail = (msg: string) => {
  if (failures.length < 40) console.log(`  FAIL ${msg}`);
  failures.push(msg);
};

// 1. Boards.
const SHAPE: Record<BtlLevel, { s: number; cups: number; links: number; balls: number; par: number; crossover: boolean }> = {
  easy: { s: 3, cups: 2, links: 0, balls: 3, par: 1, crossover: false },
  normal: { s: 5, cups: 3, links: 0, balls: 5, par: 2, crossover: false },
  hard: { s: 7, cups: 3, links: 1, balls: 7, par: 3, crossover: false },
  expert: { s: 9, cups: 4, links: 2, balls: 9, par: 4, crossover: true },
};
for (const lv of BTL_LEVELS) {
  const b = BTL_BOARDS[lv];
  const want = SHAPE[lv];
  const got = { s: b.s.length, cups: b.cups.length, links: b.links.length, balls: b.balls, par: b.par, crossover: Boolean(b.crossover) };
  if (JSON.stringify(got) !== JSON.stringify(want)) fail(`${lv}: board ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
}

function combos(items: number[], k: number): number[][] {
  if (k === 0) return [[]];
  const out: number[][] = [];
  items.forEach((x, i) => {
    for (const rest of combos(items.slice(i + 1), k - 1)) out.push([x, ...rest]);
  });
  return out;
}

function puzzleOf(lv: BtlLevel, colours: number[], start: number[], par: number, solution: number[]): PuzzleData {
  const p: Record<string, unknown> = { type: "balltrack", btRev: BT_REV_LOGIC, seed: 1, colours, start, par, solution, timeLimitMs: 60_000 };
  if (lv !== "normal") p.level = lv;
  return p as unknown as PuzzleData;
}

const grade = (p: PuzzleData, actions: BtlAction[], msLeft: number) => gradeAnswer(p, encodeBtl(actions), msLeft);

/** Taps (one per differing group) at 1 s steps, then Go at 5 s. */
function flawless(lv: BtlLevel, start: number[], solution: number[]): BtlAction[] {
  const b = BTL_BOARDS[lv];
  const acts: BtlAction[] = [];
  let t = 1000;
  for (const g of btlGroups(b)) if (start[g] !== solution[g]) acts.push({ k: "t", i: g, t: (t += 300) });
  acts.push({ k: "g", t: 5000 });
  return acts;
}

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 2–4. Every deal.
const dealSets: Record<string, Set<string>> = {};
let maxUnfinished = 0;
let graded = 0;
for (const lv of BTL_LEVELS) {
  const b = BTL_BOARDS[lv];
  const n = b.s.length;
  const groups = btlGroups(b);
  const seen = new Set<string>();
  for (let mask = 0; mask < 1 << n; mask++) {
    const sol = Array.from({ length: n }, (_, i) => (mask >> i) & 1);
    const colours = btlSimulate(b, sol).map((r) => r.cup);
    if (new Set(colours).size !== b.cups.length) continue;
    for (const pick of combos(groups, b.par)) {
      const start = sol.slice();
      for (const g of pick) btlTap(b, start, g);
      const solved = btlSolve(b, start, colours);
      if (!solved || solved.par !== b.par) continue;
      const key = `${colours.join("")}|${start.join("")}`;
      if (seen.has(key)) continue;
      seen.add(key);
      if (btlHome(b, solved.solution, colours) !== b.balls) fail(`${lv} ${key}: the solving start sends ${btlHome(b, solved.solution, colours)} of ${b.balls} home`);
      const p = puzzleOf(lv, colours, start, b.par, solved.solution);
      const top = grade(p, flawless(lv, start, solved.solution), 55_000);
      graded++;
      if (top.score !== 200 || !top.isCorrect) fail(`${lv} ${key}: flawless ${top.score} (correct ${top.isCorrect}), want 200`);
      // 3. Zero answers.
      for (const [name, acts] of [
        ["blank", []],
        ["Go on the deal", [{ k: "g", t: 2000 }]],
      ] as [string, BtlAction[]][]) {
        const g = grade(p, acts, 50_000);
        if (g.score !== 0 || g.isCorrect) fail(`${lv} ${key}: ${name} scores ${g.score}`);
      }
      // Seeded random unsolved answers (a sample of deals, every level).
      if (seen.size % 7 === 1) {
        const r = rng(seen.size * 31 + n);
        for (let k = 0; k < 6; k++) {
          const acts: BtlAction[] = [];
          let t = 500;
          const steps = 1 + Math.floor(r() * 14);
          for (let s = 0; s < steps; s++) {
            t += 200 + Math.floor(r() * 3000);
            const u = r();
            acts.push(u < 0.7 ? { k: "t", i: Math.floor(r() * n), t } : u < 0.8 ? { k: "u", t } : u < 0.85 ? { k: "r", t } : { k: "g", t });
          }
          const g = grade(p, acts, Math.max(0, 60_000 - t));
          if (!g.isCorrect) {
            maxUnfinished = Math.max(maxUnfinished, g.score);
            if (g.score > 130) fail(`${lv} ${key}: unsolved answer scores ${g.score} > 130`);
          } else if (g.score < 150) fail(`${lv} ${key}: a finish scores ${g.score} < 150`);
        }
      }
      // 4. Secrets.
      const { pub } = splitPuzzle(p) as { pub: Record<string, unknown> };
      if ("solution" in pub) fail(`${lv} ${key}: the public half carries the solution`);
      if (pub.par !== b.par) fail(`${lv} ${key}: the public half's par is ${String(pub.par)}`);
    }
  }
  dealSets[lv] = seen;
  console.log(`  ${lv}: ${seen.size} deals, every one solvable at par ${b.par} and 200 flawless`);
  if (seen.size < 5) fail(`${lv}: only ${seen.size} deals`);
}
console.log(`  graded ${graded} flawless plays; most an unsolved answer scored: ${maxUnfinished}`);

// 5. Live deals.
for (const lv of BTL_LEVELS) {
  for (let s = 0; s < 40; s++) {
    const seed = 7100 + s * 13 + lv.length;
    const deal = () => withSeededRandom(seed, () => generatePuzzle("balltrack", lv === "normal" ? {} : { level: lv }) as unknown as Record<string, unknown>);
    const a = deal();
    const b = deal();
    if (JSON.stringify(a) !== JSON.stringify(b)) fail(`${lv} seed ${seed}: two deals differ`);
    if (a.btRev !== BT_REV_LOGIC) {
      fail(`${lv} seed ${seed}: dealt btRev ${String(a.btRev)}`);
      continue;
    }
    if ((a.level ?? "normal") !== lv) fail(`${lv} seed ${seed}: level ${String(a.level)}`);
    if (a.timeLimitMs !== 60_000) fail(`${lv} seed ${seed}: clock ${String(a.timeLimitMs)}`);
    const key = `${(a.colours as number[]).join("")}|${(a.start as number[]).join("")}`;
    if (!dealSets[lv]!.has(key)) fail(`${lv} seed ${seed}: deal ${key} is not in the proved set`);
  }
}
if (dealPinned("balltrackPreLogic")) fail("balltrackPreLogic is pinned outside a check's own pin");
const arcade = withSeededRandom(77, () => generatePuzzle("balltrack", {}, { pins: ["balltrackPreLogic"] }) as unknown as Record<string, unknown>);
if (arcade.btRev !== 10 || !arcade.course) fail(`the balltrackPreLogic pin deals btRev ${String(arcade.btRev)}`);

if (failures.length) {
  console.log(`FAIL balltrack-logic: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log("PASS balltrack-logic: every deal on every level is solvable at its exact par and scores 200 flawless; unsolved ≤ 130");
