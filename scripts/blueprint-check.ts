/**
 * blueprint-check (Blueprint, Pattern, Dec 2026, blueprintRev 1): the rules, the par proof, and every deal reaching 200
 * through the SERVER's own grade at every level, on the paths a registered game is dealt and graded by. No browser.
 *
 *  1. Shadows: a stack's front, side and top shadows against a direct count; the view grids the cards draw (front left to
 *     right by y, side by x from the front, top with the back row up) against the mockup's own `shadow`.
 *  2. Par, proved: `blueprintFewest` (a matching per height) against an independent exact search on every deal it
 *     checks: a row-by-row dynamic programme over which column lines are already covered, where a cell is 0, its row's
 *     height or its line's height (any other height covers nothing, so it can drop to 0, or 1 under the top shadow,
 *     without changing a shadow). On Easy also against a brute force over every stack (3^9).
 *  3. The log: encode → decode round-trips; a column off the base, a lamp a level does not have, a move after the
 *     receipt are dropped; out-of-order times are clamped; a cube past the tallest or off an empty column is refused.
 *  4. Rooms and practice: 1,000 room seeds a level, dealt by the round engine (dealRounds), built by the dealt par stack
 *     (a cube every 1.5 s, then Check) and graded by the room's grade (gradeRound) and practice's (gradeAnswer): 200
 *     every time (150 + 30 speed + 20 cubes); every deal is sound for its level; the deal is deterministic.
 *  5. The graders agree (gradeAnswer and the standalone gradeBlueprintAnswer), finished or not.
 *  6. The grade is not a constant: a spare cube costs cubes points; a missed Check costs 5 from Normal up (never below
 *     150) and nothing on Easy; any stack casting the shadows scores the finish (not only the dealt one); the par stack
 *     less a column is unfinished, above 0 and at most 130; an empty log scores 0.
 *  7. Nothing private reaches the phone: the par stack is the only secret (secrets.ts).
 *  8. The 3D camera (blueprintBoardTypes.ts bpCamera) lands every plinth corner and cube corner on bpIso's px, so the
 *     overlay and the taps sit on the cubes; a tap on a column's top face picks that column.
 *  9. Registered: an active Pattern game, drawn by the room's selection.
 *
 *   bun scripts/blueprint-check.ts
 */
import { ACTIVE_PUZZLE_TYPES, isPlayable, puzzleInfo, puzzleTimeLimitMs, typesInCategory } from "../src/lib/duel/catalogue";
import {
  blueprintDealProblems,
  blueprintFewest,
  blueprintMatches,
  blueprintShadows,
  blueprintViewGrid,
  decodeBlueprintLog,
  encodeBlueprintLog,
  isBlueprintPuzzle,
  replayBlueprint,
  type BlueprintEvent,
  type BlueprintPuzzleData,
} from "../src/lib/duel/blueprint";
import { BLUEPRINT_LEVEL_NAMES, BLUEPRINT_LEVELS, type BlueprintLevelName } from "../src/lib/duel/blueprintLevels";
import { dealRounds, gradeAnswer } from "../src/lib/duel/generate.server";
import { gradeRound } from "../src/lib/duel/roomGrade.server";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { pickRoundOrder } from "../src/lib/duel/selection";
import { gradeBlueprintAnswer } from "../src/lib/duel/standard/blueprint.server";
import type { PuzzleData } from "../src/lib/duel/types";
import { seededRng } from "../src/lib/duel/seededRng";
import { pinPrePatternDec22 } from "../src/lib/duel/patternDec22";
import { bpCamera, bpIso, BP_MARGIN, BP_PLATE, BP_PLINTH } from "../src/lib/three/blueprintBoardTypes";
import { project } from "../src/lib/three/projection";
import { blueprintLayout, blueprintPick } from "../src/puzzles/blueprintScene";

// These are blueprintRev 1's own rules; blueprintRev 2 (22 Dec 2026) has blueprint-checked-check.ts.
pinPrePatternDec22(true);

