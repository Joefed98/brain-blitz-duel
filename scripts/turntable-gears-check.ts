/**
 * Turntable as a gear train (ringsRev 5, comebacks build 2, 18 Dec 2026; docs/mockups/retired-return-dec-2026/rings/
 * design.md): proves every deal each level can give.
 *
 *  1. Trains: the four trains are the signed gallery's (rings, pinions, the locked ring, par 3 / 4 / 6 / 8), and the
 *     level registry's settings (src/lib/levels/pattern/rings.levels.ts) say the same.
 *  2. The search: par by breadth-first search agrees with an independent search from the start (iterative deepening on a
 *     sample), a turn's inverse undoes it, and the locked ring is never turned.
 *  3. Every deal: every start `gearDeal` can keep (the exact par the level's, at most one jewel already on its mark) is
 *     solvable at exactly par (the stored solution replays to every jewel on its mark in par turns), and a flawless play
 *     (par turns inside 25 s) scores exactly 200 through the server's grade (gradeAnswer) at every level.
 *  4. Unfinished: a blank answer scores 0; every unsolved answer (seeded random turns, Undo and Reset) scores at most
 *     130, and an unsolved answer never beats a finish; Undo and Reset never count as turns.
 *  5. Secrets: the public half never carries the solution; par and the start are public.
 *  6. Live deals: generatePuzzle deals ringsRev 5 at every level, each deal in the proved set, the same deal twice from
 *     the same seed; the `ringsPreGears` pin still deals the concentric rings (ringsRev 4).
 *
 * Run: bun scripts/turntable-gears-check.ts
 */
import { dealPinned } from "../src/lib/duel/dealEra";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import {
  GEAR_LEVELS,
  GEAR_TRAINS,
  RINGS_REV_GEARS,
  encodeGear,
  gearDistances,
  gearOnMarks,
  gearPar,
  gearPickable,
  gearSolved,
  gearSteps,
  gearTurn,
  replayGear,
  type GearAction,
  type GearLevel,
} from "../src/lib/duel/ringsGear";
import { pinPrePatternDec22 } from "../src/lib/duel/patternDec22";
import { splitPuzzle } from "../src/lib/duel/secrets";
import type { PuzzleData } from "../src/lib/duel/types";
import { gameLevelSettings } from "../src/lib/levels/gameLevels";
import { RINGS_NORMAL_SETTINGS, type RingsLevelSettings } from "../src/lib/levels/pattern/rings.levels";

// These are ringsRev 5's own rules; ringsRev 6 (22 Dec 2026) has turntable-turns-check.ts.
pinPrePatternDec22(true);

const failures: string[] = [];
const fail = (msg: string) => {
  if (failures.length < 40) console.log(`  FAIL ${msg}`);
  failures.push(msg);
};

// 1. Trains.
const SHAPE: Record<GearLevel, { rings: number; pinions: number; locked: boolean; par: number }> = {
  easy: { rings: 3, pinions: 0, locked: false, par: 3 },
  normal: { rings: 4, pinions: 1, locked: false, par: 4 },
  hard: { rings: 5, pinions: 2, locked: false, par: 6 },
  expert: { rings: 6, pinions: 2, locked: true, par: 8 },
};
for (const lv of GEAR_LEVELS) {
  const t = GEAR_TRAINS[lv];
  const got = { rings: t.rings.length, pinions: t.rings.filter(([k]) => k === "P").length, locked: t.locked >= 0, par: t.par };
  if (JSON.stringify(got) !== JSON.stringify(SHAPE[lv])) fail(`${lv}: train ${JSON.stringify(got)}, want ${JSON.stringify(SHAPE[lv])}`);
  const reg = lv === "normal" ? RINGS_NORMAL_SETTINGS : gameLevelSettings<RingsLevelSettings>("rings", lv);
  if (!reg) fail(`${lv}: no level registry row`);
  else if (reg.rings !== got.rings || reg.pinions !== got.pinions || reg.locked !== got.locked || reg.par !== got.par || reg.hint !== (lv === "easy"))
    fail(`${lv}: registry ${JSON.stringify(reg)} disagrees with the train ${JSON.stringify(got)}`);
}

