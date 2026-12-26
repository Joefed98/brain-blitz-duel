/**
 * lightbender-glass-check (laserRev 5, 22 Dec 2026, docs/gameplay/games/laser.md): the glass splitter.
 *
 *  1. The tracer: glass sends the beam on and a copy to its own left or right, again from any other side; a beam state
 *     met twice stops; a bomb on either branch spoils the shot even when the last gem is lit; an own second tracer
 *     agrees with it on random boards.
 *     The solver's cut drops no layout; a layout less any piece never lights a board.
 *  2. Every board each level can deal: its level's bombs, walls, tray and shots; the solver proves the stored par is the
 *     fewest mirrors (all with CHECKS_FULL=1, else a spread sample), and every fewest-mirror layout scores 200 as
 *     150 + 30 + 20 in a room and in practice and does what the level asks.
 *  3. Mirrors over par, no first-shot award, time; the best single safe shot unfinished, never two shots together, a layout
 *     never fired 0; shots counted.
 *  4. Rooms deal by seed; laserRev 4 deals and grades as before, and neither stamp takes the other's splitter.
 */
import { LASER_GLASS_LEVELS } from "../src/lib/levels/pattern/laser.levels";
import { LASER_GLASS_BANK } from "../src/lib/duel/laserGlassBank.server";
import { readGlassBoard } from "../src/lib/duel/laserLevels.server";
import { solveLaserGlass } from "../src/lib/duel/laserGlassSolve.server";
import { isSplitter, laserStep, reflect, sideOf, traceBeam } from "../src/lib/duel/laser";
import { laserAction, replayLaserLog } from "../src/lib/duel/laserLog";
import { encodeActionLog } from "../src/lib/duel/actionLog";
import { puzzleTimeLimitMs } from "../src/lib/duel/registry";
import type { BeamDir, LaserPuzzleData, MirrorKind, MirrorPlacement } from "../src/lib/duel/types";
import { DEC22_LEVELS, FULL, checker, is200, partsOf, practiceGrade, roomDeal, roomGrade } from "./pattern-dec22-lib";
import { fire, glassFacts } from "./laser-glass-bank";

const c = checker("lightbender-glass-check");
type P = LaserPuzzleData;
const log = (steps: [string, number][]) => encodeActionLog(steps.map(([a, t]) => ({ a, t })));
const puts = (layout: MirrorPlacement[], from = 100): [string, number][] => layout.map((p, i) => [laserAction.place(p.cell, p.kind), from + i * 50]);
const shot = (layout: MirrorPlacement[], t = 3000) => log([...puts(layout), [laserAction.fire(), t]]);
const count = (l: MirrorPlacement[]) => l.filter((p) => !isSplitter(p.kind)).length;

/* 1. The tracer. */
{
  const t = (dir: BeamDir, kind: MirrorKind) => traceBeam(dir === "R" ? 50 : dir === "L" ? 59 : dir === "D" ? 5 : 95, dir, [{ cell: 55, kind }], [], [], []);
  let good = 0;
  for (const dir of ["U", "D", "L", "R"] as BeamDir[]) for (const kind of ["GL", "GR"] as const) {
    const on = laserStep(55, dir)!, side = laserStep(55, sideOf(dir, kind))!, other = laserStep(55, sideOf(dir, kind === "GL" ? "GR" : "GL"))!;
    const cells = t(dir, kind).cells;
    if (cells.includes(on) && cells.includes(side) && !cells.includes(other)) good++;
  }
  c.ok(good === 8, `glass: straight on and one copy, to the beam's own side, from all four sides (${good} of 8)`);
  // Right along row 5 through glass at 53, round by three mirrors, and up through it again.
  const loop: MirrorPlacement[] = [{ cell: 53, kind: "GR" }, { cell: 56, kind: "\\" }, { cell: 86, kind: "/" }, { cell: 83, kind: "\\" }];
  const back = traceBeam(50, "R", loop, [], [], []);
  c.ok([43, 54, 63, 52].every((x) => back.cells.includes(x)) && back.paths.length <= 6, `a second meeting from below splits again and the shot ends (${back.paths.length} branches)`);
  const tie = traceBeam(50, "R", [{ cell: 53, kind: "GL" }], [], [43], [59]);
  c.ok(tie.gemsLit.length === 1 && tie.hitBomb && !tie.litAll, "the last gem on one branch and a bomb on the other: the shot is spoiled");
  // An own tracer: every beam state reached, by a plain flood.
  let a = 7;
  const rand = (n: number) => { a = (Math.imul(a, 1103515245) + 12345) >>> 0; return (a >>> 8) % n; };
  let same = 0;
  for (let n = 0; n < 2000; n++) {
    const layout = [...new Set(Array.from({ length: 6 }, () => rand(100)))].filter((x) => x !== 40).map((cell, i) => ({ cell, kind: (i === 0 ? ["GL", "GR"] : ["/", "\\"])[rand(2)] as MirrorKind }));
    const off = new Set(layout.map((p) => p.cell));
    const blocks = Array.from({ length: 12 }, () => rand(100)).filter((x) => x !== 40 && !off.has(x));
    const bombs = Array.from({ length: 5 }, () => rand(100)).filter((x) => x !== 40 && !off.has(x) && !blocks.includes(x));
    const gems = [...new Set(Array.from({ length: 6 }, () => rand(100)))].filter((x) => x !== 40 && !off.has(x) && !blocks.includes(x) && !bombs.includes(x));
    const seen = new Set<string>(), lit = new Set<number>();
    let boom = false;
    const open: [number, BeamDir][] = [[40, "R"]];
    while (open.length) {
      const [cell, dir] = open.pop()!;
      if (seen.has(cell + dir)) continue;
      seen.add(cell + dir);
      const to = laserStep(cell, dir);
      if (to === null || blocks.includes(to)) continue;
      if (bombs.includes(to)) { boom = true; continue; }
      if (gems.includes(to)) lit.add(to);
      const k = layout.find((p) => p.cell === to)?.kind;
      if (k === "/" || k === "\\") open.push([to, reflect(dir, k)]);
      else { open.push([to, dir]); if (k === "GL" || k === "GR") open.push([to, sideOf(dir, k)]); }
    }
    const got = traceBeam(40, "R", layout, blocks, bombs, gems);
    if (got.hitBomb === boom && got.gemsLit.length === lit.size && got.gemsLit.every((g) => lit.has(g))) same++;
  }
  c.ok(same === 2000, `the tracer agrees with an own flood of beam states on random boards (${same} of 2000)`);
}