const failures: string[] = [];
let assertions = 0;
const ok = (cond: boolean, label: string) => {
  assertions++;
  if (!cond) {
    failures.push(label);
    console.log(`FAIL ${label}`);
  }
};
const levelOpt = (name: BlueprintLevelName) => (name === "normal" ? {} : { level: name as "easy" | "hard" | "expert" });
const T0 = Date.UTC(2026, 11, 18, 12);
const STEP_MS = 1_500;
const sum = (a: readonly number[]) => a.reduce((x, y) => x + y, 0);

/* 1. Shadows. */
{
  const rng = seededRng(11);
  let bad = 0;
  for (let i = 0; i < 2_000; i++) {
    const n = 3 + rng.below(3), hm = 2 + rng.below(4);
    const H = Array.from({ length: n * n }, () => (rng.below(2) ? rng.below(hm + 1) : 0));
    const s = blueprintShadows(H, n);
    for (let y = 0; y < n; y++) if (s.front[y] !== Math.max(...Array.from({ length: n }, (_, x) => H[x * n + y]!))) bad++;
    for (let x = 0; x < n; x++) if (s.side[x] !== Math.max(...H.slice(x * n, x * n + n))) bad++;
    if (s.top !== H.map((h) => (h > 0 ? "1" : "0")).join("")) bad++;
    // The mockup's shadow(): front col j = max over k of H[k][j]; side col j = max over k of H[n-1-j][k]; over = H > 0.
    const mock = (view: number) => {
      if (view === 2) return Array.from({ length: n }, (_, x) => Array.from({ length: n }, (_, y) => H[x * n + y]! > 0));
      const g: boolean[][] = [];
      for (let z = hm - 1; z >= 0; z--) {
        const row: boolean[] = [];
        for (let j = 0; j < n; j++) {
          let on = false;
          for (let k = 0; k < n; k++) if ((view === 0 ? H[k * n + j]! : H[(n - 1 - j) * n + k]!) > z) on = true;
          row.push(on);
        }
        g.push(row);
      }
      return g;
    };
    for (const v of [0, 1, 2] as const) if (JSON.stringify(blueprintViewGrid(v, s, n, hm)) !== JSON.stringify(mock(v))) bad++;
  }
  ok(bad === 0, `shadows and card grids match a direct count and the mockup's shadow() on 2,000 stacks (${bad} wrong)`);
}

/* 2. Par, proved by an independent exact search. */
function fewestDp(front: readonly number[], side: readonly number[], top: string | null, n: number): number | null {
  const FULL = (1 << n) - 1;
  // The column lines whose shadow is 0 need no cover.
  let start = 0;
  for (let y = 0; y < n; y++) if (front[y] === 0) start |= 1 << y;
  let dp = new Map<number, number>([[start, 0]]);
  for (let x = 0; x < n; x++) {
    const opts: number[][] = [];
    for (let y = 0; y < n; y++) {
      const cap = Math.min(front[y]!, side[x]!);
      const set = new Set<number>();
      if (top === null || top[x * n + y] === "0") set.add(0);
      if (top === null || top[x * n + y] === "1") {
        if (cap >= 1) set.add(top === null ? 0 : 1);
        if (side[x]! <= front[y]! && side[x]! >= 1) set.add(side[x]!);
        if (front[y]! <= side[x]! && front[y]! >= 1) set.add(front[y]!);
      }
      opts.push([...set].filter((h) => h <= cap && (top === null || (top[x * n + y] === "1") === h > 0)));
    }
    const next = new Map<number, number>();
    const walk = (y: number, mask: number, cost: number, rowHit: boolean) => {
      if (y === n) {
        if (!rowHit && side[x]! > 0) return;
        const was = next.get(mask);
        if (was === undefined || cost < was) next.set(mask, cost);
        return;
      }
      for (const h of opts[y]!) walk(y + 1, h > 0 && h === front[y] ? mask | (1 << y) : mask, cost + h, rowHit || (h > 0 && h === side[x]));
    };
    for (const [mask, cost] of dp) walk(0, mask, cost, false);
    dp = next;
  }
  const best = dp.get(FULL);
  return best === undefined ? null : best;
}

