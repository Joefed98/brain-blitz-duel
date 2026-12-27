/**
 * turntable-trains-check (ringsRev 7, 26 Dec 2026, src/lib/duel/ringsGear.ts GEAR_TRAINS_ALL): every deal of every train.
 *
 *  1. Every start each train can deal: par is the exact fewest turns by an independent search in plain angles, and the
 *     par line is 200 as 150 + speed 30 + turns 20 through the room and practice.
 *  2. A held arrow's preview (the ghost jewels) is exactly where the same turn leaves the train, on every state.
 *  3. Unfinished is 130 x the turns no longer needed ÷ par; the locked ring only moves through a ring it touches.
 *  4. Rooms deal ringsRev 7 from the proved starts, every train of the level turns up, and one room has one deal; the
 *     solution stays on the server.
 *  5. On both phone shapes no wheel, mark or ×2 tag of any train stands on another.
 *  6. ringsRev 6 rounds deal and grade as before.
 */
import { layoutAt, MARK_OUT, TAG, turntableLayout } from "../src/components/puzzles/pattern/looks/turntableArt";
import { encodeGear, GEAR_LEVELS, GEAR_TRAINS_ALL, gearOnMarks, gearPar, gearPickable, gearSolution, gearSteps, gearTurn, replayGear, RINGS_REV_TRAINS, type GearAction, type GearTrain } from "../src/lib/duel/ringsGear";
import { ringsGearHow } from "../src/lib/duel/standard/ringsGearText";
import { splitPuzzle } from "../src/lib/duel/secrets";
import type { PuzzleData, RingsPuzzleData } from "../src/lib/duel/types";
import { checker, FULL, is200, practiceGrade, roomDeal, roomGrade } from "./pattern-dec22-lib";

const c = checker("turntable-trains-check");
const STEP = 1_500;
const ROOMS = FULL ? 600 : 200;

/** Turns in plain angles: a big ring steps 45°, a pinion 90°, a ring it touches its own step the other way. */
function own(t: GearTrain) {
  const deg = t.rings.map(([k]) => (k === "B" ? 45 : 90));
  const touch = t.rings.map((_, i) => t.rings.flatMap(([, parent], j) => (parent === i || t.rings[i]![1] === j ? [j] : [])));
  const turn = (at: readonly number[], i: number, d: number) => at.map((a, j) => (((a + (j === i ? d : touch[i]!.includes(j) ? -d : 0) * deg[j]!) % 360) + 360) % 360);
  const zero = t.rings.map(() => 0);
  const far = new Map<string, number>([[zero.join(), 0]]);
  let edge = [zero];
  for (let n = 1; edge.length; n++) {
    const next: number[][] = [];
    for (const at of edge)
      for (let i = 0; i < deg.length; i++)
        for (const d of i === t.locked ? [] : [1, -1]) {
          const to = turn(at, i, d);
          if (far.has(to.join())) continue;
          far.set(to.join(), n);
          next.push(to);
        }
    edge = next;
  }
  return { far, deg, touch, turn };
}

/** How far anything of a layout stands on something else, px. */
function overlaps(l: ReturnType<typeof layoutAt>): number {
  let over = 0;
  const marks = l.wheels.map((g) => [g.x + Math.cos(g.mark) * (g.R + MARK_OUT) * l.s, g.y - Math.sin(g.mark) * (g.R + MARK_OUT) * l.s] as const);
  const toTag = (t: { x: number; y: number }, x: number, y: number) => Math.hypot(Math.max(0, Math.abs(t.x - x) - TAG.w / 2), Math.max(0, Math.abs(t.y - y) - TAG.h / 2));
  l.wheels.forEach((g, i) => {
    l.wheels.forEach((o, j) => {
      if (j < i && g.parent !== j) over = Math.max(over, (g.R + o.R) * l.s - Math.hypot(g.x - o.x, g.y - o.y));
      if (j !== i) over = Math.max(over, (o.R + 0.19) * l.s - Math.hypot(marks[i]![0] - o.x, marks[i]![1] - o.y));
      if (j < i) over = Math.max(over, 0.36 * l.s - Math.hypot(marks[i]![0] - marks[j]![0], marks[i]![1] - marks[j]![1]));
    });
  });
  for (const t of l.tags) {
    for (const g of l.wheels) if (g.i !== t.i) over = Math.max(over, g.R * l.s - toTag(t, g.x, g.y));
    for (const [x, y] of marks) over = Math.max(over, 0.17 * l.s - toTag(t, x, y));
  }
  return over;
}

