/**
 * skid-save-check (slideRev 6, 22 Dec 2026, docs/gameplay/games/iceslide.md): saving the thin ice.
 *
 *  1. Every board each level can deal, searched whole by this file's own walk of the ice: the par is the fewest slides,
 *     the stored route scores 200 as 150 + 30 + 20 in a room and in practice, and there is a key decision (a crossing the
 *     way out needs later, looking shorter with ice that never broke, that costs at least the level's margin).
 *  2. No slide loops for ever; every hole, chevron, portal and thin square is one the ball can really meet (thin ice also
 *     once broken); Hard and Expert open with several viable slides; Hard turns, Expert goes through a portal and two crossings.
 *  3. A fall puts the ball on the start with every square mended, costs its slide, and Undo takes the whole of it back.
 *  4. Unfinished is 130 x (par - slides still needed) / par from the ball and the ice: a dead end, Reset and an untouched
 *     round are 0; a blocked direction is free; two slides over par cost their share.
 *  5. Easy keeps its rocks-only board; rooms deal by seed; slideRev 5 deals and grades as before.
 */
import { SLIDE_SAVE_LEVELS, type SlideSaveLevel } from "../src/lib/levels/pattern/iceslide.levels";
import { ICESLIDE_SAVE_BANK } from "../src/lib/duel/iceSlideSaveBank.server";
import { readSaveBoard } from "../src/lib/duel/iceSlideLevels.server";
import { replaySlide, slideBoard, slideKeyDecision } from "../src/lib/duel/slide";
import type { SlideDir, SlidePuzzleData } from "../src/lib/duel/types";
import { checker, is200, partsOf, practiceGrade, roomDeal, roomGrade } from "./pattern-dec22-lib";

const c = checker("skid-save-check");
const LEVELS: SlideSaveLevel[] = ["normal", "hard", "expert"];
const WAYS: Record<string, readonly [number, number]> = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
const PACE = 600;

/** The ice walked square by square, the broken ice held as a set of squares. */
function world(p: SlidePuzzleData) {
  const cols = p.cols ?? 12, rows = p.rows ?? 12;
  const twin = new Map((p.portals ?? []).flatMap(([a, b]) => [[a, b], [b, a]] as [number, number][]));
  const turn = new Map((p.arrows ?? []).map((a) => [a.cell, a.dir as string]));
  let loops = 0;
  const met = new Set<number>(), metBroken = new Set<number>();
  const slide = (cell: number, gone: readonly number[], way: string, breaks = true) => {
    const first = cell;
    const crossed: number[] = [];
    let used = 0, moved = false;
    for (;;) {
      if (used++ > 500) { loops++; break; }
      const x = (cell % cols) + WAYS[way]![0], y = Math.floor(cell / cols) + WAYS[way]![1];
      if (x < 0 || y < 0 || x >= cols || y >= rows || p.walls.includes(y * cols + x)) break;
      cell = y * cols + x;
      moved = true;
      met.add(cell);
      if (p.holes.includes(cell)) return { cell: p.start, gone: [] as number[], crossed, fell: true };
      if (breaks && (gone.includes(cell) || crossed.includes(cell))) { metBroken.add(cell); if (gone.includes(cell)) return { cell: p.start, gone: [] as number[], crossed, fell: true }; }
      if (p.thin!.includes(cell)) crossed.push(cell);
      if (cell === p.exit) break;
      if (twin.has(cell)) cell = twin.get(cell)!;
      else if (turn.has(cell)) way = turn.get(cell)!;
    }
    if (!moved && cell === first) return null;
    return { cell, gone: breaks ? [...new Set([...gone, ...crossed])].sort((a, b) => a - b) : [], crossed, fell: false };
  };
  const table = (breaks: boolean, falls: boolean) => {
    const id = (s: { cell: number; gone: readonly number[] }) => `${s.cell}/${s.gone.join()}`;
    const states = [{ cell: p.start, gone: [] as number[] }];
    const index = new Map([[id(states[0]!), 0]]);
    const into: number[][] = [[]];
    for (let i = 0; i < states.length; i++) {
      if (states[i]!.cell === p.exit) continue;
      for (const w of "UDLR") {
        const o = slide(states[i]!.cell, states[i]!.gone, w, breaks);
        if (!o) continue;
        let j = index.get(id(o));
        if (j === undefined) { j = states.length; index.set(id(o), j); states.push(o); into.push([]); }
        if (falls || !o.fell) into[j]!.push(i);
      }
    }
    const dist = states.map((s) => (s.cell === p.exit ? 0 : Infinity));
    const queue = dist.flatMap((d, i) => (d === 0 ? [i] : []));
    for (let q = 0; q < queue.length; q++) for (const j of into[queue[q]!]!) if (dist[j] === Infinity) { dist[j] = dist[queue[q]!]! + 1; queue.push(j); }
    return (s: { cell: number; gone: readonly number[] }) => dist[index.get(id(s)) ?? -1] ?? Infinity;
  };
  return { slide, table, met, metBroken, loops: () => loops };
}