function bruteEasy(front: readonly number[], side: readonly number[], top: string | null): number | null {
  let best: number | null = null;
  const H = new Array<number>(9).fill(0);
  for (let code = 0; code < 3 ** 9; code++) {
    let c = code;
    for (let i = 0; i < 9; i++) {
      H[i] = c % 3;
      c = Math.floor(c / 3);
    }
    const s = blueprintShadows(H, 3);
    if (s.front.join() !== front.join() || s.side.join() !== side.join() || (top !== null && s.top !== top)) continue;
    const k = sum(H);
    if (best === null || k < best) best = k;
  }
  return best;
}

const SEEDS = Array.from({ length: 1000 }, (_, i) => 6_007 + i * 7_919);
const proof: string[] = [];
{
  const rng = seededRng(29);
  let bad = 0, brute = 0;
  const first: string[] = [];
  for (let i = 0; i < 600; i++) {
    const n = 3 + rng.below(3), hm = 2 + rng.below(4);
    const H = Array.from({ length: n * n }, () => (rng.below(2) ? 1 + rng.below(hm) : 0));
    const s = blueprintShadows(H, n);
    for (const top of [s.top, null]) {
      const a = blueprintFewest(s.front, s.side, top, n)?.count ?? null;
      const b = fewestDp(s.front, s.side, top, n);
      if (a !== b) {
        bad++;
        if (first.length < 3) first.push(`${JSON.stringify({ n, H, top })}: ${a} vs ${b}`);
      }
      if (n === 3 && hm === 2) {
        brute++;
        if (bruteEasy(s.front, s.side, top) !== b) {
          bad++;
          if (first.length < 3) first.push(`brute ${JSON.stringify({ H, top })}`);
        }
      }
    }
  }
  ok(bad === 0, `fewest cubes: the matching agrees with the exact search on 1,200 shadow sets (${brute} also by brute force)${first.length ? `: ${first.join("; ")}` : ""}`);
}

/* 3. The log. */
{
  const p = { n: 4, views: 3 as const, lamp: true };
  const evs: BlueprintEvent[] = [{ k: "+", c: 5, t: 100 }, { k: "-", c: 5, t: 200 }, { k: "l", v: 1, t: 300 }, { k: "c", t: 400 }];
  ok(JSON.stringify(decodeBlueprintLog(encodeBlueprintLog(evs), p, 1_000).events) === JSON.stringify(evs), "the log round-trips");
  const d = decodeBlueprintLog("bp1:+16@10,+3@20,l2@30,c@5000,+1@15", { n: 4, views: 2, lamp: false }, 4_000);
  ok(d.events.length === 2 && d.diag.dropped === 3 && d.events[0]!.t === 20 && d.events[1]!.t === 30, `a column off the base, a lamp the level lacks and a move past the receipt are dropped (${JSON.stringify(d)})`);
  const c = decodeBlueprintLog("bp1:+1@500,+2@100", p, 1_000);
  ok(c.diag.clamped === 1 && c.events[1]!.t === 500, "out-of-order times are clamped");
  const r = replayBlueprint({ n: 3, hm: 2, views: 3, front: [0, 0, 0], side: [0, 0, 0], top: "000000000" }, [{ k: "-", c: 0, t: 1 }, { k: "+", c: 0, t: 2 }, { k: "+", c: 0, t: 3 }, { k: "+", c: 0, t: 4 }]);
  ok(r.refused === 2 && r.heights[0] === 2, "a cube past the tallest or off an empty column is refused");
}

