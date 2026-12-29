/**
 * Colour Flood's 10-wide boards (floodWideRev 1, the Logic redesign, 14 Dec 2026; src/lib/duel/floodWide.ts).
 *
 * 1. Older stamps unchanged: with the `floodPreWide` pin, every deal of the legacy fixture (Normal, Easy, Hard and Expert
 *    on 16 seeds, recorded on the base commit f2d73cc2 by scripts/flood-wide-legacy-record.ts) deals byte for byte as
 *    it did, and all 2,928 of its graded answers (the par route and its prefixes, an undo, greedy and random players,
 *    blind cycles, at three receipt times) regrade exactly (score, verdict and the stored extra), pinned and not.
 * 2. The new deal at every level: Normal, Hard and Expert are 10 wide (14, 17 and 24 rows; Expert with its stones),
 *    stamped floodWideRev 1, each from its wide bank at today's board's index (so the room's randomness is drawn exactly
 *    as before: every other round of a room deals as it did), the limit par + the level's spare, the level's clock and
 *    speed line; Easy (already 10 × 10) deals exactly as the fixture recorded it. The same seed deals the same board.
 * 3. The banks: every board distinct, the right shape and colours, stones never cutting a square off, par in the level's
 *    band, the stored route floods it in par, par proved exact again by the A* search (every Normal and Hard board; an
 *    Expert sample, all with CHECKS_FULL=1), and no blind colour cycle (every order of 2+ colours) floods it within
 *    par + 2 (as today's Normal bank, flood-cycle-check). The fast cycle simulator agrees with replayFlood.
 * 4. Grading on the new stamp: the par route is a finish (150 + bonuses), taps past the limit are ignored, and a
 *    planner (the par route) always outscores a random player, a greedy player and every blind cycle at the same time.
 * 5. Bands, weak → flawless, per level (a report): random taps, a random sensible player, a greedy player, a one-step
 *    look-ahead and the par route, each at a human pace.
 *
 *   bun scripts/flood-wide-check.ts    (~1 min; CHECKS_FULL=1 re-proves every Expert par, a few minutes more)
 *   bun scripts/flood-wide-check.ts --bands-before    (the same bands on today's boards, floodPreWide pinned: the before figure)
 */
import { gunzipSync } from "node:zlib";
import { readFileSync } from "node:fs";

