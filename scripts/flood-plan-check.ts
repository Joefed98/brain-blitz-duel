/**
 * flood-plan-check (Colour Flood, floodRev 5, 2 Jan 2027): looking ahead beats greed. Before it, "always the pot that takes the
 * most" scored as well as a good player on every level (docs/ranked-review-jan2).
 *
 *  1. Every banked board: the level's size, colours and stones, both corners apart, and a stored route that floods it in par; a
 *     search finds nothing shorter (a sample of Hard and Expert, all with CHECKS_FULL=1).
 *  2. Every banked board: the greedy rule needs at least the level's moves over par (3 on Easy, 4, 5 and 6 above), and a look three
 *     paints ahead at most 2.
 *  3. Dealt, by seed: floodRev 5, the level's clock and spare moves, and the par route at the full-speed second is 200 (150 +
 *     speed 15 + moves 35); each move over par costs 12; past the spare the board ends unfinished.
 *  4. The one-rule player on room deals, a tap every 0.7 or 1.5 s, or by eye (gains misjudged by up to 40 in 100) every 2.5 s:
 *     on every level it averages at least GAP points less than the good player, who looks ahead and is slower.
 *  5. Older rounds: with the level pace pinned off rooms deal floodRev 4 and its scoring.
 *
 *   bun scripts/flood-plan-check.ts [--level=hard]
 */
import { FLOOD_AGREED, FLOOD_PLAN, FLOOD_REV_PLAN, floodFrontsPlayed, floodRulesOf } from "../src/lib/duel/agreed/flood";
import { FLOOD_PLAN_BANK } from "../src/lib/duel/agreed/floodPlanBank.data";
import { floodLooker } from "../src/lib/duel/agreed/floodBuild.server";
import { floodFrontStart, floodTouching, replayFloodFronts } from "../src/lib/duel/agreed/floodFronts";
import { solveFloodFronts } from "../src/lib/duel/agreed/floodFrontsSolve.server";
import { FLOOD_BLOCKED, encodeFloodMoves } from "../src/lib/duel/flood";
import { LEVEL_PACE } from "../src/lib/duel/levelPace.data";
import type { FloodPuzzleData } from "../src/lib/duel/types";
import { PERSON_SKILL } from "./difficulty/people";
import { FULL, LEVELS, deal, dealBasics, done, grade, ok, partsOf, roomSeeds, timed } from "./logic-agreed-b-kit";
import { hashText, makeRng, type Rng, type Step } from "./puzzle-fairness/kit";
import { KITS } from "./puzzle-fairness/kits";
import { asPhoneSends, gradeSteps } from "./standard-lib";

/** How far below the good player the one-rule player must average, in points. */
const GAP = { easy: 12, normal: 50, hard: 40, expert: 30 } as const;
const SIZE = { easy: 200, normal: 200, hard: 120, expert: 120 } as const;

/** The review's one-rule player: always the pot that takes the most squares, a tap every `ms`. */
export function floodRulePlay(p: FloodPuzzleData, ms: number, blur: number, rng: Rng, stopAt = Infinity): Step[] {
  const moves: number[] = [];
  const steps: Step[] = [];
  const colours = [0, 1, 2, 3, 4, 5, 10, 11, 12, 13, 14, 15];
  for (let t = ms; t < p.timeLimitMs! && moves.length < stopAt; t += ms) {
    const held = floodFrontsPlayed(p, moves).held;
    let best = -1;
    let top = -1;
    for (const m of colours) {
      const r = floodFrontsPlayed(p, [...moves, m]);
      if (r.moves <= moves.length) continue;
      const v = (r.solved ? 1e6 : 0) + (r.board.joined ? 500 : 0) + r.held + (blur ? (r.held - held) * (rng.next() * 2 - 1) * blur : 0);
      if (v > top) [top, best] = [v, m];
    }
    if (best < 0) break;
    moves.push(best);
    steps.push({ atMs: t, answer: encodeFloodMoves(moves) });
    if (top >= 1e6) break;
  }
  return asPhoneSends(p, steps);
}