/* 4. Rooms and practice: every deal reaches 200 at every level. */
function roomGrade(p: PuzzleData, answer: string, lastMs: number, lagMs = 150) {
  const limit = puzzleTimeLimitMs(p);
  return gradeRound(p, { mode: "phase", phase: "puzzle", phaseStartedAt: new Date(T0).toISOString(), nowMs: T0 + lastMs + lagMs }, answer, limit - lastMs).graded;
}
const is200 = (g: { score: number; isCorrect: boolean; extra: Record<string, unknown> | null }) => {
  const parts = g.extra?.["parts"] as { kind?: string; base?: number; speed?: number; efficiency?: number } | undefined;
  return g.score === 200 && g.isCorrect && parts?.kind === "finish" && parts.base === 150 && parts.speed === 30 && parts.efficiency === 20 && g.extra?.["standard"] === 1;
};
/** Builds `stack` a cube every STEP_MS, then Checks (with `misses` missed Checks first, and an optional lamp). */
function buildLog(n: number, stack: readonly number[], opts: { misses?: number; lamp?: number; extra?: number } = {}): { answer: string; last: number; events: BlueprintEvent[] } {
  const events: BlueprintEvent[] = [];
  let t = 0;
  if (opts.lamp !== undefined) events.push({ k: "l", v: opts.lamp as 0 | 1 | 2, t: (t += 400) });
  for (let m = 0; m < (opts.misses ?? 0); m++) {
    events.push({ k: "+", c: 0, t: (t += STEP_MS) }, { k: "c", t: (t += 300) }, { k: "-", c: 0, t: (t += STEP_MS) });
  }
  for (let c = 0; c < n * n; c++) for (let h = 0; h < stack[c]!; h++) events.push({ k: "+", c, t: (t += STEP_MS) });
  if (opts.extra !== undefined) events.push({ k: "+", c: opts.extra, t: (t += STEP_MS) });
  events.push({ k: "c", t: (t += 400) });
  return { answer: encodeBlueprintLog(events), last: t, events };
}
const deals = new Map<BlueprintLevelName, BlueprintPuzzleData[]>();
for (const name of BLUEPRINT_LEVEL_NAMES) {
  const L = BLUEPRINT_LEVELS[name];
  let dealt = 0, legal = 0, room200 = 0, practice200 = 0, exact = 0;
  const first: string[] = [];
  const seen = new Set<string>();
  const list: BlueprintPuzzleData[] = [];
  for (const seed of SEEDS) {
    const [p] = dealRounds(["blueprint"], { seed, unblockRow: null, ...levelOpt(name) });
    if (!p || !isBlueprintPuzzle(p) || !p.stack) {
      first.push(`seed ${seed}: not a Blueprint deal`);
      continue;
    }
    dealt++;
    list.push(p);
    seen.add(`${p.front}|${p.side}|${p.top}`);
    if ((p.level ?? "normal") === name && p.blueprintRev === 1 && p.n === L.n && p.hm === L.hm && p.views === L.views && p.live === L.live && p.lamp === L.lamp && p.timeLimitMs === L.timeLimitMs && p.timeLimitMs <= 120_000 && blueprintDealProblems(p).length === 0) legal++;
    else if (first.length < 3) first.push(`seed ${seed}: ${blueprintDealProblems(p).join(", ")}`);
    if (fewestDp(p.front, p.side, p.top, p.n) === p.par) exact++;
    else if (first.length < 3) first.push(`seed ${seed}: par ${p.par} not the exact fewest`);
    const { answer, last } = buildLog(p.n, p.stack);
    const room = roomGrade(p, answer, last);
    if (is200(room)) room200++;
    else if (first.length < 3) first.push(`seed ${seed}: room ${room.score} ${JSON.stringify(room.extra?.["parts"])} at ${last} ms`);
    const practice = gradeAnswer(p, answer, puzzleTimeLimitMs(p) - last);
    if (is200(practice)) practice200++;
    else if (first.length < 3) first.push(`seed ${seed}: practice ${practice.score}`);
  }
  deals.set(name, list);
  ok(dealt === SEEDS.length && legal === dealt, `${name}: ${legal} of ${SEEDS.length} room deals carry the level's shape and fixed ${L.timeLimitMs / 1000} s clock${first.length ? `: ${first.join("; ")}` : ""}`);
  ok(exact === dealt, `${name}: par is the exact fewest cubes on ${exact} of ${dealt} deals (the independent search)`);
  ok(room200 === dealt, `${name}: ${room200} of ${dealt} room deals reach 200 through the room's grade (the par stack, a cube every 1.5 s)`);
  ok(practice200 === dealt, `${name}: ${practice200} of ${dealt} reach 200 through practice's grade`);
  ok(seen.size > dealt * 0.5, `${name}: the deal spreads (${seen.size} different shadow sets in ${dealt})`);
  const a = dealRounds(["blueprint"], { seed: SEEDS[0]!, unblockRow: null, ...levelOpt(name) })[0];
  const b = dealRounds(["blueprint"], { seed: SEEDS[0]!, unblockRow: null, ...levelOpt(name) })[0];
  ok(JSON.stringify(a) === JSON.stringify(b), `${name}: a room seed deals the same shadows every time`);
  const pars = list.map((p) => p.par);
  proof.push(`${name} ${room200}/${SEEDS.length} room, ${practice200}/${dealt} practice, par ${Math.min(...pars)}–${Math.max(...pars)}`);
}

