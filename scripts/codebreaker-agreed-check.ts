/**
 * Codebreaker on its agreed rules (codebreakerRev 2, 22 Dec 2026; docs/gameplay/games/codebreaker.md). ~40 s;
 * CHECKS_FULL=1 more seeds a level.
 *  1. The free opening row: the standard opening with its colours and places dealt afresh, truly marked, never the code,
 *     never fixing it (at least the level's `leastCodes` left), and on the phone's half; the code is not.
 *  2. Every deal is cracked inside the target by a player who sees only the marks, and scores 200 through gradeAnswer.
 *     Easy and Normal also for EVERY code (the oracle's whole tree from the same opening, less the free row); Hard and
 *     Expert for every code in codebreaker-check, whose tree starts from the same opening.
 *  3. A row already tried (row 0 included) is dropped by the grade and the live check alike.
 *  4. Tries: full at the target, nothing on the last try. Unfinished: the drop in log(codes left), at most 130.
 *  5. Lucky wins: the chance of a first-try win a level, printed. Repeated colours are marked once each.
 */
import { allCodebreakerCodes, checkCodebreakerMoves, codebreakerMarks, encodeCodebreakerLog, type CodebreakerPuzzleData } from "../src/lib/duel/codebreaker";
import { CODEBREAKER_LEVELS } from "../src/lib/duel/codebreakerLevels";
import { ORACLE_OPENING, buildOracleTree } from "../src/lib/duel/codebreakerOracle";
import { CODEBREAKER_AGREED, CODEBREAKER_REV_AGREED, codebreakerCodesLeft } from "../src/lib/duel/agreed/codebreaker";
import { pinPrePuzzlesB } from "../src/lib/duel/puzzlesB";
import { FULL, LEVELS, deal, dealBasics, done, grade, ok, partsOf, publicHalf, roomSeeds } from "./logic-agreed-b-kit";

pinPrePuzzlesB(true); // these rules are codebreakerRev 2's; the two free rows (3) are codebreaker-probes-check's

type Row = { pegs: number[]; beads: number; rings: number };
const SEEDS = { easy: 40, normal: 40, hard: 20, expert: 8 } as const;

/** The marks-only player: every code still possible, then the row that leaves the smallest worst case (a sample of rows). */
function crack(pub: CodebreakerPuzzleData, mark: (g: number[]) => { beads: number; rings: number }, all: number[][]): number[][] {
  const fits = (rows: Row[], codes: number[][]) => codes.filter((c) => rows.every((r) => { const m = codebreakerMarks(c, r.pegs); return m.beads === r.beads && m.rings === r.rings; }));
  let left = fits([pub.probe!], all);
  const out: number[][] = [];
  for (let i = 0; i < pub.tries; i++) {
    let best = left[0]!;
    if (left.length > 2) {
      const few = Math.max(1, Math.floor(left.length / 60));
      const wide = Math.max(1, Math.floor(all.length / 60));
      const sample = left.filter((_, k) => k % Math.max(1, Math.floor(left.length / 1500)) === 0);
      let worst = Infinity;
      const pool = [...left.filter((_, k) => k % few === 0), ...all.filter((_, k) => k % wide === 7)];
      const tried = new Set([pub.probe!.pegs.join(""), ...out.map((g) => g.join(""))]);
      for (const g of pool) {
        if (tried.has(g.join(""))) continue;
        const n = new Map<number, number>();
        for (const c of sample) { const m = codebreakerMarks(c, g); const k = m.beads * 10 + m.rings; n.set(k, (n.get(k) ?? 0) + 1); }
        const w = Math.max(...n.values());
        if (w < worst) { worst = w; best = g; }
      }
    }
    out.push(best);
    const m = mark(best);
    if (m.beads === pub.pegs) break;
    left = fits([{ pegs: best, ...m }], left);
  }
  return out;
}

ok(JSON.stringify(codebreakerMarks([0, 0, 1, 2], [0, 0, 0, 0])) === '{"beads":2,"rings":0}', "code AABC against AAAA is two beads and no rings");
ok(JSON.stringify(codebreakerMarks([0, 1, 1, 2], [1, 0, 0, 1])) === '{"beads":0,"rings":3}', "each repeated colour is matched once");

for (const level of ["easy", "normal"] as const) {
  const L = CODEBREAKER_LEVELS[level];
  const tree = buildOracleTree({ pegs: L.pegs, colours: L.colours, repeats: L.repeats });
  ok(tree.worst - 1 <= L.par, `${level}: every code falls within ${L.par} tries after the free row (worst ${tree.worst - 1})`);
  console.log(`  ${level}: every code cracked in at most ${tree.worst - 1} tries after the free row (target ${L.par})`);
}