if (import.meta.main) {
  const only = process.argv.find((a) => a.startsWith("--level="))?.slice(8);
  for (const level of LEVELS.filter((l) => !only || l === only)) {
    const L = FLOOD_AGREED.levels[level];
    const rules = { lock: L.lock, match: L.match };
    const cols = FLOOD_AGREED.cols;
    const bank = FLOOD_PLAN_BANK[level];
    const pace = LEVEL_PACE.flood![level];
    ok(bank.length === SIZE[level] && new Set(bank.map((b) => b.split("|")[0])).size === bank.length, `${level}: ${SIZE[level]} boards, none twice (${bank.length})`);
    const step = FULL ? 1 : level === "expert" ? 40 : level === "hard" ? 10 : 2;
    let searched = 0;
    for (const [i, text] of bank.entries()) {
      const [cells = "", line = ""] = text.split("|");
      const grid = [...cells].map((c) => (c === "#" ? FLOOD_BLOCKED : Number(c)));
      const route = line.split(",").map(Number);
      const par = route.length;
      const at = `${level} board ${i}`;
      const start = floodFrontStart(grid, cols);
      ok(grid.length === cols * L.rows && new Set(grid.filter((v) => v !== FLOOD_BLOCKED)).size === L.colours && grid.filter((v) => v === FLOOD_BLOCKED).length === L.stones && par >= L.par[0] && par <= L.par[1], `${at}: size, colours, stones and par`);
      ok(!start.joined && !floodTouching(start, cols), `${at}: the corners start apart`);
      const own = replayFloodFronts(grid, cols, rules, route, null);
      ok(own.solved && own.moves === par, `${at}: its route floods it in par`);
      if (i % step === 0) {
        searched++;
        const below = solveFloodFronts(grid, cols, L.colours, rules, par - 1, 600_000);
        ok(below.kind === "none", `${at}: no route is shorter than par ${par} (${below.kind})`);
      }
      ok(floodLooker(grid, cols, L.colours, rules, 1, par + FLOOD_PLAN.greedy[level]) >= par + FLOOD_PLAN.greedy[level], `${at}: the greedy rule takes ${FLOOD_PLAN.greedy[level]} or more over par`);
      ok(floodLooker(grid, cols, L.colours, rules, 3, par + FLOOD_PLAN.look) <= par + FLOOD_PLAN.look, `${at}: a look three paints ahead takes at most ${FLOOD_PLAN.look} over par`);
    }

    const seeds = roomSeeds(FULL ? 200 : 60);
    dealBasics("flood", level, seeds[0]!, ["solution"]);
    const sum = { good: 0, "a tap every 0.7 s": 0, "a tap every 1.5 s": 0, "by eye, every 2.5 s": 0 };
    for (const seed of seeds) {
      const p = deal<FloodPuzzleData>("flood", level, seed, true);
      const at = `${level} seed ${seed}`;
      const spare = FLOOD_PLAN.spare[level];
      ok(p.floodRev === FLOOD_REV_PLAN && p.timeLimitMs === pace.timeS * 1000 && p.levelFullByS === pace.fullByS && p.moveLimit === p.par + spare, `${at}: floodRev 5, ${pace.timeS} s, par + ${spare} moves`);
      const route = p.solution!;
      const play = (moves: readonly number[], endMs: number) => {
        const run = timed(moves.map((_, k) => encodeFloodMoves(moves.slice(0, k + 1))), Math.floor(endMs / moves.length));
        return grade(p, run.answer, p.timeLimitMs! - run.endMs, p.timeLimitMs! - run.endMs);
      };
      const best = play(route, pace.fullByS * 1000);
      ok(best.isCorrect && best.score === 200 && partsOf(best).speed === FLOOD_PLAN.speed && partsOf(best).efficiency === FLOOD_PLAN.par, `${at}: the par route by ${pace.fullByS} s is 200 (got ${best.score})`);
      // Paints wasted on purpose (each held by the board's rules), then the board finished by looking ahead.
      const rulesOf = floodRulesOf(p);
      const over = floodLooker(p.grid, p.cols!, L.colours, rulesOf, 3, p.par + spare + 1) - p.par;
      ok(over <= spare, `${at}: dealt with its colours renamed, looking three paints ahead still gets home inside its moves (${over} over)`);
      const good = gradeSteps(p, asPhoneSends(p, KITS.flood!.play(p, makeRng(hashText(`flood-plan:${level}:${seed}`)), PERSON_SKILL.good, p.timeLimitMs!).steps));
      sum.good += good.score / seeds.length;
      const rule = (ms: number, blur: number) => gradeSteps(p, floodRulePlay(p, ms, blur, makeRng(seed))).score / seeds.length;
      sum["a tap every 0.7 s"] += rule(700, 0);
      sum["a tap every 1.5 s"] += rule(1_500, 0);
      sum["by eye, every 2.5 s"] += rule(2_500, 0.4);
    }
    const before = deal<FloodPuzzleData>("flood", level, seeds[0]!);
    ok(before.floodRev === 4 && before.timeLimitMs === L.timeLimitMs, `${level}: before the level pace rooms deal floodRev 4`);
    for (const [who, score] of Object.entries(sum)) if (who !== "good") ok(score <= sum.good - GAP[level], `${level}: taking the most, ${who}, averages ${Math.round(score)}, at least ${GAP[level]} below the good player's ${Math.round(sum.good)}`);
    console.log(`  ${level}: ${bank.length} boards (${searched} searched again); good player ${Math.round(sum.good)}, always the biggest: ${Object.entries(sum).slice(1).map(([k, v]) => `${Math.round(v)} ${k}`).join(", ")}`);
  }
  done("flood-plan");
}