/* 5. The graders agree. */
{
  let bad = 0;
  for (const name of BLUEPRINT_LEVEL_NAMES)
    for (const p of deals.get(name)!.slice(0, 60)) {
      for (const answer of [buildLog(p.n, p.stack!).answer, buildLog(p.n, p.stack!.map((h) => Math.max(0, h - 1))).answer, ""]) {
        const a = gradeAnswer(p as PuzzleData, answer, 0);
        const b = gradeBlueprintAnswer(p, answer, 0);
        if (a.score !== b.score || a.isCorrect !== b.isCorrect) bad++;
      }
    }
  ok(bad === 0, `gradeAnswer and gradeBlueprintAnswer agree on 720 answers (${bad} differ)`);
}

/* 6. The grade is not a constant. */
{
  const at = (p: BlueprintPuzzleData, answer: string) => gradeAnswer(p as PuzzleData, answer, 0);
  let spare = 0, missN = 0, missE = 0, other = 0, partial = 0, emptyZero = 0, tried = 0;
  for (const name of BLUEPRINT_LEVEL_NAMES)
    for (const p of deals.get(name)!.slice(0, 80)) {
      tried++;
      const stack = p.stack!;
      // A spare cube that keeps every shadow: on a standing column below its row's and its line's heights.
      let c = -1;
      for (let i = 0; i < stack.length && c < 0; i++) {
        const M = stack.slice();
        if (M[i]! >= p.hm || (p.views === 3 && M[i] === 0)) continue;
        M[i]!++;
        if (blueprintMatches(M, p).every(Boolean)) c = i;
      }
      if (c >= 0) {
        const g = at(p, buildLog(p.n, stack, { extra: c }).answer);
        const parts = g.extra?.["parts"] as { efficiency?: number } | undefined;
        if (g.isCorrect && g.score < 200 && g.score >= 150 && (parts?.efficiency ?? 20) < 20) spare++;
      } else spare++;
      const m2 = at(p, buildLog(p.n, stack, { misses: 2 }).answer);
      if (p.live ? m2.score === 200 : m2.score === 190) (p.live ? missE++ : missN++);
      // Another stack casting the same shadows: the par stack with every standing column raised where it keeps them.
      const M = stack.slice();
      for (let i = 0; i < M.length; i++) {
        if (M[i]! === 0 && p.views === 3) continue;
        M[i]!++;
        if (M[i]! > p.hm || !blueprintMatches(M, p).every(Boolean)) M[i]!--;
      }
      const g = at(p, buildLog(p.n, M).answer);
      if (g.isCorrect && g.score >= 150) other++;
      // The par stack less its tallest column: unfinished, above 0, at most 130 (the par stack has no spare column, so
      // taking one away always breaks a shadow; the guard below still counts a finish as right if it ever matched).
      const tallest = stack.indexOf(Math.max(...stack));
      const half = stack.map((h, i) => (i === tallest ? 0 : h));
      const u = at(p, buildLog(p.n, half).answer);
      if (blueprintMatches(half, p).every(Boolean) && sum(half) > 0 ? u.isCorrect : !u.isCorrect && u.score <= 130 && u.score > 0) partial++;
      if (at(p, "").score === 0) emptyZero++;
    }
  ok(spare === tried, `a spare cube is a finish below 200 with fewer cubes points (${spare} of ${tried})`);
  const live = BLUEPRINT_LEVEL_NAMES.filter((n) => BLUEPRINT_LEVELS[n].live).length * 80;
  ok(missN === tried - live && missE === live, `two missed Checks cost 10 from Normal up (${missN} of ${tried - live}), nothing on Easy (${missE} of ${live})`);
  ok(other === tried, `another stack casting the same shadows is a finish (${other} of ${tried})`);
  ok(partial === tried, `the par stack less a column is unfinished, above 0 and at most 130 (${partial} of ${tried})`);
  ok(emptyZero === tried, `an empty log scores 0 (${emptyZero} of ${tried})`);
}