for (const level of LEVELS) {
  const s = SLIDE_SAVE_LEVELS[level];
  const base = roomDeal("iceslide", level, 5) as SlidePuzzleData;
  const bank = ICESLIDE_SAVE_BANK[level];
  const n = { shape: 0, par: 0, top: 0, key: 0, shown: 0, clean: 0, open: 0, part: 0, back: 0, over: 0, fall: 0, fallOf: 0, dead: 0, deadOf: 0 };
  for (const entry of bank) {
    const p = { ...base, ...readSaveBoard(entry, level) } as SlidePuzzleData;
    const w = world(p);
    const all = w.table(true, true), safe = w.table(true, false), looks = w.table(false, true);
    const start = { cell: p.start, gone: [] as number[] };
    const par = p.minMoves!;
    const route = p.solution!.split("");
    if (all(start) === par && par >= s.minMoves[0] && par <= s.minMoves[1] && route.length === par) n.par++;
    const steps: { at: { cell: number; gone: number[] }; way: string; crossed: number[] }[] = [];
    let at: { cell: number; gone: number[] } = start;
    let fell = false;
    for (const way of route) {
      const o = w.slide(at.cell, at.gone, way)!;
      steps.push({ at, way, crossed: o.crossed });
      fell ||= o.fell;
      at = o;
    }
    const pieces = [...p.walls, ...p.holes, ...p.arrows!.map((a) => a.cell), ...p.portals!.flat(), ...p.thin!, p.start, p.exit];
    const within = (x: number, [a, b]: readonly [number, number]) => x >= a && x <= b;
    if (new Set(pieces).size === pieces.length && within(p.walls.length, s.walls) && within(p.holes.length, s.holes) && within(p.arrows!.length, s.arrows) && within(p.portals!.length, s.portals) && within(p.thin!.length, s.thin) && at.cell === p.exit && !fell) n.shape++;
    const answer = p.solution!;
    if (is200(roomGrade(p, answer, par * PACE)) && is200(practiceGrade(p, answer, par * PACE))) n.top++;
    let key = false, detours = 0;
    steps.forEach((step, k) => {
      const later = new Set(steps.slice(k + 1).flatMap((x) => x.crossed));
      for (const way of "UDLR") {
        if (way === step.way) continue;
        const o = w.slide(step.at.cell, step.at.gone, way);
        if (!o || o.fell || !o.crossed.some((x) => later.has(x))) continue;
        if (looks({ cell: o.cell, gone: [] }) + 1 < par - k && safe(o) + 1 >= par - k + s.trapCost) {
          key = true;
          detours = Math.max(detours, [..."UDLR"].filter((v) => { const q = v !== way && v !== step.way ? w.slide(step.at.cell, step.at.gone, v) : null; return q && !q.fell && safe(q) < Infinity; }).length);
        }
      }
    });
    if (key && detours >= s.detours) n.key++;
    const shown = slideKeyDecision(slideBoard(p), route as SlideDir[]);
    if (shown && shown.take === route[shown.at]) n.shown++;
    const openings = [..."UDLR"].filter((v) => { const o = w.slide(p.start, [], v); return o && !o.fell && safe(o) + 1 <= par + s.openingOver; }).length;
    const crossings = new Set(steps.flatMap((x) => x.crossed)).size;
    const replay = replaySlide(slideBoard(p), route as SlideDir[]);
    const over = new Set(replay.paths.flat());
    if (openings >= s.openings && crossings >= s.crossings && (!s.turn || p.arrows!.some((a) => over.has(a.cell))) && (!s.portal || p.portals!.flat().some((x) => over.has(x)))) n.open++;
    if (w.loops() === 0 && [...p.holes, ...p.arrows!.map((a) => a.cell)].every((x) => w.met.has(x)) && p.portals!.every(([a, b]) => w.met.has(a) || w.met.has(b)) && p.thin!.every((x) => w.metBroken.has(x))) n.clean++;
    // Unfinished, from where it stands.
    let part = practiceGrade(p, "").score === 0;
    for (const k of [1, Math.floor(par / 2), par - 1]) if (Math.abs(practiceGrade(p, answer.slice(0, k)).score - Math.round((130 * k) / par)) > 1) part = false;
    if (part && practiceGrade(p, `${answer.slice(0, par - 1)}Y`).score === 0) n.part++;
    if (is200(practiceGrade(p, `${answer.slice(0, 3)}X${answer.slice(0, 2)}Y${answer}`, par * PACE))) n.back++;
    // A fall, reached by the shortest wander: the start again with the ice mended, a slide spent, Undo takes it back.
    const seen = new Set([`${p.start}/`]);
    let edge: { s: { cell: number; gone: number[] }; line: string }[] = [{ s: start, line: "" }];
    let hole: { line: string; before: { cell: number; gone: number[] } } | null = null, dead: string | null = null;
    while (edge.length && !(hole && dead)) {
      const next: typeof edge = [];
      for (const e of edge) for (const v of "UDLR") {
        if (e.s.cell === p.exit) continue;
        const o = w.slide(e.s.cell, e.s.gone, v);
        if (!o) continue;
        if (o.fell) { if (!hole || (!hole.before.gone.length && e.s.gone.length)) hole = { line: e.line + v, before: e.s }; continue; }
        if (safe(o) === Infinity && !dead) dead = e.line + v;
        const id = `${o.cell}/${o.gone.join()}`;
        if (!seen.has(id)) { seen.add(id); next.push({ s: o, line: e.line + v }); }
      }
      edge = next;
    }
    if (hole) {
      n.fallOf++;
      const h = hole as { line: string; before: { cell: number; gone: number[] } };
      const board = slideBoard(p);
      const after = replaySlide(board, h.line.split("") as SlideDir[]);
      const undone = replaySlide(board, `${h.line}X`.split("") as SlideDir[]);
      const before = replaySlide(board, h.line.slice(0, -1).split("") as SlideDir[]);
      const again = partsOf(practiceGrade(p, h.line + answer, 20_000)).efficiency ?? -1;
      if (after.cell === p.start && after.mask === 0 && after.net === h.line.length && undone.cell === before.cell && undone.mask === before.mask && undone.net === before.net && Math.abs(again - 20 * Math.max(0, 1 - h.line.length / par)) < 0.51) n.fall++;
    }
    if (dead) { n.deadOf++; if (practiceGrade(p, dead).score === 0) n.dead++; }
    // A blocked direction is free; the count is only real slides.
    const blocked = [..."UDLR"].find((v) => !w.slide(p.start, [], v));
    if (!blocked || is200(practiceGrade(p, blocked + answer, par * PACE))) n.over++;
  }
  const N = bank.length;
  c.ok(N === s.bank && new Set(bank).size === N && n.shape === N, `${level}: ${n.shape} of ${N} different boards hold the level's pieces and a route that reaches the exit`);
  c.ok(n.par === N, `${level}: an own search proves the par on ${n.par} of ${N}`);
  c.ok(n.top === N, `${level}: the par route scores 200 (150 + 30 + 20) in a room and in practice on ${n.top} of ${N}`);
  c.ok(n.key === N && n.shown === N, `${level}: a crossing that looks shorter spends the ice needed later, and the reveal finds one (${n.key}, ${n.shown} of ${N})`);
  c.ok(n.open === N, `${level}: ${s.openings}+ viable openings and the level's route pieces on ${n.open} of ${N}`);
  c.ok(n.clean === N, `${level}: no endless slide, and no piece the ball can't meet, on ${n.clean} of ${N}`);
  c.ok(n.part === N, `${level}: unfinished is 130 x the slides saved; Reset and an untouched rink 0 (${n.part} of ${N})`);
  c.ok(n.dead === n.deadOf, `${level}: a dead end earns nothing (${n.dead} of ${n.deadOf} boards with one)`);
  c.ok(n.back === N && n.over === N, `${level}: Undo and Reset give the slides back, a blocked way is free (${n.back}, ${n.over} of ${N})`);
  c.ok(n.fall === n.fallOf && n.fallOf > 0, `${level}: a fall costs its slide, mends the ice and can be undone whole (${n.fall} of ${n.fallOf})`);
  const boards = new Set<string>();
  let same = true;
  for (let seed = 1; seed <= 40; seed++) {
    const a = roomDeal("iceslide", level, seed) as SlidePuzzleData;
    same &&= a.slideRev === 6 && a.par === a.minMoves && !a.gems && JSON.stringify(a) === JSON.stringify(roomDeal("iceslide", level, seed));
    boards.add(JSON.stringify(a.walls));
  }
  c.ok(same && boards.size > 25, `${level}: rooms deal slideRev 6 by seed, no gems (${boards.size} boards from 40 seeds)`);
}
let easy = 0;
for (let seed = 1; seed <= 40; seed++) {
  const p = roomDeal("iceslide", "easy", seed) as SlidePuzzleData;
  if (p.slideRev === 6 && !p.holes.length && !p.thin?.length && !p.portals?.length && !p.arrows?.length && is200(roomGrade(p, p.solution!, p.minMoves! * PACE)) && practiceGrade(p, "").score === 0) easy++;
}
c.ok(easy === 40, `easy: rocks only, and the par route scores 200 (${easy} of 40)`);
c.legacy("iceslide");
c.done();