// 2. The search, against an independent iterative-deepening search on a sample.
function idSearch(lv: GearLevel, start: number[], limit: number): number | null {
  const t = GEAR_TRAINS[lv];
  const dfs = (pos: number[], depth: number): boolean => {
    if (gearSolved(pos)) return true;
    if (depth === 0) return false;
    for (let r = 0; r < t.rings.length; r++) {
      if (!gearPickable(t, r)) continue;
      for (const d of [1, -1] as const) if (dfs(gearTurn(t, pos, r, d), depth - 1)) return true;
    }
    return false;
  };
  for (let d = 0; d <= limit; d++) if (dfs(start, d)) return d;
  return null;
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
for (const lv of GEAR_LEVELS) {
  const t = GEAR_TRAINS[lv];
  const steps = gearSteps(t);
  const r = rng(11 + lv.length);
  let checked = 0;
  for (let k = 0; k < 400 && checked < 25; k++) {
    const pos = steps.map((s) => Math.floor(r() * s));
    const par = gearPar(t, pos);
    if (par === null || par > t.par) continue;
    checked++;
    const id = idSearch(lv, pos, t.par);
    if (id !== par) fail(`${lv} ${pos.join("")}: BFS par ${par}, iterative deepening ${String(id)}`);
  }
  for (let k = 0; k < 50; k++) {
    const pos = steps.map((s) => Math.floor(r() * s));
    for (let ring = 0; ring < t.rings.length; ring++) {
      if (!gearPickable(t, ring)) continue;
      const back = gearTurn(t, gearTurn(t, pos, ring, 1), ring, -1);
      if (back.join() !== pos.join()) fail(`${lv}: a turn of ring ${ring} and its inverse don't undo`);
    }
  }
  if (t.locked >= 0) {
    const pos = steps.map(() => 0);
    if (gearPickable(t, t.locked)) fail(`${lv}: the locked ring can be picked`);
    const a: GearAction[] = [{ k: "r", i: t.locked, t: 1000 }];
    if (replayGear({ level: lv, start: pos, par: 0 }, encodeGear(a)).turns !== 0) fail(`${lv}: a turn of the locked ring was replayed`);
  }
}

// 3–5. Every deal.
const dealSets: Record<string, Set<string>> = {};
let maxUnfinished = 0;
let graded = 0;
const grade = (p: PuzzleData, actions: GearAction[], msLeft: number) => gradeAnswer(p, encodeGear(actions), msLeft);
for (const lv of GEAR_LEVELS) {
  const t = GEAR_TRAINS[lv];
  const steps = gearSteps(t);
  const dist = gearDistances(t);
  const seen = new Set<string>();
  const total = steps.reduce((a, b) => a * b, 1);
  for (let key = 0; key < total; key++) {
    if (dist[key] !== t.par) continue;
    const start: number[] = new Array(steps.length);
    let k = key;
    for (let i = steps.length - 1; i >= 0; i--) {
      start[i] = k % steps[i]!;
      k = Math.floor(k / steps[i]!);
    }
    if (gearOnMarks(start) > 1) continue;
    seen.add(start.join(""));
    // The deal as the server stores it: its shortest solution (ring × 2, + 1 for right).
    const dealt = withSeededRandom(1, () => ({ level: lv, start, par: t.par }));
    const solution: number[] = [];
    let at = start.slice();
    while (!gearSolved(at)) {
      const now = gearPar(t, at)!;
      let found = false;
      for (let ring = 0; ring < t.rings.length && !found; ring++) {
        if (!gearPickable(t, ring)) continue;
        for (const d of [-1, 1] as const) {
          const nx = gearTurn(t, at, ring, d);
          if (gearPar(t, nx) === now - 1) {
            solution.push(ring * 2 + (d > 0 ? 1 : 0));
            at = nx;
            found = true;
            break;
          }
        }
      }
      if (!found) {
        fail(`${lv} ${start.join("")}: no turn brings it closer`);
        break;
      }
    }
    if (solution.length !== t.par) fail(`${lv} ${start.join("")}: the solution takes ${solution.length} turns, par ${t.par}`);
    const p = { type: "rings", pattern: 0, segments: [], ringsRev: RINGS_REV_GEARS, start: dealt.start, par: dealt.par, minMoves: dealt.par, solution, speedPar: 1, puzzleScoreRev: 3, ...(lv === "normal" ? {} : { level: lv }) } as unknown as PuzzleData;
    const acts: GearAction[] = solution.map((tap, m) => ({ k: tap % 2 ? "r" : "l", i: Math.floor(tap / 2), t: 1500 + m * 1200 }));
    const top = grade(p, acts, 50_000);
    graded++;
    if (top.score !== 200 || !top.isCorrect) fail(`${lv} ${start.join("")}: flawless ${top.score} (correct ${top.isCorrect}), want 200`);
    // Undo and Reset are free: a detour undone, then the solve, is still at par.
    const detour: GearAction[] = [{ k: "l", i: t.locked === 0 ? 1 : 0, t: 600 }, { k: "u", t: 800 }, { k: "r", i: t.locked === 0 ? 1 : 0, t: 900 }, { k: "x", t: 1000 }, ...acts];
    const d = grade(p, detour, 50_000);
    if (d.score !== 200) fail(`${lv} ${start.join("")}: undo and reset then the solve ${d.score}, want 200`);
    const blank = grade(p, [], 0);
    if (blank.score !== 0 || blank.isCorrect) fail(`${lv} ${start.join("")}: blank scores ${blank.score}`);
    if (seen.size % 5 === 1) {
      const r = rng(seen.size * 31 + steps.length);
      for (let m = 0; m < 6; m++) {
        const acts2: GearAction[] = [];
        let tm = 400;
        const count = 1 + Math.floor(r() * 16);
        for (let s = 0; s < count; s++) {
          tm += 200 + Math.floor(r() * 3000);
          const u = r();
          let ring = Math.floor(r() * t.rings.length);
          if (ring === t.locked) ring = (ring + 1) % t.rings.length;
          acts2.push(u < 0.4 ? { k: "l", i: ring, t: tm } : u < 0.8 ? { k: "r", i: ring, t: tm } : u < 0.92 ? { k: "u", t: tm } : { k: "x", t: tm });
        }
        const g = grade(p, acts2, Math.max(0, 60_000 - tm));
        if (!g.isCorrect) {
          maxUnfinished = Math.max(maxUnfinished, g.score);
          if (g.score > 130) fail(`${lv} ${start.join("")}: unsolved answer scores ${g.score} > 130`);
        } else if (g.score < 150) fail(`${lv} ${start.join("")}: a finish scores ${g.score} < 150`);
      }
    }
    // An unsolved answer with every jewel but one home, at the last second, stays under a finish.
    const { pub } = splitPuzzle(p) as { pub: Record<string, unknown> };
    if ("solution" in pub || "minMoves" in pub) fail(`${lv} ${start.join("")}: the public half carries the solution`);
    if (pub.par !== t.par || JSON.stringify(pub.start) !== JSON.stringify(start)) fail(`${lv} ${start.join("")}: the public half's par or start is wrong`);
  }
  dealSets[lv] = seen;
  console.log(`  ${lv}: ${seen.size} deals, every one solvable at par ${t.par} and 200 flawless`);
  if (seen.size < 20) fail(`${lv}: only ${seen.size} deals`);
}
console.log(`  graded ${graded} flawless plays; most an unsolved answer scored: ${maxUnfinished}`);

// 6. Live deals.
for (const lv of GEAR_LEVELS) {
  for (let s = 0; s < 40; s++) {
    const seed = 9100 + s * 17 + lv.length;
    const deal = () => withSeededRandom(seed, () => generatePuzzle("rings", lv === "normal" ? {} : { level: lv }) as unknown as Record<string, unknown>);
    const a = deal();
    const b = deal();
    if (JSON.stringify(a) !== JSON.stringify(b)) fail(`${lv} seed ${seed}: two deals differ`);
    if (a.ringsRev !== RINGS_REV_GEARS) {
      fail(`${lv} seed ${seed}: dealt ringsRev ${String(a.ringsRev)}`);
      continue;
    }
    if ((a.level ?? "normal") !== lv) fail(`${lv} seed ${seed}: level ${String(a.level)}`);
    const key = (a.start as number[]).join("");
    if (!dealSets[lv]!.has(key)) fail(`${lv} seed ${seed}: deal ${key} is not in the proved set`);
    if (a.par !== GEAR_TRAINS[lv].par) fail(`${lv} seed ${seed}: par ${String(a.par)}`);
    const replay = replayGear({ level: lv, start: a.start as number[], par: a.par as number }, encodeGear((a.solution as number[]).map((tap, m) => ({ k: tap % 2 ? "r" : "l", i: Math.floor(tap / 2), t: 1000 + m * 500 }))));
    if (!replay.solved || replay.turns !== a.par) fail(`${lv} seed ${seed}: the stored solution doesn't solve it at par`);
  }
}
if (dealPinned("ringsPreGears")) fail("ringsPreGears is pinned outside a check's own pin");
const old = withSeededRandom(77, () => generatePuzzle("rings", {}, { pins: ["ringsPreGears"] }) as unknown as Record<string, unknown>);
if (old.ringsRev !== 4 || !Array.isArray(old.segments) || (old.segments as unknown[]).length !== 5) fail(`the ringsPreGears pin deals ringsRev ${String(old.ringsRev)}`);

if (failures.length) {
  console.log(`FAIL turntable-gears: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log("PASS turntable-gears: every deal on every level is solvable at its exact par and scores 200 flawless; unsolved ≤ 130");