for (const level of GEAR_LEVELS) {
  const base = roomDeal("rings", level, 11) as RingsPuzzleData;
  const starts: Set<string>[] = [];
  const shapes = new Set<string>();
  GEAR_TRAINS_ALL[level].forEach((t, train) => {
    const { far, deg, touch, turn } = own(t), steps = gearSteps(t), total = steps.reduce((a, b) => a * b, 1);
    const seen = (starts[train] = new Set<string>());
    let agree = 0, ghosts = 0, turns = 0, deals = 0, top = 0, part = 0, partOf = 0;
    // The train as a tree read from each ring in turn: the same words for two trains only if they are joined the same way.
    const tree = (i: number, from: number): string => `${t.rings[i]![0]}(${touch[i]!.filter((j) => j !== from).map((j) => tree(j, i)).sort().join("")})`;
    shapes.add(t.rings.map((_, i) => tree(i, -1)).sort()[0]!);
    for (let k = 0; k < total; k++) {
      let rest = k;
      const pos = steps.map(() => 0);
      for (let i = steps.length - 1; i >= 0; i--) {
        pos[i] = rest % steps[i]!;
        rest = Math.floor(rest / steps[i]!);
      }
      const at = pos.map((p, i) => p * deg[i]!), need = far.get(at.join()) ?? null;
      if (need === gearPar(t, pos)) agree++;
      if (total < 9_000 || k % 7 === 0)
        for (let i = 0; i < steps.length; i++)
          for (const d of [1, -1] as const) {
            if (!gearPickable(t, i)) continue;
            turns++;
            if (gearTurn(t, pos, i, d).map((p, j) => p * deg[j]!).join() === turn(at, i, d).join()) ghosts++;
          }
      if (need !== t.par || gearOnMarks(pos) > 1) continue;
      seen.add(pos.join());
      deals++;
      const p = { ...base, train, start: pos, par: t.par } as PuzzleData;
      const line: GearAction[] = gearSolution(t, pos)!.map((m, i) => ({ k: m.dir > 0 ? "r" : "l", i: m.ring, t: (i + 1) * STEP }));
      if (is200(practiceGrade(p, encodeGear(line), line.length * STEP)) && is200(roomGrade(p, encodeGear(line), line.length * STEP))) top++;
      if (deals % 5) continue;
      const cut = line.slice(0, 1 + (deals % (t.par - 1)));
      partOf++;
      if (practiceGrade(p, encodeGear(cut)).score === Math.round((130 * cut.length) / t.par)) part++;
    }
    const name = `${level} train ${train + 1}`;
    c.ok(agree === total, `${name}: the fewest turns agree with an independent search on all ${total} states (${agree})`);
    c.ok(top === deals && deals > 20, `${name}: the par line is 200 through the room and practice on every one of its ${deals} deals (${top})`);
    c.ok(ghosts === turns, `${name}: a held arrow shows exactly where the turn leaves every jewel (${ghosts} of ${turns})`);
    c.ok(part === partOf && partOf > 4, `${name}: unfinished is 130 x the turns no longer needed ÷ par (${part} of ${partOf})`);
    if (t.locked >= 0) {
      const deal = { level, train, start: [...seen][0]!.split(",").map(Number), par: t.par }, by = touch[t.locked]![0]!;
      c.ok(replayGear(deal, encodeGear([{ k: "r", i: t.locked, t: 1 }])).turns === 0 && replayGear(deal, encodeGear([{ k: "r", i: by, t: 1 }])).pos[t.locked] !== deal.start[t.locked], `${name}: the locked ring cannot be picked, and a ring it touches moves it`);
    }
    const over = ([[386, 687], [371, 500], [371, 552]] as const).map(([w, h]) => overlaps(turntableLayout(t, level, w, h)));
    c.ok(Math.max(...over) <= 0, `${name}: no wheel, mark or tag stands on another on either phone shape`);
  });
  c.ok(shapes.size === GEAR_TRAINS_ALL[level].length, `${level}: its ${shapes.size} trains are all joined differently`);
  const dealt = GEAR_TRAINS_ALL[level].map(() => 0), boards = new Set<string>();
  let right = 0, same = 0, secret = 0;
  for (let s = 0; s < ROOMS; s++) {
    const seed = 400 + s * 31, p = roomDeal("rings", level, seed) as RingsPuzzleData, train = p.train ?? -1;
    if (p.ringsRev === RINGS_REV_TRAINS && starts[train]?.has((p.start as number[]).join()) && p.par === GEAR_TRAINS_ALL[level][train]!.par) right++;
    if (JSON.stringify(p) === JSON.stringify(roomDeal("rings", level, seed))) same++;
    const pub = splitPuzzle(p).pub as RingsPuzzleData;
    if (p.solution?.length === p.par && pub.solution === undefined && pub.minMoves === undefined && pub.train === train) secret++;
    dealt[train]!++;
    boards.add(`${train}|${(p.start as number[]).join()}`);
  }
  c.ok(right === ROOMS && same === ROOMS, `${level}: ${right} of ${ROOMS} rooms deal ringsRev 7 from the proved starts, the same for everyone`);
  c.ok(dealt.every((n) => n > (ROOMS / dealt.length) * 0.5), `${level}: every train turns up (${dealt.join(", ")}), ${boards.size} different boards`);
  c.ok(secret === ROOMS, `${level}: the solution stays on the server (${secret} of ${ROOMS})`);
}
c.ok(ringsGearHow().some((l) => l.action.startsWith("Let go")), "the help says to hold an arrow and let go");
c.legacy("rings");
c.done();
