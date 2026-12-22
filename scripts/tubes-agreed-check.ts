/**
 * tubes-agreed-check (Polypotions, tubesRev 4, 22 Dec 2026; docs/gameplay/games/tubes.md):
 *  1. Every banked rack: the level's flasks, colours, layers and vial, nothing hidden; its par is the exact fewest pours
 *     with the vial in the search (searched again from the dealt rack); it cannot be sorted in its pours without the vial.
 *  2. Saving the vial matters: on Hard and Expert every way of opening with it costs over par; on Normal some way does.
 *  3. Every banked rack, dealt: its par route is 200 through the server; par + 6 pours still finishes, with no pours
 *     bonus; the last allowed pour can finish it.
 *  4. The vial: a refused pour spends nothing, emptying it gives no use back, Undo and Reset give back liquid, use and
 *     count, at the limit too; a transfer of several layers is one pour; Expert's spare takes only its colour.
 *  5. Unfinished: 130 × (half full flasks, half unlike layers parted), never below 0. Others see corked flasks only.
 *
 *   bun scripts/tubes-agreed-check.ts [--part=k/n]
 */
import { POTIONS_AGREED, vialRulesOf } from "../src/lib/duel/agreed/potions";
import { POTIONS_BANK } from "../src/lib/duel/agreed/potionsBank.data";
import { replayVials, unlikeBoundaries, vialPourAmount } from "../src/lib/duel/agreed/vials";
import { vialOpenings } from "../src/lib/duel/agreed/vialsBuild.server";
import { solveVials } from "../src/lib/duel/agreed/vialsSolve.server";
import { solutionProgress } from "../src/lib/duel/progressFigures";
import { decodeTubeMoves, encodeTubeLog, sortedTubeCount, type TubeToken } from "../src/lib/duel/tubes";
import type { TubesPuzzleData } from "../src/lib/duel/types";
import { LEVELS, deal, dealBasics, done, grade, ok, partsOf, roomSeeds, timed } from "./logic-agreed-b-kit";

const [part = 1, parts = 1] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number);
const BUDGET = 400_000;

/** One key for every relabelling: colours by where they lie, whatever their names. */
const keyOf = (tubes: readonly number[][]) => tubes.map((t) => t.map((c, i) => `${i}${t.lastIndexOf(c)}${tubes.filter((u) => u.includes(c)).length}${tubes.reduce((n, u) => n + u.reduce((m, v, k) => (v === c ? m + k * k : m), 0), 0)}`).join("-")).sort().join("|");