/* 7. Nothing private reaches the phone. */
{
  const p = dealRounds(["blueprint"], { seed: 4242, unblockRow: null })[0]! as BlueprintPuzzleData;
  const split = splitPuzzle(p as PuzzleData);
  const pub = split.pub as Record<string, unknown>;
  ok(!("stack" in pub) && JSON.stringify((split.priv as Record<string, unknown>)["stack"]) === JSON.stringify(p.stack), "the par stack is server-only: the phone's half has none of it, the private half all of it");
}

/* 8. The 3D camera lands on the overlay's px, and taps pick the column. */
{
  let worst = 0, picks = 0, pickTries = 0;
  for (const [n, hm, w, h] of [[3, 2, 359, 520], [4, 3, 359, 470], [4, 4, 374, 600], [5, 5, 359, 470], [5, 5, 440, 700]] as const) {
    const X = blueprintLayout(n, hm, n === 5 ? 2 : 3, w, h);
    const cam = bpCamera({ w: X.bw, h: X.bh, e: X.e, ox: X.ox, oy: X.oy, n, hm });
    const pts: [number, number, number][] = [];
    for (const x of [-BP_MARGIN, 0, n, n + BP_MARGIN]) for (const y of [-BP_MARGIN, 0, n, n + BP_MARGIN]) for (const z of [-BP_PLATE - BP_PLINTH, 0, hm]) pts.push([x, y, z]);
    for (const [x, y, z] of pts) {
      const a = bpIso(X, x, y, z);
      const b = project(cam, [x, z, y]);
      worst = Math.max(worst, Math.hypot(a[0] - b.x, a[1] - b.y));
      if (b.depth < -1 || b.depth > 1) worst = Infinity;
    }
    const rng = seededRng(n * 100 + hm);
    for (let k = 0; k < 40; k++) {
      const H = Array.from({ length: n * n }, () => rng.below(hm + 1));
      const c = rng.below(n * n), x = Math.floor(c / n), y = c % n;
      // The middle of the column's top face is the column's own (nothing in front covers it when its front neighbours are lower).
      let front = true;
      for (let a = x; a < n; a++) for (let b = y; b < n; b++) if ((a !== x || b !== y) && H[a * n + b]! > H[c]!) front = false;
      if (!front) continue;
      pickTries++;
      const [px, py] = bpIso(X, x + 0.5, y + 0.5, H[c]!);
      if (blueprintPick(X, H, px, py) === c) picks++;
    }
  }
  ok(worst < 0.01, `the 3D camera draws every plinth and cube corner on the overlay's px (worst ${worst.toFixed(4)} px)`);
  ok(picks === pickTries && pickTries > 50, `a tap on a column's top face picks it (${picks} of ${pickTries})`);
}

/* 9. Registered. */
{
  ok(isPlayable("blueprint") && ACTIVE_PUZZLE_TYPES.includes("blueprint") && puzzleInfo("blueprint").category === "pattern" && typesInCategory("pattern").includes("blueprint"), "Blueprint is an active Pattern game");
  let inRooms = 0;
  for (let s = 1; s <= 400; s++) if (pickRoundOrder({ categories: ["pattern"], seed: s }).includes("blueprint")) inRooms++;
  ok(inRooms > 0, `the room's selection draws Blueprint (${inRooms} of 400 Pattern seeds)`);
}

console.log(proof.map((l) => `  ${l}`).join("\n"));
if (failures.length) {
  console.log(`\nblueprint-check: FAIL (${failures.length} of ${assertions} assertions)`);
  process.exit(1);
}
console.log(`\nblueprint-check: PASS (${assertions} assertions)`);
