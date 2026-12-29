/**
 * flood-agreed-check (Colour Flood, floodRev 4, 22 Dec 2026; docs/gameplay/games/flood.md, the version to test):
 *  1. Every banked board: the level's size, colours, stones and lock; both corners apart at the start; its par is the
 *     exact fewest moves with both fronts, the lock and the join in the search (searched again from the dealt board).
 *  2. Every banked board, dealt: its par route is 200 through the server; the moves bonus falls to 0 at par + 6, and the
 *     last allowed move can finish the board.
 *  3. Colours: the held and the locked colour spend no move; through Hard touching joins in the colour just chosen; on
 *     Expert touching opens the other front's colour for the joining move only, at every edge the fronts can meet on.
 *  4. Taking the most each time misses par, and from Normal no round of colours repeated blindly comes within par + 2.
 *  5. Unfinished: 120 × share × useful moves + up to 10 for how early; no move, no points. Others see squares covered.
 *
 *   bun scripts/flood-agreed-check.ts [--part=k/n]
 */
import { FLOOD_AGREED, floodRulesOf } from "../src/lib/duel/agreed/flood";
import { FLOOD_BANK } from "../src/lib/duel/agreed/floodBank.data";
import { floodCycleWins, floodGreedy } from "../src/lib/duel/agreed/floodBuild.server";
import { floodContact, floodFrontStart, floodHeld, floodMoveOf, floodPaint, floodRefusal, floodTouching, replayFloodFronts, type FloodFront, type FloodFrontBoard } from "../src/lib/duel/agreed/floodFronts";
import { solveFloodFronts } from "../src/lib/duel/agreed/floodFrontsSolve.server";
import { FLOOD_BLOCKED } from "../src/lib/duel/flood";
import { solutionProgress } from "../src/lib/duel/progressFigures";
import { seededRng } from "../src/lib/duel/seededRng";
import type { FloodPuzzleData } from "../src/lib/duel/types";
import { LEVELS, deal, dealBasics, done, grade, ok, partsOf, roomSeeds, timed } from "./logic-agreed-b-kit";

const [part = 1, parts = 1] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number);
const FRONTS: readonly FloodFront[] = [0, 1];
const text = (moves: readonly number[]) => moves.join(",");
const taken = (b: FloodFrontBoard) => b.owner.reduce((n, o) => n + (o ? 1 : 0), 0);
let contactEdges = 0;