for (const level of LEVELS) {
  const L = POTIONS_AGREED.levels[level];
  const seen = new Map<string, TubesPuzzleData>();
  let tried = 0;
  for (const seed of roomSeeds(6000)) {
    if (seen.size >= POTIONS_BANK[level].length || tried > POTIONS_BANK[level].length * 20) break;
    tried++;
    const p = deal<TubesPuzzleData>("tubes", level, seed);
    const key = keyOf(p.tubes);
    if (!seen.has(key)) seen.set(key, p);
    if (tried === 1) dealBasics("tubes", level, seed, ["solution", "minMoves"]);
  }
  // Two racks may share a key, so the count is of the bank's own keys.
  const keys = new Set(POTIONS_BANK[level].map((e) => keyOf(e.split("|")[0]!.split(".").map((t) => [...t].map(Number))))).size;
  ok(seen.size === keys && keys >= POTIONS_BANK[level].length - 2, `${level}: ${seen.size} of ${keys} banked racks dealt in ${tried} rooms`);
  let top = 0;
  let n = 0;
  let wasted = 0;
  let outs = 0;
  const pars: number[] = [];
  const vialAt: number[] = [];
  for (const [i, p] of [...seen.values()].entries()) {
    if (i % parts !== part - 1) continue;
    n++;
    const at = `${level} rack ${i}`;
    const rules = vialRulesOf(p)!;
    const par = p.par!;
    pars.push(par);
    // 1. The rack.
    ok(p.tubesRev === 4 && p.tubes.length === L.flasks && new Set(p.tubes.flat()).size === L.colours && p.tubes.flat().length === L.colours * L.capacity, `${at}: flasks, colours and layers`);
    ok(!p.hidden && p.timeLimitMs === L.timeLimitMs && L.timeLimitMs <= 120_000 && p.levelFullByS === L.fullByS && p.pourLimit === par + POTIONS_AGREED.spare, `${at}: nothing hidden; its clock and pours`);
    ok(rules.vial.uses === L.uses && !p.tubes[rules.vial.flask]!.length && Boolean(rules.only) === L.only && (!rules.only || (!p.tubes[rules.only.flask]!.length && rules.only.flask !== rules.vial.flask)), `${at}: the vial${L.only ? " and the one-colour spare" : ""}`);
    const route = decodeTubeMoves(p.solution!, p.tubes.length);
    const own = replayVials(p.tubes, rules, route, null);
    ok(own.solved && own.moves === par && route.length === par, `${at}: its route sorts it in par`);
    const below = solveVials(p.tubes, rules, par - 1, BUDGET);
    ok(below.kind === "none", `${at}: no route is shorter than par ${par} (${below.kind})`);
    ok(solveVials(p.tubes, rules, par + POTIONS_AGREED.spare, BUDGET, 0).kind === "none", `${at}: not sorted in ${par + POTIONS_AGREED.spare} pours without the vial`);
    // 2. Saving it.
    const first = route.findIndex((m) => m.to === rules.vial.flask);
    vialAt.push(first / par);
    ok(first >= 0, `${at}: par uses the vial`);
    if (L.saving !== "none") {
      const costs = vialOpenings(p.tubes, rules, par).map((c) => c ?? NaN);
      ok(L.saving === "all" ? costs.every((c) => c > par) && first >= par / 4 : costs.some((c) => c > par), `${at}: opening with the vial costs more than saving it (${costs.join(", ")}; par ${par})`);
    }
    // 3. 200.
    const drafts = (log: readonly TubeToken[]) => log.map((_, k) => encodeTubeLog(log.slice(0, k + 1)));
    const play = (log: readonly TubeToken[], left = 80_000) => grade(p, timed(drafts(log), 100).answer, left, left);
    const g = play(route);
    if (g.score === 200 && g.isCorrect) top++;
    else ok(false, `${at}: par in time is 200 (got ${g.score})`);
    // Pours wasted there and back between two flasks: the bonus falls evenly, and the last allowed pour still finishes.
    const free = p.tubes.flatMap((_, from) => p.tubes.flatMap((_t, to) => (from !== to && to !== rules.vial.flask ? [[{ from, to }, { from: to, to: from }]] : [])))
      .find((pair) => { const r = replayVials(p.tubes, rules, pair, null); return r.moves === 2 && JSON.stringify(r.tubes) === JSON.stringify(p.tubes); });
    if (free) {
      wasted++;
      for (const k of [1, 2, 3]) {
        const g2 = play([...Array.from({ length: k }, () => free).flat(), ...route]);
        ok(g2.isCorrect && partsOf(g2).efficiency === Math.round(POTIONS_AGREED.pours * (1 - (2 * k) / POTIONS_AGREED.spare)), `${at}: ${2 * k} pours over par earns ${partsOf(g2).efficiency}`);
      }
    }
    // And a rack finished the long way round: another first pour, then the fewest from there.
    for (const m of p.tubes.flatMap((_, from) => p.tubes.map((_t, to) => ({ from, to })))) {
      if (m.from === m.to || vialPourAmount(rules, { tubes: p.tubes, uses: L.uses }, m.from, m.to, L.capacity) <= 0) continue;
      const on = replayVials(p.tubes, rules, [m], null);
      const rest = solveVials(on.tubes, rules, par + POTIONS_AGREED.spare - 1, BUDGET, on.uses);
      if (rest.kind !== "solved" || rest.pours + 1 === par) continue;
      wasted++;
      const g2 = play([m, ...rest.route]);
      const over = rest.pours + 1 - par;
      ok(g2.isCorrect && partsOf(g2).efficiency === Math.round(POTIONS_AGREED.pours * (1 - over / POTIONS_AGREED.spare)), `${at}: ${over} pours over par earns ${partsOf(g2).efficiency}`);
      break;
    }
    const a = route[0]!;
    const undone = [a, "undo", ...route] as TubeToken[];
    ok(play(undone).score === 200, `${at}: a pour undone is not counted`);
    ok(play([a, "reset", ...route]).score === 200, `${at}: Reset gives everything back`);
    // 5. Unfinished.
    const cap = L.capacity;
    const start = unlikeBoundaries(p.tubes);
    for (const k of [0, 1, par >> 1, par - 1]) {
      const r = replayVials(p.tubes, rules, route.slice(0, k), null);
      const want = Math.round(65 * (sortedTubeCount(r.tubes, cap) / L.colours + Math.max(0, start - unlikeBoundaries(r.tubes)) / start));
      const u = grade(p, encodeTubeLog(route.slice(0, k)), 0);
      ok(!u.isCorrect && Math.abs(u.score - want) <= 1 && u.score <= 130 && (k > 0 || u.score === 0), `${at}: ${k} pours of par score ${u.score} (${want})`);
      ok(solutionProgress(p, encodeTubeLog(route.slice(0, k)))?.text === `${r.sorted}/${L.colours} flasks corked`, `${at}: others see corked flasks only`);
    }
    // 4. The vial.
    let board = { tubes: p.tubes, uses: rules.vial.uses };
    const into = p.tubes.flatMap((t, f) => (t.length && vialPourAmount(rules, board, f, rules.vial.flask, cap) > 0 ? [f] : []));
    const inPour = { from: into[0]!, to: rules.vial.flask };
    const once = replayVials(p.tubes, rules, [inPour], null);
    ok(once.uses === L.uses - 1 && once.moves === 1, `${at}: a pour in spends a use, whatever its layers`);
    const back = replayVials(p.tubes, rules, [inPour, "undo"], null);
    ok(back.uses === L.uses && back.moves === 0 && JSON.stringify(back.tubes) === JSON.stringify(p.tubes), `${at}: Undo gives back liquid, use and count`);
    // Out of the vial to anywhere that takes it (the plain spare, or a flask with that colour on top).
    const outTo = p.tubes.flatMap((_, to) => (to !== inPour.to && vialPourAmount(rules, once, inPour.to, to, cap) === once.tubes[inPour.to]!.length ? [to] : []))[0];
    if (outTo === undefined) continue;
    outs++;
    const out = { from: inPour.to, to: outTo };
    const emptied = replayVials(p.tubes, rules, [inPour, out], null);
    ok(emptied.moves === 2 && emptied.uses === L.uses - 1 && !emptied.tubes[rules.vial.flask]!.length, `${at}: emptying the vial is a pour and gives no use back`);
    if (L.uses === 1) {
      const again = replayVials(p.tubes, rules, [inPour, out, { from: outTo, to: inPour.to }], null);
      ok(again.moves === 2 && again.uses === 0, `${at}: a refused pour spends nothing`);
    }
    if (rules.only) {
      board = { tubes: p.tubes, uses: 1 };
      p.tubes.forEach((t, f) => t.length && ok(vialPourAmount(rules, board, f, rules.only!.flask, cap) > 0 === (t.at(-1) === rules.only!.colour), `${at}: the marked spare takes only its colour`));
    }
    // At the limit: pour in and out of the same place until the pours are gone, then undo them and win.
    const wander: TubeToken[] = [];
    wander.push(inPour, out);
    for (let tubes = emptied; tubes.moves < p.pourLimit!; tubes = replayVials(p.tubes, rules, wander, p.pourLimit!)) {
      const now = tubes;
      const next = now.tubes.flatMap((_, from) => now.tubes.flatMap((_t, to) => (from !== to && vialPourAmount(rules, now, from, to, cap) > 0 ? [{ from, to }] : [])))[0];
      if (!next) break;
      wander.push(next);
    }
    const stuck = replayVials(p.tubes, rules, wander, p.pourLimit!);
    if (stuck.outOfPours) {
      const saved = [...wander, ...stuck.tubes.map(() => "undo" as const), ...Array.from({ length: p.pourLimit! }, () => "undo" as const), ...route] as TubeToken[];
      ok(play(saved, 70_000).isCorrect, `${at}: out of pours, Undo goes on and it can still be won`);
    }
  }
  ok(n === 0 || outs > 0, `${level}: the vial was emptied on ${outs} racks`);
  ok(n === 0 || wasted > 0, `${level}: the pours bonus was tried over par on ${wasted} racks`);
  ok(top === n, `${level}: ${top}/${n} racks reach 200`);
  pars.sort((a, b) => a - b);
  console.log(`  ${level}: ${top}/${n} racks reach 200; par ${pars[0]}–${pars.at(-1)} (middle ${pars[pars.length >> 1]}); par first uses the vial ${Math.round((100 * vialAt.reduce((x, y) => x + y, 0)) / Math.max(1, n))}% of the way in`);
}
done(`tubes-agreed${parts > 1 ? `@${part}/${parts}` : ""}`);