for (const level of LEVELS) {
  const L = CODEBREAKER_LEVELS[level];
  const all = allCodebreakerCodes(L.pegs, L.colours, L.repeats);
  const seeds = roomSeeds(SEEDS[level] * (FULL ? 5 : 1));
  const shape = ORACLE_OPENING[`${L.pegs}x${L.colours}`]!;
  const kinds = (g: readonly number[]) => g.map((c) => g.filter((x) => x === c).length).sort().join("");
  let top = 0;
  let worst = 0;
  let sum = 0;
  let luck = 0;
  for (const seed of seeds) {
    const p = deal<CodebreakerPuzzleData>("codebreaker", level, seed);
    const at = `${level} seed ${seed}`;
    if (seed === seeds[0]) dealBasics("codebreaker", level, seed, ["code"]);
    const pub = publicHalf(p);
    ok(p.codebreakerRev === CODEBREAKER_REV_AGREED && p.tries === L.tries && p.par === L.par && p.timeLimitMs === L.timeLimitMs, `${at}: stamp, tries, target and clock`);
    const probe = pub.probe!;
    const m = codebreakerMarks(p.code!, probe.pegs);
    ok(m.beads === probe.beads && m.rings === probe.rings && m.beads < p.pegs, `${at}: row 0 is truly marked and is not the code`);
    ok(kinds(probe.pegs) === kinds(shape), `${at}: row 0 has the standard opening's pattern`);
    const start = codebreakerCodesLeft(pub, [probe]).left;
    ok(start >= CODEBREAKER_AGREED.leastCodes[level] && start > 1, `${at}: ${start} codes left after row 0`);
    luck += 1 / start;
    const rows = crack(pub, (g) => codebreakerMarks(p.code!, g), all);
    worst = Math.max(worst, rows.length);
    sum += rows.length;
    const gap = Math.floor(L.fullByMs / rows.length);
    const log = (list: number[][], step = gap) => encodeCodebreakerLog(list.map((pegs, i) => ({ pegs, t: (i + 1) * step })));
    const end = gap * rows.length;
    const g = grade(p, log(rows), L.timeLimitMs - end, L.timeLimitMs - end);
    if (g.score === 200 && g.isCorrect) top++;
    else ok(false, `${at}: a marks-only player scores 200 (got ${g.score} in ${rows.length} tries)`);
    if (seed !== seeds[0] && seed !== seeds[1]) continue;

    // 3. Repeats.
    const wrong = all.filter((_, k) => k % Math.max(1, Math.floor(all.length / 40)) === 0).filter((c) => c.join("") !== p.code!.join("") && c.join("") !== probe.pegs.join("")).slice(0, L.tries);
    const twice = [probe.pegs, wrong[0]!, wrong[0]!, p.code!];
    const gt = grade(p, log(twice, 1000), L.timeLimitMs - 5000);
    ok((gt.extra as { crackedOn: number }).crackedOn === 2 && gt.score === 200, `${at}: repeats are dropped, the crack is try 2`);
    const live = checkCodebreakerMoves(p, log(twice, 1000), { revealOnLoss: false });
    ok(live.marks.length === 2 && live.cracked, `${at}: the live check agrees`);
    ok(checkCodebreakerMoves(p, log(wrong.slice(0, 2), 1000), { revealOnLoss: true }).code === undefined, `${at}: no code before the crack`);
    const spent = log(wrong.slice(0, L.tries), 1000);
    const lost = checkCodebreakerMoves(p, spent, { revealOnLoss: false });
    ok(lost.out && lost.code === undefined, `${at}: every row used in a room, the code stays shut`);
    ok(JSON.stringify(checkCodebreakerMoves(p, spent, { revealOnLoss: true }).code) === JSON.stringify(p.code), `${at}: every row used in practice opens it`);

    // 4. Tries and the unfinished credit.
    for (let used = 1; used <= L.tries; used++) {
      const s = grade(p, log([...wrong.slice(0, used - 1), p.code!], 1000), L.timeLimitMs - used * 1000);
      const want = Math.round(20 * Math.min(1, (L.tries - used) / (L.tries - L.par)));
      ok(s.isCorrect && partsOf(s).efficiency === want, `${at}: cracked on try ${used} takes ${partsOf(s).efficiency} of the tries points (want ${want})`);
    }
    let before = 0;
    for (let n = 0; n <= L.tries; n++) {
      const s = grade(p, n ? log(wrong.slice(0, n), 1000) : "", 0);
      const list = wrong.slice(0, n).map((pegs) => ({ pegs, ...codebreakerMarks(p.code!, pegs) }));
      const want = n ? 130 * (1 - Math.log(codebreakerCodesLeft(p, [probe, ...list]).left) / Math.log(start)) : 0;
      ok(!s.isCorrect && s.score === Math.round(want) && s.score <= 130 && s.score >= before, `${at}: ${n} wrong tries score ${s.score} (want ${want.toFixed(1)})`);
      before = s.score;
    }
  }
  ok(top === seeds.length, `${level}: ${top}/${seeds.length} deals reach 200`);
  console.log(`  ${level}: ${top}/${seeds.length} deals reach 200; a marks-only player needs ${(sum / seeds.length).toFixed(1)} tries, at most ${worst} (target ${L.par}); a first-try win by luck 1 in ${Math.round(seeds.length / luck)}`);
}
done("codebreaker-agreed");