for (const level of LEVELS) {
  const L = FLOOD_AGREED.levels[level];
  const seen = new Map<string, FloodPuzzleData>();
  let tried = 0;
  for (const seed of roomSeeds(8000)) {
    if (seen.size >= FLOOD_BANK[level].length) break;
    tried++;
    const p = deal<FloodPuzzleData>("flood", level, seed);
    // One key for both ways up and every naming of the colours.
    const named = (g: readonly number[]) => { const ids = new Map<number, number>(); return g.map((v) => ids.get(v) ?? (ids.set(v, ids.size), ids.size - 1)).join(); };
    const key = [named(p.grid), named([...p.grid].reverse())].sort()[0]!;
    if (!seen.has(key)) seen.set(key, p);
    if (tried === 1) dealBasics("flood", level, seed, ["solution"]);
  }
  ok(seen.size === FLOOD_BANK[level].length, `${level}: ${seen.size} of ${FLOOD_BANK[level].length} banked boards dealt in ${tried} rooms`);
  let top = 0;
  let n = 0;
  let lucky = 0;
  const pars: number[] = [];
  for (const [i, p] of [...seen.values()].entries()) {
    if (i % parts !== part - 1) continue;
    n++;
    const at = `${level} board ${i}`;
    const cols = p.cols!;
    const rules = floodRulesOf(p);
    const { par } = p;
    pars.push(par);
    // 1. The board.
    ok(p.floodRev === 4 && cols === 10 && p.grid.length === 10 * L.rows && new Set(p.grid.filter((v) => v !== FLOOD_BLOCKED)).size === L.colours && p.grid.filter((v) => v === FLOOD_BLOCKED).length === L.stones, `${at}: size, colours and stones`);
    ok(rules.lock === L.lock && rules.match === L.match && p.moveLimit === par + FLOOD_AGREED.spare && p.timeLimitMs === L.timeLimitMs && p.levelFullByS === L.fullByS, `${at}: lock, join, moves and clock`);
    const start = floodFrontStart(p.grid, cols);
    ok(!start.joined && !floodTouching(start, cols) && floodHeld(start, 0) !== floodHeld(start, 1), `${at}: the corners start apart, on two colours`);
    const route = p.solution!;
    const own = replayFloodFronts(p.grid, cols, rules, route, null);
    ok(own.solved && own.moves === par && route.length === par, `${at}: its route floods it in par`);
    const below = solveFloodFronts(p.grid, cols, L.colours, rules, par - 1, 600_000);
    ok(below.kind === "none", `${at}: no route is shorter than par ${par} (${below.kind})`);
    // 4. Blind play.
    if (floodGreedy(p.grid, cols, L.colours, rules, par) <= par) lucky++;
    if (level !== "easy" && (level === "normal" || i % 4 === 0)) ok(!floodCycleWins(p.grid, cols, L.colours, rules, par + FLOOD_AGREED.cycleSpare), `${at}: no blind round of colours comes near par`);
    // 2. 200.
    const play = (moves: readonly number[], left = 50_000) => grade(p, timed(moves.map((_, k) => text(moves.slice(0, k + 1))), 100).answer, left, left);
    const g = play(route);
    if (g.score === 200 && g.isCorrect) top++;
    else ok(false, `${at}: par in time is 200 (got ${g.score})`);
    // Wasted repaints of the top-left front before the route, back to its own colour.
    const mine = floodHeld(start, 0);
    const idle = Array.from({ length: L.colours }, (_, c) => c).find((c) => c !== mine && c !== floodHeld(start, 1) && taken(floodPaint(start, cols, rules, 0, c)) === taken(start));
    if (idle !== undefined)
      for (const k of [1, 2, 3]) {
        const w = play([...Array.from({ length: k }, () => [idle, mine]).flat(), ...route]);
        ok(w.isCorrect && partsOf(w).efficiency === Math.round(FLOOD_AGREED.par * (1 - (2 * k) / FLOOD_AGREED.spare)), `${at}: ${2 * k} moves over par earns ${partsOf(w).efficiency}`);
      }
    // 3. Colours: a held colour, a locked one and a front that is gone spend nothing.
    const refused = [floodMoveOf(0, mine), floodMoveOf(1, floodHeld(start, 1)), ...(L.lock ? [floodMoveOf(0, floodHeld(start, 1)), floodMoveOf(1, mine)] : [])];
    ok(replayFloodFronts(p.grid, cols, rules, refused, null).moves === 0, `${at}: a refused colour spends no move`);
    ok(play([...refused, ...route]).score === 200, `${at}: refused taps never cost anything`);
    if (!L.lock) ok(floodRefusal(start, cols, rules, 0, floodHeld(start, 1)) === null, `${at}: nothing is locked on Easy`);
    // Random play: what touching does, wherever the fronts meet.
    const rng = seededRng(i * 31 + 7);
    for (let game = 0; game < 6; game++) {
      let b = start;
      for (let step = 0; step < 40 && !b.joined; step++) {
        const legal = FRONTS.flatMap((front) => Array.from({ length: L.colours }, (_, c) => ({ front, c })).filter(({ c }) => !floodRefusal(b, cols, rules, front, c)));
        if (floodTouching(b, cols)) {
          ok(L.match, `${at}: only a matching join lets the fronts touch unjoined`);
          contactEdges += floodContact(b, cols).length;
          for (const front of FRONTS) {
            const other = floodHeld(b, front === 0 ? 1 : 0);
            ok(floodRefusal(b, cols, rules, front, other) === null, `${at}: touching opens the other front's colour`);
            const j = floodPaint(b, cols, rules, front, other);
            ok(j.joined && floodHeld(j, 0) === other && j.owner.every((o, c) => o === 1 || (o === 0 && !b.owner[c])), `${at}: picking it joins them in that colour`);
          }
        } else if (L.match) ok(FRONTS.every((f) => floodRefusal(b, cols, rules, f, floodHeld(b, f === 0 ? 1 : 0)) === "locked"), `${at}: apart, the other front's colour stays locked`);
        const plain = legal.filter(({ front, c }) => c !== floodHeld(b, front === 0 ? 1 : 0));
        const { front, c } = rng.pick(plain.length ? plain : legal);
        const next = floodPaint(b, cols, rules, front, c);
        if (!L.match) ok(next.joined || !floodTouching(next, cols), `${at}: touching fronts are joined`);
        if (next.joined) ok(floodHeld(next, 0) === c && next.owner.every((o, k) => o === 1 || p.grid[k] === FLOOD_BLOCKED || next.grid[k] !== c || ![k - 1, k + 1, k - cols, k + cols].some((q) => q >= 0 && q < p.grid.length && (Math.abs(q - k) !== 1 || Math.floor(q / cols) === Math.floor(k / cols)) && next.owner[q] === 1)), `${at}: the join takes the colour just chosen and everything of it that touches`);
        b = next;
      }
    }
    // 5. Unfinished.
    const none = grade(p, "", 0);
    ok(none.score === 0 && !none.isCorrect, `${at}: no move, no points`);
    for (const k of [1, par >> 1, par - 1]) {
      const r = replayFloodFronts(p.grid, cols, rules, route.slice(0, k), null);
      const share = (r.held - r.first) / (r.playable - r.first);
      const u = grade(p, text(route.slice(0, k)), 0);
      ok(!u.isCorrect && Math.abs(u.score - (120 * share * r.useful) / k) <= 1, `${at}: ${k} moves of par score ${u.score}`);
      const quick = grade(p, timed(route.slice(0, k).map((_, j) => text(route.slice(0, j + 1))), 100).answer, 0);
      const slow = grade(p, timed(route.slice(0, k).map((_, j) => text(route.slice(0, j + 1))), 100, L.timeLimitMs - 100 * k - 500).answer, 0);
      ok(quick.score >= slow.score && quick.score - u.score <= 10 && quick.score <= 130, `${at}: early squares add up to 10 (${slow.score} to ${quick.score})`);
      ok(solutionProgress(p, text(route.slice(0, k)))?.text === `${r.held}/${r.playable} squares covered`, `${at}: others see squares covered`);
    }
  }
  // The banked board always beats it; dealt with its colours relabelled, a tie can now and then fall the right way.
  ok(lucky <= Math.max(2, n * 0.05), `${level}: taking the most each time reaches par on ${lucky} of ${n} boards`);
  if (lucky) console.log(`  ${level}: taking the most each time reaches par on ${lucky} of ${n} boards, by a lucky tie`);
  ok(top === n, `${level}: ${top}/${n} boards reach 200`);
  pars.sort((a, b) => a - b);
  console.log(`  ${level}: ${top}/${n} boards reach 200; par ${pars[0]}–${pars.at(-1)} (middle ${pars[pars.length >> 1]})`);
}
console.log(`  Expert's join tried at ${contactEdges} squares along shared edges`);
done(`flood-agreed${parts > 1 ? `@${part}/${parts}` : ""}`);