import { dealRounds, generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { FLOOD_BLOCKED, encodeFloodMoves, floodApply, floodColoursOf, floodColsOf, floodPlayable, floodSolved, regionCells, replayFlood } from "../src/lib/duel/flood";
import { FLOOD_BANK_V3 } from "../src/lib/duel/flood.server";
import { FLOOD_LEVEL_BANK } from "../src/lib/duel/logicLevelBanks.server";
import { floodLevelMinimum } from "../src/lib/duel/floodLevels.server";
import { FLOOD_WIDE_BANK, floodCycleOrders, floodWideCycleBest, floodWideCycleTaps } from "../src/lib/duel/floodWide.server";
import { FLOOD_WIDE_COLS, FLOOD_WIDE_CYCLE_SPARE, FLOOD_WIDE_LEVELS, FLOOD_WIDE_REV, isFloodWide, pinFloodPreWide, type FloodWideLevel } from "../src/lib/duel/floodWide";
import { floodMoveLimit } from "../src/lib/duel/moveLimits";
import { gameLevelSettings } from "../src/lib/levels/gameLevels";
import type { FloodPuzzleData, PuzzleData, PuzzleType } from "../src/lib/duel/types";
import { floodLegacyAnswers, floodLegacyDeal, floodPlayer, type FloodLegacyDeal } from "./flood-wide-legacy-record";
import { setDealPin } from "../src/lib/duel/dealEra";

setDealPin("floodPreAgreed", true); // Colour Flood floodRev 4 (22 Dec 2026) is flood-agreed-check's

const FULL = process.env.CHECKS_FULL === "1";
const started = performance.now();
const failures: string[] = [];
const fail = (msg: string) => {
  if (failures.length < 40) console.error(`FAIL ${msg}`);
  failures.push(msg);
};
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/* 1. Older stamps unchanged. */
const legacy = JSON.parse(gunzipSync(readFileSync(new URL("./fixtures/flood-wide-legacy.json.gz", import.meta.url))).toString()) as FloodLegacyDeal[];
if (legacy.length !== 64) fail(`legacy fixture: ${legacy.length} deals, expected 64`);
let regraded = 0;
pinFloodPreWide(true);
for (const d of legacy) {
  const again = floodLegacyDeal(d.level, d.seed);
  if (!same(again, d.puzzle)) fail(`legacy ${d.level} seed ${d.seed}: pinned deal differs from the base's`);
  if (isFloodWide(d.puzzle)) fail(`legacy ${d.level} seed ${d.seed}: carries the new stamp`);
}
for (const pinned of [true, false]) {
  pinFloodPreWide(pinned);
  for (const d of legacy) {
    for (const k of d.cases) {
      const g = gradeAnswer(d.puzzle, k.answer, k.msLeft);
      regraded++;
      if (g.score !== k.score || g.isCorrect !== k.isCorrect || JSON.stringify(g.extra ?? null) !== k.extra) {
        fail(`legacy ${d.level} seed ${d.seed} ${k.label} @${k.msLeft}${pinned ? " (pinned)" : ""}: ${g.score}/${g.isCorrect} vs stored ${k.score}/${k.isCorrect}`);
      }
    }
  }
}
pinFloodPreWide(false);
console.log(`legacy: ${legacy.length} deals re-dealt byte for byte under floodPreWide; ${regraded} answers regraded exactly (pinned and live)`);

/* 2. The new deal at every level. */
const LEVELS: FloodWideLevel[] = ["normal", "hard", "expert"];
const legacyBySeed = new Map(legacy.map((d) => [`${d.level}:${d.seed}`, d.puzzle]));
const fullBy = (level: string) => (gameLevelSettings<{ fullByS?: number }>("flood", level as "hard") ?? {}).fullByS;
let dealt = 0;
for (const d of legacy) {
  const live = floodLegacyDeal(d.level, d.seed);
  if (d.level === "easy") {
    // The full-duration input window's stamp (floodDeadlineRev 1) came after the fixture; everything else is the fixture's.
    const { level: dealtLevel, ...rest } = d.puzzle;
    if (!same(live, { ...rest, floodDeadlineRev: 1, level: dealtLevel })) fail(`easy seed ${d.seed}: Easy's deal changed`);
    continue;
  }
  const level = d.level as FloodWideLevel;
  const s = FLOOD_WIDE_LEVELS[level];
  if (!isFloodWide(live) || live.floodWideRev !== FLOOD_WIDE_REV) fail(`${level} seed ${d.seed}: not stamped floodWideRev ${FLOOD_WIDE_REV}`);
  if (floodColsOf(live) !== FLOOD_WIDE_COLS || live.grid.length !== s.cols * s.rows) fail(`${level} seed ${d.seed}: board ${floodColsOf(live)} × ${live.grid.length / floodColsOf(live)}`);
  if (floodColoursOf(live) !== s.colours) fail(`${level} seed ${d.seed}: ${floodColoursOf(live)} colours`);
  if (live.par < s.par[0] || live.par > s.par[1]) fail(`${level} seed ${d.seed}: par ${live.par} outside ${s.par.join("–")}`);
  if (floodMoveLimit(live) !== live.par + s.spare || live.moveSpare !== s.spare) fail(`${level} seed ${d.seed}: limit ${live.moveLimit} for par ${live.par} (+${s.spare})`);
  const blocked = live.grid.filter((v) => v === FLOOD_BLOCKED).length;
  if (blocked !== s.blocked) fail(`${level} seed ${d.seed}: ${blocked} stones`);
  if (level === "normal" ? live.timeLimitMs !== undefined : live.timeLimitMs !== s.timeMs) fail(`${level} seed ${d.seed}: clock ${live.timeLimitMs}`);
  const old = d.puzzle;
  // Today's stamps carried over (only the board, its limit and the new stamp differ).
  for (const key of ["floodRev", "depthRev", "speedPar", "puzzleScoreRev", "level", "levelFullByS"] as const) {
    if ((live as Record<string, unknown>)[key] !== (old as Record<string, unknown>)[key]) fail(`${level} seed ${d.seed}: ${key} ${(live as Record<string, unknown>)[key]} vs ${(old as Record<string, unknown>)[key]}`);
  }
  if (level !== "normal" && live.levelFullByS !== fullBy(level)) fail(`${level} seed ${d.seed}: speed line ${live.levelFullByS}`);
  // The board at today's board's index.
  const oldPool = level === "normal" ? FLOOD_BANK_V3 : FLOOD_LEVEL_BANK[level];
  const i = oldPool.findIndex((p) => p.grid.join(",") === old.grid.join(","));
  const pool = FLOOD_WIDE_BANK[level];
  if (i < 0) fail(`${level} seed ${d.seed}: today's board not found in its bank`);
  else if (pool[i % pool.length]!.grid.join(",") !== live.grid.join(",")) fail(`${level} seed ${d.seed}: not the wide bank's board ${i}`);
  if (!same(floodLegacyDeal(d.level, d.seed), live)) fail(`${level} seed ${d.seed}: the same seed dealt two boards`);
  dealt++;
}
// Every other round of a room deals as before (the layer draws nothing from the room's randomness).
const ROOM: PuzzleType[] = ["sudoku", "flood", "tubes", "flood", "tents", "lightup"];
for (const seed of [11, 12, 13, 14]) {
  const live = withSeededRandom(seed, () => dealRounds(ROOM, { seed } as never));
  pinFloodPreWide(true);
  const before = withSeededRandom(seed, () => dealRounds(ROOM, { seed } as never));
  pinFloodPreWide(false);
  ROOM.forEach((type, r) => {
    if (type === "flood") {
      if (!isFloodWide(live[r])) fail(`room ${seed} round ${r}: flood not wide`);
    } else if (!same(live[r], before[r])) fail(`room ${seed} round ${r}: ${type} dealt differently`);
  });
}
// The intro demo: the bundled one was recorded on today's 14-wide board, so it stops while the wide boards are dealt
// (the intro shows its still); a Normal demo on a wide board plays; pinned, the old demo plays as before.
{
  const { logicDemoPlays } = await import("../src/lib/duel/logicDemoRules");
  // 22 Dec 2026: the bundled demo is on today's board now; the older one is read from its frozen copy.
  const bundled = JSON.parse(readFileSync("scripts/fixtures/logic-demos-before-dec22.json", "utf8")) as { flood?: { puzzle: unknown } };
  const old = bundled.flood?.puzzle as PuzzleData | undefined;
  if (!old || isFloodWide(old)) fail("demo: the bundled demo should be on the older board");
  else {
    if (logicDemoPlays("flood", old)) fail("demo: the older bundled demo still plays on the wide boards");
    pinFloodPreWide(true);
    if (!logicDemoPlays("flood", old)) fail("demo: pinned, the older bundled demo should play");
    pinFloodPreWide(false);
  }
  const wide = withSeededRandom(3, () => generatePuzzle("flood", { bankSeed: 3 })) as unknown as PuzzleData;
  if (!isFloodWide(wide) || !logicDemoPlays("flood", wide)) fail("demo: a Normal demo on a wide board should play");
  if (logicDemoPlays("flood", { ...wide, level: "hard" } as unknown as PuzzleData)) fail("demo: a Hard demo should not play");
}
// The level pictures draw the wide boards (and today's while pinned).
{
  const { LEVER_NUMBERS } = await import("../src/lib/levels/pictures/pattern-logic");
  for (const level of LEVELS) {
    const n = LEVER_NUMBERS.flood!(level) as { cols?: number; rows?: number };
    const s = FLOOD_WIDE_LEVELS[level];
    if (n.cols !== s.cols || n.rows !== s.rows) fail(`picture ${level}: ${n.cols} × ${n.rows}, dealt ${s.cols} × ${s.rows}`);
  }
  pinFloodPreWide(true);
  const pinnedHard = LEVER_NUMBERS.flood!("hard") as { cols?: number };
  if (pinnedHard.cols === FLOOD_WIDE_COLS) fail("picture hard: pinned, should draw today's board");
  pinFloodPreWide(false);
}
console.log(`new deal: ${dealt} Normal / Hard / Expert deals on floodWideRev ${FLOOD_WIDE_REV} from their banks at today's index; Easy unchanged; rooms' other rounds unchanged`);

/* 3. The banks. */
let proved = 0;
let cycleRuns = 0;
for (const level of LEVELS) {
  const s = FLOOD_WIDE_LEVELS[level];
  const pool = FLOOD_WIDE_BANK[level];
  const wantSize = level === "normal" ? FLOOD_BANK_V3.length : FLOOD_LEVEL_BANK[level].length;
  if (pool.length !== wantSize) fail(`${level} bank: ${pool.length} boards, expected ${wantSize}`);
  if (new Set(pool.map((p) => p.grid.join(","))).size !== pool.length) fail(`${level} bank: duplicate boards`);
  const pars = new Map<number, number>();
  let closest = Infinity;
  for (const [b, p] of pool.entries()) {
    const tag = `${level} board ${b}`;
    if (p.cols !== s.cols || p.grid.length !== s.cols * s.rows || p.colours !== s.colours) fail(`${tag}: shape ${p.cols} × ${p.grid.length / (p.cols ?? 1)}, ${p.colours} colours`);
    for (let c = 0; c < s.colours; c++) if (!p.grid.includes(c)) fail(`${tag}: colour ${c} missing`);
    if (p.grid.some((v) => v !== FLOOD_BLOCKED && (v < 0 || v >= s.colours))) fail(`${tag}: a square outside the colours`);
    if (p.grid.filter((v) => v === FLOOD_BLOCKED).length !== s.blocked) fail(`${tag}: stone count`);
    if (p.grid[0] === FLOOD_BLOCKED) fail(`${tag}: a stone in the corner`);
    if (p.par < s.par[0] || p.par > s.par[1]) fail(`${tag}: par ${p.par}`);
    pars.set(p.par, (pars.get(p.par) ?? 0) + 1);
    const route = replayFlood(p.grid, p.solution ?? [], s.cols, null, s.colours);
    if (!route.solved || route.moves !== p.par) fail(`${tag}: the stored route does not flood it in par`);
    // Stones never cut a square off: the route floods every open square.
    if (route.solved && route.region !== floodPlayable(p.grid)) fail(`${tag}: flooded ${route.region} of ${floodPlayable(p.grid)}`);
    if (level !== "expert" || FULL || b % 8 === 0) {
      const min = floodLevelMinimum(p.grid, s.cols, p.par);
      if (!min || min.par !== p.par) fail(`${tag}: par ${p.par} not proved exact (${min?.par ?? "none"})`);
      if (min && p.par > 1 && floodLevelMinimum(p.grid, s.cols, p.par - 1)) fail(`${tag}: floods in fewer than par`);
      proved++;
    }
    const best = floodWideCycleBest(p.grid, s.cols, s.colours, p.par + 12);
    if (best !== null && best <= p.par + FLOOD_WIDE_CYCLE_SPARE) fail(`${tag}: a blind cycle floods it in ${best} (par ${p.par})`);
    if (best !== null) closest = Math.min(closest, best - p.par);
    // The fast simulator against replayFlood, on a few orders.
    const orders = floodCycleOrders(s.colours);
    for (const order of [orders[b % orders.length]!, orders[(b * 13 + 5) % orders.length]!]) {
      const limit = p.par + s.spare;
      let g = p.grid;
      const taps: number[] = [];
      for (let k = 0; taps.length < limit && !floodSolved(g) && k < 400; k++) {
        const c = order[k % order.length]!;
        if (c === g[0]) continue;
        g = floodApply(g, c, s.cols, s.colours);
        taps.push(c);
      }
      const want = floodSolved(g) ? taps.length : null;
      if (floodWideCycleTaps(p.grid, s.cols, order, limit) !== want) fail(`${tag}: the cycle simulator disagrees on ${order.join("")}`);
      cycleRuns++;
    }
  }
  console.log(
    `${level} bank: ${pool.length} boards ${s.cols} × ${s.rows}, ${s.colours} colours${s.blocked ? `, ${s.blocked} stones` : ""}; par ${[...pars].sort((a, b) => a[0] - b[0]).map(([k, v]) => `${k}×${v}`).join(" ")}; ` +
      `no blind cycle within par + ${FLOOD_WIDE_CYCLE_SPARE} (closest par + ${closest === Infinity ? "none" : closest})`,
  );
}
console.log(`banks: ${proved} pars re-proved exact${FULL ? "" : " (Expert sampled; CHECKS_FULL=1 for all)"}; ${cycleRuns} simulator runs agree with replayFlood`);

/* 4. Grading on the new stamp, and 5. bands. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 0x1_0000_0000;
  };
}
function lookahead(p: FloodPuzzleData): number[] {
  const cols = floodColsOf(p);
  const colours = floodColoursOf(p);
  let g = [...p.grid];
  const out: number[] = [];
  const size = (x: number[]) => regionCells(x, cols).length;
  while (!floodSolved(g) && out.length < 60) {
    let best = -1;
    let pick = -1;
    for (let a = 0; a < colours; a++) {
      if (a === g[0]) continue;
      const ga = floodApply(g, a, cols, colours);
      if (floodSolved(ga)) { pick = a; break; }
      let follow = size(ga);
      for (let c = 0; c < colours; c++) if (c !== a) follow = Math.max(follow, size(floodApply(ga, c, cols, colours)));
      const score = follow * 1000 + size(ga);
      if (score > best) { best = score; pick = a; }
    }
    g = floodApply(g, pick, cols, colours);
    out.push(pick);
  }
  return out;
}
const median = (a: number[]) => {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? s[Math.floor(s.length / 2)]! : 0;
};
const PLAYERS = ["random taps", "random sensible", "greedy", "look-ahead", "par route"] as const;
/** Each player's pace: seconds to think per move (a human pace; the planner reads the board slowest at first). */
const PACE_S: Record<(typeof PLAYERS)[number], number> = { "random taps": 0.6, "random sensible": 1.2, greedy: 1.6, "look-ahead": 2.2, "par route": 2.6 };
const bands: string[] = [];
let planned = 0;
const BEFORE = process.argv.includes("--bands-before");
if (BEFORE) pinFloodPreWide(true);
for (const level of LEVELS) {
  const scores: Record<string, number[]> = Object.fromEntries(PLAYERS.map((p) => [p, []]));
  const finishes: Record<string, number> = Object.fromEntries(PLAYERS.map((p) => [p, 0]));
  const seeds = Array.from({ length: 40 }, (_, i) => 9000 + i);
  for (const seed of seeds) {
    const p = withSeededRandom(seed, () => generatePuzzle("flood", level === "normal" ? { bankSeed: seed } : { level, bankSeed: seed })) as FloodPuzzleData;
    const clock = p.timeLimitMs ?? 60_000;
    const r = rng(seed);
    const colours = floodColoursOf(p);
    const answers: Record<(typeof PLAYERS)[number], number[]> = {
      "random taps": Array.from({ length: 60 }, () => Math.floor(r() * colours)),
      "random sensible": floodPlayer(p, "random", seed),
      greedy: floodPlayer(p, "greedy"),
      "look-ahead": lookahead(p),
      "par route": p.solution ?? [],
    };
    const graded: Record<string, number> = {};
    for (const who of PLAYERS) {
      const moves = answers[who];
      const counted = Math.min(replayFlood(p.grid, moves, floodColsOf(p), floodMoveLimit(p), colours).moves, floodMoveLimit(p) ?? 99);
      const left = Math.max(0, clock - counted * PACE_S[who] * 1000);
      const g = gradeAnswer(p as PuzzleData, encodeFloodMoves(moves), left);
      graded[who] = g.score;
      scores[who]!.push(g.score);
      if (g.isCorrect) finishes[who]!++;
    }
    // The planner beats every other player at the same time left, and every blind cycle.
    const route = p.solution ?? [];
    const at = 20_000;
    const plan = gradeAnswer(p as PuzzleData, encodeFloodMoves(route), at);
    if (BEFORE) continue;
    if (!plan.isCorrect || plan.score < 150) fail(`${level} seed ${seed}: the par route scored ${plan.score}`);
    for (const who of ["random taps", "random sensible", "greedy"] as const) {
      const g = gradeAnswer(p as PuzzleData, encodeFloodMoves(answers[who]), at);
      // A player who happens to flood it in par is a planner too (allowed to tie).
      if (g.score >= plan.score && replayFlood(p.grid, answers[who], floodColsOf(p), null, colours).moves !== p.par) {
        fail(`${level} seed ${seed}: ${who} (${g.score}) beat or matched the planner (${plan.score})`);
      }
    }
    for (let start = 0; start < colours; start++) {
      const order = Array.from({ length: colours }, (_, k) => (start + k) % colours);
      const taps = Array.from({ length: 80 }, (_, k) => order[k % colours]!);
      const g = gradeAnswer(p as PuzzleData, encodeFloodMoves(taps), at);
      if (g.score >= plan.score) fail(`${level} seed ${seed}: cycling ${order.join("")} (${g.score}) matched the planner`);
    }
    // Taps past the limit are ignored: the par route with the limit's worth of extra taps in front is no finish.
    const limit = floodMoveLimit(p)!;
    const wasted = Array.from({ length: limit }, (_, k) => (p.grid[0]! + 1 + (k % (colours - 1))) % colours);
    const over = replayFlood(p.grid, [...wasted, ...route], floodColsOf(p), limit, colours);
    if (over.moves > limit) fail(`${level} seed ${seed}: ${over.moves} moves counted past the limit ${limit}`);
    planned++;
  }
  bands.push(
    `  ${level.padEnd(7)} ` + PLAYERS.map((who) => `${who} ${median(scores[who]!)} (${finishes[who]}/${seeds.length} flooded)`).join(" · "),
  );
}
if (BEFORE) pinFloodPreWide(false);
console.log(`grading: ${planned} deals, the par route a finish of 150+ and above every random, greedy and cycling answer`);
console.log(`bands${BEFORE ? " BEFORE (today's boards)" : ""}, median score (finishes), weak → flawless:`);
for (const line of bands) console.log(line);

const secs = ((performance.now() - started) / 1000).toFixed(1);
if (failures.length) {
  console.log(`flood-wide-check: FAIL (${failures.length} failures, ${secs} s)`);
  process.exit(1);
}
console.log(`flood-wide-check: PASS (${secs} s)`);