/* 2 and 3. The boards. */
for (const level of DEC22_LEVELS) {
  const s = LASER_GLASS_LEVELS[level];
  const bank = LASER_GLASS_BANK[level];
  const N = bank.length;
  const base = roomDeal("laser", level, 3) as P;
  const every = FULL ? 1 : Math.ceil(N / 60);
  const n = { shape: 0, top: 0, proved: 0, ask: 0, all: 0, layouts: 0, of: 0, over: 0, part: 0, spent: 0, lean: 0 };
  bank.forEach((entry, e) => {
    const p = { ...base, ...readGlassBoard(entry, level) } as P;
    const limit = puzzleTimeLimitMs(p), par = p.par!, sol = p.solution!;
    const fixed = [p.source, ...p.gems, ...p.bombs, ...p.blocks];
    if (new Set(fixed).size === fixed.length && p.gems.length === 6 && p.bombs.length >= s.bombs[0] && p.bombs.length <= s.bombs[1] && p.blocks.length <= s.walls[1]
      && par >= s.mirrors[0] && par <= s.mirrors[1] && p.mirrors === par + s.spare && p.splitterPieces === (s.glass ? 1 : 0) && (p.shots ?? 3) === s.shots && fire(p, []).gemsLit.length === 0) n.shape++;
    if (is200(roomGrade(p, shot(sol), 3000)) && is200(practiceGrade(p, shot(sol), 3000))) n.top++;
    // Mirrors over par: a spare one parked in a corner square off the beam.
    const idle = Array.from({ length: 100 }, (_, x) => x).find((x) => !fixed.includes(x) && !fire(p, sol).cells.includes(x))!;
    const more = practiceGrade(p, shot([...sol, { cell: idle, kind: "/" }]), 3000);
    if (s.spare === 0 ? is200(more) : more.isCorrect && Math.abs((partsOf(more).efficiency ?? 99) - 20 * (1 - 1 / par)) < 0.6) n.over++;
    // Unfinished: the best single shot, never the sum; a layout not fired is nothing.
    const parts = [sol.slice(0, -1), sol.slice(1), sol.slice(0, 1)].map((l) => fire(p, l));
    const lay = [sol.slice(0, -1), sol.slice(1), sol.slice(0, 1)];
    const steps: [string, number][] = [];
    let want = 0;
    lay.slice(0, s.shots).forEach((l, i) => {
      const at = 5000 * (i + 1);
      steps.push([laserAction.reset(), at - 1500], ...puts(l, at - 1400), [laserAction.fire(), at]);
      if (!parts[i]!.hitBomb) want = Math.max(want, parts[i]!.gemsLit.length * (20 + 1.5 * (1 - at / limit)));
    });
    const some = practiceGrade(p, log(steps));
    const never = practiceGrade(p, log([...steps, [laserAction.reset(), 30_000], ...puts(sol, 30_100)]));
    if (!some.isCorrect && Math.abs(some.score - want) <= 0.51 && Math.abs(never.score - want) <= 0.51 && practiceGrade(p, log(puts(sol))).score === 0 && practiceGrade(p, "").score === 0) n.part++;
    // One missed shot costs time only; a shot past the last is refused.
    const second = practiceGrade(p, log([[laserAction.fire(), 100], ...puts(sol, 200), [laserAction.fire(), 3000]]), 3000);
    const past = replayLaserLog(p, log([...Array.from({ length: s.shots }, (_, i): [string, number] => [laserAction.fire(), 100 + i]), ...puts(sol, 400), [laserAction.fire(), 3000]]), limit);
    if (is200(second) && !past.solved && past.shots === s.shots) n.spent++;
    if (e % every) return;
    n.of++;
    const r = solveLaserGlass(p, s.glass, par, 6_000_000);
    if (r.complete && r.par === par && r.layouts.some((l) => l.length === sol.length && l.every((q) => sol.some((x) => x.cell === q.cell && x.kind === q.kind)))) n.proved++;
    if (r.layouts.every((l) => count(l) === par && is200(practiceGrade(p, shot(l), 3000)))) n.all++;
    if (r.layouts.every((l) => l.every((_, i) => !fire(p, l.filter((_, j) => j !== i)).litAll))) n.lean++;
    n.layouts += r.layouts.length;
    const facts = r.layouts.map((l) => glassFacts(p, l));
    if ((!s.steer || facts.every((f) => f.steer)) && (!s.back || facts.every((f) => f.back)) && (level !== "normal" || facts.every((f) => f.wrongSide && f.direct)) && (!s.glass || r.layouts.every((l) => l.length === par + 1))) n.ask++;
  });
  // The solver against itself with no cut at all, on boards of its own small size: the same fewest and the same layouts.
  let plain = 0;
  const small = 6;
  for (let k = 0; k < small; k++) {
    const p = readGlassBoard(bank[(k * 37) % N]!, level);
    const q = { ...p, gems: p.gems.slice(0, 3 + (k % 2)), directionalGems: p.directionalGems!.slice(0, 1) };
    const a = solveLaserGlass(q, s.glass, 2, 6_000_000, 1e6), b = solveLaserGlass(q, s.glass, 2, 6_000_000, 1e6, 0, false);
    if (a.complete && b.complete && a.par === b.par && a.layouts.length === b.layouts.length) plain++;
  }
  c.ok(plain === small, `${level}: the search finds the same layouts with and without its cut on small versions of its boards (${plain} of ${small})`);
  c.ok(N === s.bank && new Set(bank).size === N && n.shape === N, `${level}: ${n.shape} of ${N} different boards have the level's gems, bombs, walls, tray and shots`);
  c.ok(n.top === N, `${level}: the stored layout scores 200 (150 + 30 + 20) in a room and in practice (${n.top} of ${N})`);
  c.ok(n.proved === n.of, `${level}: par is proved the fewest mirrors (${n.proved} of ${n.of} solved)`);
  c.ok(n.all === n.of, `${level}: every one of the ${n.layouts} fewest-mirror layouts scores 200 (${n.all} of ${n.of} boards)`);
  c.ok(n.lean === n.of, `${level}: no such layout works with any piece taken away (${n.lean} of ${n.of} boards)`);
  c.ok(n.ask === n.of, `${level}: ${{ easy: "no glass", normal: "the glass is needed, on one side, and its copy lights a gem at once", hard: "the straight branch meets a bomb unless it is steered or shielded", expert: "every one goes back through the glass" }[level]} (${n.ask} of ${n.of})`);
  c.ok(n.over === N, `${level}: ${s.spare ? "a mirror over par costs a par's share of 20" : "no spare mirror to place"} (${n.over} of ${N})`);
  c.ok(n.part === N, `${level}: unfinished is the best single safe shot; a layout never fired is 0 (${n.part} of ${N})`);
  c.ok(n.spent === N, `${level}: a second shot can still score 200; none after shot ${s.shots} (${n.spent} of ${N})`);
  const boards = new Set<string>();
  let same = true;
  for (let seed = 1; seed <= 40; seed++) {
    const d = roomDeal("laser", level, seed) as P;
    same &&= d.laserRev === 5 && JSON.stringify(d) === JSON.stringify(roomDeal("laser", level, seed));
    boards.add(JSON.stringify(d.gems));
  }
  c.ok(same && boards.size > 25, `${level}: rooms deal laserRev 5 by seed (${boards.size} boards from 40 seeds)`);
}
{
  const p = roomDeal("laser", "normal", 3) as P;
  const free = Array.from({ length: 100 }, (_, x) => x).find((x) => ![p.source, ...p.gems, ...p.bombs, ...p.blocks].includes(x))!;
  const on = (q: P, kind: MirrorKind) => replayLaserLog(q, log([[laserAction.place(free, kind), 100]]), 60_000).layout.length;
  c.ok(on(p, "GL") === 1 && on(p, "S-") === 0 && on({ ...p, laserRev: 4 }, "GL") === 0 && on({ ...p, laserRev: 4 }, "S-") === 1, "each stamp takes its own splitter only");
}
c.legacy("laser");
c.done();
